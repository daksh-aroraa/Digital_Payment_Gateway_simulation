"""Initialize PostgreSQL database tables from SQLAlchemy metadata."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.database import Base, engine
from app.models import Merchant, Transaction, User  # noqa: F401


def init_db() -> None:
    print("Creating Finnova database tables...")
    Base.metadata.create_all(bind=engine)
    print("Database tables created successfully.")


if __name__ == "__main__":
    init_db()
