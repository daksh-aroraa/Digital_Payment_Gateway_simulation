from collections import defaultdict
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.analytics.schemas import (
    AnalyticsOverviewResponse,
    DailyTransactionPoint,
    PaymentMethodPoint,
    RiskDistributionItem,
    StatusDistributionItem,
)
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.merchant import Merchant
from app.models.transaction import PaymentMethod, RiskLevel, Transaction, TransactionStatus
from app.models.user import User, UserRole

router = APIRouter(prefix="/analytics", tags=["Analytics"])


def _scoped_filters(current_user: User, db: Session) -> list:
    if current_user.role == UserRole.ADMIN:
        return []
    if current_user.role == UserRole.CUSTOMER:
        return [Transaction.customer_id == current_user.id]
    merchant = db.query(Merchant).filter(Merchant.user_id == current_user.id).first()
    if merchant is None:
        return [Transaction.id == -1]
    return [Transaction.merchant_id == merchant.id]


@router.get("/overview", response_model=AnalyticsOverviewResponse)
def get_analytics_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AnalyticsOverviewResponse:
    """Return status distribution, risk breakdown, and summary KPIs from PostgreSQL."""
    filters = _scoped_filters(current_user, db)

    status_rows = (
        db.query(
            Transaction.status,
            func.count(Transaction.id),
            func.coalesce(func.sum(Transaction.amount), Decimal("0.00")),
        )
        .filter(*filters)
        .group_by(Transaction.status)
        .all()
    )
    status_map = {row[0]: (int(row[1]), float(row[2])) for row in status_rows}
    status_distribution = [
        StatusDistributionItem(
            status=st.value,
            count=status_map.get(st, (0, 0.0))[0],
            amount=round(status_map.get(st, (0, 0.0))[1], 2),
        )
        for st in [TransactionStatus.SUCCESS, TransactionStatus.PENDING, TransactionStatus.FAILED]
    ]

    risk_rows = (
        db.query(Transaction.risk_level, func.count(Transaction.id))
        .filter(*filters)
        .group_by(Transaction.risk_level)
        .all()
    )
    risk_map = {row[0]: int(row[1]) for row in risk_rows}
    risk_distribution = [
        RiskDistributionItem(risk_level=rl.value, count=risk_map.get(rl, 0))
        for rl in [RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.HIGH]
    ]

    total_txns = sum(item.count for item in status_distribution)
    success_count, success_val = status_map.get(TransactionStatus.SUCCESS, (0, 0.0))
    total_all_val = sum(item.amount for item in status_distribution)
    avg_val = (total_all_val / total_txns) if total_txns > 0 else 0.0
    success_rate = (success_count / total_txns * 100.0) if total_txns > 0 else 0.0

    return AnalyticsOverviewResponse(
        total_transactions=total_txns,
        total_successful_value=round(success_val, 2),
        average_transaction_value=round(avg_val, 2),
        success_rate=round(success_rate, 1),
        status_distribution=status_distribution,
        risk_distribution=risk_distribution,
    )


@router.get("/transactions", response_model=list[DailyTransactionPoint])
def get_transactions_over_time(
    days: int = Query(default=14, ge=3, le=60),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DailyTransactionPoint]:
    """Return daily transaction counts and successful volume over the last N days."""
    filters = _scoped_filters(current_user, db)
    today = datetime.now(timezone.utc).date()
    start_date = today - timedelta(days=days - 1)
    start_dt = datetime.combine(start_date, datetime.min.time(), tzinfo=timezone.utc)

    rows = (
        db.query(Transaction.created_at, Transaction.status, Transaction.amount)
        .filter(*filters, Transaction.created_at >= start_dt)
        .all()
    )

    buckets: dict[str, dict] = defaultdict(
        lambda: {"count": 0, "success": 0, "failed": 0, "pending": 0, "volume": 0.0}
    )
    for created_at, txn_status, amount in rows:
        day_key = created_at.astimezone(timezone.utc).strftime("%Y-%m-%d")
        bucket = buckets[day_key]
        bucket["count"] += 1
        if txn_status == TransactionStatus.SUCCESS:
            bucket["success"] += 1
            bucket["volume"] += float(amount)
        elif txn_status == TransactionStatus.FAILED:
            bucket["failed"] += 1
        else:
            bucket["pending"] += 1

    series: list[DailyTransactionPoint] = []
    for offset in range(days):
        day = start_date + timedelta(days=offset)
        key = day.strftime("%Y-%m-%d")
        b = buckets[key]
        series.append(
            DailyTransactionPoint(
                date=day.strftime("%b %d"),
                count=b["count"],
                successful_count=b["success"],
                failed_count=b["failed"],
                pending_count=b["pending"],
                volume=round(b["volume"], 2),
            )
        )
    return series


@router.get("/payment-methods", response_model=list[PaymentMethodPoint])
def get_payment_method_distribution(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[PaymentMethodPoint]:
    """Return transaction count, volume, and share by payment method."""
    filters = _scoped_filters(current_user, db)
    rows = (
        db.query(
            Transaction.payment_method,
            func.count(Transaction.id),
            func.coalesce(func.sum(Transaction.amount), Decimal("0.00")),
        )
        .filter(*filters)
        .group_by(Transaction.payment_method)
        .all()
    )
    row_map = {row[0]: (int(row[1]), float(row[2])) for row in rows}
    total_count = sum(v[0] for v in row_map.values())

    result: list[PaymentMethodPoint] = []
    for method in [PaymentMethod.UPI, PaymentMethod.CARD, PaymentMethod.WALLET]:
        count, volume = row_map.get(method, (0, 0.0))
        pct = (count / total_count * 100.0) if total_count > 0 else 0.0
        result.append(
            PaymentMethodPoint(
                payment_method=method.value,
                count=count,
                volume=round(volume, 2),
                percentage=round(pct, 1),
            )
        )
    return result
