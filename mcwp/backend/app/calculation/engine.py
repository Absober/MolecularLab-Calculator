"""Pure, independently testable molecular-biology calculation engine.

All formulas are data-driven: volumes and concentrations are supplied by the
selected manufacturer protocol.  The engine never invents a protocol.  When a
required specification is absent it returns an explicit validation issue.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Any, Dict, Iterable, List, Optional


class CalculationError(ValueError):
    """Raised when a calculation cannot be completed safely."""

    def __init__(self, message: str, field_name: Optional[str] = None):
        super().__init__(message)
        self.field = field_name
        self.message = message


@dataclass
class ValidationIssue:
    severity: str  # "error" | "warning" | "info"
    field_name: str
    message: str

    def as_dict(self) -> Dict[str, str]:
        return {"severity": self.severity, "field": self.field_name, "message": self.message}


def _issues_to_dicts(issues: Iterable[ValidationIssue]) -> List[Dict[str, str]]:
    return [i.as_dict() for i in issues]


def calculate_reactions(
    samples: int,
    replicates: int = 1,
    controls: int = 0,
    wastage_pct: float = 0.10,
) -> Dict[str, Any]:
    """R = ceil((S × T + C) × (1 + W))."""
    if samples < 1:
        raise CalculationError("Number of samples must be at least 1", "samples")
    if replicates < 1:
        raise CalculationError("Replicates must be at least 1", "replicates")
    if controls < 0:
        raise CalculationError("Controls cannot be negative", "controls")
    if not 0 <= wastage_pct <= 1:
        raise CalculationError("Wastage allowance must be between 0 and 1", "wastage_pct")

    sample_reactions = samples * replicates
    before_wastage = sample_reactions + controls
    total = math.ceil(before_wastage * (1 + wastage_pct))
    return {
        "samples": samples,
        "replicates": replicates,
        "controls": controls,
        "wastage_pct": wastage_pct,
        "sample_reactions": sample_reactions,
        "reactions_before_wastage": before_wastage,
        "wastage_reactions": total - before_wastage,
        "total_reactions": total,
        "formula": "ceil((S × T + C) × (1 + W))",
    }


def calculate_master_mix(
    reactions: int,
    reaction_volume_ul: float,
    mastermix_concentration_x: float = 2.0,
    forward_primer_ul: float = 0.5,
    reverse_primer_ul: float = 0.5,
    template_ul: float = 1.0,
    pipetting_wastage_pct: float = 0.0,
) -> Dict[str, Any]:
    """Calculate a 2X (or nX) master-mix reaction using manufacturer volumes."""
    issues: List[ValidationIssue] = []
    if reactions < 1:
        raise CalculationError("Reaction count must be at least 1", "reactions")
    if reaction_volume_ul <= 0:
        raise CalculationError("Reaction volume must be positive", "reaction_volume_ul")
    if mastermix_concentration_x <= 1:
        raise CalculationError("Master mix concentration factor must be greater than 1", "mastermix_concentration_x")
    if not 0 <= pipetting_wastage_pct <= 1:
        raise CalculationError("Pipetting wastage must be between 0 and 1", "pipetting_wastage_pct")

    mm_per_reaction = reaction_volume_ul / mastermix_concentration_x
    fixed_volumes = mm_per_reaction + forward_primer_ul + reverse_primer_ul + template_ul
    water_per_reaction = reaction_volume_ul - fixed_volumes

    if water_per_reaction < -1e-9:
        issues.append(ValidationIssue(
            "error",
            "reaction_volume_ul",
            f"Fixed component volumes ({fixed_volumes:.2f} µL) exceed the reaction volume "
            f"({reaction_volume_ul:.2f} µL). Verify the selected protocol.",
        ))
        water_per_reaction = 0.0
    elif water_per_reaction < 0.5:
        issues.append(ValidationIssue(
            "warning", "water", "Very little nuclease-free water remains; check pipetting accuracy."
        ))

    components = [
        {
            "name": f"{mastermix_concentration_x:g}X Master Mix",
            "role": "mastermix",
            "volume_per_reaction_ul": round(mm_per_reaction, 4),
            "total_minimum_ul": round(mm_per_reaction * reactions, 2),
            "total_with_wastage_ul": round(mm_per_reaction * reactions * (1 + pipetting_wastage_pct), 2),
        },
        {
            "name": "Forward primer (10 µM)",
            "role": "primer",
            "volume_per_reaction_ul": round(forward_primer_ul, 4),
            "total_minimum_ul": round(forward_primer_ul * reactions, 2),
            "total_with_wastage_ul": round(forward_primer_ul * reactions * (1 + pipetting_wastage_pct), 2),
        },
        {
            "name": "Reverse primer (10 µM)",
            "role": "primer",
            "volume_per_reaction_ul": round(reverse_primer_ul, 4),
            "total_minimum_ul": round(reverse_primer_ul * reactions, 2),
            "total_with_wastage_ul": round(reverse_primer_ul * reactions * (1 + pipetting_wastage_pct), 2),
        },
        {
            "name": "Template DNA/cDNA",
            "role": "template",
            "volume_per_reaction_ul": round(template_ul, 4),
            "total_minimum_ul": round(template_ul * reactions, 2),
            "total_with_wastage_ul": round(template_ul * reactions, 2),
        },
        {
            "name": "Nuclease-free water",
            "role": "water",
            "volume_per_reaction_ul": round(water_per_reaction, 4),
            "total_minimum_ul": round(water_per_reaction * reactions, 2),
            "total_with_wastage_ul": round(water_per_reaction * reactions * (1 + pipetting_wastage_pct), 2),
        },
    ]

    return {
        "method": "ready_mix",
        "reactions": reactions,
        "reaction_volume_ul": reaction_volume_ul,
        "mastermix_concentration_x": mastermix_concentration_x,
        "pipetting_wastage_pct": pipetting_wastage_pct,
        "components": components,
        "total_reaction_volume_ul": round(reaction_volume_ul * reactions, 2),
        "mastermix_total_minimum_ul": round(mm_per_reaction * reactions, 2),
        "mastermix_total_preparation_ul": round(mm_per_reaction * reactions * (1 + pipetting_wastage_pct), 2),
        "validation_issues": _issues_to_dicts(issues),
        "protocol_source": "CALLER_SUPPLIED_PROTOCOL_VALUES",
    }


def calculate_reagent_volume_ul(
    reagent: Dict[str, Any],
    reaction_volume_ul: float,
) -> float:
    """Volume of one reagent per reaction, from protocol values or C1V1=C2V2."""
    if reaction_volume_ul <= 0:
        raise CalculationError("Reaction volume must be positive", "reaction_volume_ul")

    volume = reagent.get("volume_per_reaction_ul")
    if volume is None:
        stock = reagent.get("stock_concentration")
        final = reagent.get("final_concentration")
        if stock is None or final is None:
            raise CalculationError(
                f"No volume or concentration specification for '{reagent.get('name', 'unnamed reagent')}'. "
                "Manufacturer specification is required; no generic value was substituted.",
                reagent.get("name", "reagent"),
            )
        if stock <= 0:
            raise CalculationError("Stock concentration must be positive", "stock_concentration")
        if final < 0 or final > stock:
            raise CalculationError(
                "Final concentration cannot be negative or greater than stock concentration",
                "final_concentration",
            )
        volume = (final / stock) * reaction_volume_ul

    if volume < 0:
        raise CalculationError("Reagent volume cannot be negative", "volume_per_reaction_ul")
    if volume > reaction_volume_ul:
        raise CalculationError(
            f"Reagent '{reagent.get('name')}' volume ({volume:.2f} µL) exceeds total reaction volume "
            f"({reaction_volume_ul:.2f} µL)",
            "volume_per_reaction_ul",
        )
    return float(volume)


def calculate_custom_mix(
    reactions: int,
    reaction_volume_ul: float,
    reagents: List[Dict[str, Any]],
    pipetting_wastage_pct: float = 0.0,
) -> Dict[str, Any]:
    """Custom/individual-reagent master mix calculation with volume validation."""
    issues: List[ValidationIssue] = []
    if reactions < 1:
        raise CalculationError("Reaction count must be at least 1", "reactions")
    if not reagents:
        issues.append(ValidationIssue(
            "error", "reagents",
            "No reagent specification supplied. A manufacturer protocol must be selected; "
            "no generic master mix was assumed.",
        ))

    calculated: List[Dict[str, Any]] = []
    allocated = 0.0
    for reagent in reagents:
        try:
            volume = calculate_reagent_volume_ul(reagent, reaction_volume_ul)
            allocated += volume
            calculated.append({
                "name": reagent.get("name"),
                "role": reagent.get("role", "reagent"),
                "volume_per_reaction_ul": round(volume, 4),
                "total_ul": round(volume * reactions, 2),
                "calculation_basis": (
                    "manufacturer_volume" if reagent.get("volume_per_reaction_ul") is not None
                    else "C1V1=C2V2"
                ),
                "product_id": reagent.get("product_id"),
            })
        except CalculationError as exc:
            issues.append(ValidationIssue("error", exc.field or "reagents", exc.message))

    water_shortfall = allocated - reaction_volume_ul
    if water_shortfall > 1e-9:
        issues.append(ValidationIssue(
            "error", "reaction_volume_ul",
            f"Specified reagents total {allocated:.2f} µL per reaction, exceeding the "
            f"{reaction_volume_ul:.2f} µL reaction volume by {water_shortfall:.2f} µL.",
        ))
        water_volume = 0.0
    else:
        water_volume = reaction_volume_ul - allocated
        calculated.append({
            "name": "Nuclease-free water (balance)",
            "role": "water",
            "volume_per_reaction_ul": round(water_volume, 4),
            "total_ul": round(water_volume * reactions, 2),
            "calculation_basis": "volume_balance",
            "product_id": None,
        })
        if water_volume < 0.5:
            issues.append(ValidationIssue(
                "warning", "water", "Little or no water remains in the reaction. Verify the protocol."
            ))

    total_with_wastage = reaction_volume_ul * reactions * (1 + pipetting_wastage_pct)
    return {
        "method": "custom_reagents",
        "reactions": reactions,
        "reaction_volume_ul": reaction_volume_ul,
        "allocated_reagent_volume_ul": round(allocated, 4),
        "water_volume_ul": round(water_volume, 4),
        "total_reaction_volume_ul": round(reaction_volume_ul * reactions, 2),
        "total_preparation_volume_ul": round(total_with_wastage, 2),
        "pipetting_wastage_pct": pipetting_wastage_pct,
        "components": calculated,
        "validation_issues": _issues_to_dicts(issues),
        "protocol_source": "CALLER_SUPPLIED_PROTOCOL_VALUES",
    }


def calculate_kit_packs(required_preparations: float, capacity_per_pack: float) -> Dict[str, Any]:
    """K = ceil(required / capacity).  Distinguishes preparations from reactions."""
    if capacity_per_pack <= 0:
        raise CalculationError("Pack capacity must be greater than zero", "capacity_per_pack")
    if required_preparations < 0:
        raise CalculationError("Required preparations cannot be negative", "required_preparations")
    packs = math.ceil(required_preparations / capacity_per_pack)
    capacity_purchased = packs * capacity_per_pack
    return {
        "required_preparations": required_preparations,
        "capacity_per_pack": capacity_per_pack,
        "packs_required": packs,
        "capacity_purchased": capacity_purchased,
        "unused_capacity": round(capacity_purchased - required_preparations, 4),
        "utilization_pct": round((required_preparations / capacity_purchased) * 100, 2) if packs else 0,
        "formula": "ceil(required_preparations / capacity_per_pack)",
    }


def calculate_costs(
    items: List[Dict[str, Any]],
    samples: int,
    exchange_rate: float,
    rate_date: Optional[str] = None,
    shipping_usd: float = 0.0,
    shipping_currency: str = "USD",
    other_usd: float = 0.0,
) -> Dict[str, Any]:
    """Cost totals in original currency and converted currency with rate provenance."""
    if exchange_rate <= 0:
        raise CalculationError("Exchange rate must be positive", "exchange_rate")
    if samples < 1:
        raise CalculationError("Samples must be at least 1", "samples")

    def to_usd(amount: float, currency: str) -> float:
        currency = (currency or "USD").upper()
        if currency == "USD":
            return amount
        if currency == "TZS":
            return amount / exchange_rate
        raise CalculationError(f"Unsupported currency: {currency}", "currency")

    line_items: List[Dict[str, Any]] = []
    for item in items:
        currency = (item.get("currency") or "USD").upper()
        packs = int(item.get("packs_required") or 0)
        pack_size = item.get("pack_size")
        quantity = float(item.get("quantity") or 0)
        unit_cost = float(item.get("unit_cost") or 0)
        chargeable = packs if packs > 0 and pack_size else quantity
        native_cost = chargeable * unit_cost
        usd_cost = to_usd(native_cost, currency)
        tzs_cost = usd_cost * exchange_rate
        line_items.append({
            **item,
            "currency": currency,
            "chargeable_units": chargeable,
            "native_cost": round(native_cost, 2),
            "line_cost_usd": round(usd_cost, 2),
            "line_cost_tzs": round(tzs_cost, 2),
        })

    subtotal_usd = sum(i["line_cost_usd"] for i in line_items)
    shipping_native = float(shipping_usd)
    shipping_cost_usd = to_usd(shipping_native, shipping_currency)
    other_cost_usd = float(other_usd)
    total_usd = subtotal_usd + shipping_cost_usd + other_cost_usd
    total_tzs = total_usd * exchange_rate
    return {
        "line_items": line_items,
        "subtotal_usd": round(subtotal_usd, 2),
        "subtotal_tzs": round(subtotal_usd * exchange_rate, 2),
        "shipping_usd": round(shipping_cost_usd, 2),
        "shipping_tzs": round(shipping_cost_usd * exchange_rate, 2),
        "other_usd": round(other_cost_usd, 2),
        "other_tzs": round(other_cost_usd * exchange_rate, 2),
        "total_usd": round(total_usd, 2),
        "total_tzs": round(total_tzs, 2),
        "cost_per_sample_usd": round(total_usd / samples, 2),
        "cost_per_sample_tzs": round(total_tzs / samples, 2),
        "samples": samples,
        "exchange_rate": exchange_rate,
        "exchange_rate_date": rate_date,
        "rate_note": "Original purchase currency retained. Historical budgets are not recalculated when rates change.",
    }


def calculate_agarose_gel(
    gel_volume_ml: float,
    agarose_concentration_pct: float,
    number_of_gels: int = 1,
    samples_per_gel: int = 0,
    ladder_volume_per_lane_ul: float = 5.0,
    loading_dye_per_sample_ul: float = 1.0,
    buffer_volume_ml: float = 1000.0,
) -> Dict[str, Any]:
    """Agarose mass = concentration(%) × volume(mL) / 100."""
    if gel_volume_ml <= 0 or agarose_concentration_pct <= 0 or number_of_gels < 1:
        raise CalculationError("Gel volume, concentration and gel count must be positive")
    agarose_per_gel_g = gel_volume_ml * agarose_concentration_pct / 100
    lanes = samples_per_gel * number_of_gels
    return {
        "gel_volume_ml_per_gel": gel_volume_ml,
        "agarose_concentration_pct": agarose_concentration_pct,
        "agarose_g_per_gel": round(agarose_per_gel_g, 3),
        "agarose_g_total": round(agarose_per_gel_g * number_of_gels, 3),
        "number_of_gels": number_of_gels,
        "lanes_required": lanes,
        "loading_dye_total_ul": round(loading_dye_per_sample_ul * lanes, 2),
        "ladder_total_ul": round(ladder_volume_per_lane_ul * number_of_gels, 2),
        "buffer_volume_ml_required": round(max(buffer_volume_ml, gel_volume_ml * number_of_gels), 1),
        "formula": "agarose_g = concentration_pct × gel_volume_ml / 100",
    }
