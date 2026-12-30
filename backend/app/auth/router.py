from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.auth.schemas import LoginRequest, RegisterRequest, TokenResponse, UserResponse
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.models.merchant import Merchant
from app.models.user import User, UserRole

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Register a new customer or merchant account. Admin accounts cannot be self-registered."""
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    role = UserRole(payload.role)
    if role == UserRole.MERCHANT:
        business_name = (payload.business_name or "").strip()
        if len(business_name) < 2:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Business name is required (at least 2 characters) for merchant accounts.",
            )

    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=role,
    )
    db.add(user)
    db.flush()

    if role == UserRole.MERCHANT:
        merchant = Merchant(
            user_id=user.id,
            business_name=payload.business_name.strip(),
            category=(payload.category or "General Retail").strip() or "General Retail",
        )
        db.add(merchant)

    db.commit()
    user_loaded = (
        db.query(User)
        .options(joinedload(User.merchant_profile))
        .filter(User.id == user.id)
        .first()
    )
    token = create_access_token(subject=str(user_loaded.id), role=user_loaded.role.value)
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user_loaded))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    """Authenticate a user with email and password and return a JWT token."""
    user = (
        db.query(User)
        .options(joinedload(User.merchant_profile))
        .filter(User.email == payload.email)
        .first()
    )
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(subject=str(user.id), role=user.role.value)
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Return the currently authenticated user's profile."""
    user = (
        db.query(User)
        .options(joinedload(User.merchant_profile))
        .filter(User.id == current_user.id)
        .first()
    )
    return UserResponse.model_validate(user)
