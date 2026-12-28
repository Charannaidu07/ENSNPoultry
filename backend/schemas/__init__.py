from datetime import date, datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class RateItem(BaseModel):
    id: int
    market: str
    market_slug: str
    state: str
    district: Optional[str] = None
    category: str
    category_slug: str
    product: str
    product_slug: str
    rate_type: Optional[str] = None
    company: Optional[str] = None
    effective_date: date
    rate_value: float
    min_rate: Optional[float] = None
    max_rate: Optional[float] = None
    previous_rate: Optional[float] = None
    change: Optional[float] = None
    change_pct: Optional[float] = None
    unit: str
    bird_weight_kg: Optional[float] = None
    min_order_qty: Optional[int] = None
    delivery_charge: Optional[float] = None
    transaction_conditions: Optional[str] = None
    verification_status: str
    source: str
    published_at: datetime
    updated_at: datetime


class BroilerSummaryResponse(BaseModel):
    market: str
    market_slug: str
    state: str
    product: str = "Broiler"
    date: date
    paper_rate: Optional[float] = None
    billing_rate: Optional[float] = None
    paper_billing_diff: Optional[float] = None
    unit: str = "INR/kg"
    previous_paper_rate: Optional[float] = None
    previous_billing_rate: Optional[float] = None
    change: Optional[float] = None
    change_pct: Optional[float] = None
    verification_status: str
    source: str


class RateSubmissionCreate(BaseModel):
    market_slug: str
    product_slug: str
    company_slug: Optional[str] = None
    effective_date: Optional[date] = None
    rate_value: float = Field(..., gt=0)
    unit: str = "INR/kg"
    rate_type: Optional[str] = None
    source_channel: str = "app"
    raw_message: Optional[str] = None
    notes: Optional[str] = None


class WhatsAppParseRequest(BaseModel):
    message: str
    sender: Optional[str] = None
    save_submissions: bool = False


class AlertCreate(BaseModel):
    market_slug: str
    product_slug: str
    condition: str = Field(..., pattern="^(above|below|change_pct)$")
    threshold_value: float = Field(..., gt=0)
    daily_summary_time: Optional[str] = None
    device_id: Optional[str] = None


class FarmCreate(BaseModel):
    name: str
    location: Optional[str] = None
    market_slug: Optional[str] = None
    farm_type: str = "broiler"
    shed_count: int = 1
    capacity_birds: int = 5000


class BatchCreate(BaseModel):
    farm_id: int
    batch_number: str
    shed_name: str = "Shed 1"
    breed_or_company: Optional[str] = None
    placement_date: Optional[date] = None
    chicks_placed: int = Field(..., gt=0)
    chick_cost_per_bird: float = 0.0
    notes: Optional[str] = None


class MortalityCreate(BaseModel):
    record_date: Optional[date] = None
    count: int = Field(..., ge=0)
    avg_weight_kg: Optional[float] = None
    cause: Optional[str] = None


class FeedRecordCreate(BaseModel):
    record_date: Optional[date] = None
    feed_type: str
    action: str = "consumed"
    bags: float = 0.0
    quantity_kg: float = Field(..., gt=0)
    cost_total: float = 0.0
    supplier: Optional[str] = None


class ExpenseCreate(BaseModel):
    farm_id: int
    batch_id: Optional[int] = None
    expense_date: Optional[date] = None
    category: str
    description: str
    quantity: Optional[float] = None
    amount: float = Field(..., ge=0)


class SaleCreate(BaseModel):
    farm_id: int
    batch_id: Optional[int] = None
    sale_date: Optional[date] = None
    product_name: str = "Broiler Live Birds"
    buyer_name: str
    buyer_phone: Optional[str] = None
    bird_count: int = 0
    total_weight_kg: float = 0.0
    rate_per_unit: float = Field(..., gt=0)
    unit: str = "INR/kg"
    deductions: float = 0.0
    payment_status: str = "pending"


class AdminRateVerifyRequest(BaseModel):
    status: str = Field(..., pattern="^(verified|rejected|conflicting|pending)$")
    reason: Optional[str] = None
    actor_name: str = "admin"


class AdminManualRateRequest(BaseModel):
    market_slug: str
    product_slug: str
    company_slug: Optional[str] = None
    effective_date: Optional[date] = None
    rate_value: float = Field(..., gt=0)
    unit: str = "INR/kg"
    verification_status: str = "verified"
    reason: str = "Emergency manual update"
    actor_name: str = "admin"


class PredictionResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())
    market: str
    market_slug: str
    product: str
    product_slug: str
    current_rate: float
    current_date: date
    model_name: str
    baseline_mae: float
    model_mae: float
    forecasts: List[Dict[str, Any]]
    demand_analysis: str
    seasonal_note: str
    anomaly_detected: bool
    anomaly_note: Optional[str] = None
    disclaimer: str
