from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user, require_role
from ..calculation import recommend_products
from ..database import get_db
from ..models import Manufacturer, Price, Product, Protocol, Supplier, User, Workflow
from ..schemas import RecommendationRequest
from ..serializers import price_to_dict, product_to_dict, protocol_to_dict

router = APIRouter(prefix="/api", tags=["Product & Protocol Database"])


@router.get("/manufacturers")
def list_manufacturers(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return [
        {"id": m.id, "name": m.name, "website": m.website, "country": m.country}
        for m in db.query(Manufacturer).order_by(Manufacturer.name).all()
    ]


@router.get("/suppliers")
def list_suppliers(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return [
        {"id": s.id, "name": s.name, "country": s.country, "contact_email": s.contact_email,
         "is_local": s.is_local, "note": s.note}
        for s in db.query(Supplier).order_by(Supplier.name).all()
    ]


@router.get("/workflows")
def list_workflows(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return [
        {"id": w.id, "code": w.code, "name": w.name, "category": w.category,
         "description": w.description, "requires_sequencing_engine": w.requires_sequencing_engine}
        for w in db.query(Workflow).order_by(Workflow.category, Workflow.name).all()
    ]


@router.get("/products")
def list_products(
    category: Optional[str] = None,
    manufacturer_id: Optional[int] = None,
    nucleic_acid_type: Optional[str] = None,
    sample_type: Optional[str] = None,
    extraction_method: Optional[str] = None,
    workflow_code: Optional[str] = None,
    q: Optional[str] = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Product).filter(Product.is_active.is_(True))
    if category:
        query = query.filter(Product.category.ilike(f"%{category}%"))
    if manufacturer_id:
        query = query.filter(Product.manufacturer_id == manufacturer_id)
    if nucleic_acid_type:
        query = query.filter(Product.nucleic_acid_type.in_([nucleic_acid_type.upper(), "BOTH", "DNA/RNA"]))
    if extraction_method:
        query = query.filter(Product.extraction_method == extraction_method.lower())
    if q:
        query = query.filter(Product.name.ilike(f"%{q}%") | Product.catalogue_number.ilike(f"%{q}%"))
    products = query.order_by(Product.category, Product.name).all()
    if sample_type:
        products = [p for p in products if not p.sample_types or sample_type.lower() in [str(s).lower() for s in p.sample_types]]
    if workflow_code:
        products = [p for p in products if any(
            pr.workflow and pr.workflow.code == workflow_code for pr in p.protocols
        )] if hasattr(Product, "protocols") else products
    return [product_to_dict(p) for p in products]


@router.get("/products/{product_id}")
def get_product(product_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product_to_dict(product, detailed=True)


@router.post("/products/recommend")
def recommend(payload: RecommendationRequest, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    workflow = db.query(Workflow).filter(Workflow.code == payload.workflow_code).first()
    products = db.query(Product).filter(Product.is_active.is_(True)).all()
    if workflow:
        matching = [p for p in products if any(pr.workflow_id == workflow.id for pr in p.protocols)]
        if matching:
            products = matching
    criteria = payload.model_dump()
    return {
        "criteria": criteria,
        "recommendations": recommend_products(products, criteria),
        "warning": "Recommendations use recorded manufacturer specification fields only. Verify the datasheet and current supplier quotation before ordering.",
    }


@router.get("/protocols")
def list_protocols(
    product_id: Optional[int] = None,
    workflow_code: Optional[str] = None,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Protocol)
    if product_id:
        query = query.filter(Protocol.product_id == product_id)
    if workflow_code:
        workflow = db.query(Workflow).filter(Workflow.code == workflow_code).first()
        query = query.filter(Protocol.workflow_id == workflow.id) if workflow else query.filter(Protocol.id == -1)
    return [protocol_to_dict(p, detailed=True) for p in query.order_by(Protocol.name).all()]


@router.get("/protocols/{protocol_id}")
def get_protocol(protocol_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    protocol = db.query(Protocol).filter(Protocol.id == protocol_id).first()
    if not protocol:
        raise HTTPException(status_code=404, detail="Protocol not found")
    return protocol_to_dict(protocol, detailed=True)


@router.post("/products", status_code=201)
def create_product(payload: dict, db: Session = Depends(get_db), _: User = Depends(require_role("admin"))):
    allowed = {
        "manufacturer_id", "name", "catalogue_number", "category", "product_type",
        "pack_size_label", "pack_quantity", "pack_unit", "sample_capacity", "capacity_basis",
        "nucleic_acid_type", "sample_types", "extraction_method", "downstream_compatibility",
        "instrument_compatibility", "storage_condition", "shelf_life", "datasheet_url",
        "protocol_url", "verification_status", "specification_version", "notes", "is_active",
    }
    product = Product(**{k: v for k, v in payload.items() if k in allowed})
    db.add(product)
    db.commit()
    db.refresh(product)
    return product_to_dict(product)


@router.patch("/products/{product_id}")
def update_product(product_id: int, payload: dict, db: Session = Depends(get_db), _: User = Depends(require_role("admin"))):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    for key, value in payload.items():
        if hasattr(product, key) and key not in ("id", "created_at"):
            setattr(product, key, value)
    db.commit()
    db.refresh(product)
    return product_to_dict(product, detailed=True)


@router.post("/prices", status_code=201)
def create_price(payload: dict, db: Session = Depends(get_db), _: User = Depends(require_role("admin"))):
    allowed = {"product_id", "supplier_id", "currency_code", "amount", "price_source",
               "quote_date", "valid_until", "note"}
    price = Price(**{k: v for k, v in payload.items() if k in allowed})
    if not db.query(Product).filter(Product.id == price.product_id).first():
        raise HTTPException(status_code=404, detail="Product not found")
    db.add(price)
    db.commit()
    db.refresh(price)
    return price_to_dict(price)


@router.get("/prices")
def list_prices(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return [price_to_dict(p) for p in db.query(Price).order_by(Price.created_at.desc()).all()]


@router.post("/protocols", status_code=201)
def create_protocol(payload: dict, db: Session = Depends(get_db), _: User = Depends(require_role("admin"))):
    allowed = {"product_id", "workflow_id", "name", "version", "source_url",
               "verification_status", "reaction_volume_ul", "mastermix_concentration_x", "notes"}
    protocol = Protocol(**{k: v for k, v in payload.items() if k in allowed})
    db.add(protocol)
    db.commit()
    db.refresh(protocol)
    return protocol_to_dict(protocol)
