from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import require_roles
from app.dashboards.schemas import (
    AdminDashboardResponse,
    CustomerDashboardResponse,
    MerchantDashboardResponse,
)
from app.models.merchant import Merchant
from app.models.transaction import RiskLevel, Transaction, TransactionStatus
from app.models.user import User, UserRole
from app.transactions.router import serialize_transaction

router = APIRouter(prefix="/dashboard", tags=["Dashboards"])


@router.get("/customer", response_model=CustomerDashboardResponse)
def get_customer_dashboard(
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
    db: Session = Depends(get_db),
) -> CustomerDashboardResponse:
    """Return dashboard metrics and recent transactions for the authenticated customer."""
    base = db.query(Transaction).filter(Transaction.customer_id == current_user.id)

    total = base.count()
    successful = base.filter(Transaction.status == TransactionStatus.SUCCESS).count()
    failed = base.filter(Transaction.status == TransactionStatus.FAILED).count()
    pending = base.filter(Transaction.status == TransactionStatus.PENDING).count()
    flagged = base.filter(Transaction.risk_level.in_([RiskLevel.MEDIUM, RiskLevel.HIGH])).count()

    spent = (
        db.query(func.coalesce(func.sum(Transaction.amount), Decimal("0.00")))
        .filter(
            Transaction.customer_id == current_user.id,
            Transaction.status == TransactionStatus.SUCCESS,
        )
        .scalar()
    )

    recent = (
        base.options(joinedload(Transaction.customer), joinedload(Transaction.merchant))
        .order_by(Transaction.created_at.desc())
        .limit(8)
        .all()
    )

    return CustomerDashboardResponse(
        total_transactions=total,
        successful_transactions=successful,
        failed_transactions=failed,
        pending_transactions=pending,
        total_amount_spent=Decimal(str(spent)).quantize(Decimal("0.01")),
        flagged_transactions=flagged,
        recent_transactions=[serialize_transaction(t) for t in recent],
    )


@router.get("/merchant", response_model=MerchantDashboardResponse)
def get_merchant_dashboard(
    current_user: User = Depends(require_roles(UserRole.MERCHANT)),
    db: Session = Depends(get_db),
) -> MerchantDashboardResponse:
    """Return dashboard metrics and recent payments received for the authenticated merchant."""
    merchant = db.query(Merchant).filter(Merchant.user_id == current_user.id).first()
    if merchant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Merchant profile not found.",
        )

    base = db.query(Transaction).filter(Transaction.merchant_id == merchant.id)

    total = base.count()
    successful = base.filter(Transaction.status == TransactionStatus.SUCCESS).count()
    failed = base.filter(Transaction.status == TransactionStatus.FAILED).count()
    pending = base.filter(Transaction.status == TransactionStatus.PENDING).count()

    revenue = (
        db.query(func.coalesce(func.sum(Transaction.amount), Decimal("0.00")))
        .filter(
            Transaction.merchant_id == merchant.id,
            Transaction.status == TransactionStatus.SUCCESS,
        )
        .scalar()
    )

    recent = (
        base.options(joinedload(Transaction.customer), joinedload(Transaction.merchant))
        .order_by(Transaction.created_at.desc())
        .limit(10)
        .all()
    )

    return MerchantDashboardResponse(
        merchant_id=merchant.id,
        business_name=merchant.business_name,
        category=merchant.category,
        total_payments_received=total,
        successful_payments=successful,
        failed_payments=failed,
        pending_payments=pending,
        total_revenue=Decimal(str(revenue)).quantize(Decimal("0.01")),
        recent_transactions=[serialize_transaction(t) for t in recent],
    )


@router.get("/admin", response_model=AdminDashboardResponse)
def get_admin_dashboard(
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> AdminDashboardResponse:
    """Return platform-wide metrics, recent transactions, and flagged suspicious activity."""
    total_users = db.query(User).count()
    total_customers = db.query(User).filter(User.role == UserRole.CUSTOMER).count()
    total_merchants = db.query(Merchant).count()

    total_txns = db.query(Transaction).count()
    successful = db.query(Transaction).filter(Transaction.status == TransactionStatus.SUCCESS).count()
    failed = db.query(Transaction).filter(Transaction.status == TransactionStatus.FAILED).count()
    pending = db.query(Transaction).filter(Transaction.status == TransactionStatus.PENDING).count()
    high_risk = db.query(Transaction).filter(Transaction.risk_level == RiskLevel.HIGH).count()
    medium_risk = db.query(Transaction).filter(Transaction.risk_level == RiskLevel.MEDIUM).count()

    total_value = (
        db.query(func.coalesce(func.sum(Transaction.amount), Decimal("0.00")))
        .filter(Transaction.status == TransactionStatus.SUCCESS)
        .scalar()
    )

    recent = (
        db.query(Transaction)
        .options(joinedload(Transaction.customer), joinedload(Transaction.merchant))
        .order_by(Transaction.created_at.desc())
        .limit(10)
        .all()
    )

    flagged = (
        db.query(Transaction)
        .options(joinedload(Transaction.customer), joinedload(Transaction.merchant))
        .filter(Transaction.risk_level.in_([RiskLevel.HIGH, RiskLevel.MEDIUM]))
        .order_by(Transaction.risk_score.desc(), Transaction.created_at.desc())
        .limit(8)
        .all()
    )

    return AdminDashboardResponse(
        total_users=total_users,
        total_customers=total_customers,
        total_merchants=total_merchants,
        total_transactions=total_txns,
        successful_transactions=successful,
        failed_transactions=failed,
        pending_transactions=pending,
        high_risk_transactions=high_risk,
        medium_risk_transactions=medium_risk,
        total_transaction_value=Decimal(str(total_value)).quantize(Decimal("0.01")),
        recent_transactions=[serialize_transaction(t) for t in recent],
        flagged_transactions=[serialize_transaction(t) for t in flagged],
    )
