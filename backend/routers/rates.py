"""Pure read-only autonomous market intelligence rate endpoints.

NO manual submission, NO CSV upload, NO admin corrections.
"""
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from config import IST
from database import get_db
from models import Category, DailyRate, Market, Product, RateHistory
from services.analytics import compute_price_analytics
from services.market_resolver import make_slug
from validation.rate_validator import compute_effective_status

router = APIRouter(prefix="/api/rates", tags=["Live Rates"])


def _f(v) -> Optional[float]:
    return float(v) if v is not None else None


def _serialize_rate(r: DailyRate) -> dict:
    cur = Decimal(str(r.rate_value))
    prev = Decimal(str(r.previous_rate)) if r.previous_rate is not None else None
    if r.source_reported_change is not None:
        chg = float(r.source_reported_change)
    elif prev is not None:
        chg = float(cur - prev)
    else:
        chg = None
    chg_pct = round((chg / float(prev)) * 100.0, 2) if (chg is not None and prev and prev > 0) else None
    eff_status = compute_effective_status(r.confidence_status, r.effective_date, r.collected_at)
    today_ist = datetime.now(IST).date()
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
        "is_today": r.effective_date == today_ist,
        "rate_value": float(cur),
        "opening_rate": _f(r.opening_rate),
        "previous_rate": _f(prev),
        "change": round(chg, 2) if chg is not None else None,
        "change_pct": chg_pct,
        "currency": r.currency or "INR",
        "unit": r.unit,
        "confidence_status": eff_status,
        "confidence_score": _f(r.confidence_score),
        "flag_reason": r.flag_reason,
        "source": r.source_label,
        "source_url": r.source_url,
        "revision_number": r.revision_number,
        "published_at": r.published_at.isoformat() if r.published_at else None,
        "collected_at": r.collected_at.isoformat() if r.collected_at else None,
    }


def _base_q(db: Session):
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
def get_today_rates(market: Optional[str] = None, category: Optional[str] = None, db: Session = Depends(get_db)):
    today = datetime.now(IST).date()
    q = _base_q(db).filter(DailyRate.effective_date == today)
    if market:
        q = q.filter(Market.slug == make_slug(market))
    if category:
        q = q.filter(Category.slug == category.lower())
    rows = q.order_by(Category.display_order, Market.priority, Market.name).all()
    return {"date": today.isoformat(), "timezone": "Asia/Kolkata", "count": len(rows), "rates": [_serialize_rate(r) for r in rows]}


@router.get("/latest")
def get_latest_rates(market: Optional[str] = None, category: Optional[str] = None, product: Optional[str] = None, db: Session = Depends(get_db)):
    q = _base_q(db)
    if market:
        q = q.filter(Market.slug == make_slug(market))
    if category:
        q = q.filter(Category.slug == category.lower())
    if product:
        q = q.filter(Product.slug == product.lower())
    rows = q.order_by(DailyRate.effective_date.desc(), DailyRate.updated_at.desc()).limit(1500).all()
    seen = set()
    latest = []
    for r in rows:
        key = (r.market_id, r.product_id, r.source_id, r.rate_type)
        if key in seen:
            continue
        seen.add(key)
        latest.append(_serialize_rate(r))
    return {"count": len(latest), "rates": latest}


@router.get("/summary/{market_slug}")
def get_market_summary(market_slug: str, db: Session = Depends(get_db)):
    market = db.query(Market).filter(Market.slug == make_slug(market_slug)).first()
    if not market:
        raise HTTPException(status_code=404, detail="Market not found")

    def latest_for(pslug: str) -> Optional[dict]:
        rows = (
            _base_q(db)
            .filter(DailyRate.market_id == market.id, Product.slug == pslug)
            .order_by(DailyRate.effective_date.desc(), DailyRate.updated_at.desc())
            .limit(5)
            .all()
        )
        if not rows:
            return None
        newest_date = rows[0].effective_date
        same_day = [r for r in rows if r.effective_date == newest_date]
        same_day.sort(key=lambda r: (0 if r.confidence_status == "official" else (1 if r.confidence_status == "corroborated" else 2)))
        return _serialize_rate(same_day[0])

    return {
        "market": market.name,
        "market_slug": market.slug,
        "state": market.state.name,
        "date": datetime.now(IST).date().isoformat(),
        "broiler_live": latest_for("broiler-live"),
        "paper_rate": latest_for("broiler-paper"),
        "billing_rate": latest_for("broiler-billing"),
        "egg_necc": latest_for("egg-necc"),
        "spent_hens": latest_for("spent-hens"),
        "doc_broiler": latest_for("doc-broiler"),
    }


@router.get("/history")
def get_rate_history(
    market: str = Query("chittoor"),
    product: str = Query("egg-necc"),
    days: int = Query(50, ge=1, le=3650),
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
):
    m = db.query(Market).filter(Market.slug == make_slug(market)).first()
    if not m:
        raise HTTPException(status_code=404, detail="Market not found")
    p_slug = product.lower()
    p_slugs = ["broiler-live", "broiler-billing", "broiler-paper"] if p_slug == "broiler" else [p_slug]

    if start_date and end_date:
        s_date, e_date = start_date, end_date
    else:
        e_date = datetime.now(IST).date()
        s_date = e_date - timedelta(days=days - 1)

    rows = (
        db.query(DailyRate)
        .join(Product)
        .filter(DailyRate.market_id == m.id, Product.slug.in_(p_slugs), DailyRate.effective_date >= s_date, DailyRate.effective_date <= e_date)
        .order_by(DailyRate.effective_date.asc(), DailyRate.updated_at.asc())
        .all()
    )

    by_date = {}
    for r in rows:
        dk = r.effective_date.isoformat()
        val = float(r.rate_value)
        if dk not in by_date or (r.source_url and "e2necc" in r.source_url):
            by_date[dk] = {
                "date": dk,
                "value": val,
                "unit": r.unit,
                "confidence_status": r.confidence_status,
                "source": r.source_label,
                "source_url": r.source_url,
            }
    series = [by_date[k] for k in sorted(by_date.keys())]
    return {
        "market": m.name,
        "market_slug": m.slug,
        "product": product,
        "available": len(series) > 0,
        "data_points": len(series),
        "analytics": compute_price_analytics(series),
        "series": series,
    }


@router.get("/intraday")
def get_intraday_revisions(market: str = Query("chittoor"), target_date: Optional[date] = None, db: Session = Depends(get_db)):
    m = db.query(Market).filter(Market.slug == make_slug(market)).first()
    if not m:
        raise HTTPException(status_code=404, detail="Market not found")
    d = target_date or datetime.now(IST).date()
    rows = db.query(RateHistory).filter(RateHistory.market_id == m.id, RateHistory.effective_date == d).order_by(RateHistory.recorded_at.desc()).all()
    return {
        "market": m.name,
        "date": d.isoformat(),
        "count": len(rows),
        "revisions": [
            {
                "rate_value": float(r.rate_value),
                "previous_rate": _f(r.previous_rate),
                "unit": r.unit,
                "revision_number": r.revision_number,
                "source": r.source_label,
                "confidence_status": r.confidence_status,
                "recorded_at": r.recorded_at.isoformat(),
            }
            for r in rows
        ],
    }


@router.get("/compare")
def compare_markets(
    markets: str = Query("chittoor,anantapur,nellore,guntur,vijayawada,chennai,hyderabad,bengaluru"),
    product: str = Query("broiler-live"),
    db: Session = Depends(get_db),
):
    results = []
    for s in [make_slug(x) for x in markets.split(",") if x.strip()]:
        m = db.query(Market).filter(Market.slug == s).first()
        if not m:
            continue
        r = _base_q(db).filter(Market.id == m.id, Product.slug == product.lower()).order_by(DailyRate.effective_date.desc()).first()
        if r:
            results.append(_serialize_rate(r))
    results.sort(key=lambda x: x["rate_value"], reverse=True)
    return {"product": product, "count": len(results), "comparison": results}
