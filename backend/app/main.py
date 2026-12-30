import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.analytics.router import router as analytics_router
from app.auth.router import router as auth_router
from app.core.config import get_settings
from app.core.database import Base, engine
from app.dashboards.router import router as dashboards_router
from app.merchants.router import router as merchants_router
from app.models import Merchant, Transaction, User  # noqa: F401 - register metadata
from app.transactions.router import router as transactions_router
from app.users.router import router as users_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("finnova")
settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Ensure schema exists on startup without failing silently if DB is unreachable."""
    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database schema verified successfully.")
    except SQLAlchemyError as exc:
        logger.error("Failed to connect to PostgreSQL on startup: %s", exc)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.API_VERSION,
    description=(
        "Academic digital payment gateway simulation API built with FastAPI, SQLAlchemy, "
        "and PostgreSQL. Strictly for demonstration — does not process real payments."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(_: Request, exc: SQLAlchemyError) -> JSONResponse:
    logger.error("Database error: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "A database error occurred. Please try again."},
    )


@app.get("/", tags=["Health"])
def root() -> dict:
    return {
        "service": settings.APP_NAME,
        "version": settings.API_VERSION,
        "status": "running",
        "docs": "/docs",
        "notice": "Academic simulation only. No real financial transactions are processed.",
    }


@app.get("/health", tags=["Health"])
def health_check() -> JSONResponse:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content={"status": "ok", "database": "connected"},
        )
    except SQLAlchemyError as exc:
        logger.error("Health check database failure: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"status": "error", "database": "disconnected"},
        )


app.include_router(auth_router)
app.include_router(users_router)
app.include_router(merchants_router)
app.include_router(transactions_router)
app.include_router(dashboards_router)
app.include_router(analytics_router)
