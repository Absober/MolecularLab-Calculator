"""Export the seeded catalogue as a JSON snapshot for GitHub Pages.

Run from the repository root:

    & ".venv\\Scripts\\python.exe" mcwp/backend/scripts/export_static_catalogue.py

A throwaway in-memory database is seeded with the verified baseline plus the
proposed master catalogue so the static snapshot matches what the live API
returns after a fresh installation.
"""
import json
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
OUTPUT_FILE = BACKEND_DIR.parent / "frontend" / "src" / "data" / "masterCatalogue.json"


def main() -> None:
    os.environ["DATABASE_URL"] = "sqlite://"
    sys.path.insert(0, str(BACKEND_DIR))

    from app.catalogue_seed import seed_extended_catalogue
    from app.database import SessionLocal, init_db
    from app.models import Category, Manufacturer, Product, Protocol, Workflow
    from app.seed import ensure_manufacturer_protocols, seed_database
    from app.serializers import category_to_dict, product_to_dict, protocol_to_dict

    init_db()
    with SessionLocal() as db:
        seed_database(db)
        seed_extended_catalogue(db)
        ensure_manufacturer_protocols(db)
        snapshot = {
            "manufacturers": [
                {"id": m.id, "name": m.name, "website": m.website, "country": m.country}
                for m in db.query(Manufacturer).order_by(Manufacturer.name).all()
            ],
            "categories": [
                category_to_dict(c)
                for c in db.query(Category).order_by(Category.sort_order, Category.name).all()
            ],
            "products": [],
            "protocols": [
                protocol_to_dict(p, detailed=True)
                for p in db.query(Protocol).order_by(Protocol.name).all()
            ],
            "workflows": [
                {
                    "id": w.id, "code": w.code, "name": w.name, "category": w.category,
                    "description": w.description,
                    "requires_sequencing_engine": w.requires_sequencing_engine,
                }
                for w in db.query(Workflow).order_by(Workflow.category, Workflow.name).all()
            ],
            "generated_from": "seeded SQLite catalogue (baseline + proposed master catalogue)",
            "warning": (
                "The master catalogue is a proposed coverage list. Catalogue numbers, "
                "pack sizes, availability, protocols and prices must be verified before "
                "they are used for costing or ordering."
            ),
        }
        for product in db.query(Product).order_by(Product.category, Product.name).all():
            record = product_to_dict(product, detailed=True)
            record["catalogue_source"] = (
                "seeded_baseline" if not product.specifications else "proposed_master_catalogue"
            )
            snapshot["products"].append(record)

    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_FILE.write_text(
        json.dumps(snapshot, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print(
        f"Wrote {len(snapshot['products'])} products, "
        f"{len(snapshot['protocols'])} protocols and "
        f"{len(snapshot['workflows'])} workflows to {OUTPUT_FILE}"
    )


if __name__ == "__main__":
    main()
