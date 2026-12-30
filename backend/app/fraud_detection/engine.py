from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import List

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.transaction import RiskLevel, Transaction, TransactionStatus


@dataclass(frozen=True)
class FraudEvaluationResult:
    risk_score: int
    risk_level: RiskLevel
    risk_reason: str
    triggered_rules: List[str]


def evaluate_transaction_risk(
    db: Session,
    customer_id: int,
    amount: Decimal,
    now: datetime | None = None,
) -> FraudEvaluationResult:
    """
    Evaluate transaction risk using deterministic academic fraud rules:
      1. Unusually high transaction amount.
      2. Rapid succession (another transaction seconds ago).
      3. High velocity / burst of transactions in a short window.
      4. Repeated failed payment attempts recently.
    """
    settings = get_settings()
    current_time = now or datetime.now(timezone.utc)

    score = 0
    reasons: List[str] = []

    # Rule 1: High / Very High transaction amount
    if amount >= settings.FRAUD_VERY_HIGH_AMOUNT_THRESHOLD:
        score += 45
        reasons.append(
            f"Very high transaction amount (₹{amount:,.2f} >= ₹{settings.FRAUD_VERY_HIGH_AMOUNT_THRESHOLD:,.0f})."
        )
    elif amount >= settings.FRAUD_HIGH_AMOUNT_THRESHOLD:
        score += 25
        reasons.append(
            f"Unusually high transaction amount (₹{amount:,.2f} >= ₹{settings.FRAUD_HIGH_AMOUNT_THRESHOLD:,.0f})."
        )

    # Rule 2: Rapid succession from the same customer
    rapid_cutoff = current_time - timedelta(seconds=settings.FRAUD_RAPID_SECONDS_THRESHOLD)
    latest_txn = (
        db.query(Transaction)
        .filter(
            Transaction.customer_id == customer_id,
            Transaction.created_at >= rapid_cutoff,
        )
        .order_by(Transaction.created_at.desc())
        .first()
    )
    if latest_txn is not None:
        latest_ts = latest_txn.created_at
        if latest_ts.tzinfo is None:
            latest_ts = latest_ts.replace(tzinfo=timezone.utc)
        elapsed_seconds = max(0, int((current_time - latest_ts).total_seconds()))
        score += 25
        reasons.append(
            f"Rapid succession: previous transaction occurred {elapsed_seconds}s ago (< {settings.FRAUD_RAPID_SECONDS_THRESHOLD}s)."
        )

    # Rule 3: Burst of multiple transactions in a short time window
    burst_cutoff = current_time - timedelta(minutes=settings.FRAUD_BURST_WINDOW_MINUTES)
    recent_count = (
        db.query(Transaction)
        .filter(
            Transaction.customer_id == customer_id,
            Transaction.created_at >= burst_cutoff,
        )
        .count()
    )
    # Including the incoming transaction
    projected_count = recent_count + 1
    if projected_count >= settings.FRAUD_BURST_TXN_THRESHOLD:
        score += 30
        reasons.append(
            f"High velocity: {projected_count} transactions within {settings.FRAUD_BURST_WINDOW_MINUTES} minutes."
        )
    elif projected_count == max(2, settings.FRAUD_BURST_TXN_THRESHOLD - 1):
        score += 15
        reasons.append(
            f"Elevated velocity: {projected_count} transactions within {settings.FRAUD_BURST_WINDOW_MINUTES} minutes."
        )

    # Rule 4: Repeated failed attempts
    failed_cutoff = current_time - timedelta(minutes=settings.FRAUD_FAILED_WINDOW_MINUTES)
    failed_count = (
        db.query(Transaction)
        .filter(
            Transaction.customer_id == customer_id,
            Transaction.status == TransactionStatus.FAILED,
            Transaction.created_at >= failed_cutoff,
        )
        .count()
    )
    if failed_count >= settings.FRAUD_FAILED_ATTEMPT_THRESHOLD:
        score += 25
        reasons.append(
            f"Repeated failures: {failed_count} failed attempts in the last {settings.FRAUD_FAILED_WINDOW_MINUTES} minutes."
        )
    elif failed_count == 1:
        score += 10
        reasons.append(
            f"Recent failed attempt detected within the last {settings.FRAUD_FAILED_WINDOW_MINUTES} minutes."
        )

    final_score = min(100, max(0, score))

    if final_score >= 60:
        risk_level = RiskLevel.HIGH
    elif final_score >= 30:
        risk_level = RiskLevel.MEDIUM
    else:
        risk_level = RiskLevel.LOW

    reason_text = (
        " ".join(reasons)
        if reasons
        else "No suspicious patterns detected. Transaction passed all rule checks."
    )

    return FraudEvaluationResult(
        risk_score=final_score,
        risk_level=risk_level,
        risk_reason=reason_text,
        triggered_rules=reasons,
    )
