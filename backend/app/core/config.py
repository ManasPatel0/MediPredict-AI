import os
from functools import lru_cache
from pathlib import Path
from typing import List

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]
ENV_PATH = BASE_DIR / ".env"
load_dotenv(dotenv_path=ENV_PATH)

_DEFAULT_DEV_SECRET = "dev-only-insecure-secret-change-in-production"


class Settings:
    """Application settings loaded from environment variables."""

    def __init__(self) -> None:
        self.APP_NAME: str = os.getenv("APP_NAME", "MediPredict AI")
        self.APP_VERSION: str = os.getenv("APP_VERSION", "1.1.0")
        self.ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development").lower()

        self.DATABASE_URL: str = os.getenv(
            "DATABASE_URL", f"sqlite:///{(BASE_DIR / 'medipredict.db').as_posix()}"
        )

        self.SECRET_KEY: str = os.getenv("SECRET_KEY", "").strip()
        if self.ENVIRONMENT == "production":
            if (
                not self.SECRET_KEY
                or self.SECRET_KEY == _DEFAULT_DEV_SECRET
                or len(self.SECRET_KEY) < 32
            ):
                raise RuntimeError(
                    "In production, SECRET_KEY must be set to a random secret of at least 32 characters."
                )
        elif not self.SECRET_KEY:
            self.SECRET_KEY = _DEFAULT_DEV_SECRET

        self.ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
        self.ACCESS_TOKEN_EXPIRE_MINUTES: int = int(
            os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")
        )

        raw_origins = os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174,http://localhost:3000",
        )
        self.CORS_ORIGINS: List[str] = [
            origin.strip() for origin in raw_origins.split(",") if origin.strip()
        ]

        self.GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "").strip()
        self.GROQ_BASE_URL: str = os.getenv(
            "GROQ_BASE_URL", "https://api.groq.com/openai/v1"
        )
        self.GROQ_MODEL_NAME: str = os.getenv(
            "GROQ_MODEL_NAME", "openai/gpt-oss-20b"
        )
        self.AI_REQUEST_TIMEOUT: float = float(
            os.getenv("AI_REQUEST_TIMEOUT", "25.0")
        )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
