"""Price alert evaluation and notification generator."""
from datetime import datetime
from typing import List
from sqlalchemy.orm import Session

from models import DailyRate, Market, Notification, PriceAlert, Product


def evaluate_price_alerts(db: Session) -> List[Notification]:
    """Check active price alerts against latest daily rates and create Notification rows."""
    created: List[Notification] = []
    alerts = db.query(PriceAlert).filter(PriceAlert.is_active.is_(True)).all()
    for alert in alerts:
        latest = (
            db.query(DailyRate)
            .filter(
                DailyRate.market_id == alert.market_id,
                DailyRate.product_id == alert.product_id,
            )
            .order_by(DailyRate.effective_date.desc(), DailyRate.updated_at.desc())
            .first()
        )
        if not latest:
            continue

        triggered = False
        reason = ""
        if alert.condition == "above" and latest.rate_value >= alert.threshold_value:
            triggered = True
            reason = f"reached INR {latest.rate_value} (above INR {alert.threshold_value})"
        elif alert.condition == "below" and latest.rate_value <= alert.threshold_value:
            triggered = True
            reason = f"dropped to INR {latest.rate_value} (below INR {alert.threshold_value})"
        elif alert.condition == "change_pct" and latest.previous_rate and latest.previous_rate > 0:
            pct = abs(latest.rate_value - latest.previous_rate) / latest.previous_rate * 100.0
            if pct >= alert.threshold_value:
                triggered = True
                reason = f"moved {pct:.1f}% vs previous rate (INR {latest.previous_rate} -> INR {latest.rate_value})"

        if triggered:
            market = db.query(Market).filter(Market.id == alert.market_id).first()
            product = db.query(Product).filter(Product.id == alert.product_id).first()
            notif = Notification(
                user_id=alert.user_id,
                alert_id=alert.id,
                category="rate_alert",
                title=f"{market.name if market else 'Market'} — {product.name if product else 'Rate'} Alert",
                body=f"{product.name if product else 'Rate'} {reason} ({latest.verification_status}).",
                payload={
                    "market_id": alert.market_id,
                    "product_id": alert.product_id,
                    "rate_value": latest.rate_value,
                    "effective_date": latest.effective_date.isoformat(),
                },
            )
            alert.last_triggered_at = datetime.utcnow()
            db.add(notif)
            created.append(notif)

    if created:
        db.commit()
    return created
