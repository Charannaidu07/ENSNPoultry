from decimal import Decimal
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from ai.predict import forecast_series
from database import get_db
from models import Category, Company, DailyRate, DeviceToken, Market, Notification, PriceAlert, Product, State
from notifications.alert_engine import evaluate_price_alerts
from schemas import AlertCreate
from services.analytics import calculate_fcr_and_mortality, calculate_selling_net_return
from services.market_resolver import make_slug

router = APIRouter(prefix="/api", tags=["Markets & Consumer Services"])


class DeviceRegisterRequest(BaseModel):
    expo_push_token: str
    device_id: Optional[str] = None
    platform: str = "android"
    favourite_markets: List[str] = []


@router.get("/markets")
def list_markets(priority: Optional[int] = None, state: Optional[str] = None, search: Optional[str] = None, live_only: bool = False, db: Session = Depends(get_db)):
    q = db.query(Market).options(joinedload(Market.state), joinedload(Market.district))
    if priority:
        q = q.filter(Market.priority == priority)
    if state:
        q = q.join(State).filter((State.name.ilike(f"%{state}%")) | (State.code == state.upper()))
    if search:
        q = q.filter(Market.name.ilike(f"%{search}%"))
    rows = q.order_by(Market.priority, Market.name).all()
    agg = db.query(DailyRate.market_id, func.count(DailyRate.id), func.max(DailyRate.effective_date)).group_by(DailyRate.market_id).all()
    agg_map = {mid: (cnt, mx) for mid, cnt, mx in agg}
    markets = []
    for m in rows:
        cnt, mx = agg_map.get(m.id, (0, None))
        if live_only and cnt == 0:
            continue
        markets.append({
            "id": m.id,
            "slug": m.slug,
            "name": m.name,
            "state": m.state.name,
            "state_code": m.state.code,
            "district": m.district.name if m.district else None,
            "priority": m.priority,
            "has_live_rates": cnt > 0,
            "rate_count": cnt,
            "last_rate_date": mx.isoformat() if mx else None,
        })
    return {"count": len(markets), "markets": markets}


@router.get("/states")
def list_states(db: Session = Depends(get_db)):
    rows = db.query(State).order_by(State.priority, State.name).all()
    return {"count": len(rows), "states": [{"name": s.name, "code": s.code, "region_type": s.region_type, "priority": s.priority} for s in rows]}


@router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    rows = db.query(Category).options(joinedload(Category.products)).order_by(Category.display_order).all()
    return {
        "count": len(rows),
        "categories": [
            {
                "slug": c.slug,
                "name": c.name,
                "description": c.description,
                "default_unit": c.default_unit,
                "products": [{"slug": p.slug, "name": p.name, "rate_type": p.rate_type, "unit": p.unit} for p in c.products],
            }
            for c in rows
        ],
    }


@router.get("/companies")
def list_companies(db: Session = Depends(get_db)):
    rows = db.query(Company).order_by(Company.name).all()
    return {
        "count": len(rows),
        "companies": [
            {
                "slug": c.slug,
                "name": c.name,
                "company_type": c.company_type,
                "covered_categories": c.covered_categories,
                "headquarters": c.headquarters,
                "notes": c.notes,
            }
            for c in rows
        ],
    }


@router.get("/predictions")
def get_predictions(market: str = Query("chittoor"), product: str = Query("egg-necc"), db: Session = Depends(get_db)):
    m = db.query(Market).filter(Market.slug == make_slug(market)).first()
    p = db.query(Product).filter(Product.slug == product.lower()).first()
    if not m or not p:
        raise HTTPException(status_code=404, detail="Market or product not found")
    rows = db.query(DailyRate).filter(DailyRate.market_id == m.id, DailyRate.product_id == p.id).order_by(DailyRate.effective_date.asc()).all()
    by_date = {}
    for r in rows:
        dk = r.effective_date
        if dk not in by_date or (r.source_url and "e2necc" in r.source_url):
            by_date[dk] = float(r.rate_value)
    dates = sorted(by_date.keys())
    values = [by_date[d] for d in dates]
    if len(values) < 30:
        return {
            "available": False,
            "market": m.name,
            "product": p.name,
            "data_points": len(values),
            "message": "AI forecasts stay disabled until at least 30 real historical days are collected and validated.",
            "forecasts": [],
        }
    result = forecast_series(dates, values, horizons=[1, 3, 7])
    return {"available": True, "market": m.name, "product": p.name, "unit": p.unit, "data_points": len(values), "current_rate": values[-1], "current_date": dates[-1].isoformat(), **result}


@router.post("/devices/register")
def register_device(payload: DeviceRegisterRequest, db: Session = Depends(get_db)):
    tok = db.query(DeviceToken).filter(DeviceToken.expo_push_token == payload.expo_push_token).first()
    if tok:
        tok.favourite_markets = payload.favourite_markets
        tok.is_active = True
    else:
        db.add(DeviceToken(expo_push_token=payload.expo_push_token, device_id=payload.device_id, platform=payload.platform, favourite_markets=payload.favourite_markets, is_active=True))
    db.commit()
    return {"status": "registered"}


@router.get("/alerts")
def list_alerts(device_id: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(PriceAlert)
    if device_id:
        q = q.filter(PriceAlert.device_id == device_id)
    rows = q.order_by(PriceAlert.created_at.desc()).all()
    out = []
    for a in rows:
        m = db.query(Market).filter(Market.id == a.market_id).first()
        p = db.query(Product).filter(Product.id == a.product_id).first()
        out.append({"id": a.id, "market": m.name if m else "", "market_slug": m.slug if m else "", "product": p.name if p else "", "condition": a.condition, "threshold_value": float(a.threshold_value), "daily_summary_time": a.daily_summary_time, "is_active": a.is_active})
    return {"count": len(out), "alerts": out}


@router.post("/alerts")
def create_alert(payload: AlertCreate, db: Session = Depends(get_db)):
    m = db.query(Market).filter(Market.slug == make_slug(payload.market_slug)).first()
    p = db.query(Product).filter(Product.slug == payload.product_slug.lower()).first()
    if not m or not p:
        raise HTTPException(status_code=400, detail="Invalid market_slug or product_slug")
    alert = PriceAlert(market_id=m.id, product_id=p.id, condition=payload.condition, threshold_value=Decimal(str(payload.threshold_value)), daily_summary_time=payload.daily_summary_time, device_id=payload.device_id, is_active=True)
    db.add(alert)
    db.commit()
    db.refresh(alert)
    evaluate_price_alerts(db)
    return {"id": alert.id, "status": "created"}


@router.delete("/alerts/{alert_id}")
def delete_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(PriceAlert).filter(PriceAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    db.delete(alert)
    db.commit()
    return {"status": "deleted"}


@router.get("/notifications")
def list_notifications(limit: int = 50, db: Session = Depends(get_db)):
    rows = db.query(Notification).order_by(Notification.created_at.desc()).limit(limit).all()
    return {"count": len(rows), "notifications": [{"id": n.id, "category": n.category, "title": n.title, "body": n.body, "created_at": n.created_at.isoformat()} for n in rows]}


@router.get("/calculators/selling-assistant")
def selling_assistant_calc(total_weight_kg: float = Query(..., gt=0), rate_per_kg: float = Query(..., gt=0), transport_cost: float = Query(0.0, ge=0), commission_pct: float = Query(0.0, ge=0), shrinkage_pct: float = Query(0.0, ge=0), loading_cost: float = Query(0.0, ge=0)):
    return calculate_selling_net_return(total_weight_kg, rate_per_kg, transport_cost, commission_pct, shrinkage_pct, loading_cost)


@router.get("/calculators/fcr")
def fcr_calc(feed_consumed_kg: float = Query(..., ge=0), total_weight_gain_kg: float = Query(..., gt=0), chicks_placed: int = Query(..., gt=0), total_mortality: int = Query(..., ge=0), age_days: int = Query(38, gt=0)):
    return calculate_fcr_and_mortality(feed_consumed_kg, total_weight_gain_kg, chicks_placed, total_mortality, age_days)
