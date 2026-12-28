from datetime import date, datetime, timedelta
from typing import List, Optional
import csv
from io import StringIO

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import (
    Category,
    Company,
    DailyRate,
    Market,
    Product,
    RateHistory,
    RateSubmission,
)
from schemas import RateSubmissionCreate, WhatsAppParseRequest
from scrapers.whatsapp_parser import parse_whatsapp_rate_message
from services.analytics import compute_price_analytics
from validation.rate_validator import compute_effective_status, validate_rate_candidate

router = APIRouter(prefix="/api/rates", tags=["Rates"])


def _serialize_rate(r: DailyRate) -> dict:
    change = round(r.rate_value - r.previous_rate, 2) if r.previous_rate is not None else None
    change_pct = (
        round((change / r.previous_rate) * 100.0, 2)
        if (change is not None and r.previous_rate and r.previous_rate > 0)
        else None
    )
    eff_status = compute_effective_status(r.verification_status, r.effective_date, r.updated_at or datetime.utcnow())
    return {
        "id": r.id,
        "market": r.market.name,
        "market_slug": r.market.slug,
        "state": r.market.state.name,
        "district": r.market.district.name if r.market.district else None,
        "category": r.product.category.name,
        "category_slug": r.product.category.slug,
        "product": r.product.name,
        "product_slug": r.product.slug,
        "rate_type": r.rate_type or r.product.rate_type,
        "company": r.company.name if r.company else None,
        "effective_date": r.effective_date.isoformat(),
        "rate_value": r.rate_value,
        "min_rate": r.min_rate,
        "max_rate": r.max_rate,
        "previous_rate": r.previous_rate,
        "change": change,
        "change_pct": change_pct,
        "unit": r.unit,
        "bird_weight_kg": r.bird_weight_kg,
        "min_order_qty": r.min_order_qty,
        "delivery_charge": r.delivery_charge,
        "transaction_conditions": r.transaction_conditions,
        "verification_status": eff_status,
        "source": r.source_label,
        "published_at": r.published_at.isoformat() if r.published_at else None,
        "updated_at": r.updated_at.isoformat() if r.updated_at else None,
    }


def _base_rate_query(db: Session):
    return (
        db.query(DailyRate)
        .join(Market, DailyRate.market_id == Market.id)
        .join(Product, DailyRate.product_id == Product.id)
        .join(Category, Product.category_id == Category.id)
        .options(
            joinedload(DailyRate.market).joinedload(Market.state),
            joinedload(DailyRate.market).joinedload(Market.district),
            joinedload(DailyRate.product).joinedload(Product.category),
            joinedload(DailyRate.company),
        )
    )


@router.get("/today")
def get_today_rates(
    market: Optional[str] = None,
    category: Optional[str] = None,
    state: Optional[str] = None,
    db: Session = Depends(get_db),
):
    today = date.today()
    q = _base_rate_query(db).filter(DailyRate.effective_date == today)
    if market:
        q = q.filter(Market.slug == market.lower())
    if category:
        q = q.filter(Category.slug == category.lower())
    if state:
        q = q.filter(Market.state.has(name=state))
    rows = q.order_by(Category.display_order, Market.priority, Market.name).all()
    return {"date": today.isoformat(), "count": len(rows), "rates": [_serialize_rate(r) for r in rows]}


@router.get("/latest")
def get_latest_rates(
    market: Optional[str] = None,
    category: Optional[str] = None,
    product: Optional[str] = None,
    db: Session = Depends(get_db),
):
    q = _base_rate_query(db)
    if market:
        q = q.filter(Market.slug == market.lower())
    if category:
        q = q.filter(Category.slug == category.lower())
    if product:
        q = q.filter(Product.slug == product.lower())

    rows = q.order_by(DailyRate.effective_date.desc(), DailyRate.updated_at.desc()).limit(500).all()
    seen = set()
    latest = []
    for r in rows:
        key = (r.market_id, r.product_id, r.company_id)
        if key in seen:
            continue
        seen.add(key)
        latest.append(_serialize_rate(r))
    return {"count": len(latest), "rates": latest}


@router.get("/summary/{market_slug}")
def get_market_broiler_summary(market_slug: str, db: Session = Depends(get_db)):
    market = db.query(Market).filter(Market.slug == market_slug.lower()).first()
    if not market:
        raise HTTPException(status_code=404, detail="Market not found")

    paper = (
        db.query(DailyRate)
        .join(Product)
        .filter(DailyRate.market_id == market.id, Product.slug == "broiler-paper")
        .order_by(DailyRate.effective_date.desc())
        .first()
    )
    billing = (
        db.query(DailyRate)
        .join(Product)
        .filter(DailyRate.market_id == market.id, Product.slug == "broiler-billing")
        .order_by(DailyRate.effective_date.desc())
        .first()
    )
    if not paper and not billing:
        raise HTTPException(status_code=404, detail="No broiler rate records found for this market")

    ref = billing or paper
    p_val = paper.rate_value if paper else None
    b_val = billing.rate_value if billing else None
    diff = round(p_val - b_val, 2) if (p_val is not None and b_val is not None) else None
    change = round(ref.rate_value - ref.previous_rate, 2) if ref.previous_rate else None
    change_pct = round((change / ref.previous_rate) * 100.0, 2) if (change is not None and ref.previous_rate) else None

    return {
        "market": market.name,
        "market_slug": market.slug,
        "state": market.state.name,
        "product": "Broiler",
        "date": ref.effective_date.isoformat(),
        "paper_rate": p_val,
        "billing_rate": b_val,
        "paper_billing_diff": diff,
        "unit": "INR/kg",
        "previous_paper_rate": paper.previous_rate if paper else None,
        "previous_billing_rate": billing.previous_rate if billing else None,
        "change": change,
        "change_pct": change_pct,
        "verification_status": compute_effective_status(ref.verification_status, ref.effective_date, ref.updated_at or datetime.utcnow()),
        "source": ref.source_label,
    }


@router.get("/history")
def get_rate_history(
    market: str = Query("chittoor"),
    product: str = Query("broiler"),
    days: int = Query(50, ge=1, le=3650),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
):
    m = db.query(Market).filter(Market.slug == market.lower()).first()
    if not m:
        raise HTTPException(status_code=404, detail=f"Market '{market}' not found")

    if product.lower() == "broiler":
        p_slugs = ["broiler-billing", "broiler-paper"]
    else:
        p_slugs = [product.lower()]

    if start_date and end_date:
        s_date, e_date = start_date, end_date
    else:
        e_date = date.today()
        s_date = e_date - timedelta(days=days - 1)

    rows = (
        db.query(DailyRate)
        .join(Product)
        .filter(
            DailyRate.market_id == m.id,
            Product.slug.in_(p_slugs),
            DailyRate.effective_date >= s_date,
            DailyRate.effective_date <= e_date,
        )
        .order_by(DailyRate.effective_date.asc())
        .all()
    )

    by_date = {}
    for r in rows:
        dkey = r.effective_date.isoformat()
        if dkey not in by_date:
            by_date[dkey] = {
                "date": dkey,
                "paper_rate": None,
                "billing_rate": None,
                "value": r.rate_value,
                "unit": r.unit,
                "verification_status": r.verification_status,
                "source": r.source_label,
            }
        if r.product.slug == "broiler-paper":
            by_date[dkey]["paper_rate"] = r.rate_value
        elif r.product.slug == "broiler-billing":
            by_date[dkey]["billing_rate"] = r.rate_value
            by_date[dkey]["value"] = r.rate_value
        else:
            by_date[dkey]["value"] = r.rate_value

    series = [by_date[k] for k in sorted(by_date.keys())]
    analytics = compute_price_analytics(series)

    return {
        "market": m.name,
        "market_slug": m.slug,
        "state": m.state.name,
        "product": product,
        "start_date": s_date.isoformat(),
        "end_date": e_date.isoformat(),
        "analytics": analytics,
        "series": series,
    }


@router.get("/paper")
def get_paper_rates(market: Optional[str] = None, db: Session = Depends(get_db)):
    q = _base_rate_query(db).filter(Product.slug == "broiler-paper")
    if market:
        q = q.filter(Market.slug == market.lower())
    rows = q.order_by(DailyRate.effective_date.desc(), Market.name).limit(100).all()
    seen = set()
    out = []
    for r in rows:
        if r.market_id in seen:
            continue
        seen.add(r.market_id)
        out.append(_serialize_rate(r))
    return {"count": len(out), "rates": out}


@router.get("/billing")
def get_billing_rates(market: Optional[str] = None, db: Session = Depends(get_db)):
    q = _base_rate_query(db).filter(Product.slug == "broiler-billing")
    if market:
        q = q.filter(Market.slug == market.lower())
    rows = q.order_by(DailyRate.effective_date.desc(), Market.name).limit(100).all()
    seen = set()
    out = []
    for r in rows:
        if r.market_id in seen:
            continue
        seen.add(r.market_id)
        out.append(_serialize_rate(r))
    return {"count": len(out), "rates": out}


@router.get("/compare")
def compare_markets(
    markets: str = Query("chittoor,vellore,palamaner,tirupati,namakkal"),
    product: str = Query("broiler-billing"),
    db: Session = Depends(get_db),
):
    slugs = [s.strip().lower() for s in markets.split(",") if s.strip()]
    results = []
    for slug in slugs:
        m = db.query(Market).filter(Market.slug == slug).first()
        if not m:
            continue
        r = (
            _base_rate_query(db)
            .filter(Market.id == m.id, Product.slug == product.lower())
            .order_by(DailyRate.effective_date.desc())
            .first()
        )
        if r:
            results.append(_serialize_rate(r))
    results.sort(key=lambda x: x["rate_value"], reverse=True)
    return {"product": product, "count": len(results), "comparison": results}


def _category_endpoint(category_slug: str, market: Optional[str], db: Session):
    q = _base_rate_query(db).filter(Category.slug == category_slug)
    if market:
        q = q.filter(Market.slug == market.lower())
    rows = q.order_by(DailyRate.effective_date.desc(), Market.priority).limit(200).all()
    seen = set()
    out = []
    for r in rows:
        key = (r.market_id, r.product_id, r.company_id)
        if key in seen:
            continue
        seen.add(key)
        out.append(_serialize_rate(r))
    return {"category": category_slug, "count": len(out), "rates": out}


@router.get("/chicks")
def get_chick_rates(market: Optional[str] = None, db: Session = Depends(get_db)):
    return _category_endpoint("broiler-chicks", market, db)


@router.get("/eggs")
def get_egg_rates(market: Optional[str] = None, db: Session = Depends(get_db)):
    return _category_endpoint("eggs", market, db)


@router.get("/parents")
def get_parent_rates(market: Optional[str] = None, db: Session = Depends(get_db)):
    return _category_endpoint("parents", market, db)


@router.get("/feed")
def get_feed_rates(market: Optional[str] = None, db: Session = Depends(get_db)):
    return _category_endpoint("feed", market, db)


@router.post("/submit")
def submit_rate(payload: RateSubmissionCreate, db: Session = Depends(get_db)):
    m = db.query(Market).filter(Market.slug == payload.market_slug.lower()).first()
    p = db.query(Product).filter(Product.slug == payload.product_slug.lower()).first()
    if not m or not p:
        raise HTTPException(status_code=400, detail="Invalid market_slug or product_slug")

    eff_date = payload.effective_date or date.today()
    existing = (
        db.query(DailyRate)
        .filter(DailyRate.market_id == m.id, DailyRate.product_id == p.id, DailyRate.effective_date == eff_date)
        .order_by(DailyRate.updated_at.desc())
        .first()
    )
    status, reason = validate_rate_candidate(
        rate_value=payload.rate_value,
        unit=payload.unit or p.unit,
        effective_date=eff_date,
        existing_same_day_rate=existing.rate_value if (existing and existing.verification_status != "sample") else None,
        is_authorised_source=False,
        source_channel=payload.source_channel,
    )

    sub = RateSubmission(
        market_slug=m.slug,
        product_slug=p.slug,
        company_slug=payload.company_slug,
        effective_date=eff_date,
        rate_value=payload.rate_value,
        unit=payload.unit or p.unit,
        rate_type=payload.rate_type or p.rate_type,
        source_channel=payload.source_channel,
        raw_message=payload.raw_message,
        notes=reason or payload.notes,
        status=status if status == "conflicting" else "pending",
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return {
        "id": sub.id,
        "status": sub.status,
        "validation_status": status,
        "note": reason or "Submission received and queued for verification.",
    }


@router.post("/parse-whatsapp")
def parse_whatsapp_endpoint(payload: WhatsAppParseRequest, db: Session = Depends(get_db)):
    parsed = parse_whatsapp_rate_message(payload.message)
    saved_ids: List[int] = []
    if payload.save_submissions:
        for rec in parsed["records"]:
            sub = RateSubmission(
                market_slug=rec["market_slug"],
                product_slug=rec["product_slug"],
                effective_date=date.fromisoformat(rec["effective_date"]),
                rate_value=rec["rate_value"],
                unit=rec["unit"],
                rate_type=rec["rate_type"],
                source_channel="whatsapp",
                raw_message=rec["raw_line"],
                notes=f"Sender: {payload.sender}" if payload.sender else "WhatsApp parser",
                status="pending",
            )
            db.add(sub)
            db.flush()
            saved_ids.append(sub.id)
        db.commit()
    parsed["saved_submission_ids"] = saved_ids
    return parsed


@router.post("/import-csv")
async def import_csv_rates(file: UploadFile = File(...), db: Session = Depends(get_db)):
    content = (await file.read()).decode("utf-8", errors="ignore")
    reader = csv.DictReader(StringIO(content))
    imported = 0
    errors = []
    for idx, row in enumerate(reader, start=1):
        try:
            mslug = (row.get("market") or row.get("market_slug") or "").strip().lower()
            pslug = (row.get("product") or row.get("product_slug") or "").strip().lower()
            val = float(row.get("rate") or row.get("rate_value") or 0)
            unit = (row.get("unit") or "INR/kg").strip()
            d_str = (row.get("date") or date.today().isoformat()).strip()
            eff = date.fromisoformat(d_str)
            m = db.query(Market).filter(Market.slug == mslug).first()
            p = db.query(Product).filter(Product.slug == pslug).first()
            if not m or not p or val <= 0:
                errors.append(f"Row {idx}: invalid market/product/rate")
                continue
            dr = DailyRate(
                market_id=m.id,
                product_id=p.id,
                effective_date=eff,
                rate_value=val,
                unit=unit,
                rate_type=p.rate_type,
                verification_status="reported",
                source_label="csv_import",
                published_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
            )
            db.add(dr)
            db.add(RateHistory(
                market_id=m.id,
                product_id=p.id,
                effective_date=eff,
                rate_value=val,
                revision_number=1,
                change_reason="csv_import",
                source_label="csv_import",
                verification_status="reported",
            ))
            imported += 1
        except Exception as exc:
            errors.append(f"Row {idx}: {exc}")
    db.commit()
    return {"imported": imported, "errors": errors[:20]}
