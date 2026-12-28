from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from database import get_db
from models import (
    Batch,
    Expense,
    Farm,
    FeedRecord,
    Invoice,
    Market,
    MortalityRecord,
    Sale,
)
from schemas import (
    BatchCreate,
    ExpenseCreate,
    FarmCreate,
    FeedRecordCreate,
    MortalityCreate,
    SaleCreate,
)
from services.invoice_service import build_invoice_pdf

router = APIRouter(prefix="/api", tags=["Farm Management"])


@router.get("/farms")
def list_farms(db: Session = Depends(get_db)):
    farms = db.query(Farm).order_by(Farm.created_at.desc()).all()
    return {
        "count": len(farms),
        "farms": [
            {
                "id": f.id,
                "name": f.name,
                "location": f.location,
                "farm_type": f.farm_type,
                "shed_count": f.shed_count,
                "capacity_birds": f.capacity_birds,
                "batch_count": len(f.batches),
            }
            for f in farms
        ],
    }


@router.post("/farms")
def create_farm(payload: FarmCreate, db: Session = Depends(get_db)):
    market_id = None
    if payload.market_slug:
        m = db.query(Market).filter(Market.slug == payload.market_slug.lower()).first()
        market_id = m.id if m else None

    farm = Farm(
        name=payload.name,
        location=payload.location,
        market_id=market_id,
        farm_type=payload.farm_type,
        shed_count=payload.shed_count,
        capacity_birds=payload.capacity_birds,
    )
    db.add(farm)
    db.commit()
    db.refresh(farm)
    return {"id": farm.id, "name": farm.name, "status": "created"}


@router.get("/batches")
def list_batches(farm_id: Optional[int] = None, db: Session = Depends(get_db)):
    q = db.query(Batch)
    if farm_id:
        q = q.filter(Batch.farm_id == farm_id)
    batches = q.order_by(Batch.created_at.desc()).all()
    out = []
    for b in batches:
        mort = sum(m.count for m in db.query(MortalityRecord).filter(MortalityRecord.batch_id == b.id).all())
        feed_kg = sum(f.quantity_kg for f in db.query(FeedRecord).filter(FeedRecord.batch_id == b.id, FeedRecord.action == "consumed").all())
        sales_total = sum(s.total_amount for s in db.query(Sale).filter(Sale.batch_id == b.id).all())
        exp_total = sum(e.amount for e in db.query(Expense).filter(Expense.batch_id == b.id).all())
        chick_cost = b.chicks_placed * b.chick_cost_per_bird
        feed_cost = sum(f.cost_total for f in db.query(FeedRecord).filter(FeedRecord.batch_id == b.id, FeedRecord.action == "purchased").all())
        surviving = max(0, b.chicks_placed - mort)
        out.append({
            "id": b.id,
            "farm_id": b.farm_id,
            "batch_number": b.batch_number,
            "shed_name": b.shed_name,
            "breed_or_company": b.breed_or_company,
            "placement_date": b.placement_date.isoformat(),
            "chicks_placed": b.chicks_placed,
            "total_mortality": mort,
            "surviving_birds": surviving,
            "mortality_pct": round((mort / b.chicks_placed) * 100, 2) if b.chicks_placed else 0.0,
            "feed_consumed_kg": feed_kg,
            "sales_total": round(sales_total, 2),
            "expenses_total": round(exp_total + chick_cost + feed_cost, 2),
            "net_profit_loss": round(sales_total - (exp_total + chick_cost + feed_cost), 2),
            "status": b.status,
        })
    return {"count": len(out), "batches": out}


@router.post("/batches")
def create_batch(payload: BatchCreate, db: Session = Depends(get_db)):
    farm = db.query(Farm).filter(Farm.id == payload.farm_id).first()
    if not farm:
        raise HTTPException(status_code=404, detail="Farm not found")

    batch = Batch(
        farm_id=payload.farm_id,
        batch_number=payload.batch_number,
        shed_name=payload.shed_name,
        breed_or_company=payload.breed_or_company,
        placement_date=payload.placement_date or date.today(),
        chicks_placed=payload.chicks_placed,
        chick_cost_per_bird=payload.chick_cost_per_bird,
        notes=payload.notes,
    )
    db.add(batch)
    db.commit()
    db.refresh(batch)
    return {"id": batch.id, "batch_number": batch.batch_number, "status": "created"}


@router.post("/batches/{batch_id}/mortality")
def add_mortality(batch_id: int, payload: MortalityCreate, db: Session = Depends(get_db)):
    if not db.query(Batch).filter(Batch.id == batch_id).first():
        raise HTTPException(status_code=404, detail="Batch not found")
    rec = MortalityRecord(
        batch_id=batch_id,
        record_date=payload.record_date or date.today(),
        count=payload.count,
        avg_weight_kg=payload.avg_weight_kg,
        cause=payload.cause,
    )
    db.add(rec)
    db.commit()
    return {"id": rec.id, "status": "recorded"}


@router.post("/batches/{batch_id}/feed")
def add_feed_record(batch_id: int, payload: FeedRecordCreate, db: Session = Depends(get_db)):
    if not db.query(Batch).filter(Batch.id == batch_id).first():
        raise HTTPException(status_code=404, detail="Batch not found")
    rec = FeedRecord(
        batch_id=batch_id,
        record_date=payload.record_date or date.today(),
        feed_type=payload.feed_type,
        action=payload.action,
        bags=payload.bags,
        quantity_kg=payload.quantity_kg,
        cost_total=payload.cost_total,
        supplier=payload.supplier,
    )
    db.add(rec)
    db.commit()
    return {"id": rec.id, "status": "recorded"}


@router.post("/expenses")
def add_expense(payload: ExpenseCreate, db: Session = Depends(get_db)):
    if not db.query(Farm).filter(Farm.id == payload.farm_id).first():
        raise HTTPException(status_code=404, detail="Farm not found")
    exp = Expense(
        farm_id=payload.farm_id,
        batch_id=payload.batch_id,
        expense_date=payload.expense_date or date.today(),
        category=payload.category,
        description=payload.description,
        quantity=payload.quantity,
        amount=payload.amount,
    )
    db.add(exp)
    db.commit()
    return {"id": exp.id, "status": "recorded"}


@router.post("/sales")
def record_sale(payload: SaleCreate, db: Session = Depends(get_db)):
    farm = db.query(Farm).filter(Farm.id == payload.farm_id).first()
    if not farm:
        raise HTTPException(status_code=404, detail="Farm not found")

    qty = payload.total_weight_kg if payload.unit == "INR/kg" else (payload.bird_count or 1)
    subtotal = round(qty * payload.rate_per_unit, 2)
    net = round(max(0.0, subtotal - payload.deductions), 2)

    sale = Sale(
        farm_id=payload.farm_id,
        batch_id=payload.batch_id,
        sale_date=payload.sale_date or date.today(),
        product_name=payload.product_name,
        buyer_name=payload.buyer_name,
        buyer_phone=payload.buyer_phone,
        bird_count=payload.bird_count,
        total_weight_kg=payload.total_weight_kg,
        rate_per_unit=payload.rate_per_unit,
        unit=payload.unit,
        deductions=payload.deductions,
        total_amount=net,
        payment_status=payload.payment_status,
    )
    db.add(sale)
    db.flush()

    inv_num = f"ENSN-{date.today().strftime('%Y%m%d')}-{sale.id:04d}"
    inv = Invoice(
        invoice_number=inv_num,
        sale_id=sale.id,
        farm_id=farm.id,
        issued_date=sale.sale_date,
        subtotal=subtotal,
        deductions=payload.deductions,
        net_amount=net,
        paid_amount=net if payload.payment_status == "paid" else 0.0,
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)
    return {"sale_id": sale.id, "invoice_id": inv.id, "invoice_number": inv_num, "net_amount": net}


@router.get("/invoices/{invoice_id}")
def download_invoice(invoice_id: int, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    sale = db.query(Sale).filter(Sale.id == inv.sale_id).first()
    farm = db.query(Farm).filter(Farm.id == inv.farm_id).first()
    pdf_bytes = build_invoice_pdf({
        "invoice_number": inv.invoice_number,
        "issued_date": inv.issued_date,
        "farm_name": farm.name if farm else "ENSN Farm",
        "buyer_name": sale.buyer_name if sale else "-",
        "product_name": sale.product_name if sale else "Broiler Live Birds",
        "bird_count": sale.bird_count if sale else 0,
        "total_weight_kg": sale.total_weight_kg if sale else 0.0,
        "rate_per_unit": sale.rate_per_unit if sale else 0.0,
        "unit": sale.unit if sale else "INR/kg",
        "subtotal": inv.subtotal,
        "deductions": inv.deductions,
        "net_amount": inv.net_amount,
        "payment_status": sale.payment_status if sale else "pending",
    })
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{inv.invoice_number}.pdf"'},
    )
