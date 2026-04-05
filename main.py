"""
main.py - FastAPI application for the AI Fake Review Detector

Run with:
    uvicorn main:app --reload

Endpoints:
    POST /predict   → Classify a review as FAKE or REAL
    GET  /health    → Health check
"""

import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from model import FakeReviewClassifier

# ---------------------------------------------------------------------------
# Logging setup
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("fake_review_api")

# ---------------------------------------------------------------------------
# App lifecycle — train model once at startup
# ---------------------------------------------------------------------------
classifier: FakeReviewClassifier | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the ML model when the server starts, release on shutdown."""
    global classifier
    logger.info("🚀 Server starting — training model...")
    classifier = FakeReviewClassifier()
    logger.info("✅ Model loaded and ready.")
    yield
    logger.info("🛑 Server shutting down.")


# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------
app = FastAPI(
    title="AI Fake Review Detector API",
    description=(
        "Detects whether a product review is FAKE or REAL using "
        "TF-IDF + Logistic Regression. Submit a review text and get back "
        "a prediction, confidence probability, and human-readable reasons."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — allow the React frontend (and other origins during dev)
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",   # React dev server (Create React App)
        "http://localhost:5173",   # Vite dev server
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Request / Response schemas
# ---------------------------------------------------------------------------

class ReviewRequest(BaseModel):
    review: str = Field(
        ...,
        min_length=1,
        max_length=5000,
        example="Amazing amazing amazing!!! Best product ever!!!",
    )


class PredictionResponse(BaseModel):
    prediction: str = Field(..., example="FAKE")
    probability: float = Field(..., example=0.87)
    reasons: list[str] = Field(..., example=["Repeated words detected", "Exaggerated sentiment"])


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    uptime_seconds: float


# ---------------------------------------------------------------------------
# Request timing middleware
# ---------------------------------------------------------------------------
_start_time = time.time()


@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    duration_ms = (time.perf_counter() - start) * 1000
    logger.info(
        f"{request.method} {request.url.path} "
        f"→ {response.status_code} ({duration_ms:.1f} ms)"
    )
    return response


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health", response_model=HealthResponse, tags=["Utility"])
async def health_check():
    """
    Returns server health status and whether the model is loaded.
    """
    return HealthResponse(
        status="ok",
        model_loaded=classifier is not None,
        uptime_seconds=round(time.time() - _start_time, 2),
    )


@app.post("/predict", response_model=PredictionResponse, tags=["Prediction"])
async def predict(body: ReviewRequest):
    """
    Classify a review as FAKE or REAL.

    - **review**: The raw review text to analyse.

    Returns:
    - **prediction**: `"FAKE"` or `"REAL"`
    - **probability**: Confidence score (0–1) for the predicted class
    - **reasons**: List of human-readable reasons explaining the verdict
    """
    if classifier is None:
        logger.error("Model not loaded — /predict called before startup finished.")
        raise HTTPException(status_code=503, detail="Model not ready. Please try again shortly.")

    review_text = body.review.strip()
    if not review_text:
        raise HTTPException(status_code=422, detail="Review text must not be empty.")

    logger.info(f"Received review ({len(review_text)} chars): '{review_text[:80]}...'")

    try:
        result = classifier.predict(review_text)
    except Exception as exc:
        logger.exception(f"Prediction failed: {exc}")
        raise HTTPException(status_code=500, detail="Internal model error. See server logs.")

    return PredictionResponse(**result)
