"""
model.py - ML model training and prediction for the AI Fake Review Detector

Uses:
  - TF-IDF Vectorizer for feature extraction
  - Logistic Regression as classifier
  - scikit-learn pipeline for clean training/inference
"""

import logging
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
from utils import clean_text, generate_reasons

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Sample dataset  (replace/extend with a real CSV for production use)
# ---------------------------------------------------------------------------

FAKE_REVIEWS = [
    "Amazing amazing amazing this is the best thing ever!!!",
    "Best product ever!!! Love it so much! Everyone must buy!!!",
    "Absolutely incredible! I am so happy! Amazing amazing!!!",
    "Wow wow wow this exceeded all my expectations fantastic!!!",
    "Best best best!! Totally phenomenal, unbelievably outstanding!!!",
    "Perfect perfect perfect! Mindblowing revolutionary product!!!",
    "I love love love it so much!!! Greatest purchase ever!!!",
    "Incredible!! Fantastic!! Spectacular!! Buy it now!!!",
    "Outstanding product! Best in the market! Amazing quality!!!",
    "Superb superb superb!! Excellent excellent!! Five stars!!!",
    "Brilliant brilliant!! Terrific purchase highly recommend!!!",
    "Unbelievable value!!! Phenomenal product!!! Extraordinary!!!",
    "This is so awesome wow wow wow!! Best ever!!!",
    "Wonderful wonderful wonderful!! Perfect in every way!!!",
    "Marvelous fabulous! Amazing amazing!! Greatest item ever!!!",
    "This product changed my life completely!!!!! Amazing!!!",
    "Best Buy ever!!! Love it love it love it so much!!!",
    "Exceptional exceptional!!! I cannot believe how good this is!!!",
    "Magnificent spectacular! Outstanding value amazing quality!!!",
    "Stunning incredible flawless perfect phenominal purchase!!!",
]

REAL_REVIEWS = [
    "Battery lasts about 5 hours with moderate use. Decent for the price.",
    "Good quality plastic, but the screws feel a little loose after a week.",
    "Shipped in 3 days. The blue color is slightly darker than the photo.",
    "Setup took 20 minutes. The instruction manual was clear enough.",
    "Screen brightness is fine indoors, but hard to read in direct sunlight.",
    "It fits my 13-inch laptop snugly. The zipper could be sturdier though.",
    "Slightly expensive for what you get, but the build quality is solid.",
    "Arrived two days early. Packaging was minimal but product was intact.",
    "The Bluetooth range is about 8 meters before it starts cutting out.",
    "Motor is quiet but takes 10 minutes to fully charge the device.",
    "Works well for light tasks. The fan kicks in during video calls.",
    "The straps are adjustable, fits waist sizes 28 to 36 inches.",
    "Display resolution is 1080p. Text looks sharp at normal viewing distance.",
    "Charger gets warm after 30 minutes of use. Otherwise no issues so far.",
    "Size is accurate—exactly 30 cm as listed. Material feels durable.",
    "I've used it for 3 months. The coating is starting to show minor wear.",
    "Customer service replied within 24 hours and resolved my missing part.",
    "Volume control is smooth. Sound quality is acceptable for the price range.",
    "Installation required a flat screwdriver. No screwdriver included.",
    "I bought the 2 kg version. Stitching quality looks consistent throughout.",
]


def build_dataset():
    """Return (texts, labels) with 0=REAL, 1=FAKE."""
    texts = REAL_REVIEWS + FAKE_REVIEWS
    labels = [0] * len(REAL_REVIEWS) + [1] * len(FAKE_REVIEWS)
    cleaned = [clean_text(t) for t in texts]
    return cleaned, labels


def train_model() -> Pipeline:
    """
    Train a TF-IDF + Logistic Regression pipeline.
    Returns the fitted pipeline.
    """
    logger.info("Starting model training...")

    texts, labels = build_dataset()

    # Split for eval (small dataset so we use 20% test)
    X_train, X_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.20, random_state=42, stratify=labels
    )

    pipeline = Pipeline([
        (
            "tfidf",
            TfidfVectorizer(
                ngram_range=(1, 2),   # unigrams + bigrams
                max_features=5000,
                sublinear_tf=True,    # apply log(tf) smoothing
            ),
        ),
        (
            "clf",
            LogisticRegression(
                max_iter=1000,
                C=1.0,
                solver="lbfgs",
                random_state=42,
            ),
        ),
    ])

    pipeline.fit(X_train, y_train)

    # Log evaluation metrics
    y_pred = pipeline.predict(X_test)
    report = classification_report(
        y_test, y_pred, target_names=["REAL", "FAKE"], zero_division=0
    )
    logger.info(f"Training complete.\n\nClassification Report:\n{report}")

    return pipeline


class FakeReviewClassifier:
    """
    Wrapper around the trained pipeline.
    Exposes a single `predict(review)` method.
    """

    LABEL_MAP = {0: "REAL", 1: "FAKE"}

    def __init__(self):
        self.pipeline: Pipeline = train_model()
        logger.info("FakeReviewClassifier ready.")

    def predict(self, review: str) -> dict:
        """
        Predict whether a review is FAKE or REAL.

        Returns:
            {
                "prediction": "FAKE" | "REAL",
                "probability": float,     # confidence in the prediction
                "reasons": list[str],     # dynamic reason strings
            }
        """
        cleaned = clean_text(review)

        # Predict label
        label_idx = int(self.pipeline.predict([cleaned])[0])
        prediction = self.LABEL_MAP[label_idx]

        # Probability of the predicted class
        proba = self.pipeline.predict_proba([cleaned])[0]
        probability = round(float(proba[label_idx]), 4)

        # Generate reasons (always derived from raw text for richer signals)
        reasons = generate_reasons(review)

        # If predicted REAL with no special reasons, confirm it looks genuine
        if prediction == "REAL" and not reasons:
            reasons = ["Review appears authentic and detailed"]

        logger.info(
            f"Prediction='{prediction}' | Probability={probability:.4f} | "
            f"Reasons={reasons}"
        )

        return {
            "prediction": prediction,
            "probability": probability,
            "reasons": reasons,
        }
