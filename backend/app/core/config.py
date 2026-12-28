import secrets
from pathlib import Path
from typing import Any, Dict, List, Optional, Union
from pydantic import AnyHttpUrl, EmailStr, PostgresDsn, validator
from pydantic_settings import BaseSettings

_ROOT_ENV_FILE = str(Path(__file__).resolve().parents[3] / ".env")

class Settings(BaseSettings):
    PROJECT_NAME: str = "PhishX"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "super-secret-key-please-change-me"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    BACKEND_URL: str = "http://localhost:8000"
    
    # Environment
    PHISHX_ENV: str = "development"
    COOKIE_SECURE: bool = True
    
    @property
    def API_V1_STR_FULL(self) -> str:
        return f"{self.BACKEND_URL}{self.API_V1_STR}"
    
    # CORS
    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_CORS_ORIGINS: List[AnyHttpUrl] = []

    @validator("BACKEND_CORS_ORIGINS", pre=True)
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> Union[List[str], str]:
        if isinstance(v, str) and not v.startswith("["):
            return [i.strip() for i in v.split(",")]
        elif isinstance(v, (list, str)):
            return v
        raise ValueError(v)

    # Database (Neon Postgres)
    DATABASE_URL: Optional[str] = None
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_DB: str = "phishx"

    # Razorpay
    RAZORPAY_KEY_ID: Optional[str] = None
    RAZORPAY_KEY_SECRET: Optional[str] = None
    RAZORPAY_PRO_PLAN_ID: Optional[str] = None
    RAZORPAY_ENTERPRISE_PLAN_ID: Optional[str] = None
    RAZORPAY_WEBHOOK_SECRET: Optional[str] = None

    # Email
    SENDGRID_API_KEY: Optional[str] = None

    # Google OAuth
    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # Model Integrity
    EXPECTED_MODEL_HASH: str = "93e7155e276cbc2530e77809b8715138ba195f06dbe60c60021b819f58486df3"
    MODEL_PATH: str = "../model/phishing_model.pkl" # Relative to project root or absolute

    # Sentry
    SENTRY_DSN: Optional[str] = None

    # OpenAI API Key
    OPENAI_API_KEY: Optional[str] = None

    # Gemini API Configuration
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    GEMINI_FALLBACK_MODEL: str = "gemini-3.7-flash"

    # ─── LangSmith Observability (free at smith.langchain.com) ───────────────
    LANGCHAIN_API_KEY: Optional[str] = None
    LANGCHAIN_PROJECT: str = "phishx"
    LANGCHAIN_TRACING_V2: bool = False
    LANGCHAIN_ENDPOINT: Optional[str] = None

    # ─── Optional External Threat Intel APIs ─────────────────────────────────
    VIRUSTOTAL_API_KEY: Optional[str] = None

    # Phyloc. Both are optional: without them these two sources are left out of the score.
    EMAILREP_API_KEY: Optional[str] = None
    SPAMHAUS_DQS_KEY: Optional[str] = None

    class Config:
        case_sensitive = True
        env_file = (_ROOT_ENV_FILE, ".env", "../.env")
        extra = "ignore"

settings = Settings()
