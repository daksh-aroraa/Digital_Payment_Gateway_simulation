from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload

from app.auth.schemas import UserResponse
from app.core.database import get_db
from app.core.deps import require_roles
from app.models.user import User, UserRole

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=list[UserResponse])
def list_users(
    role: UserRole | None = Query(default=None),
    search: str | None = Query(default=None, max_length=100),
    _: User = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    """Admin only: list all registered users with optional role and text filters."""
    query = db.query(User).options(joinedload(User.merchant_profile))
    if role is not None:
        query = query.filter(User.role == role)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter((User.name.ilike(pattern)) | (User.email.ilike(pattern)))
    users = query.order_by(User.created_at.desc()).all()
    return [UserResponse.model_validate(u) for u in users]
