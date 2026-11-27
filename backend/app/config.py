import os
import secrets
from pathlib import Path
from typing import List
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
_EPHEMERAL_DEV_SECRET = secrets.token_urlsafe(48)
_INSECURE_PLACEHOLDERS = {
    "",
    "CHANGE_ME_GENERATE_RANDOM_SECRET",
    "finguard-ai-enterprise-secret-key-prod-2026",
    "finguard-ai-super-secret-key-iitb-hackathon-2026",
}


class Settings(BaseSettings):
    PROJECT_NAME: str = "FinGuard AI"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days

    # SQLite default (resolved relative to backend/), postgresql compatible
    DATABASE_URL: str = "sqlite:///./finguard.db"

    # Explicit frontend origins allowed for credentialed CORS requests
    CORS_ORIGINS: str = "http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:4173,http://localhost:4173"

    # AI / LLM Configuration
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"
    MOCK_AI_MODE: bool = True

    # Uploads
    UPLOAD_DIR: str = "./uploads"

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @field_validator("SECRET_KEY", mode="before")
    @classmethod
    def validate_secret_key(cls, value: str) -> str:
        raw = (value or "").strip()
        if raw in _INSECURE_PLACEHOLDERS or len(raw) < 16:
            env = os.getenv("ENVIRONMENT", "development").lower()
            if env == "production":
                raise ValueError("SECRET_KEY must be set to a strong secret in production.")
            print("[Config] Notice: Using ephemeral per-process SECRET_KEY; configure SECRET_KEY in backend/.env for persistent sessions.")
            return _EPHEMERAL_DEV_SECRET
        return raw

    @property
    def resolved_database_url(self) -> str:
        prefix = "sqlite:///./"
        if self.DATABASE_URL.startswith(prefix):
            rel_path = self.DATABASE_URL[len(prefix):]
            abs_path = (BACKEND_DIR / rel_path).resolve()
            return f"sqlite:///{abs_path.as_posix()}"
        return self.DATABASE_URL

    @property
    def resolved_upload_dir(self) -> str:
        p = Path(self.UPLOAD_DIR)
        if not p.is_absolute():
            p = (BACKEND_DIR / p).resolve()
        return str(p)

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [o.strip().rstrip("/") for o in self.CORS_ORIGINS.split(",") if o.strip()]
        # Never allow wildcard '*' when allow_credentials=True
        return [o for o in origins if o != "*"] or ["http://127.0.0.1:5173", "http://localhost:5173"]

    @property
    def gemini_configured(self) -> bool:
        return bool((self.GEMINI_API_KEY or "").strip())

    @property
    def effective_mock_ai_mode(self) -> bool:
        return bool(self.MOCK_AI_MODE) or not self.gemini_configured


settings = Settings()
