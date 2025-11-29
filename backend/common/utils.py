"""
Common utility functions
"""


def normalize_text(text):
    """Normalize text for search and uniqueness checks."""
    if not text:
        return ''
    return text.lower().strip()

