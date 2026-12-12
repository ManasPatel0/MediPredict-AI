from typing import Optional

from openai import OpenAI

from app.core.config import settings

MODEL_NAME = settings.GROQ_MODEL_NAME


class AIServiceError(Exception):
    """Raised when the external AI inference provider fails or is misconfigured."""


_cached_client: Optional[OpenAI] = None


def get_ai_client() -> OpenAI:
    global _cached_client
    api_key = settings.GROQ_API_KEY
    if not api_key:
        raise AIServiceError(
            "AI service is not configured. Missing GROQ_API_KEY in environment."
        )
    if _cached_client is None:
        _cached_client = OpenAI(
            api_key=api_key,
            base_url=settings.GROQ_BASE_URL,
            timeout=settings.AI_REQUEST_TIMEOUT,
        )
    return _cached_client


class _LazyOpenAIClient:
    """Backwards-compatible lazy proxy so importing `client` never crashes at startup."""

    def __getattr__(self, item):
        return getattr(get_ai_client(), item)


client = _LazyOpenAIClient()
