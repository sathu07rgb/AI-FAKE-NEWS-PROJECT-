"""
utils.py - Text preprocessing utilities for the AI Fake Review Detector
"""

import re
import string
import logging
from collections import Counter

logger = logging.getLogger(__name__)

# Common English stopwords (inline to avoid NLTK download requirement)
STOPWORDS = {
    "i", "me", "my", "myself", "we", "our", "ours", "ourselves", "you", "your",
    "yours", "yourself", "yourselves", "he", "him", "his", "himself", "she",
    "her", "hers", "herself", "it", "its", "itself", "they", "them", "their",
    "theirs", "themselves", "what", "which", "who", "whom", "this", "that",
    "these", "those", "am", "is", "are", "was", "were", "be", "been", "being",
    "have", "has", "had", "having", "do", "does", "did", "doing", "a", "an",
    "the", "and", "but", "if", "or", "because", "as", "until", "while", "of",
    "at", "by", "for", "with", "about", "against", "between", "into", "through",
    "during", "before", "after", "above", "below", "to", "from", "up", "down",
    "in", "out", "on", "off", "over", "under", "again", "further", "then",
    "once", "here", "there", "when", "where", "why", "how", "all", "both",
    "each", "few", "more", "most", "other", "some", "such", "no", "nor", "not",
    "only", "own", "same", "so", "than", "too", "very", "s", "t", "can",
    "will", "just", "don", "should", "now", "d", "ll", "m", "o", "re", "ve",
    "y", "ain", "aren", "couldn", "didn", "doesn", "hadn", "hasn", "haven",
    "isn", "ma", "mightn", "mustn", "needn", "shan", "shouldn", "wasn",
    "weren", "won", "wouldn",
}

# Words that signal exaggerated sentiment
OVERLY_POSITIVE_WORDS = {
    "amazing", "incredible", "fantastic", "unbelievable", "outstanding",
    "excellent", "superb", "phenomenal", "extraordinary", "spectacular",
    "mindblowing", "revolutionary", "perfect", "flawless", "greatest",
    "best", "awesome", "wonderful", "terrific", "brilliant", "magnificent",
    "exceptional", "stunning", "marvelous", "fabulous",
}

# Words that indicate specific, concrete details (real reviews tend to have these)
SPECIFIC_WORDS = {
    "battery", "screen", "size", "weight", "price", "cost", "hour", "day",
    "week", "month", "year", "inch", "cm", "mm", "kg", "lb", "minutes",
    "seconds", "color", "blue", "red", "black", "white", "grey", "green",
    "quality", "material", "delivery", "shipping", "package", "box", "model",
    "version", "update", "install", "setup", "manual", "warranty",
}


def clean_text(text: str) -> str:
    """
    Preprocess review text:
    - Lowercase
    - Remove punctuation
    - Remove stopwords
    """
    # Lowercase
    text = text.lower()

    # Remove punctuation
    text = text.translate(str.maketrans("", "", string.punctuation))

    # Remove extra whitespace
    text = re.sub(r"\s+", " ", text).strip()

    # Remove stopwords
    words = text.split()
    filtered = [w for w in words if w not in STOPWORDS and w.isalpha()]

    cleaned = " ".join(filtered)
    logger.debug(f"Cleaned text: '{cleaned[:80]}...' " if len(cleaned) > 80 else f"Cleaned text: '{cleaned}'")
    return cleaned


def get_word_frequencies(text: str) -> Counter:
    """Return word frequency counter for raw text."""
    words = text.lower().split()
    return Counter(words)


def has_repeated_words(text: str, threshold: int = 2) -> bool:
    """
    Detect if any non-stopword appears more than `threshold` times.
    """
    freq = get_word_frequencies(text)
    for word, count in freq.items():
        if word not in STOPWORDS and count > threshold and len(word) > 2:
            return True
    return False


def is_too_short(text: str, min_words: int = 8) -> bool:
    """Check if the review contains fewer than min_words meaningful words."""
    words = [w for w in text.lower().split() if w not in STOPWORDS and w.isalpha()]
    return len(words) < min_words


def has_exaggerated_sentiment(text: str, min_positive: int = 2) -> bool:
    """
    Check if the review contains an unusual number of overly positive words.
    """
    words = set(text.lower().split())
    matches = words.intersection(OVERLY_POSITIVE_WORDS)
    return len(matches) >= min_positive


def lacks_specific_details(text: str, min_specifics: int = 1) -> bool:
    """
    Check if the review is missing concrete/specific detail words.
    """
    words = set(text.lower().split())
    matches = words.intersection(SPECIFIC_WORDS)
    return len(matches) < min_specifics


def generate_reasons(text: str) -> list[str]:
    """
    Dynamically generate human-readable reasons for why a review may be fake.
    Returns a list of reason strings (can be empty for clean reviews).
    """
    reasons = []

    if has_repeated_words(text):
        reasons.append("Repeated words detected")

    if is_too_short(text):
        reasons.append("Too little detail")

    if has_exaggerated_sentiment(text):
        reasons.append("Exaggerated sentiment")

    if lacks_specific_details(text):
        reasons.append("Generic content — lacks product specifics")

    logger.debug(f"Generated reasons: {reasons}")
    return reasons
