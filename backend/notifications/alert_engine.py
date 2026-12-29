"""Alert evaluation, duplicate-proof notifications, and Expo Push delivery."""
from datetime import datetime
from decimal import Decimal
import logging
from typing import List, Optional
import httpx
from sqlalchemy.orm import Session

from config import settings
from models import DailyRate, DeviceToken, Market, Notification, PriceAlert, Product

logger = logging.getLogger("ensn.notifications")
EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"


def _send_expo_push(tokens: List[str], title: str, body: str, data: dict) -> None:
    if not tokens:
        return
    messages = [
        {"to": tok, "sound": "default", "title": title, "body": body, "data": data}
        for tok in tokens
        if tok.startswith("ExponentPushToken[") or tok.startswith("ExpoPushToken[")
    ]
    if not messages:
        return
    headers = {"Content-Type": "application/json", "Accept": "application/json"}
    if settings.EXPO_PUSH_ACCESS_TOKEN:
        headers["Authorization"] = f"Bearer {settings.EXPO_PUSH_ACCESS_TOKEN}"
    try:
        with httpx.Client(timeout=10.0) as client:
            client.post(EXPO_PUSH_URL, json=messages, headers=headers)
    except Exception as exc:
        logger.warning("Expo push delivery failed: %s", exc)


def create_notification_once(
    db: Session,
    category: str,
    title: str,
    body: str,
    dedupe_key: str,
    payload: Optional[dict] = None,
    user_id: Optional[int] = None,
    alert_id: Optional[int] = None,
    market_slug: Optional[str] = None,
) -> Optional[Notification]:
    """Guarantees duplicate notifications are never inserted for the same event."""
    if db.query(Notification).filter(Notification.dedupe_key == dedupe_key).first():
        return None
    notif = Notification(
        user_id=user_id,
        alert_id=alert_id,
        category=category,
        title=title,
        body=body,
        dedupe_key=dedupe_key,
        payload=payload or {},
    )
    db.add(notif)
    db.flush()

    # Best-effort Expo Push to subscribed devices
    try:
        q = db.query(DeviceToken).filter(DeviceToken.is_active.is_(True))
        tokens = [
            d.expo_push_token
            for d in q.all()
            if not market_slug or not d.favourite_markets or market_slug in d.favourite_markets
        ]
        if tokens:
            _send_expo_push(tokens, title, body, payload or {})
    except Exception:
        pass
    return notif


def evaluate_price_alerts(db: Session) -> List[Notification]:
    created: List[Notification] = []
    alerts = db.query(PriceAlert).filter(PriceAlert.is_active.is_(True)).all()
    for alert in alerts:
        latest = (
            db.query(DailyRate)
            .filter(DailyRate.market_id == alert.market_id, DailyRate.product_id == alert.product_id)
            .order_by(DailyRate.effective_date.desc(), DailyRate.updated_at.desc())
            .first()
        )
        if not latest:
            continue

        val = Decimal(str(latest.rate_value))
        thresh = Decimal(str(alert.threshold_value))
        triggered = False
        reason = ""

        if alert.condition == "above" and val >= thresh:
            triggered = True
            reason = f"reached ₹{val} {latest.unit} (above ₹{thresh})"
        elif alert.condition == "below" and val <= thresh:
            triggered = True
            reason = f"dropped to ₹{val} {latest.unit} (below ₹{thresh})"
        elif alert.condition == "change_pct" and latest.previous_rate and Decimal(str(latest.previous_rate)) > 0:
            prev = Decimal(str(latest.previous_rate))
            pct = abs(val - prev) / prev * Decimal("100")
            if pct >= thresh:
                triggered = True
                reason = f"moved {pct:.1f}% vs previous rate (₹{prev} → ₹{val})"
        elif alert.condition == "new_rate":
            triggered = True
            reason = f"published at ₹{val} {latest.unit} for {latest.effective_date.isoformat()}"

        if triggered:
            market = db.query(Market).filter(Market.id == alert.market_id).first()
            product = db.query(Product).filter(Product.id == alert.product_id).first()
            dkey = f"alert:{alert.id}:{latest.effective_date.isoformat()}:r{latest.revision_number}:{val}"
            notif = create_notification_once(
                db=db,
                category="rate_alert",
                title=f"{market.name if market else 'Market'} — {product.name if product else 'Rate'} Alert",
                body=f"{product.name if product else 'Rate'} {reason} · Source: {latest.source_label}",
                dedupe_key=dkey,
                user_id=alert.user_id,
                alert_id=alert.id,
                market_slug=market.slug if market else None,
                payload={
                    "market": market.slug if market else None,
                    "product": product.slug if product else None,
                    "rate_value": str(val),
                    "effective_date": latest.effective_date.isoformat(),
                },
            )
            if notif:
                alert.last_triggered_at = datetime.utcnow()
                created.append(notif)

    if created:
        db.commit()
    return created
