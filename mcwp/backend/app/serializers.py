from typing import Any

from .master_catalogue import CATEGORIES
from .models import (
    Calculation, Category, Inventory, Price, Product, ProductSpecification, Protocol,
)

_CATEGORY_CODES = {category["name"]: category["code"] for category in CATEGORIES}


def category_to_dict(category: Category) -> dict:
    return {
        "id": category.id,
        "code": category.code,
        "name": category.name,
        "parent_code": category.parent_code,
        "sort_order": category.sort_order,
    }


def specification_to_dict(spec: ProductSpecification) -> dict:
    return {
        "id": spec.id,
        "product_id": spec.product_id,
        "key": spec.key,
        "value": spec.value,
        "source_url": spec.source_url,
        "verification_status": spec.verification_status,
        "last_verified": str(spec.last_verified) if spec.last_verified else None,
        "supplier": spec.supplier,
    }


def build_specifications_from_product(p: Product) -> list[dict[str, Any]]:
    """Present every required specification field, including missing ones."""
    prices = list(p.prices)
    price_value = ", ".join(f"{pr.amount} {pr.currency_code}" for pr in prices) or "Not recorded"
    supplier_value = ", ".join(sorted({
        pr.supplier.name for pr in prices if pr.supplier and pr.supplier.name
    })) or "Not recorded"
    currency_value = ", ".join(sorted({pr.currency_code for pr in prices})) or "Not recorded"
    components = ", ".join(
        f"{component.name} ({component.quantity} {component.unit})" for component in p.components
    ) or "Not recorded"
    values = [
        ("Catalogue number", p.catalogue_number or "Not recorded — verify the official SKU"),
        ("Category", p.category),
        ("Subcategory", "Not separately recorded"),
        ("Nucleic acid type", p.nucleic_acid_type or "Not recorded"),
        ("Sample compatibility", ", ".join(p.sample_types or []) or "Not recorded"),
        ("Platform compatibility", ", ".join(p.instrument_compatibility or []) or "Not recorded"),
        ("Pack size", p.pack_size_label or f"{p.pack_quantity} {p.pack_unit}"),
        ("Components", components),
        ("Protocol", p.protocol_url or "Not recorded"),
        ("Datasheet", p.datasheet_url or "Not recorded"),
        ("Storage conditions", p.storage_condition or "Not recorded"),
        ("Shelf life", p.shelf_life or "Not recorded"),
        ("Supplier", supplier_value),
        ("Price", price_value),
        ("Currency", currency_value),
        ("Last verified", "Not recorded"),
        ("Availability", "Not recorded — confirm current availability"),
    ]
    return [
        {
            "key": key,
            "value": value,
            "source_url": p.datasheet_url,
            "verification_status": p.verification_status or "needs_verification",
            "last_verified": None,
            "supplier": None,
        }
        for key, value in values
    ]


def product_to_dict(p: Product, detailed: bool = False) -> dict:
    data = {
        "id": p.id,
        "name": p.name,
        "catalogue_number": p.catalogue_number,
        "manufacturer": p.manufacturer.name if p.manufacturer else None,
        "manufacturer_id": p.manufacturer_id,
        "category": p.category,
        "category_code": _CATEGORY_CODES.get(p.category),
        "product_type": p.product_type,
        "pack_size_label": p.pack_size_label,
        "pack_quantity": p.pack_quantity,
        "pack_unit": p.pack_unit,
        "sample_capacity": p.sample_capacity,
        "capacity_basis": p.capacity_basis,
        "nucleic_acid_type": p.nucleic_acid_type,
        "sample_types": p.sample_types or [],
        "extraction_method": p.extraction_method,
        "downstream_compatibility": p.downstream_compatibility or [],
        "instrument_compatibility": p.instrument_compatibility or [],
        "storage_condition": p.storage_condition,
        "shelf_life": p.shelf_life,
        "datasheet_url": p.datasheet_url,
        "protocol_url": p.protocol_url,
        "verification_status": p.verification_status,
        "specification_version": p.specification_version,
        "notes": p.notes,
        "is_active": p.is_active,
    }
    if detailed:
        data["components"] = [
            {
                "id": c.id, "name": c.name, "component_number": c.component_number,
                "quantity": c.quantity, "unit": c.unit, "storage_condition": c.storage_condition,
                "notes": c.notes,
            }
            for c in p.components
        ]
        data["prices"] = [price_to_dict(pr) for pr in p.prices]
        data["specifications"] = (
            [specification_to_dict(spec) for spec in p.specifications]
            if p.specifications else build_specifications_from_product(p)
        )
    return data


def price_to_dict(pr: Price) -> dict:
    return {
        "id": pr.id, "product_id": pr.product_id, "supplier": pr.supplier.name if pr.supplier else None,
        "currency_code": pr.currency_code, "amount": pr.amount,
        "price_source": pr.price_source, "quote_date": str(pr.quote_date) if pr.quote_date else None,
        "valid_until": str(pr.valid_until) if pr.valid_until else None, "note": pr.note,
    }


def protocol_to_dict(pr: Protocol, detailed: bool = False) -> dict:
    data = {
        "id": pr.id, "product_id": pr.product_id,
        "product_name": pr.product.name if pr.product else None,
        "manufacturer": (
            pr.product.manufacturer.name
            if pr.product and pr.product.manufacturer else None
        ),
        "manufacturer_id": pr.product.manufacturer_id if pr.product else None,
        "workflow_id": pr.workflow_id,
        "workflow_code": pr.workflow.code if pr.workflow else None,
        "name": pr.name, "version": pr.version, "source_url": pr.source_url,
        "verification_status": pr.verification_status,
        "reaction_volume_ul": pr.reaction_volume_ul,
        "mastermix_concentration_x": pr.mastermix_concentration_x,
        "notes": pr.notes,
    }
    if detailed:
        data["reagents"] = [
            {
                "id": r.id, "name": r.name, "role": r.role,
                "product_id": r.product_id,
                "volume_per_reaction_ul": r.volume_per_reaction_ul,
                "stock_concentration": r.stock_concentration,
                "final_concentration": r.final_concentration,
                "concentration_unit": r.concentration_unit,
                "is_variable_volume": r.is_variable_volume,
                "included_in_mastermix": r.included_in_mastermix,
                "notes": r.notes,
            }
            for r in pr.reagents
        ]
        data["steps"] = [
            {
                "id": s.id, "step_number": s.step_number, "name": s.name,
                "description": s.description, "temperature_c": s.temperature_c, "duration": s.duration,
                "notes": s.notes,
            }
            for s in pr.steps
        ]
    return data


def inventory_to_dict(i: Inventory) -> dict:
    return {
        "id": i.id, "product_id": i.product_id, "product_name": i.product.name if i.product else None,
        "catalogue_number": i.product.catalogue_number if i.product else None,
        "batch_number": i.batch_number, "quantity_on_hand": i.quantity_on_hand,
        "unit": i.unit, "expiry_date": str(i.expiry_date) if i.expiry_date else None,
        "location": i.location,
        "is_expired": bool(i.expiry_date and str(i.expiry_date) < str(__import__("datetime").date.today())),
        "supplier": i.supplier.name if i.supplier else None,
    }


def calculation_to_dict(c: Calculation, detailed: bool = False) -> dict:
    data = {
        "id": c.id, "name": c.name, "workflow_code": c.workflow_code,
        "project_id": c.project_id, "created_at": str(c.created_at),
        "totals_usd": c.totals_usd, "totals_tzs": c.totals_tzs,
        "cost_per_sample_usd": c.cost_per_sample_usd, "cost_per_sample_tzs": c.cost_per_sample_tzs,
        "exchange_rate": c.exchange_rate_value, "exchange_rate_date": str(c.exchange_rate_date) if c.exchange_rate_date else None,
        "protocol_versions": c.protocol_versions, "price_snapshot": c.price_snapshot,
    }
    if detailed:
        data["input"] = c.input_snapshot
        data["result"] = c.result_snapshot
        data["items"] = [
            {
                "name": i.name, "manufacturer": i.manufacturer, "catalogue_number": i.catalogue_number,
                "quantity_required": i.quantity_required, "unit": i.unit,
                "packs_required": i.packs_required, "pack_size": i.pack_size,
                "unit_cost_usd": i.unit_cost_usd, "line_cost_usd": i.line_cost_usd,
                "line_cost_tzs": i.line_cost_tzs, "source": i.source, "notes": i.notes,
            }
            for i in c.items
        ]
    return data
