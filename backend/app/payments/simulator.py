import random
import secrets
from datetime import datetime, timezone

from app.core.config import get_settings
from app.models.transaction import PaymentMethod, RiskLevel, TransactionStatus


def generate_transaction_id() -> str:
    """Generate a unique human-readable transaction ID (e.g., FNV-20261230-8A4C2F9B)."""
    date_part = datetime.now(timezone.utc).strftime("%Y%m%d")
    random_part = secrets.token_hex(4).upper()
    return f"FNV-{date_part}-{random_part}"


def format_safe_payment_reference(
    method: PaymentMethod,
    upi_handle: str | None = None,
    card_last4: str | None = None,
    card_brand: str | None = None,
    wallet_provider: str | None = None,
) -> str:
    """Build a strictly non-sensitive dummy label for display purposes only."""
    if method == PaymentMethod.UPI:
        handle = (upi_handle or "demo@finnova").strip().lower()
        return handle[:60]
    if method == PaymentMethod.CARD:
        brand = (card_brand or "DEMO CARD").strip().upper()[:20]
        last4 = "".join(ch for ch in (card_last4 or "4242") if ch.isdigit())[-4:] or "4242"
        return f"{brand} •••• {last4}"
    provider = (wallet_provider or "Finnova Demo Wallet").strip()[:40]
    return provider


def simulate_payment_outcome(risk_level: RiskLevel | None = None) -> TransactionStatus:
    """
    Generate a simulated payment outcome using configured probabilities.
    No real banking, UPI, or card network is contacted.

    High-risk transactions have a slightly elevated chance of PENDING/FAILED
    to make fraud demonstrations feel realistic while keeping outcomes varied.
    """
    settings = get_settings()
    success_rate = max(0.0, settings.SIMULATION_SUCCESS_RATE)
    pending_rate = max(0.0, settings.SIMULATION_PENDING_RATE)
    failed_rate = max(0.0, settings.SIMULATION_FAILED_RATE)

    if risk_level == RiskLevel.HIGH:
        # Increase review/decline probability slightly for suspicious transactions
        success_rate = max(0.25, success_rate - 0.30)
        pending_rate = pending_rate + 0.15
        failed_rate = failed_rate + 0.15

    total = success_rate + pending_rate + failed_rate
    if total <= 0:
        return TransactionStatus.SUCCESS

    roll = random.random() * total
    if roll < success_rate:
        return TransactionStatus.SUCCESS
    if roll < success_rate + pending_rate:
        return TransactionStatus.PENDING
    return TransactionStatus.FAILED
