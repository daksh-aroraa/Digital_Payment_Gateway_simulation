from datetime import datetime
from decimal import Decimal
import re

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.transaction import PaymentMethod, RiskLevel, TransactionStatus


class PaymentRequest(BaseModel):
    merchant_id: int = Field(..., gt=0)
    amount: Decimal = Field(..., gt=Decimal("0"), le=Decimal("10000000.00"))
    payment_method: PaymentMethod
    # Strictly dummy/non-sensitive fields for simulation display only.
    upi_handle: str | None = Field(default=None, max_length=60)
    card_last4: str | None = Field(default=None, max_length=4)
    card_brand: str | None = Field(default=None, max_length=20)
    wallet_provider: str | None = Field(default=None, max_length=40)

    @field_validator("amount")
    @classmethod
    def check_decimal_places(cls, value: Decimal) -> Decimal:
        normalized = value.normalize()
        if normalized.as_tuple().exponent < -2:
            raise ValueError("Amount can have at most 2 decimal places.")
        return value.quantize(Decimal("0.01"))

    @field_validator("upi_handle")
    @classmethod
    def validate_dummy_upi(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        cleaned = value.strip().lower()
        if not re.match(r"^[a-z0-9._-]{2,40}@[a-z0-9]{2,20}$", cleaned):
            raise ValueError("Enter a valid demo UPI ID (e.g., name@finnova).")
        return cleaned

    @field_validator("card_last4")
    @classmethod
    def validate_last4(cls, value: str | None) -> str | None:
        if value is None or not value.strip():
            return None
        cleaned = value.strip()
        if not re.match(r"^\d{4}$", cleaned):
            raise ValueError("Provide only the last 4 dummy digits (never enter a full card number or CVV).")
        return cleaned


class TransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    transaction_id: str
    customer_id: int
    customer_name: str
    customer_email: str
    merchant_id: int
    merchant_name: str
    merchant_category: str
    amount: Decimal
    payment_method: PaymentMethod
    status: TransactionStatus
    risk_score: int
    risk_level: RiskLevel
    risk_reason: str
    payment_reference: str | None
    created_at: datetime


class TransactionListResponse(BaseModel):
    items: list[TransactionResponse]
    total: int
    limit: int
    offset: int
