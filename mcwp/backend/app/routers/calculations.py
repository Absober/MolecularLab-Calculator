from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..calculation import (
    CalculationError, calculate_agarose_gel, calculate_costs, calculate_custom_mix,
    calculate_kit_packs, calculate_master_mix, calculate_reactions, calculate_sequencing,
)
from ..database import get_db
from ..dates import as_date
from ..models import Calculation, CalculationItem, ExchangeRate, Inventory, Price, Product, Protocol, User
from ..schemas import (
    CostRequest, CustomMixRequest, ExtractionRequest, MasterMixRequest,
    ReactionRequest, SaveCalculationRequest, SequencingRequest,
)
from ..serializers import calculation_to_dict

router = APIRouter(prefix="/api/calculations", tags=["Calculation Engine"])
costs_router = APIRouter(prefix="/api/costs", tags=["Cost Estimation"])


def _protocol_notice(protocol: Optional[Protocol]) -> list:
    if protocol is None:
        return [{
            "severity": "warning",
            "field": "protocol_id",
            "message": "No manufacturer protocol selected. User-supplied values are used and MUST be verified against the product datasheet; no generic protocol was substituted.",
        }]
    if protocol.verification_status != "verified":
        return [{
            "severity": "warning",
            "field": "protocol_id",
            "message": f"Protocol '{protocol.name}' is not verified. Missing specifications must be entered manually.",
        }]
    return []


def _reagent_dicts(protocol: Protocol, include_variable: bool = False) -> list:
    return [
        {
            "name": r.name, "role": r.role,
            "volume_per_reaction_ul": r.volume_per_reaction_ul,
            "stock_concentration": r.stock_concentration,
            "final_concentration": r.final_concentration,
            "concentration_unit": r.concentration_unit,
            "is_variable_volume": r.is_variable_volume,
            "product_id": r.product_id,
        }
        for r in protocol.reagents if include_variable or not r.is_variable_volume
    ]


@router.post("/samples")
def samples(payload: ReactionRequest, _: User = Depends(get_current_user)):
    return calculate_reactions(payload.samples, payload.replicates, payload.controls, payload.wastage_pct)


@router.post("/pcr")
def pcr(payload: MasterMixRequest, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    protocol = db.query(Protocol).filter(Protocol.id == payload.protocol_id).first() if payload.protocol_id else None
    notices = _protocol_notice(protocol)
    reaction_volume = payload.reaction_volume_ul
    concentration_x = payload.mastermix_concentration_x
    forward_ul = payload.forward_primer_ul
    reverse_ul = payload.reverse_primer_ul
    template_ul = payload.template_ul

    if protocol:
        reaction_volume = protocol.reaction_volume_ul or reaction_volume
        concentration_x = protocol.mastermix_concentration_x or concentration_x
        primers = [r for r in protocol.reagents if r.role == "primer"]
        if len(primers) >= 1:
            forward_ul = primers[0].volume_per_reaction_ul if primers[0].volume_per_reaction_ul is not None else forward_ul
        if len(primers) >= 2:
            reverse_ul = primers[1].volume_per_reaction_ul if primers[1].volume_per_reaction_ul is not None else reverse_ul
        template = next((r for r in protocol.reagents if r.role == "template"), None)
        if template and not template.is_variable_volume and template.volume_per_reaction_ul is not None:
            template_ul = template.volume_per_reaction_ul

    reactions = calculate_reactions(payload.samples, payload.replicates, payload.controls, payload.wastage_pct)
    try:
        result = calculate_master_mix(
            reactions["total_reactions"], reaction_volume, concentration_x,
            forward_ul, reverse_ul, template_ul, payload.pipetting_wastage_pct,
        )
    except CalculationError as exc:
        raise HTTPException(status_code=422, detail={"message": exc.message, "field": exc.field})

    result["protocol"] = (
        {"id": protocol.id, "name": protocol.name, "version": protocol.version,
         "verification_status": protocol.verification_status, "source_url": protocol.source_url}
        if protocol else None
    )
    result["warnings"] = notices + result["validation_issues"]
    return result


@router.post("/mastermix")
def mastermix(payload: CustomMixRequest, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    protocol = db.query(Protocol).filter(Protocol.id == payload.protocol_id).first() if payload.protocol_id else None
    notices = _protocol_notice(protocol)
    reagents = [r.model_dump() for r in payload.reagents]
    if protocol:
        reagents = _reagent_dicts(protocol, include_variable=False)
        notices.append({
            "severity": "info", "field": "reagents",
            "message": "Reagent volumes loaded from the selected manufacturer protocol. Variable-volume components (template, primers) are excluded from the master mix and must be added per reaction.",
        })
    elif not reagents:
        raise HTTPException(status_code=422, detail="Select a manufacturer protocol or supply reagent specifications.")

    reactions = calculate_reactions(payload.samples, payload.replicates, payload.controls, payload.wastage_pct)
    result = calculate_custom_mix(
        reactions["total_reactions"], payload.reaction_volume_ul, reagents, payload.pipetting_wastage_pct
    )
    result["protocol"] = (
        {"id": protocol.id, "name": protocol.name, "version": protocol.version,
         "verification_status": protocol.verification_status} if protocol else None
    )
    result["warnings"] = notices + result["validation_issues"]
    return result


@router.post("/extraction")
def extraction(payload: ExtractionRequest, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    product = db.query(Product).filter(Product.id == payload.product_id).first() if payload.product_id else None
    warnings = []
    if not product:
        raise HTTPException(
            status_code=422,
            detail="Select a manufacturer-specific extraction kit. No generic extraction protocol is substituted.",
        )
    if product.verification_status != "verified":
        warnings.append({
            "severity": "warning", "field": "product",
            "message": "Product specification is not verified. Confirm with the manufacturer datasheet.",
        })

    protocol = next(
        (p for p in product.protocols if p.verification_status == "verified"),
        product.protocols[0] if product.protocols else None,
    )
    warnings.extend(_protocol_notice(protocol))
    if product.nucleic_acid_type and payload.nucleic_acid_type.upper() != product.nucleic_acid_type.upper():
        raise HTTPException(
            status_code=422,
            detail=f"Incompatible nucleic acid type: {product.name} supports {product.nucleic_acid_type}, request is {payload.nucleic_acid_type}.",
        )
    if payload.sample_type.lower() not in [str(s).lower() for s in (product.sample_types or [])]:
        warnings.append({
            "severity": "error", "field": "sample_type",
            "message": f"Sample type '{payload.sample_type}' is not in the recorded compatibility list for {product.name}: {product.sample_types}",
        })

    reactions = calculate_reactions(payload.samples, payload.replicates, payload.controls, payload.wastage_pct)
    packs = calculate_kit_packs(reactions["total_reactions"], product.pack_quantity)

    reagent_requirements = []
    if protocol:
        for r in protocol.reagents:
            if r.volume_per_reaction_ul is None:
                warnings.append({
                    "severity": "warning", "field": "reagents",
                    "message": f"No per-prep volume recorded for {r.name}; obtain from the manufacturer protocol.",
                })
                continue
            reagent_requirements.append({
                "name": r.name,
                "volume_per_preparation_ul": r.volume_per_reaction_ul,
                "total_volume_ul": round(r.volume_per_reaction_ul * reactions["total_reactions"], 2),
            })

    usable_stock = sum(
        i.quantity_on_hand for i in db.query(Inventory).filter(Inventory.product_id == product.id).all()
        if not (i.expiry_date and i.expiry_date < date.today())
    )
    kits_to_buy = max(0, packs["packs_required"] - int(usable_stock // max(product.pack_quantity, 1)))

    return {
        "product": {"id": product.id, "name": product.name, "catalogue_number": product.catalogue_number,
                    "manufacturer": product.manufacturer.name if product.manufacturer else None,
                    "pack_quantity": product.pack_quantity, "pack_unit": product.pack_unit,
                    "capacity_basis": product.capacity_basis},
        "selected_protocol": {"id": protocol.id, "name": protocol.name, "version": protocol.version,
                              "verification_status": protocol.verification_status} if protocol else None,
        "reactions": reactions,
        "kit_requirement": packs,
        "reagent_requirements": reagent_requirements,
        "inventory": {"usable_stock_packs": int(usable_stock // max(product.pack_quantity, 1)),
                      "usable_stock_units": usable_stock, "kits_to_purchase": kits_to_buy,
                      "expired_stock_excluded": True},
        "warnings": warnings,
    }


@router.post("/gel")
def gel(payload: dict, _: User = Depends(get_current_user)):
    try:
        return calculate_agarose_gel(
            gel_volume_ml=float(payload.get("gel_volume_ml", 50)),
            agarose_concentration_pct=float(payload.get("agarose_concentration_pct", 1.5)),
            number_of_gels=int(payload.get("number_of_gels", 1)),
            samples_per_gel=int(payload.get("samples_per_gel", 0)),
            ladder_volume_per_lane_ul=float(payload.get("ladder_volume_per_lane_ul", 5)),
            loading_dye_per_sample_ul=float(payload.get("loading_dye_per_sample_ul", 1)),
            buffer_volume_ml=float(payload.get("buffer_volume_ml", 1000)),
        )
    except CalculationError as exc:
        raise HTTPException(status_code=422, detail={"message": exc.message, "field": exc.field})


@router.post("/sequencing")
def sequencing(payload: SequencingRequest, _: User = Depends(get_current_user)):
    return calculate_sequencing(**payload.model_dump())


@router.post("/costs/estimate")
def estimate_costs(payload: CostRequest, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    items = [item.model_dump() for item in payload.items]
    warnings = []
    for item in items:
        if (item.get("unit_cost") or 0) <= 0 and item.get("product_id"):
            price = db.query(Price).filter(Price.product_id == item["product_id"]).order_by(Price.created_at.desc()).first()
            if price:
                item["unit_cost"] = price.amount
                item["currency"] = price.currency_code
                item["source"] = f"{price.price_source} (loaded automatically)"
                warnings.append({
                    "severity": "info", "field": "price",
                    "message": f"Latest recorded price used for {item['name']}: {price.price_source}. Verify current quotation.",
                })
            else:
                warnings.append({
                    "severity": "warning", "field": "price",
                    "message": f"No price recorded for {item['name']}; cost is zero until a supplier quotation is entered.",
                })
    try:
        result = calculate_costs(
            items, payload.samples, payload.exchange_rate,
            str(payload.rate_date) if payload.rate_date else None,
            payload.shipping_usd, payload.shipping_currency, payload.other_usd,
        )
    except CalculationError as exc:
        raise HTTPException(status_code=422, detail={"message": exc.message, "field": exc.field})
    result["warnings"] = warnings
    return result


# Spec endpoint: /api/costs/estimate (in addition to /api/calculations/costs/estimate)
costs_router.add_api_route("/estimate", estimate_costs, methods=["POST"])


@router.post("/save", status_code=201)
def save_calculation(payload: SaveCalculationRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    result = payload.result or {}
    totals = result.get("totals") or result.get("costs") or {}
    calculation = Calculation(
        project_id=payload.project_id, owner_id=user.id, name=payload.name,
        workflow_code=payload.workflow_code, input_snapshot=payload.input_data,
        result_snapshot=payload.result, protocol_versions=payload.protocol_versions,
        price_snapshot=payload.price_snapshot, exchange_rate_id=payload.exchange_rate_id,
        exchange_rate_value=totals.get("exchange_rate"),
        exchange_rate_date=as_date(totals.get("exchange_rate_date") or payload.result.get("rate_date")),
        totals_usd=totals.get("total_usd", 0), totals_tzs=totals.get("total_tzs", 0),
        cost_per_sample_usd=totals.get("cost_per_sample_usd", 0),
        cost_per_sample_tzs=totals.get("cost_per_sample_tzs", 0),
    )
    db.add(calculation)
    db.flush()
    for item in totals.get("line_items", []):
        db.add(CalculationItem(calculation_id=calculation.id, **{
            k: item.get(k) for k in [
                "product_id", "name", "manufacturer", "catalogue_number", "quantity_required",
                "unit", "packs_required", "pack_size", "unit_cost_usd", "line_cost_usd",
                "line_cost_tzs", "source", "notes",
            ] if k in item
        }))
    db.commit()
    db.refresh(calculation)
    return calculation_to_dict(calculation, detailed=True)


@router.get("")
def list_calculations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    query = db.query(Calculation)
    if user.role != "admin":
        query = query.filter(Calculation.owner_id == user.id)
    return [calculation_to_dict(c) for c in query.order_by(Calculation.created_at.desc()).all()]


@router.get("/{calculation_id}")
def get_calculation(calculation_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    calculation = db.query(Calculation).filter(Calculation.id == calculation_id).first()
    if not calculation:
        raise HTTPException(status_code=404, detail="Calculation not found")
    if user.role != "admin" and calculation.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Access denied to another user's calculation")
    return calculation_to_dict(calculation, detailed=True)
