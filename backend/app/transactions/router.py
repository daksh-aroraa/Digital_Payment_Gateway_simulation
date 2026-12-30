from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import get_current_user, require_roles
from app.fraud_detection.engine import evaluate_transaction_risk
from app.models.merchant import Merchant
from app.models.transaction import PaymentMethod, RiskLevel, Transaction, TransactionStatus
from app.models.user import User, UserRole
from app.payments.simulator import (
    format_safe_payment_reference,
    generate_transaction_id,
    simulate_payment_outcome,
)
from app.transactions.schemas import (
    PaymentRequest,
    TransactionListResponse,
    TransactionResponse,
)

router = APIRouter(prefix="/transactions", tags=["Transactions & Payments"])


def serialize_transaction(txn: Transaction) -> TransactionResponse:
    return TransactionResponse(
        id=txn.id,
        transaction_id=txn.transaction_id,
        customer_id=txn.customer_id,
        customer_name=txn.customer.name,
        customer_email=txn.customer.email,
        merchant_id=txn.merchant_id,
        merchant_name=txn.merchant.business_name,
        merchant_category=txn.merchant.category,
        amount=txn.amount,
        payment_method=txn.payment_method,
        status=txn.status,
        risk_score=txn.risk_score,
        risk_level=txn.risk_level,
        risk_reason=txn.risk_reason,
        payment_reference=txn.payment_reference,
        created_at=txn.created_at,
    )


def _apply_role_scope(query, current_user: User, db: Session):
    if current_user.role == UserRole.ADMIN:
        return query
    if current_user.role == UserRole.CUSTOMER:
        return query.filter(Transaction.customer_id == current_user.id)
    merchant = db.query(Merchant).filter(Merchant.user_id == current_user.id).first()
    if merchant is None:
        return query.filter(Transaction.id == -1)
    return query.filter(Transaction.merchant_id == merchant.id)


@router.post("/payment", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
def process_simulated_payment(
    payload: PaymentRequest,
    current_user: User = Depends(require_roles(UserRole.CUSTOMER)),
    db: Session = Depends(get_db),
) -> TransactionResponse:
    """
    Process a simulated digital payment from an authenticated customer to a merchant.
    Steps:
      1. Validate merchant existence and request fields.
      2. Run rule-based fraud detection engine.
      3. Run configurable payment simulator (SUCCESS / FAILED / PENDING).
      4. Persist transaction record in PostgreSQL with a unique transaction_id.
    """
    merchant = db.query(Merchant).filter(Merchant.id == payload.merchant_id).first()
    if merchant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected merchant was not found.",
        )

    fraud_result = evaluate_transaction_risk(
        db=db,
        customer_id=current_user.id,
        amount=payload.amount,
    )

    simulated_status = simulate_payment_outcome(risk_level=fraud_result.risk_level)

    txn_id = generate_transaction_id()
    while db.query(Transaction.id).filter(Transaction.transaction_id == txn_id).first() is not None:
        txn_id = generate_transaction_id()

    safe_ref = format_safe_payment_reference(
        method=payload.payment_method,
        upi_handle=payload.upi_handle,
        card_last4=payload.card_last4,
        card_brand=payload.card_brand,
        wallet_provider=payload.wallet_provider,
    )

    txn = Transaction(
        transaction_id=txn_id,
        customer_id=current_user.id,
        merchant_id=merchant.id,
        amount=payload.amount,
        payment_method=payload.payment_method,
        status=simulated_status,
        risk_score=fraud_result.risk_score,
        risk_level=fraud_result.risk_level,
        risk_reason=fraud_result.risk_reason,
        payment_reference=safe_ref,
    )
    db.add(txn)
    db.commit()

    txn_loaded = (
        db.query(Transaction)
        .options(joinedload(Transaction.customer), joinedload(Transaction.merchant))
        .filter(Transaction.id == txn.id)
        .first()
    )
    return serialize_transaction(txn_loaded)


@router.get("", response_model=TransactionListResponse)
def list_transactions(
    search: str | None = Query(default=None, max_length=60, description="Search by transaction ID"),
    status_filter: TransactionStatus | None = Query(default=None, alias="status"),
    payment_method: PaymentMethod | None = Query(default=None),
    risk_level: RiskLevel | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TransactionListResponse:
    """List transactions strictly scoped by user role, with search and filters."""
    base_query = db.query(Transaction)
    base_query = _apply_role_scope(base_query, current_user, db)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        base_query = base_query.filter(Transaction.transaction_id.ilike(pattern))
    if status_filter is not None:
        base_query = base_query.filter(Transaction.status == status_filter)
    if payment_method is not None:
        base_query = base_query.filter(Transaction.payment_method == payment_method)
    if risk_level is not None:
        base_query = base_query.filter(Transaction.risk_level == risk_level)

    total = base_query.count()
    items = (
        base_query.options(joinedload(Transaction.customer), joinedload(Transaction.merchant))
        .order_by(Transaction.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return TransactionListResponse(
        items=[serialize_transaction(t) for t in items],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/{transaction_id}", response_model=TransactionResponse)
def get_transaction_detail(
    transaction_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TransactionResponse:
    """Retrieve a single transaction by its unique transaction_id with RBAC checks."""
    txn = (
        db.query(Transaction)
        .options(joinedload(Transaction.customer), joinedload(Transaction.merchant))
        .filter(Transaction.transaction_id == transaction_id.strip().upper())
        .first()
    )
    if txn is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transaction not found.",
        )

    if current_user.role == UserRole.CUSTOMER and txn.customer_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this transaction.",
        )
    if current_user.role == UserRole.MERCHANT:
        merchant = db.query(Merchant).filter(Merchant.user_id == current_user.id).first()
        if merchant is None or txn.merchant_id != merchant.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to view this transaction.",
            )

    return serialize_transaction(txn)
