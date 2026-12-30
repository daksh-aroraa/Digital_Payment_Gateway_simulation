from datetime import datetime

from pydantic import BaseModel, ConfigDict


class MerchantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    business_name: str
    category: str
    owner_name: str
    owner_email: str
    created_at: datetime
