from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user, require_role, require_level
from ..database import get_db
from ..dates import as_date
from ..models import Calculation, Inventory, Product, User
from ..serializers import inventory_to_dict

router = APIRouter(prefix="/api/inventory", tags=["Inventory & Procurement"])


@router.get("")
def list_inventory(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return [inventory_to_dict(i) for i in db.query(Inventory).order_by(Inventory.expiry_date.asc()).all()]


@router.get("/alerts")
def inventory_alerts(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    today = date.today()
    soon = today + timedelta(days=90)
    items = db.query(Inventory).all()
    return {
        "expired": [inventory_to_dict(i) for i in items if i.expiry_date and i.expiry_date < today],
        "expiring_within_90_days": [
            inventory_to_dict(i) for i in items
            if i.expiry_date and today <= i.expiry_date <= soon
        ],
        "low_stock": [inventory_to_dict(i) for i in items if i.quantity_on_hand <= 10],
        "note": "Expired stock is excluded from usable inventory in all calculations.",
    }


@router.post("", status_code=201)
def add_inventory(payload: dict, db: Session = Depends(get_db), _: User = Depends(require_level(2))):
    product_id = payload.get("product_id")
    if not db.query(Product).filter(Product.id == product_id).first():
        raise HTTPException(status_code=404, detail="Product not found")
    item = Inventory(
        org_id=payload.get("org_id"), product_id=product_id,
        batch_number=payload.get("batch_number"), quantity_on_hand=float(payload.get("quantity_on_hand", 0)),
        unit=payload.get("unit", "preparations"), expiry_date=as_date(payload.get("expiry_date")),
        location=payload.get("location"), supplier_id=payload.get("supplier_id"),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return inventory_to_dict(item)


@router.patch("/{item_id}")
def update_inventory(item_id: int, payload: dict, db: Session = Depends(get_db), _: User = Depends(require_level(2))):
    item = db.query(Inventory).filter(Inventory.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    for key in ("quantity_on_hand", "expiry_date", "batch_number", "location", "unit"):
        if key in payload:
            setattr(item, key, as_date(payload[key]) if key == "expiry_date" else payload[key])
    db.commit()
    db.refresh(item)
    return inventory_to_dict(item)


@router.get("/procurement")
def procurement(calculation_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    """Compare required items with usable (non-expired) stock."""
    calculation = db.query(Calculation).filter(Calculation.id == calculation_id).first()
    if not calculation:
        raise HTTPException(status_code=404, detail="Calculation not found")
    today = date.today()
    lines = []
    for item in calculation.items:
        available = 0
        if item.product_id:
            available = sum(
                i.quantity_on_hand for i in db.query(Inventory).filter(Inventory.product_id == item.product_id).all()
                if not (i.expiry_date and i.expiry_date < today)
            )
        required = item.quantity_required or item.packs_required or 0
        to_buy = max(0, required - available)
        lines.append({
            "name": item.name, "catalogue_number": item.catalogue_number,
            "manufacturer": item.manufacturer, "required": required,
            "available_usable": available, "to_purchase": to_buy,
            "estimated_cost_usd": round(to_buy * (item.unit_cost_usd or 0), 2),
            "supplier": item.source,
        })
    return {
        "calculation_id": calculation_id,
        "lines": lines,
        "estimated_procurement_usd": round(sum(l["estimated_cost_usd"] for l in lines), 2),
        "exchange_rate": calculation.exchange_rate_value,
        "note": "Expired inventory is excluded. Supplier quotations must be confirmed before ordering.",
    }
