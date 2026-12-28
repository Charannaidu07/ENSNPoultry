from datetime import date, datetime
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    phone = Column(String(20), unique=True, index=True, nullable=True)
    email = Column(String(160), unique=True, index=True, nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(30), default="farmer", nullable=False)  # guest, farmer, trader, admin
    preferred_language = Column(String(10), default="en")
    is_active = Column(Boolean, default=True)
    is_verified_trader = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class State(Base):
    __tablename__ = "states"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    code = Column(String(10), unique=True, nullable=False)
    region_type = Column(String(20), default="state")  # state, ut
    priority = Column(Integer, default=3)  # 1, 2, 3

    districts = relationship("District", back_populates="state", cascade="all, delete-orphan")
    markets = relationship("Market", back_populates="state")


class District(Base):
    __tablename__ = "districts"

    id = Column(Integer, primary_key=True, index=True)
    state_id = Column(Integer, ForeignKey("states.id"), nullable=False, index=True)
    name = Column(String(100), nullable=False)

    __table_args__ = (UniqueConstraint("state_id", "name", name="uq_district_state_name"),)
    state = relationship("State", back_populates="districts")
    markets = relationship("Market", back_populates="district")


class Market(Base):
    __tablename__ = "markets"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    name = Column(String(120), nullable=False)
    state_id = Column(Integer, ForeignKey("states.id"), nullable=False, index=True)
    district_id = Column(Integer, ForeignKey("districts.id"), nullable=True, index=True)
    priority = Column(Integer, default=3, index=True)  # 1=AP/TN core, 2=South India, 3=All India
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    is_active = Column(Boolean, default=True)

    state = relationship("State", back_populates="markets")
    district = relationship("District", back_populates="markets")


class Category(Base):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(60), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    default_unit = Column(String(30), nullable=False)
    display_order = Column(Integer, default=0)

    products = relationship("Product", back_populates="category", cascade="all, delete-orphan")


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False, index=True)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    name = Column(String(120), nullable=False)
    rate_type = Column(String(40), nullable=True)  # paper, billing, farm_lifting, wholesale, retail, necc, etc.
    unit = Column(String(30), nullable=False)  # INR/kg, INR/bird, INR/egg, INR/bag, INR/quintal, INR/tonne

    category = relationship("Category", back_populates="products")


class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    name = Column(String(150), nullable=False)
    company_type = Column(String(40), default="integrator")  # integrator, hatchery, feed_mill, local_hatchery
    covered_categories = Column(JSON, default=list)
    headquarters = Column(String(120), nullable=True)
    contact_phone = Column(String(40), nullable=True)
    is_verified_partner = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)


class DataSource(Base):
    __tablename__ = "data_sources"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), unique=True, nullable=False)
    source_type = Column(String(40), nullable=False)  # api, scraper, dynamic_web, whatsapp, email, ocr, pdf, excel, trader, admin, demo
    base_url = Column(String(255), nullable=True)
    reliability_score = Column(Float, default=0.8)  # 0.0 to 1.0
    is_authorised = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    last_success_at = Column(DateTime, nullable=True)
    config = Column(JSON, default=dict)


class DailyRate(Base):
    __tablename__ = "daily_rates"

    id = Column(Integer, primary_key=True, index=True)
    market_id = Column(Integer, ForeignKey("markets.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True, index=True)
    source_id = Column(Integer, ForeignKey("data_sources.id"), nullable=True)

    effective_date = Column(Date, nullable=False, index=True)
    rate_value = Column(Float, nullable=False)
    min_rate = Column(Float, nullable=True)
    max_rate = Column(Float, nullable=True)
    previous_rate = Column(Float, nullable=True)
    unit = Column(String(30), nullable=False)
    rate_type = Column(String(40), nullable=True)

    bird_weight_kg = Column(Float, nullable=True)
    min_order_qty = Column(Integer, nullable=True)
    delivery_charge = Column(Float, nullable=True)
    transaction_conditions = Column(String(255), nullable=True)

    verification_status = Column(String(30), default="pending", index=True)  # verified, reported, pending, outdated, conflicting, sample
    source_label = Column(String(120), default="demo")
    published_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    __table_args__ = (
        Index("ix_daily_rates_lookup", "market_id", "product_id", "effective_date"),
    )

    market = relationship("Market")
    product = relationship("Product")
    company = relationship("Company")
    source = relationship("DataSource")


class RateHistory(Base):
    __tablename__ = "rate_history"

    id = Column(Integer, primary_key=True, index=True)
    daily_rate_id = Column(Integer, ForeignKey("daily_rates.id"), nullable=True, index=True)
    market_id = Column(Integer, ForeignKey("markets.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)
    effective_date = Column(Date, nullable=False, index=True)
    rate_value = Column(Float, nullable=False)
    previous_rate = Column(Float, nullable=True)
    revision_number = Column(Integer, default=1)
    change_reason = Column(String(255), nullable=True)
    source_label = Column(String(120), nullable=True)
    verification_status = Column(String(30), default="sample")
    recorded_at = Column(DateTime, default=datetime.utcnow)


class ScraperLog(Base):
    __tablename__ = "scraper_logs"

    id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, ForeignKey("data_sources.id"), nullable=True)
    job_name = Column(String(120), nullable=False)
    status = Column(String(30), nullable=False)  # success, partial, failed, skipped
    records_fetched = Column(Integer, default=0)
    records_saved = Column(Integer, default=0)
    records_flagged = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    duration_ms = Column(Integer, default=0)
    started_at = Column(DateTime, default=datetime.utcnow)
    finished_at = Column(DateTime, nullable=True)


class RateSubmission(Base):
    __tablename__ = "rate_submissions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    market_slug = Column(String(80), nullable=False)
    product_slug = Column(String(80), nullable=False)
    company_slug = Column(String(80), nullable=True)
    effective_date = Column(Date, default=date.today)
    rate_value = Column(Float, nullable=False)
    unit = Column(String(30), nullable=False)
    rate_type = Column(String(40), nullable=True)
    source_channel = Column(String(40), default="app")  # app, whatsapp, email, ocr, pdf, excel, admin
    raw_message = Column(Text, nullable=True)
    notes = Column(String(255), nullable=True)
    status = Column(String(30), default="pending")  # pending, approved, rejected, conflicting
    reviewed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    market_id = Column(Integer, ForeignKey("markets.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    target_date = Column(Date, nullable=False, index=True)
    horizon_days = Column(Integer, nullable=False)  # 1, 3, 7
    predicted_rate = Column(Float, nullable=False)
    lower_bound = Column(Float, nullable=False)
    upper_bound = Column(Float, nullable=False)
    baseline_rate = Column(Float, nullable=True)
    model_name = Column(String(60), nullable=False)
    confidence_label = Column(String(30), default="estimate")
    mae_score = Column(Float, nullable=True)
    factors = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)


class Favourite(Base):
    __tablename__ = "favourites"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    device_id = Column(String(120), nullable=True, index=True)
    market_id = Column(Integer, ForeignKey("markets.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class PriceAlert(Base):
    __tablename__ = "price_alerts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    device_id = Column(String(120), nullable=True, index=True)
    market_id = Column(Integer, ForeignKey("markets.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    condition = Column(String(20), nullable=False)  # above, below, change_pct
    threshold_value = Column(Float, nullable=False)
    daily_summary_time = Column(String(10), nullable=True)  # e.g., "07:00"
    is_active = Column(Boolean, default=True)
    last_triggered_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    alert_id = Column(Integer, ForeignKey("price_alerts.id"), nullable=True)
    category = Column(String(40), default="rate_alert")  # rate_alert, daily_summary, forecast, farm, system
    title = Column(String(160), nullable=False)
    body = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    payload = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow)


class Farm(Base):
    __tablename__ = "farms"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    name = Column(String(150), nullable=False)
    location = Column(String(160), nullable=True)
    market_id = Column(Integer, ForeignKey("markets.id"), nullable=True)
    farm_type = Column(String(40), default="broiler")  # broiler, layer, breeder, country
    shed_count = Column(Integer, default=1)
    capacity_birds = Column(Integer, default=5000)
    created_at = Column(DateTime, default=datetime.utcnow)

    batches = relationship("Batch", back_populates="farm", cascade="all, delete-orphan")


class Batch(Base):
    __tablename__ = "batches"

    id = Column(Integer, primary_key=True, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id"), nullable=False, index=True)
    batch_number = Column(String(60), nullable=False)
    shed_name = Column(String(60), default="Shed 1")
    breed_or_company = Column(String(100), nullable=True)
    placement_date = Column(Date, default=date.today)
    chicks_placed = Column(Integer, nullable=False)
    chick_cost_per_bird = Column(Float, default=0.0)
    status = Column(String(20), default="active")  # active, closed
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    farm = relationship("Farm", back_populates="batches")


class MortalityRecord(Base):
    __tablename__ = "mortality_records"

    id = Column(Integer, primary_key=True, index=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=False, index=True)
    record_date = Column(Date, default=date.today)
    count = Column(Integer, nullable=False)
    avg_weight_kg = Column(Float, nullable=True)
    cause = Column(String(160), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class FeedRecord(Base):
    __tablename__ = "feed_records"

    id = Column(Integer, primary_key=True, index=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=False, index=True)
    record_date = Column(Date, default=date.today)
    feed_type = Column(String(40), nullable=False)  # pre_starter, starter, finisher, layer_mash, breeder_feed
    action = Column(String(20), default="consumed")  # purchased, consumed
    bags = Column(Float, default=0.0)
    quantity_kg = Column(Float, nullable=False)
    cost_total = Column(Float, default=0.0)
    supplier = Column(String(120), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id"), nullable=False, index=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=True, index=True)
    expense_date = Column(Date, default=date.today)
    category = Column(String(40), nullable=False)  # electricity, labour, feed, medicine, vaccine, litter, transport, other
    description = Column(String(255), nullable=False)
    quantity = Column(Float, nullable=True)
    amount = Column(Float, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


class Sale(Base):
    __tablename__ = "sales"

    id = Column(Integer, primary_key=True, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id"), nullable=False, index=True)
    batch_id = Column(Integer, ForeignKey("batches.id"), nullable=True, index=True)
    sale_date = Column(Date, default=date.today)
    product_name = Column(String(80), default="Broiler Live Birds")
    buyer_name = Column(String(120), nullable=False)
    buyer_phone = Column(String(30), nullable=True)
    bird_count = Column(Integer, default=0)
    total_weight_kg = Column(Float, default=0.0)
    rate_per_unit = Column(Float, nullable=False)
    unit = Column(String(20), default="INR/kg")
    deductions = Column(Float, default=0.0)
    total_amount = Column(Float, nullable=False)
    payment_status = Column(String(20), default="pending")  # pending, partial, paid
    created_at = Column(DateTime, default=datetime.utcnow)


class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String(40), unique=True, index=True, nullable=False)
    sale_id = Column(Integer, ForeignKey("sales.id"), nullable=False, index=True)
    farm_id = Column(Integer, ForeignKey("farms.id"), nullable=False)
    issued_date = Column(Date, default=date.today)
    subtotal = Column(Float, nullable=False)
    deductions = Column(Float, default=0.0)
    net_amount = Column(Float, nullable=False)
    paid_amount = Column(Float, default=0.0)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    actor_name = Column(String(100), default="system")
    action = Column(String(80), nullable=False)
    entity_type = Column(String(60), nullable=False)
    entity_id = Column(Integer, nullable=True)
    old_value = Column(JSON, nullable=True)
    new_value = Column(JSON, nullable=True)
    reason = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
