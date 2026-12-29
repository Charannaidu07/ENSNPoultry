import csv
from datetime import date, datetime, timedelta
from decimal import Decimal
from io import StringIO
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session, joinedload

from config import IST
from database import get_db
from models import (
    Category,
    DailyRate,
    Market,
    Product,
    RateHistory,
    RateSubmission,
)
from schemas import RateSubmissionCreate, WhatsAppParseRequest
from scrapers.whatsapp_parser import parse_whatsapp_rate_message
from services.analytics import compute_price_analytics
from services.market_resolver import make_slug
from validation.rate_validator import compute_effective_status, validate_rate_candidate

router = APIRouter(prefix="/api/rates", tags=["Rates"])


def _to_float(v) -> Optional[float]:
    return float(v) if v is not None else None


def _serialize_rate(r: DailyRate) -> dict:
    cur = Decimal(str(r.rate_value))
    prev = Decimal(str(r.previous_rate)) if r.previous_rate is not None else None
    if r.source_reported_change is not None:
        change = float(r.source_reported_change)
    elif prev is not None:
        change = float(cur - prev)
    else:
        change = None
    change_pct = (
        round((change / float(prev)) * 100.0, 2)
        if (change is not None and prev is not None and prev > 0)
        else None
    )
    eff_status = compute_effective_status(r.verification_status, r.effective_date, r.collected_at)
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
        "opening_rate": _to_float(r.opening_rate),
        "min_rate": _to_float(r.min_rate),
        "max_rate": _to_float(r.max_rate),
        "previous_rate": _to_float(prev),
        "change": round(change, 2) if change is not None else None,
        "change_pct": change_pct,
        "currency": r.currency or "INR",
        "unit": r.unit,
        "verification_status": eff_status,
        "stored_status": r.verification_status,
        "flag_reason": r.flag_reason,
        "source": r.source_label,
        "source_url": r.source_url,
        "source_record_ref": r.source_record_ref,
        "revision_number": r.revision_number,
        "published_at": r.published_at.isoformat() if r.published_at else None,
        "collected_at": r.collected_at.isoformat() if r.collected_at else None,
        "updated_at": r.updated_at.isoformat() if r.updated_at else None,
        "raw_payload": r.raw_payload or {},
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
    today = datetime.now(IST).date()
    q = _base_rate_query(db).filter(DailyRate.effective_date == today)
    if market:
        q = q.filter(Market.slug == make_slug(market))
    if category:
        q = q.filter(Category.slug == category.lower())
    if state:
        q = q.filter(Market.state.has(name=state))
    rows = q.order_by(Category.display_order, Market.priority, Market.name).all()
    return {
        "date": today.isoformat(),
        "timezone": "Asia/Kolkata",
        "count": len(rows),
        "rates": [_serialize_rate(r) for r in rows],
    }


@router.get("/latest")
def get_latest_rates(
    market: Optional[str] = None,
    category: Optional[str] = None,
    product: Optional[str] = None,
    db: Session = Depends(get_db),
):
    q = _base_rate_query(db)
    if market:
        q = q.filter(Market.slug == make_slug(market))
    if category:
        q = q.filter(Category.slug == category.lower())
    if product:
        q = q.filter(Product.slug == product.lower())

    rows = q.order_by(DailyRate.effective_date.desc(), DailyRate.updated_at.desc()).limit(1000).all()
    seen = set()
    latest = []
    for r in rows:
        # Preserve different sources separately so conflicting quotes remain visible!
        key = (r.market_id, r.product_id, r.company_id, r.source_id, r.rate_type)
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
            _base_rate_query(db)
            .filter(DailyRate.market_id == market.id, Product.slug == pslug)
            .order_by(DailyRate.effective_date.desc(), DailyRate.updated_at.desc())
            .limit(5)
            .all()
        )
        if not rows:
            return None
        newest_date = rows[0].effective_date
        same_day = [r for r in rows if r.effective_date == newest_date]
        # Prefer verified official source (e.g. e2necc.com) when available on the same date
        same_day.sort(key=lambda r: (0 if r.verification_status == "verified" else 1, 0 if "e2necc" in (r.source_url or "") else 1))
        return _serialize_rate(same_day[0])

    paper = latest_for("broiler-paper")
    billing = latest_for("broiler-billing")
    live = latest_for("broiler-live")
    egg = latest_for("egg-necc")
    cull = latest_for("spent-hens")
    doc = latest_for("doc-broiler")

    # STRICT INTEGRITY: NEVER subtract an arbitrary amount to invent billing rate!
    diff = None
    if paper and billing and paper["effective_date"] == billing["effective_date"]:
        diff = round(paper["rate_value"] - billing["rate_value"], 2)

    return {
        "market": market.name,
        "market_slug": market.slug,
        "state": market.state.name,
        "timezone": "Asia/Kolkata",
        "date": datetime.now(IST).date().isoformat(),
        "broiler_live": live,
        "paper_rate": paper,
        "billing_rate": billing,
        "paper_billing_diff": diff,
        "egg_necc": egg,
        "spent_hens": cull,
        "doc_broiler": doc,
        "available_products": [k for k, v in {
            "broiler-live": live,
            "broiler-paper": paper,
            "broiler-billing": billing,
            "egg-necc": egg,
            "spent-hens": cull,
            "doc-broiler": doc,
        }.items() if v is not None],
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
        raise HTTPException(status_code=404, detail=f"Market '{market}' not found")

    p_slug = product.lower()
    if p_slug == "broiler":
        p_slugs = ["broiler-live", "broiler-billing", "broiler-paper"]
    else:
        p_slugs = [p_slug]

    if start_date and end_date:
        s_date, e_date = start_date, end_date
    else:
        e_date = datetime.now(IST).date()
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
        .order_by(DailyRate.effective_date.asc(), DailyRate.updated_at.asc())
        .all()
    )

    by_date = {}
    for r in rows:
        dkey = r.effective_date.isoformat()
        val = float(r.rate_value)
        if dkey not in by_date:
            by_date[dkey] = {
                "date": dkey,
                "value": val,
                "opening_rate": _to_float(r.opening_rate) or val,
                "paper_rate": None,
                "billing_rate": None,
                "live_rate": None,
                "unit": r.unit,
                "verification_status": r.verification_status,
                "source": r.source_label,
                "source_url": r.source_url,
                "revision_number": r.revision_number,
            }
        # Prefer official e2necc for egg-necc if multiple sources exist on same date
        if r.product.slug == "egg-necc" and "e2necc" in (r.source_url or ""):
            by_date[dkey]["value"] = val
            by_date[dkey]["source"] = r.source_label
            by_date[dkey]["source_url"] = r.source_url
            by_date[dkey]["verification_status"] = r.verification_status
        elif r.product.slug == "broiler-paper":
            by_date[dkey]["paper_rate"] = val
        elif r.product.slug == "broiler-billing":
            by_date[dkey]["billing_rate"] = val
            by_date[dkey]["value"] = val
        elif r.product.slug == "broiler-live":
            by_date[dkey]["live_rate"] = val
            if by_date[dkey]["billing_rate"] is None:
                by_date[dkey]["value"] = val
        else:
            by_date[dkey]["value"] = val

    series = [by_date[k] for k in sorted(by_date.keys())]
    analytics = compute_price_analytics(series)

    return {
        "market": m.name,
        "market_slug": m.slug,
        "state": m.state.name,
        "product": product,
        "start_date": s_date.isoformat(),
        "end_date": e_date.isoformat(),
        "available": len(series) > 0,
        "data_points": len(series),
        "analytics": analytics,
        "series": series,
    }


@router.get("/intraday")
def get_intraday_revisions(
    market: str = Query("chittoor"),
    product: Optional[str] = None,
    target_date: Optional[date] = None,
    db: Session = Depends(get_db),
):
    m = db.query(Market).filter(Market.slug == make_slug(market)).first()
    if not m:
        raise HTTPException(status_code=404, detail="Market not found")
    d = target_date or datetime.now(IST).date()
    q = db.query(RateHistory).filter(RateHistory.market_id == m.id, RateHistory.effective_date == d)
    if product:
        p = db.query(Product).filter(Product.slug == product.lower()).first()
        if p:
            q = q.filter(RateHistory.product_id == p.id)
    rows = q.order_by(RateHistory.recorded_at.desc()).all()
    return {
        "market": m.name,
        "date": d.isoformat(),
        "count": len(rows),
        "revisions": [
            {
                "id": r.id,
                "rate_value": float(r.rate_value),
                "previous_rate": _to_float(r.previous_rate),
                "unit": r.unit,
                "revision_number": r.revision_number,
                "change_reason": r.change_reason,
                "source": r.source_label,
                "source_url": r.source_url,
                "verification_status": r.verification_status,
                "recorded_at": r.recorded_at.isoformat(),
            }
            for r in rows
        ],
    }


def _latest_by_product(product_slug: str, market: Optional[str], db: Session):
    q = _base_rate_query(db).filter(Product.slug == product_slug)
    if market:
        q = q.filter(Market.slug == make_slug(market))
    rows = q.order_by(DailyRate.effective_date.desc(), DailyRate.updated_at.desc()).limit(300).all()
    seen = set()
    out = []
    for r in rows:
        key = (r.market_id, r.source_id)
        if key in seen:
            continue
        seen.add(key)
        out.append(_serialize_rate(r))
    return {"product": product_slug, "count": len(out), "rates": out}


@router.get("/paper")
def get_paper_rates(market: Optional[str] = None, db: Session = Depends(get_db)):
    return _latest_by_product("broiler-paper", market, db)


@router.get("/billing")
def get_billing_rates(market: Optional[str] = None, db: Session = Depends(get_db)):
    return _latest_by_product("broiler-billing", market, db)


@router.get("/live")
def get_live_broiler_rates(market: Optional[str] = None, db: Session = Depends(get_db)):
    return _latest_by_product("broiler-live", market, db)


@router.get("/cull")
def get_cull_rates(market: Optional[str] = None, db: Session = Depends(get_db)):
    return _latest_by_product("spent-hens", market, db)


@router.get("/compare")
def compare_markets(
    markets: str = Query("chittoor,anantapur,nellore,guntur,vijayawada,chennai,hyderabad,bengaluru"),
    product: str = Query("broiler-live"),
    db: Session = Depends(get_db),
):
    slugs = [make_slug(s) for s in markets.split(",") if s.strip()]
    results = []
    for slug in slugs:
        m = db.query(Market).filter(Market.slug == slug).first()
        if not m:
            continue
        r = (
            _base_rate_query(db)
            .filter(Market.id == m.id, Product.slug == product.lower())
            .order_by(DailyRate.effective_date.desc(), DailyRate.updated_at.desc())
            .first()
        )
        if r:
            results.append(_serialize_rate(r))
    results.sort(key=lambda x: x["rate_value"], reverse=True)
    return {"product": product, "count": len(results), "comparison": results}


def _category_endpoint(category_slug: str, market: Optional[str], db: Session):
    q = _base_rate_query(db).filter(Category.slug == category_slug)
    if market:
        q = q.filter(Market.slug == make_slug(market))
    rows = q.order_by(DailyRate.effective_date.desc(), Market.priority, DailyRate.updated_at.desc()).limit(300).all()
    seen = set()
    out = []
    for r in rows:
        key = (r.market_id, r.product_id, r.company_id, r.source_id)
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
    m = db.query(Market).filter(Market.slug == make_slug(payload.market_slug)).first()
    p = db.query(Product).filter(Product.slug == payload.product_slug.lower()).first()
    if not m or not p:
        raise HTTPException(status_code=400, detail="Invalid market_slug or product_slug")

    eff_date = payload.effective_date or datetime.now(IST).date()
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
        existing_same_day_rate=existing.rate_value if existing else None,
        is_authorised_source=False,
        source_channel=payload.source_channel,
    )

    sub = RateSubmission(
        market_slug=m.slug,
        product_slug=p.slug,
        company_slug=payload.company_slug,
        effective_date=eff_date,
        rate_value=Decimal(str(payload.rate_value)),
        unit=payload.unit or p.unit,
        rate_type=payload.rate_type or p.rate_type,
        source_channel=payload.source_channel,
        raw_message=payload.raw_message,
        notes=reason or payload.notes,
        status=status if status in ("conflicting", "flagged") else "pending",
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
                rate_value=Decimal(str(rec["rate_value"])),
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
            mslug = make_slug(row.get("market") or row.get("market_slug") or "")
            pslug = (row.get("product") or row.get("product_slug") or "").strip().lower()
            val = Decimal(str(row.get("rate") or row.get("rate_value") or "0"))
            unit = (row.get("unit") or "INR/kg").strip()
            d_str = (row.get("date") or datetime.now(IST).date().isoformat()).strip()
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
                opening_rate=val,
                unit=unit,
                rate_type=p.rate_type,
                verification_status="reported",
                source_label="csv_import",
                published_at=datetime.utcnow(),
                collected_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
            )
            db.add(dr)
            db.flush()
            db.add(RateHistory(
                daily_rate_id=dr.id,
                market_id=m.id,
                product_id=p.id,
                effective_date=eff,
                rate_value=val,
                unit=unit,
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
