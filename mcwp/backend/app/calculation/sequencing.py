"""Sequencing calculation engine (separate from PCR/extraction calculations).

Platform throughput profiles below are ILLUSTRATIVE DEFAULTS ONLY.  They are
explicitly marked unverified; the API accepts a caller-supplied
``usable_throughput_reads`` and every result carries a verification warning.
No universal per-sample sequencing price is assumed.
"""
from __future__ import annotations

import math
from typing import Any, Dict, List, Optional

PLATFORM_PROFILES: Dict[str, Dict[str, Any]] = {
    "illumina": {
        "name": "Illumina (short-read, illustrative profile)",
        "nominal_throughput_reads": 20_000_000_000,
        "flow_cells_per_run": 1,
        "supported_read_lengths_bp": [50, 75, 100, 150, 250, 300],
        "pooling_supported": True,
        "verified": False,
        "specification_note": "Illustrative nominal throughput. Verify against the exact instrument and flow cell before use.",
    },
    "oxford_nanopore": {
        "name": "Oxford Nanopore MinION/GridION (illustrative profile)",
        "nominal_throughput_reads": 20_000_000,
        "flow_cells_per_run": 1,
        "supported_read_lengths_bp": [500, 1000, 5000, 10000, 50000],
        "pooling_supported": True,
        "verified": False,
        "specification_note": "Read output varies widely by flow cell, sample and run length. Supply measured usable throughput.",
    },
    "pacbio": {
        "name": "PacBio (long-read HiFi, illustrative profile)",
        "nominal_throughput_reads": 4_000_000,
        "flow_cells_per_run": 1,
        "supported_read_lengths_bp": [1000, 5000, 10000, 20000],
        "pooling_supported": True,
        "verified": False,
        "specification_note": "Illustrative HiFi read count. Verify against current SMRT Cell / Revio specifications.",
    },
}


def calculate_sequencing(
    samples: int,
    target_reads_per_sample: int,
    read_length_bp: int,
    platform: str,
    usable_throughput_reads: Optional[float] = None,
    utilization_factor: float = 0.8,
    libraries_per_sample: int = 1,
    flow_cell_type: Optional[str] = None,
    library_kit_pack_size: Optional[int] = None,
    library_kit_price_usd: Optional[float] = None,
    flow_cell_price_usd: Optional[float] = None,
    sequencing_kit_price_per_run_usd: Optional[float] = None,
    service_price_per_sample_usd: Optional[float] = None,
    costing_mode: str = "reagent_only",
    exchange_rate: float = 2600.0,
    library_type: Optional[str] = None,
    strandedness: Optional[str] = None,
    read_configuration: Optional[str] = None,
) -> Dict[str, Any]:
    """Calculate libraries, pooling, runs, flow cells and cost per sample."""
    warnings: List[Dict[str, str]] = []
    profile = PLATFORM_PROFILES.get(platform)
    if profile is None:
        warnings.append({
            "severity": "error",
            "field": "platform",
            "message": f"Unknown platform '{platform}'. Supported: {', '.join(PLATFORM_PROFILES)}.",
        })
        profile = {
            "name": platform,
            "nominal_throughput_reads": None,
            "flow_cells_per_run": 1,
            "verified": False,
            "specification_note": "Unrecognised platform; no throughput specification available.",
        }

    if samples < 1 or target_reads_per_sample < 1 or read_length_bp < 1 or libraries_per_sample < 1:
        warnings.append({
            "severity": "error", "field": "inputs",
            "message": "Samples, target reads, read length and libraries per sample must be positive.",
        })
        samples = max(samples, 1)
        target_reads_per_sample = max(target_reads_per_sample, 1)
        read_length_bp = max(read_length_bp, 1)
        libraries_per_sample = max(libraries_per_sample, 1)

    if not profile.get("verified", False):
        warnings.append({
            "severity": "warning",
            "field": "platform_throughput",
            "message": profile.get("specification_note", "Platform specification is unverified."),
        })

    reads_required = samples * libraries_per_sample * target_reads_per_sample
    libraries_required = samples * libraries_per_sample

    if usable_throughput_reads is not None and usable_throughput_reads > 0:
        usable = usable_throughput_reads
        throughput_source = "caller_supplied"
    elif profile.get("nominal_throughput_reads"):
        usable = profile["nominal_throughput_reads"] * utilization_factor
        throughput_source = "illustrative_profile_after_utilization"
    else:
        usable = 1
        throughput_source = "unavailable"
        warnings.append({
            "severity": "error", "field": "usable_throughput_reads",
            "message": "No usable throughput specification available. Provide a verified value; no generic default was substituted.",
        })

    runs = math.ceil(reads_required / usable)
    flow_cells = runs * int(profile.get("flow_cells_per_run", 1))
    indexes_required = libraries_required * 2 if profile.get("pooling_supported") else libraries_required

    library_kits = None
    unused_library_capacity = None
    if library_kit_pack_size and library_kit_pack_size > 0:
        library_kits = math.ceil(libraries_required / library_kit_pack_size)
        unused_library_capacity = library_kits * library_kit_pack_size - libraries_required

    cost_breakdown_usd: Dict[str, float] = {}
    if costing_mode == "service":
        if service_price_per_sample_usd is None:
            warnings.append({
                "severity": "error", "field": "service_price_per_sample_usd",
                "message": "Service costing requires a quoted price per sample; no universal price was assumed.",
            })
        else:
            cost_breakdown_usd["sequencing_service"] = round(service_price_per_sample_usd * samples, 2)
    else:
        if library_kits and library_kit_price_usd is not None:
            cost_breakdown_usd["library_preparation"] = round(library_kits * library_kit_price_usd, 2)
        elif library_kit_price_usd is not None:
            cost_breakdown_usd["library_preparation"] = round(libraries_required * library_kit_price_usd, 2)
        if flow_cell_price_usd is not None:
            cost_breakdown_usd["flow_cells"] = round(flow_cells * flow_cell_price_usd, 2)
        if sequencing_kit_price_per_run_usd is not None:
            cost_breakdown_usd["sequencing_kits"] = round(runs * sequencing_kit_price_per_run_usd, 2)
        if not cost_breakdown_usd:
            warnings.append({
                "severity": "warning", "field": "prices",
                "message": "No supplier prices supplied; sequencing cost could not be estimated.",
            })

    total_usd = round(sum(cost_breakdown_usd.values()), 2)
    total_tzs = round(total_usd * exchange_rate, 2)

    return {
        "platform": platform,
        "platform_profile": profile["name"],
        "flow_cell_type": flow_cell_type,
        "library_type": library_type,
        "strandedness": strandedness,
        "read_configuration": read_configuration,
        "read_length_bp": read_length_bp,
        "samples": samples,
        "libraries_required": libraries_required,
        "target_reads_per_sample": target_reads_per_sample,
        "reads_required": reads_required,
        "usable_throughput_reads": round(usable, 2),
        "throughput_source": throughput_source,
        "utilization_factor": utilization_factor,
        "sequencing_runs": runs,
        "flow_cells_required": flow_cells,
        "indexes_required": indexes_required,
        "library_kits_required": library_kits,
        "unused_library_capacity": unused_library_capacity,
        "pooling": profile.get("pooling_supported", False),
        "costing_mode": costing_mode,
        "cost_breakdown_usd": cost_breakdown_usd,
        "total_usd": total_usd,
        "total_tzs": total_tzs,
        "cost_per_sample_usd": round(total_usd / samples, 2),
        "cost_per_sample_tzs": round(total_tzs / samples, 2),
        "exchange_rate": exchange_rate,
        "warnings": warnings,
    }
