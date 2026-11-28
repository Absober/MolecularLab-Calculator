import pytest

from app.calculation import (
    CalculationError,
    calculate_agarose_gel,
    calculate_costs,
    calculate_custom_mix,
    calculate_kit_packs,
    calculate_master_mix,
    calculate_reactions,
    calculate_sequencing,
)


def test_reaction_formula_includes_replicates_controls_and_wastage():
    result = calculate_reactions(samples=10, replicates=2, controls=2, wastage_pct=0.10)
    assert result["sample_reactions"] == 20
    assert result["reactions_before_wastage"] == 22
    assert result["wastage_reactions"] == 3
    assert result["total_reactions"] == 25
    assert result["formula"] == "ceil((S × T + C) × (1 + W))"


def test_master_mix_uses_manufacturer_supplied_values_and_pipetting_wastage():
    result = calculate_master_mix(
        reactions=30,
        reaction_volume_ul=20,
        mastermix_concentration_x=2,
        forward_primer_ul=0.5,
        reverse_primer_ul=0.5,
        template_ul=1,
        pipetting_wastage_pct=0.05,
    )
    assert result["components"][0]["volume_per_reaction_ul"] == 10
    assert result["mastermix_total_minimum_ul"] == 300
    assert result["mastermix_total_preparation_ul"] == 315
    assert result["protocol_source"] == "CALLER_SUPPLIED_PROTOCOL_VALUES"


def test_custom_mix_flags_missing_reagent_specification():
    result = calculate_custom_mix(10, 25, [{"name": "Unspecified reagent"}])
    assert any(
        issue["severity"] == "error" and "manufacturer specification" in issue["message"].lower()
        for issue in result["validation_issues"]
    )


def test_custom_mix_concentration_formula():
    result = calculate_custom_mix(
        reactions=10,
        reaction_volume_ul=20,
        reagents=[{"name": "Primer", "stock_concentration": 100, "final_concentration": 10}],
    )
    primer = next(c for c in result["components"] if c["name"] == "Primer")
    assert primer["volume_per_reaction_ul"] == 2
    assert result["water_volume_ul"] == 18


def test_kit_packs_are_ceiled_and_distinguish_preparations():
    result = calculate_kit_packs(required_preparations=55, capacity_per_pack=50)
    assert result["packs_required"] == 2
    assert result["capacity_purchased"] == 100
    assert result["unused_capacity"] == 45


def test_costs_retain_original_currency_and_convert_to_usd_and_tzs():
    result = calculate_costs(
        items=[
            {"name": "Kit A", "quantity": 1, "packs_required": 1, "pack_size": 50, "unit_cost": 100, "currency": "USD"},
            {"name": "Kit B", "quantity": 1, "packs_required": 1, "pack_size": 10, "unit_cost": 260000, "currency": "TZS"},
        ],
        samples=10,
        exchange_rate=2600,
        rate_date="2026-11-28",
    )
    assert result["line_items"][0]["line_cost_usd"] == 100
    assert result["line_items"][1]["line_cost_usd"] == 100
    assert result["total_usd"] == 200
    assert result["total_tzs"] == 520000
    assert result["cost_per_sample_usd"] == 20


def test_agarose_mass_formula():
    result = calculate_agarose_gel(gel_volume_ml=50, agarose_concentration_pct=1.5, number_of_gels=2)
    assert result["agarose_g_per_gel"] == 0.75
    assert result["agarose_g_total"] == 1.5


def test_sequencing_warns_that_platform_profile_is_unverified():
    result = calculate_sequencing(
        samples=4,
        target_reads_per_sample=1_000_000,
        read_length_bp=150,
        platform="illumina",
        usable_throughput_reads=10_000_000,
        exchange_rate=2600,
    )
    assert result["sequencing_runs"] == 1
    assert result["flow_cells_required"] == 1
    assert any(w["severity"] == "warning" for w in result["warnings"])
