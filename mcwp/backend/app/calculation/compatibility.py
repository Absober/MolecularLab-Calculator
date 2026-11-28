"""Compatibility checks and manufacturer-product recommendation engine.

Recommendations are based on recorded manufacturer specification fields, never
on product-name keyword matching.  Unverified products remain visible but are
explicitly flagged so the researcher must verify before ordering.
"""
from __future__ import annotations

from typing import Any, Dict, Iterable, List


def _as_list(value: Any) -> List[str]:
    if value is None:
        return []
    if isinstance(value, str):
        return [v.strip().lower() for v in value.split(",") if v.strip()]
    if isinstance(value, (list, tuple, set)):
        return [str(v).strip().lower() for v in value if str(v).strip()]
    return []


def normalize_product(product: Any) -> Dict[str, Any]:
    if isinstance(product, dict):
        data = dict(product)
    else:
        data = {
            "id": getattr(product, "id", None),
            "name": getattr(product, "name", ""),
            "catalogue_number": getattr(product, "catalogue_number", None),
            "category": getattr(product, "category", ""),
            "product_type": getattr(product, "product_type", None),
            "nucleic_acid_type": getattr(product, "nucleic_acid_type", None),
            "sample_types": getattr(product, "sample_types", None),
            "extraction_method": getattr(product, "extraction_method", None),
            "downstream_compatibility": getattr(product, "downstream_compatibility", None),
            "instrument_compatibility": getattr(product, "instrument_compatibility", None),
            "verification_status": getattr(product, "verification_status", None),
            "pack_quantity": getattr(product, "pack_quantity", None),
            "pack_unit": getattr(product, "pack_unit", None),
            "manufacturer": None,
        }
        manufacturer = getattr(product, "manufacturer", None)
        if manufacturer is not None:
            data["manufacturer"] = getattr(manufacturer, "name", None)
    data["_sample_types"] = _as_list(data.get("sample_types"))
    data["_downstream"] = _as_list(data.get("downstream_compatibility"))
    data["_instruments"] = _as_list(data.get("instrument_compatibility"))
    return data


def check_compatibility(product: Any, criteria: Dict[str, Any]) -> Dict[str, Any]:
    """Return compatibility decision with explicit reasons and warnings."""
    p = normalize_product(product)
    warnings: List[Dict[str, str]] = []
    reasons: List[str] = []
    incompatible_reasons: List[str] = []

    requested_na = (criteria.get("nucleic_acid_type") or "").upper()
    product_na = (p.get("nucleic_acid_type") or "").upper()
    if requested_na and product_na and product_na not in ("BOTH", "DNA/RNA"):
        if requested_na != product_na:
            incompatible_reasons.append(f"Nucleic acid type: kit supports {product_na}, request is {requested_na}")
        else:
            reasons.append(f"Nucleic acid type matches ({requested_na})")

    requested_sample = (criteria.get("sample_type") or "").lower()
    if requested_sample:
        supported = p["_sample_types"]
        if supported and "all" not in supported and requested_sample not in supported:
            incompatible_reasons.append(
                f"Sample type '{requested_sample}' is not listed in manufacturer compatibility: {', '.join(supported)}"
            )
        elif supported:
            reasons.append(f"Sample type supported ({requested_sample})")
        else:
            warnings.append({
                "severity": "warning", "field": "sample_types",
                "message": "No sample-type specification recorded for this product; compatibility must be verified.",
            })

    requested_method = (criteria.get("extraction_method") or "").lower()
    if requested_method and p.get("extraction_method"):
        if requested_method != str(p["extraction_method"]).lower():
            incompatible_reasons.append(
                f"Extraction method mismatch: kit uses {p['extraction_method']}, request is {requested_method}"
            )
        else:
            reasons.append(f"Extraction method matches ({requested_method})")
    elif requested_method and not p.get("extraction_method"):
        warnings.append({
            "severity": "warning", "field": "extraction_method",
            "message": "Kit extraction method is not recorded; cannot confirm method compatibility.",
        })

    requested_downstream = _as_list(criteria.get("downstream"))
    if requested_downstream:
        supported = p["_downstream"]
        unmatched = [d for d in requested_downstream if d not in supported and "all" not in supported]
        if supported and unmatched:
            incompatible_reasons.append(f"Downstream application not supported: {', '.join(unmatched)}")
        elif supported:
            reasons.append("Downstream application supported")

    requested_platform = (criteria.get("platform") or "").lower()
    if requested_platform:
        instruments = p["_instruments"]
        if instruments and "all" not in instruments:
            matched = any(requested_platform in i or i in requested_platform for i in instruments)
            if not matched:
                incompatible_reasons.append(f"Instrument/platform compatibility not recorded for {requested_platform}")
            else:
                reasons.append(f"Platform compatible ({requested_platform})")
        else:
            warnings.append({
                "severity": "warning", "field": "instrument_compatibility",
                "message": "Instrument compatibility is not recorded for this product.",
            })

    if p.get("verification_status") != "verified":
        warnings.append({
            "severity": "warning", "field": "verification_status",
            "message": "Manufacturer specification has NOT been verified. Do not order until the datasheet/protocol is checked.",
        })

    score = 3 * len(reasons) - 2 * len(incompatible_reasons)
    if p.get("verification_status") == "verified":
        score += 1

    return {
        "product_id": p.get("id"),
        "name": p.get("name"),
        "catalogue_number": p.get("catalogue_number"),
        "manufacturer": p.get("manufacturer"),
        "compatible": len(incompatible_reasons) == 0,
        "score": score,
        "reasons": reasons,
        "incompatible_reasons": incompatible_reasons,
        "warnings": warnings,
        "verification_status": p.get("verification_status"),
    }


def recommend_products(products: Iterable[Any], criteria: Dict[str, Any], limit: int = 10) -> List[Dict[str, Any]]:
    """Score and rank products. Incompatible products are removed entirely."""
    results = [check_compatibility(product, criteria) for product in products]
    compatible = [r for r in results if r["compatible"]]
    compatible.sort(key=lambda r: (-r["score"], str(r["name"])))
    return compatible[:limit]
