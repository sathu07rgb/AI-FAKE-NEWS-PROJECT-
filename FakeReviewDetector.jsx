import { useState, useEffect, useRef } from "react";

const SAMPLE_REVIEWS = [
  {
    label: "Suspicious review",
    text: "AMAZING product!!! Best purchase EVER!!! I bought this for my whole family and all of them absolutely love love love it!!! Will definitely buy again and again!! 5 stars 5 stars 5 stars!! This product changed my life completely and I recommend it to every single person I know!!!",
  },
  {
    label: "Genuine review",
    text: "I've been using this for about three weeks now. Setup was straightforward but the manual could be clearer on the WiFi pairing step. Battery life is solid — I get about 4 days between charges with moderate use. One small gripe: the app crashes occasionally on iOS 17. Overall it does what it promises and the build quality feels durable.",
  },
];

const MAX_CHARS = 1000;

function analyzeWithClaude(review) {
  return fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": "YOUR_CLAUDE_API_KEY_HERE",       // ← paste your key
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-allow-browser": "true",   // required for browser calls
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: `You are a fake review detection expert. Analyze product reviews and determine if they are real or fake.
Return ONLY a valid JSON object with no markdown, no backticks, no extra text. Use exactly this structure:
{
  "prediction": "FAKE" or "REAL",
  "probability": <number between 0.0 and 1.0 representing fake probability>,
  "reasons": [<array of 3-5 short specific reason strings>]
}`,
      messages: [
        {
          role: "user",
          content: `Analyze this review for authenticity:\n\n"${review}"`,
        },
      ],
    }),
  })
    .then((r) => r.json())
    .then((data) => {
      const text = data.content?.[0]?.text || "";
      const clean = text.replace(/```json|```/g, "").trim();
      return JSON.parse(clean);
    });
}

function useTheme() {
  const [dark, setDark] = useState(true);
  return { dark, toggle: () => setDark((d) => !d) };
}

const tokens = {
  dark: {
    bg: "#0d1117",
    bgCard: "#161b22",
    bgInput: "#0d1117",
    bgBadge: "#1a2233",
    border: "rgba(255,255,255,0.08)",
    borderStrong: "rgba(255,255,255,0.15)",
    text: "#e6edf3",
    textMuted: "#8b949e",
    textDim: "#484f58",
    accent: "#39d98a",
    accentDim: "rgba(57,217,138,0.12)",
    danger: "#f85149",
    dangerDim: "rgba(248,81,73,0.12)",
    amber: "#e3b341",
    amberDim: "rgba(227,179,65,0.12)",
    navBg: "rgba(13,17,23,0.85)",
    scanLine: "rgba(57,217,138,0.06)",
  },
  light: {
    bg: "#f5f7fa",
    bgCard: "#ffffff",
    bgInput: "#f8fafc",
    bgBadge: "#f0f4f8",
    border: "rgba(0,0,0,0.08)",
    borderStrong: "rgba(0,0,0,0.15)",
    text: "#1a1f2e",
    textMuted: "#64748b",
    textDim: "#94a3b8",
    accent: "#059669",
    accentDim: "rgba(5,150,105,0.08)",
    danger: "#dc2626",
    dangerDim: "rgba(220,38,38,0.08)",
    amber: "#d97706",
    amberDim: "rgba(217,119,6,0.08)",
    navBg: "rgba(245,247,250,0.9)",
    scanLine: "rgba(5,150,105,0.04)",
  },
};

const fontMono = "'JetBrains Mono', 'Fira Mono', 'Courier New', monospace";
const fontSans = "'Outfit', 'DM Sans', system-ui, sans-serif";
const fontDisplay = "'Syne', 'Space Grotesk', system-ui, sans-serif";

function Spinner({ t }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: "32px 0" }}>
      <div style={{ position: "relative", width: 48, height: 48 }}>
        <div style={{
          position: "absolute", inset: 0, borderRadius: "50%",
          border: `2px solid ${t.border}`,
        }} />
        <div style={{
          position: "absolute", inset: 0, borderRadius: "50%",
          border: `2px solid transparent`,
          borderTopColor: t.accent,
          animation: "spin 0.8s linear infinite",
        }} />
        <div style={{
          position: "absolute", inset: 8, borderRadius: "50%",
          border: `1px solid transparent`,
          borderTopColor: t.accentDim,
          animation: "spin 1.4s linear infinite reverse",
        }} />
      </div>
      <span style={{ fontFamily: fontMono, fontSize: 12, color: t.textMuted, letterSpacing: "0.1em" }}>
        ANALYZING REVIEW…
      </span>
    </div>
  );
}

function ProgressBar({ value, color, bgDim, t }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setWidth(value * 100), 120);
    return () => clearTimeout(id);
  }, [value]);

  return (
    <div style={{ marginTop: 6 }}>
      <div style={{
        height: 6, borderRadius: 99,
        background: t.border,
        overflow: "hidden",
      }}>
        <div style={{
          height: "100%", borderRadius: 99,
          background: color,
          width: `${width}%`,
          transition: "width 1.2s cubic-bezier(0.16, 1, 0.3, 1)",
          boxShadow: `0 0 8px ${color}55`,
        }} />
      </div>
    </div>
  );
}

function ResultCard({ result, t }) {
  const isFake = result.prediction === "FAKE";
  const color = isFake ? t.danger : t.accent;
  const colorDim = isFake ? t.dangerDim : t.accentDim;
  const pct = Math.round(result.probability * 100);

  return (
    <div style={{
      background: t.bgCard,
      border: `1px solid ${color}44`,
      borderRadius: 16,
      padding: "24px 28px",
      animation: "fadeSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
      boxShadow: `0 0 0 1px ${color}18, 0 8px 32px ${color}10`,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <span style={{ fontFamily: fontDisplay, fontSize: 13, color: t.textMuted, letterSpacing: "0.08em", textTransform: "uppercase" }}>
          Analysis Result
        </span>
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          background: colorDim,
          border: `1px solid ${color}33`,
          borderRadius: 99, padding: "6px 16px",
        }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: color, animation: isFake ? "pulse 1.5s ease infinite" : "none" }} />
          <span style={{ fontFamily: fontMono, fontWeight: 700, fontSize: 13, color, letterSpacing: "0.12em" }}>
            {result.prediction}
          </span>
        </div>
      </div>

      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
          <span style={{ fontFamily: fontSans, fontSize: 13, color: t.textMuted }}>Fake probability</span>
          <span style={{ fontFamily: fontMono, fontSize: 22, fontWeight: 700, color }}>{pct}%</span>
        </div>
        <ProgressBar value={result.probability} color={color} t={t} />
      </div>

      <div>
        <span style={{ fontFamily: fontDisplay, fontSize: 12, color: t.textMuted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 12 }}>
          Detection signals
        </span>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {result.reasons.map((r, i) => (
            <div key={i} style={{
              display: "flex", alignItems: "flex-start", gap: 10,
              padding: "10px 14px",
              background: t.bgBadge,
              border: `1px solid ${t.border}`,
              borderRadius: 10,
              animation: `fadeSlideUp 0.4s ${0.1 + i * 0.08}s cubic-bezier(0.16,1,0.3,1) both`,
            }}>
              <span style={{ fontFamily: fontMono, fontSize: 11, color, marginTop: 1, flexShrink: 0 }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span style={{ fontFamily: fontSans, fontSize: 14, color: t.text, lineHeight: 1.5 }}>{r}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const { dark, toggle } = useTheme();
  const t = dark ? tokens.dark : tokens.light;

  const [review, setReview] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [sampleOpen, setSampleOpen] = useState(false);
  const textareaRef = useRef();

  const handleCheck = async () => {
    if (!review.trim() || loading) return;
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      let data;
      try {
        const res = await fetch("http://localhost:8000/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ review: review.trim() }),
        });
        if (!res.ok) throw new Error("Local API error");
        data = await res.json();
      } catch {
        data = await analyzeWithClaude(review.trim());
      }
      setResult(data);
    } catch (e) {
      setError("Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const charsLeft = MAX_CHARS - review.length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=Outfit:wght@300;400;500;600&family=JetBrains+Mono:wght@400;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: ${t.bg}; transition: background 0.3s; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.3; } }
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes scanMove {
          0%   { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        textarea:focus { outline: none; }
        textarea::placeholder { color: ${t.textDim}; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${t.border}; border-radius: 99px; }
      `}</style>

      <div style={{
        minHeight: "100vh",
        background: t.bg,
        color: t.text,
        fontFamily: fontSans,
        position: "relative",
        overflow: "hidden",
        transition: "background 0.3s, color 0.3s",
      }}>
        {dark && (
          <div style={{
            position: "fixed", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", zIndex: 0,
            background: "radial-gradient(ellipse 80% 60% at 50% -20%, rgba(57,217,138,0.07) 0%, transparent 70%)",
          }} />
        )}

        <nav style={{
          position: "sticky", top: 0, zIndex: 100,
          background: t.navBg,
          borderBottom: `1px solid ${t.border}`,
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          padding: "0 24px",
          height: 60,
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontFamily: fontDisplay, fontSize: 15, fontWeight: 700, letterSpacing: "-0.01em", color: t.text }}>
              AI Fake Review Detector
            </span>
          </div>
          <button
            onClick={toggle}
            style={{
              background: t.bgBadge,
              border: `1px solid ${t.border}`,
              borderRadius: 99, padding: "6px 14px",
              display: "flex", alignItems: "center", gap: 6,
              cursor: "pointer", fontFamily: fontMono, fontSize: 11,
              color: t.textMuted, letterSpacing: "0.05em",
              transition: "all 0.2s",
            }}
          >
            {dark ? "☀ LIGHT" : "☾ DARK"}
          </button>
        </nav>

        <main style={{
          position: "relative", zIndex: 1,
          maxWidth: 660, margin: "0 auto",
          padding: "48px 20px 80px",
        }}>
          <div style={{ textAlign: "center", marginBottom: 40, animation: "fadeSlideUp 0.5s ease both" }}>
  
            <h1 style={{
              fontFamily: fontDisplay, fontSize: "clamp(28px, 5vw, 40px)",
              fontWeight: 800, lineHeight: 1.15, letterSpacing: "-0.03em",
              color: t.text, marginBottom: 12,
            }}>
              Spot fake reviews<br />
              <span style={{ color: t.accent }}>in seconds</span>
            </h1>
            <p style={{ fontSize: 16, color: t.textMuted, lineHeight: 1.6, maxWidth: 420, margin: "0 auto" }}>
              Paste any product review below. Our AI will analyze linguistic patterns, authenticity signals, and flag suspicious content.
            </p>
          </div>

          <div style={{
            background: t.bgCard,
            border: `1px solid ${t.border}`,
            borderRadius: 20,
            padding: "24px",
            animation: "fadeSlideUp 0.5s 0.1s ease both",
            marginBottom: 20,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <span style={{ fontFamily: fontDisplay, fontSize: 12, color: t.textMuted, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                Review text
              </span>
              <div style={{ position: "relative" }}>
                <button
                  onClick={() => setSampleOpen(!sampleOpen)}
                  style={{
                    background: t.bgBadge, border: `1px solid ${t.border}`,
                    borderRadius: 8, padding: "5px 12px",
                    fontFamily: fontMono, fontSize: 11, color: t.textMuted,
                    cursor: "pointer", letterSpacing: "0.05em",
                    transition: "all 0.2s",
                  }}
                >
                  EXAMPLES ▾
                </button>
                {sampleOpen && (
                  <div style={{
                    position: "absolute", right: 0, top: "calc(100% + 6px)",
                    background: t.bgCard,
                    border: `1px solid ${t.borderStrong}`,
                    borderRadius: 12, padding: 8,
                    zIndex: 50, minWidth: 200,
                    boxShadow: `0 8px 32px rgba(0,0,0,0.3)`,
                    animation: "fadeSlideUp 0.2s ease",
                  }}>
                    {SAMPLE_REVIEWS.map((s, i) => (
                      <button
                        key={i}
                        onClick={() => { setReview(s.text); setSampleOpen(false); setResult(null); setError(null); }}
                        style={{
                          display: "block", width: "100%", textAlign: "left",
                          padding: "8px 12px", borderRadius: 8,
                          background: "transparent", border: "none",
                          fontFamily: fontSans, fontSize: 13, color: t.text,
                          cursor: "pointer", transition: "background 0.15s",
                        }}
                        onMouseEnter={e => e.target.style.background = t.bgBadge}
                        onMouseLeave={e => e.target.style.background = "transparent"}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <textarea
              ref={textareaRef}
              value={review}
              onChange={e => { setReview(e.target.value.slice(0, MAX_CHARS)); setResult(null); setError(null); }}
              placeholder="Paste a product review here to analyze its authenticity…"
              rows={6}
              style={{
                width: "100%", resize: "vertical",
                background: t.bgInput,
                border: `1px solid ${t.border}`,
                borderRadius: 12, padding: "14px 16px",
                fontFamily: fontSans, fontSize: 15,
                color: t.text, lineHeight: 1.65,
                transition: "border-color 0.2s",
              }}
              onFocus={e => e.target.style.borderColor = t.accent + "77"}
              onBlur={e => e.target.style.borderColor = t.border}
            />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
              <span style={{
                fontFamily: fontMono, fontSize: 11,
                color: charsLeft < 100 ? t.amber : t.textDim,
                letterSpacing: "0.05em",
              }}>
                {charsLeft} chars left
              </span>
              <button
                onClick={handleCheck}
                disabled={!review.trim() || loading}
                style={{
                  background: review.trim() && !loading ? t.accent : t.border,
                  color: review.trim() && !loading ? (dark ? "#0d1117" : "#fff") : t.textDim,
                  border: "none", borderRadius: 10,
                  padding: "11px 28px",
                  fontFamily: fontDisplay, fontSize: 14, fontWeight: 700,
                  letterSpacing: "-0.01em",
                  cursor: review.trim() && !loading ? "pointer" : "not-allowed",
                  transition: "all 0.2s",
                  transform: "scale(1)",
                }}
                onMouseEnter={e => { if (review.trim() && !loading) e.target.style.transform = "scale(1.02)"; }}
                onMouseLeave={e => e.target.style.transform = "scale(1)"}
              >
                {loading ? "Analyzing…" : "Check Review →"}
              </button>
            </div>
          </div>

          {loading && (
            <div style={{
              background: t.bgCard,
              border: `1px solid ${t.border}`,
              borderRadius: 20, padding: "8px 24px",
              animation: "fadeSlideUp 0.3s ease",
            }}>
              <Spinner t={t} />
            </div>
          )}

          {error && !loading && (
            <div style={{
              background: t.dangerDim,
              border: `1px solid ${t.danger}44`,
              borderRadius: 14, padding: "14px 18px",
              fontFamily: fontSans, fontSize: 14, color: t.danger,
              animation: "fadeSlideUp 0.3s ease",
            }}>
              ⚠ {error}
            </div>
          )}

          {result && !loading && <ResultCard result={result} t={t} />}
        </main>
      </div>
    </>
  );
}
