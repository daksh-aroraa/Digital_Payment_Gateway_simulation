from pydantic import BaseModel


class StatusDistributionItem(BaseModel):
    status: str
    count: int
    amount: float


class RiskDistributionItem(BaseModel):
    risk_level: str
    count: int


class AnalyticsOverviewResponse(BaseModel):
    total_transactions: int
    total_successful_value: float
    average_transaction_value: float
    success_rate: float
    status_distribution: list[StatusDistributionItem]
    risk_distribution: list[RiskDistributionItem]


class DailyTransactionPoint(BaseModel):
    date: str
    count: int
    successful_count: int
    failed_count: int
    pending_count: int
    volume: float


class PaymentMethodPoint(BaseModel):
    payment_method: str
    count: int
    volume: float
    percentage: float
