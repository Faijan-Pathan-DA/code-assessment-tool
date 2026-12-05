from functools import lru_cache
import os
from dotenv import load_dotenv
from pydantic import BaseModel

load_dotenv()


class Settings(BaseModel):
    """Application settings loaded from environment variables."""

    app_name: str
    app_version: str
    environment: str
    allowed_origins: list[str]
    max_code_bytes: int


@lru_cache
def get_settings() -> Settings:
    """Build and cache application settings without exposing secrets."""
    raw_origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

    return Settings(
        app_name=os.getenv("APP_NAME", "CodeLens"),
        app_version="0.1.0",
        environment=os.getenv("BACKEND_ENV", "development"),
        allowed_origins=origins,
        max_code_bytes=100 * 1024,  # 100 KB
    )
