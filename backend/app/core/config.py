from decimal import Decimal
from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Application settings loaded from environment variables / backend/.env."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "FINNOVA – Digital Payment Gateway Simulation"
    API_VERSION: str = "1.0.0"

    DATABASE_URL: str = "postgresql://finnova:finnova_local@localhost:5432/finnova_db"

    JWT_SECRET_KEY: str = "change-this-in-env-file"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Payment simulator probabilities
    SIMULATION_SUCCESS_RATE: float = 0.72
    SIMULATION_PENDING_RATE: float = 0.14
    SIMULATION_FAILED_RATE: float = 0.14

    # Rule-based fraud detection thresholds
    FRAUD_HIGH_AMOUNT_THRESHOLD: Decimal = Decimal("25000.00")
    FRAUD_VERY_HIGH_AMOUNT_THRESHOLD: Decimal = Decimal("75000.00")
    FRAUD_BURST_WINDOW_MINUTES: int = 5
    FRAUD_BURST_TXN_THRESHOLD: int = 4
    FRAUD_RAPID_SECONDS_THRESHOLD: int = 60
    FRAUD_FAILED_WINDOW_MINUTES: int = 15
    FRAUD_FAILED_ATTEMPT_THRESHOLD: int = 2

    # Demo admin account (used by scripts/seed.py)
    SEED_ADMIN_NAME: str = "Ananya Verma"
    SEED_ADMIN_EMAIL: str = "admin@finnova.edu"
    SEED_ADMIN_PASSWORD: str = "Admin@Finnova2026"

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


@lru_cache()
def get_settings() -> Settings:
    return Settings()
