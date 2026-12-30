from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.deps import get_current_user, require_roles
from app.merchants.schemas import MerchantResponse
from app.models.merchant import Merchant
from app.models.user import User, UserRole

router = APIRouter(prefix="/merchants", tags=["Merchants"])


def _to_merchant_response(merchant: Merchant) -> MerchantResponse:
    return MerchantResponse(
        id=merchant.id,
        user_id=merchant.user_id,
        business_name=merchant.business_name,
        category=merchant.category,
        owner_name=merchant.user.name,
        owner_email=merchant.user.email,
        created_at=merchant.created_at,
    )


@router.get("", response_model=list[MerchantResponse])
def list_merchants(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MerchantResponse]:
    """List all registered merchants available on the platform."""
    merchants = (
        db.query(Merchant)
        .options(joinedload(Merchant.user))
        .order_by(Merchant.business_name.asc())
        .all()
    )
    return [_to_merchant_response(m) for m in merchants]


@router.get("/me", response_model=MerchantResponse)
def get_my_merchant_profile(
    current_user: User = Depends(require_roles(UserRole.MERCHANT)),
    db: Session = Depends(get_db),
) -> MerchantResponse:
    """Return the authenticated merchant's business profile."""
    merchant = (
        db.query(Merchant)
        .options(joinedload(Merchant.user))
        .filter(Merchant.user_id == current_user.id)
        .first()
    )
    if merchant is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Merchant profile not found for this account.",
        )
    return _to_merchant_response(merchant)
