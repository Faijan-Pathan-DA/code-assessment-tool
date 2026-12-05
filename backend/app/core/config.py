from functools import lru_cache
import os
from typing import Literal
from dotenv import load_dotenv
from pydantic import BaseModel

load_dotenv()

ThinkingLevelOption = Literal["MINIMAL", "LOW", "MEDIUM", "HIGH"]
_ALLOWED_THINKING_LEVELS: tuple[str, ...] = ("MINIMAL", "LOW", "MEDIUM", "HIGH")


class Settings(BaseModel):
    """Application settings loaded from environment variables."""

    app_name: str
    app_version: str
    environment: str
    allowed_origins: list[str]
    max_code_bytes: int
    gemini_api_key: str
    gemini_model: str
    gemini_fallback_model: str
    gemini_thinking_level: ThinkingLevelOption
    gemini_max_output_tokens: int
    gemini_timeout_s: int
    gemini_max_retries: int
    gemini_retry_backoff_s: float


@lru_cache
def get_settings() -> Settings:
    """Build and cache application settings without exposing secrets."""
    raw_origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    origins = [
        origin.strip().rstrip("/")
        for origin in raw_origins.split(",")
        if origin.strip()
    ]

    raw_timeout = os.getenv("GEMINI_TIMEOUT_S", "20").strip()
    try:
        timeout_s = max(5, min(60, int(raw_timeout)))
    except ValueError:
        timeout_s = 20

    raw_tokens = os.getenv("GEMINI_MAX_OUTPUT_TOKENS", "4096").strip()
    try:
        max_output_tokens = max(512, min(8192, int(raw_tokens)))
    except ValueError:
        max_output_tokens = 4096

    raw_thinking = os.getenv("GEMINI_THINKING_LEVEL", "LOW").strip().upper()
    thinking_level: ThinkingLevelOption = (
        raw_thinking if raw_thinking in _ALLOWED_THINKING_LEVELS else "LOW"  # type: ignore[assignment]
    )

    return Settings(
        app_name=os.getenv("APP_NAME", "CodeLens"),
        app_version="0.1.0",
        environment=os.getenv("BACKEND_ENV", "development"),
        allowed_origins=origins,
        max_code_bytes=100 * 1024,  # 100 KB
        gemini_api_key=os.getenv("GEMINI_API_KEY", "").strip(),
        gemini_model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite",
        gemini_fallback_model=os.getenv("GEMINI_FALLBACK_MODEL", "").strip(),
        gemini_thinking_level=thinking_level,
        gemini_max_output_tokens=max_output_tokens,
        gemini_timeout_s=timeout_s,
        gemini_max_retries=1,
        gemini_retry_backoff_s=1.0,
    )
