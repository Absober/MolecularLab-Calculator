"""Application configuration.

The active database is SQLite for local development.  To move to PostgreSQL set
DATABASE_URL to e.g. postgresql+psycopg2://user:pass@host:5432/mcwp
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "MolecularLab Cost & Workflow Planner"
    app_version: str = "0.1.0"
    database_url: str = "sqlite:///./mcwp.db"
    secret_key: str = "CHANGE-THIS-SECRET-IN-PRODUCTION-9f3a2c1b7e"
    access_token_expire_minutes: int = 60 * 12
    default_exchange_rate: float = 2600.0
    default_currency: str = "TZS"

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"


settings = Settings()
