from decimal import Decimal

from pydantic import BaseModel

from app.transactions.schemas import TransactionResponse


class CustomerDashboardResponse(BaseModel):
    total_transactions: int
    successful_transactions: int
    failed_transactions: int
    pending_transactions: int
    total_amount_spent: Decimal
    flagged_transactions: int
    recent_transactions: list[TransactionResponse]


class MerchantDashboardResponse(BaseModel):
    merchant_id: int
    business_name: str
    category: str
    total_payments_received: int
    successful_payments: int
    failed_payments: int
    pending_payments: int
    total_revenue: Decimal
    recent_transactions: list[TransactionResponse]


class AdminDashboardResponse(BaseModel):
    total_users: int
    total_customers: int
    total_merchants: int
    total_transactions: int
    successful_transactions: int
    failed_transactions: int
    pending_transactions: int
    high_risk_transactions: int
    medium_risk_transactions: int
    total_transaction_value: Decimal
    recent_transactions: list[TransactionResponse]
    flagged_transactions: list[TransactionResponse]
