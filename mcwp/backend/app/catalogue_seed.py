"""Idempotent seeder for the proposed master catalogue.

The verified baseline in ``seed.py`` is never modified. These records are a
coverage inventory only: no catalogue number, pack size, price, protocol or
compatibility claim is invented. Every row is flagged
``verification_status='needs_verification'`` and carries an explicit
specification record saying what still has to be checked.
"""
from sqlalchemy.orm import Session

from .master_catalogue import (
    CATEGORIES,
    MANUFACTURERS,
    PRODUCTS,
    build_product_specifications,
)
from .models import AuditLog, Category, Manufacturer, Product, ProductSpecification

SEED_MARKER = "extended_catalogue_seeded_v1"


def seed_extended_catalogue(db: Session) -> int:
    """Add the proposed catalogue once. Returns the number of new products."""
    if db.query(AuditLog).filter(AuditLog.action == SEED_MARKER).first():
        return 0

    categories: dict[str, Category] = {
        c.code: c for c in db.query(Category).all()
    }
    for entry in CATEGORIES:
        category = categories.get(entry["code"])
        if category is None:
            category = Category(code=entry["code"])
            db.add(category)
            categories[entry["code"]] = category
        category.name = entry["name"]
        category.parent_code = entry["parent_code"]
        category.sort_order = entry["sort_order"]
        category.description = "Proposed master-catalogue workflow category; verify product coverage."
    db.flush()

    manufacturers: dict[str, Manufacturer] = {
        m.name: m for m in db.query(Manufacturer).all()
    }
    for name in MANUFACTURERS:
        if name not in manufacturers:
            manufacturer = Manufacturer(name=name)
            db.add(manufacturer)
            manufacturers[name] = manufacturer
    db.flush()

    existing_products = {
        (name, manufacturer_id)
        for name, manufacturer_id in db.query(Product.name, Product.manufacturer_id).all()
    }

    added = 0
    for item in PRODUCTS:
        manufacturer = manufacturers[item["manufacturer"]]
        key = (item["name"], manufacturer.id)
        if key in existing_products:
            continue
        product = Product(
            manufacturer_id=manufacturer.id,
            name=item["name"],
            catalogue_number=None,
            category=item["category"],
            product_type=item["product_type"],
            pack_size_label=item["pack_size_label"],
            pack_quantity=item["pack_quantity"],
            pack_unit=item["pack_unit"],
            sample_capacity=None,
            capacity_basis="not verified",
            nucleic_acid_type=item["nucleic_acid_type"],
            sample_types=item["sample_types"],
            extraction_method=None,
            downstream_compatibility=item["downstream_compatibility"],
            instrument_compatibility=item["instrument_compatibility"],
            storage_condition=None,
            shelf_life=None,
            datasheet_url=None,
            protocol_url=None,
            verification_status="needs_verification",
            specification_version=None,
            notes=item["notes"],
            is_active=True,
        )
        db.add(product)
        db.flush()
        for spec in build_product_specifications(item):
            db.add(ProductSpecification(product_id=product.id, **spec))
        existing_products.add(key)
        added += 1

    db.add(AuditLog(
        action=SEED_MARKER,
        entity_type="catalogue",
        details={
            "categories": len(CATEGORIES),
            "manufacturer_directory": len(MANUFACTURERS),
            "products_added": added,
            "price_policy": "No prices seeded. Obtain current supplier quotations before costing.",
            "verification_policy": "All master-catalogue products are needs_verification.",
        },
    ))
    db.commit()
    return added
