"""Central configuration. Every provider choice is configuration-driven."""
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "VoxDesk"
    env: str = "development"
    database_url: str = "sqlite:///./voxdesk.db"  # PostgreSQL: postgresql+psycopg://user:pw@host/db
    secret_key: str = "change-me-in-production-please-use-32+chars"
    access_token_minutes: int = 30
    refresh_token_days: int = 14
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    upload_dir: str = "./uploads"
    max_upload_mb: int = 10

    # provider selection (adapters live in app/providers)
    llm_provider: str = "rule_based"   # rule_based | ollama
    ollama_url: str = "http://localhost:11434"
    ollama_model: str = "qwen3:1.7b"
    stt_provider: str = "null"         # null | faster_whisper
    whisper_model: str = "base"
    tts_provider: str = "null"         # null | piper
    piper_binary: str = ""
    piper_voice: str = ""
    telephony_provider: str = "simulation"  # simulation | twilio
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    public_base_url: str = "http://localhost:8000"

    # compliance defaults (overridable per organization)
    default_timezone: str = "Asia/Karachi"
    calling_hours_start: int = 9
    calling_hours_end: int = 20

    scheduler_enabled: bool = False
    scheduler_interval_seconds: int = 20
    rate_limit_auth_per_minute: int = 20


@lru_cache
def get_settings() -> Settings:
    return Settings()
