"""Seed a small, verified catalogue.

Specification values (catalogue numbers, pack capacities, kit components and
reaction compositions) are taken from current manufacturer pages/handbooks and
carry source URLs.  ALL prices are entered manually; observed manufacturer list
prices are recorded as unconfirmed quotations, never as Tanzanian market prices.
"""
from datetime import date, timedelta

from sqlalchemy.orm import Session

from .auth import hash_password
from .models import (
    AuditLog, Currency, ExchangeRate, Inventory, Manufacturer, Organization,
    Price, Product, ProductComponent, Protocol, ProtocolReagent, ProtocolStep,
    Supplier, User, Workflow,
)

QIAGEN_HB_DNEASY = "https://www.qiagen.com/en-US/resources/download/KitHandbook/hb-2061-004-hb-dny-blood-tissue-0623-ww"
QIAGEN_HB_RNEASY = "https://www.qiagen.com/en-us/resources/download/kithandbook/hb-0435-007-hb-rnymini-0623-ww"
NEB_M0270 = "https://www.neb.com/en/protocols/protocol-for-taq-2x-master-mix-m0270"
NEB_M0287 = "https://www.neb.com/en-ca/protocols/longamp-taq-2x-master-mix-protocol?pdf=true"
NEB_M0492 = "https://www.neb.com/en/protocols/protocol-for-q5-high-fidelity-2x-master-mix-m0492"
ZYMO_D4068 = "https://files.zymoresearch.com/protocols/_d4068_d4069_quick-dna_miniprep_plus_kit.pdf"
ONT_LSK114 = "https://nanoporetech.com/document/genomic-dna-by-ligation-sqk-lsk114"
NEB_E7760 = "https://www.neb.com/en-us/-/media/nebus/files/manuals/manuale7760_e7765.pdf"
BIORAD_1708880 = "https://www.bio-rad.com/webroot/web/pdf/lsr/literature/4106212.pdf"


WORKFLOWS = [
    ("dna_extraction", "DNA Extraction", "Extraction", "Genomic DNA purification", False),
    ("rna_extraction", "RNA Extraction", "Extraction", "Total RNA purification", False),
    ("pcr", "Conventional PCR", "Amplification", "End-point PCR", False),
    ("hot_start_pcr", "Hot-start PCR", "Amplification", "Hot-start PCR", False),
    ("high_fidelity_pcr", "High-fidelity PCR", "Amplification", "High-fidelity amplification", False),
    ("multiplex_pcr", "Multiplex PCR", "Amplification", "Multi-target PCR", False),
    ("colony_pcr", "Colony PCR", "Amplification", "Colony screening", False),
    ("rt_pcr", "RT-PCR", "Amplification", "Reverse transcription PCR", False),
    ("qpcr", "qPCR", "Quantification", "Real-time quantitative PCR", False),
    ("rt_qpcr", "RT-qPCR", "Quantification", "One/two-step real-time RT-PCR", False),
    ("gel_electrophoresis", "Gel Electrophoresis", "Analysis", "Agarose gel analysis", False),
    ("ngs_library_dna", "DNA NGS Library Preparation", "NGS", "DNA sequencing libraries", False),
    ("ngs_library_rna", "RNA-seq Library Preparation", "NGS", "Stranded/total RNA libraries", False),
    ("dna_sequencing", "DNA Sequencing", "Sequencing", "DNA sequencing run planning", True),
    ("rna_sequencing", "RNA Sequencing", "Sequencing", "RNA-seq run planning", True),
]


def _protocol(db, product, workflow_code, name, version, source, reaction_volume_ul=None,
              mastermix_x=None, reagents=None, steps=None, notes=None, verified=True):
    workflow = db.query(Workflow).filter(Workflow.code == workflow_code).first()
    protocol = Protocol(
        product_id=product.id,
        workflow_id=workflow.id if workflow else None,
        name=name,
        version=version,
        source_url=source,
        verification_status="verified" if verified else "needs_verification",
        reaction_volume_ul=reaction_volume_ul,
        mastermix_concentration_x=mastermix_x,
        notes=notes,
    )
    db.add(protocol)
    db.flush()
    for idx, reagent in enumerate(reagents or []):
        db.add(ProtocolReagent(protocol_id=protocol.id, **reagent))
    for idx, step in enumerate(steps or [], start=1):
        db.add(ProtocolStep(protocol_id=protocol.id, step_number=step.get("step_number", idx), **{
            k: v for k, v in step.items() if k != "step_number"
        }))
    return protocol


def _add_product(db, manufacturer, supplier, data):
    product = Product(
        manufacturer_id=manufacturer.id,
        name=data["name"],
        catalogue_number=data.get("catalogue_number"),
        category=data["category"],
        product_type=data.get("product_type", "kit"),
        pack_size_label=data.get("pack_size_label"),
        pack_quantity=data.get("pack_quantity", 1),
        pack_unit=data.get("pack_unit", "preparations"),
        sample_capacity=data.get("sample_capacity"),
        capacity_basis=data.get("capacity_basis", "preparations"),
        nucleic_acid_type=data.get("nucleic_acid_type"),
        sample_types=data.get("sample_types", []),
        extraction_method=data.get("extraction_method"),
        downstream_compatibility=data.get("downstream_compatibility", []),
        instrument_compatibility=data.get("instrument_compatibility", []),
        storage_condition=data.get("storage_condition"),
        shelf_life=data.get("shelf_life"),
        datasheet_url=data.get("datasheet_url"),
        protocol_url=data.get("protocol_url"),
        verification_status=data.get("verification_status", "needs_verification"),
        specification_version=data.get("specification_version"),
        notes=data.get("notes"),
    )
    db.add(product)
    db.flush()
    for component in data.get("components", []):
        db.add(ProductComponent(product_id=product.id, **component))
    if data.get("price_usd") is not None:
        db.add(Price(
            product_id=product.id,
            supplier_id=supplier.id,
            currency_code="USD",
            amount=data["price_usd"],
            price_source="manually_entered",
            quote_date=date.today(),
            note=(
                "Manually entered from an observed manufacturer list price on 2026-11-28. "
                "NOT a verified local supplier quotation; confirm availability and landed cost before ordering."
            ),
        ))
    db.flush()
    return product


def seed_database(db: Session) -> None:
    if db.query(User).count() > 0:
        return

    org = Organization(name="Molecular Biology Laboratory", code="MBL-TZ", country="Tanzania")
    db.add(org)
    db.flush()

    for email, name, role, password in [
        ("admin@mcwp.local", "System Administrator", "admin", "Admin123!"),
        ("researcher@mcwp.local", "Laboratory Researcher", "researcher", "Research123!"),
        ("manager@mcwp.local", "Laboratory Manager", "lab_manager", "Manager123!"),
    ]:
        db.add(User(email=email, full_name=name, role=role, org_id=org.id, hashed_password=hash_password(password)))

    db.add_all([
        Currency(code="USD", name="US Dollar", symbol="$"),
        Currency(code="TZS", name="Tanzanian Shilling", symbol="TSh"),
    ])
    db.add(ExchangeRate(
        from_code="USD", to_code="TZS", rate=2600.0,
        effective_date=date.today(), source="manually_entered",
        verified=False,
        note="ILLUSTRATIVE rate entered manually. Verify with the laboratory's bank or authorised dealer before preparing official budgets. Historical budgets retain the rate used at the time.",
    ))

    manufacturers = {}
    for name, website, country in [
        ("QIAGEN", "https://www.qiagen.com", "Germany"),
        ("Thermo Fisher Scientific", "https://www.thermofisher.com", "USA"),
        ("Bio-Rad Laboratories", "https://www.bio-rad.com", "USA"),
        ("New England Biolabs", "https://www.neb.com", "USA"),
        ("Zymo Research", "https://www.zymoresearch.com", "USA"),
        ("Promega", "https://www.promega.com", "USA"),
        ("Illumina", "https://www.illumina.com", "USA"),
        ("Oxford Nanopore Technologies", "https://nanoporetech.com", "UK"),
        ("PacBio", "https://www.pacb.com", "USA"),
    ]:
        m = Manufacturer(name=name, website=website, country=country)
        db.add(m)
        manufacturers[name] = m
    db.flush()

    list_supplier = Supplier(
        name="Manufacturer list price (observation only)", country="USA",
        is_local=False, note="Placeholder for observed manufacturer list prices; not a supplier quotation.",
    )
    local_supplier = Supplier(
        name="Local supplier — quotation required", country="Tanzania",
        is_local=True, note="Enter actual supplier quotation before using costs for procurement.",
    )
    db.add_all([list_supplier, local_supplier])
    db.flush()

    for code, name, category, description, sequencing in WORKFLOWS:
        db.add(Workflow(code=code, name=name, category=category, description=description,
                        requires_sequencing_engine=sequencing))
    db.flush()

    q = manufacturers["QIAGEN"]
    z = manufacturers["Zymo Research"]
    n = manufacturers["New England Biolabs"]
    b = manufacturers["Bio-Rad Laboratories"]
    o = manufacturers["Oxford Nanopore Technologies"]

    products = {}

    products["dneasy"] = _add_product(db, q, list_supplier, {
        "name": "DNeasy Blood & Tissue Kit (50)",
        "catalogue_number": "69504", "category": "DNA Extraction",
        "pack_size_label": "50 spin-column preparations", "pack_quantity": 50,
        "pack_unit": "preparations", "sample_capacity": 50, "capacity_basis": "preparations",
        "nucleic_acid_type": "DNA",
        "sample_types": ["blood", "tissue", "saliva", "bacteria", "cells", "yeast"],
        "extraction_method": "spin_column",
        "downstream_compatibility": ["pcr", "qpcr", "NGS"],
        "storage_condition": "Room temperature 15–25°C (see label)", "shelf_life": "See manufacturer label",
        "datasheet_url": QIAGEN_HB_DNEASY, "protocol_url": QIAGEN_HB_DNEASY,
        "verification_status": "verified", "specification_version": "Handbook 06/2023",
        "notes": "Cat no. 69504 = 50 preparations; 69506 = 250 preparations. Preparations are not equivalent to PCR reactions.",
        "price_usd": 234.0,
        "components": [
            {"name": "DNeasy Mini Spin Columns", "component_number": "in kit", "quantity": 50, "unit": "columns"},
            {"name": "Collection Tubes (2 ml)", "quantity": 100, "unit": "tubes"},
            {"name": "Buffer ATL", "quantity": 14, "unit": "ml"},
            {"name": "Buffer AL", "quantity": 12, "unit": "ml"},
            {"name": "Buffer AW1 (concentrate)", "quantity": 19, "unit": "ml"},
            {"name": "Buffer AW2 (concentrate)", "quantity": 13, "unit": "ml"},
            {"name": "Buffer AE", "quantity": 30, "unit": "ml", "notes": "2 × 15 ml"},
            {"name": "Proteinase K", "quantity": 1.25, "unit": "ml"},
        ],
    })
    _protocol(db, products["dneasy"], "dna_extraction", "DNeasy Blood & Tissue – spin-column protocol",
              "Handbook 06/2023", QIAGEN_HB_DNEASY, reagents=[
                  {"name": "Buffer ATL (tissue lysis)", "role": "reagent", "volume_per_reaction_ul": 180},
                  {"name": "Proteinase K", "role": "reagent", "volume_per_reaction_ul": 20},
                  {"name": "Buffer AL", "role": "reagent", "volume_per_reaction_ul": 200},
                  {"name": "Ethanol 96–100% (user supplied)", "role": "reagent", "volume_per_reaction_ul": 200},
                  {"name": "Buffer AW1 (prepared working solution)", "role": "reagent", "volume_per_reaction_ul": 500},
                  {"name": "Buffer AW2 (prepared working solution)", "role": "reagent", "volume_per_reaction_ul": 500},
                  {"name": "Buffer AE (elution)", "role": "reagent", "volume_per_reaction_ul": 100,
                   "notes": "Elution volume 100–200 µl per manufacturer specification."},
              ], steps=[
                  {"name": "Lysis", "description": "Add ATL and proteinase K; incubate at 56°C until lysed.", "temperature_c": "56°C"},
                  {"name": "Binding", "description": "Add Buffer AL and ethanol, load spin column, centrifuge."},
                  {"name": "Wash 1", "description": "500 µl AW1, centrifuge 1 min at ≥6000 × g."},
                  {"name": "Wash 2", "description": "500 µl AW2, centrifuge 3 min at 20,000 × g."},
                  {"name": "Elution", "description": "100–200 µl Buffer AE onto membrane; centrifuge 1 min."},
              ])

    products["plant_dna"] = _add_product(db, q, list_supplier, {
        "name": "DNeasy Plant Mini Kit (50)", "catalogue_number": "69104",
        "category": "DNA Extraction", "pack_quantity": 50, "pack_unit": "preparations",
        "sample_capacity": 50, "capacity_basis": "preparations", "nucleic_acid_type": "DNA",
        "sample_types": ["plant"], "extraction_method": "spin_column",
        "downstream_compatibility": ["pcr", "qpcr"],
        "datasheet_url": "https://www.qiagen.com/en-us/products/discovery-and-translational-research/dna-rna-purification/dna-purification/genomic-dna/dneasy-plant-mini-kit",
        "verification_status": "verified", "specification_version": "Fact sheet 01/2025",
        "notes": "Cat no. 69104 = 50 preps. Per-prep reagent volumes not seeded; verify handbook before calculation.",
    })
    _protocol(db, products["plant_dna"], "dna_extraction", "DNeasy Plant Mini – verification required",
              "unverified", None, verified=False, notes="Manufacturer protocol not seeded. Select a verified protocol or enter specification manually.")

    products["rneasy"] = _add_product(db, q, list_supplier, {
        "name": "RNeasy Mini Kit (50)", "catalogue_number": "74104", "category": "RNA Extraction",
        "pack_size_label": "50 spin-column preparations", "pack_quantity": 50,
        "pack_unit": "preparations", "sample_capacity": 50, "capacity_basis": "preparations",
        "nucleic_acid_type": "RNA",
        "sample_types": ["tissue", "cells", "yeast", "bacteria"],
        "extraction_method": "spin_column",
        "downstream_compatibility": ["rt_pcr", "qpcr", "RNA-seq", "NGS"],
        "storage_condition": "Room temperature 15–25°C", "shelf_life": "At least 9 months (see label)",
        "datasheet_url": QIAGEN_HB_RNEASY, "protocol_url": QIAGEN_HB_RNEASY,
        "verification_status": "verified", "specification_version": "Handbook 04/2023",
        "notes": "Input: ≤30 mg tissue or ≤1×10^7 cells. Elution 30–100 µl.", "price_usd": 451.0,
        "components": [
            {"name": "RNeasy Mini Spin Columns (pink)", "quantity": 50, "unit": "columns"},
            {"name": "Collection Tubes (1.5 ml)", "quantity": 50, "unit": "tubes"},
            {"name": "Collection Tubes (2 ml)", "quantity": 50, "unit": "tubes"},
            {"name": "Buffer RLT", "quantity": 45, "unit": "ml"},
            {"name": "Buffer RW1", "quantity": 45, "unit": "ml"},
            {"name": "Buffer RPE (concentrate)", "quantity": 11, "unit": "ml"},
            {"name": "RNase-Free Water", "quantity": 10, "unit": "ml"},
        ],
    })
    _protocol(db, products["rneasy"], "rna_extraction", "RNeasy Mini – total RNA purification",
              "Quick-Start 11/2021", QIAGEN_HB_RNEASY, reagents=[
                  {"name": "Buffer RLT", "role": "reagent", "volume_per_reaction_ul": 600,
                   "notes": "Variable with sample amount; 600 µl used for typical tissue/cell lysis."},
                  {"name": "70% ethanol", "role": "reagent", "volume_per_reaction_ul": 600,
                   "notes": "1 volume added to lysate; user supplied."},
                  {"name": "Buffer RW1", "role": "reagent", "volume_per_reaction_ul": 700},
                  {"name": "Buffer RPE (working solution)", "role": "reagent", "volume_per_reaction_ul": 1000,
                   "notes": "2 × 500 µl washes."},
                  {"name": "RNase-free water (elution)", "role": "reagent", "volume_per_reaction_ul": 50,
                   "notes": "30–50 µl per quick-start protocol."},
              ], steps=[
                  {"name": "Homogenisation", "description": "Lyse in Buffer RLT; ≤30 mg tissue or ≤1×10^7 cells."},
                  {"name": "Ethanol addition", "description": "Add 1 volume 70% ethanol."},
                  {"name": "Bind", "description": "Load up to 700 µl onto RNeasy column; centrifuge 15 s."},
                  {"name": "Wash", "description": "700 µl RW1 then 2 × 500 µl RPE."},
                  {"name": "Elute", "description": "30–50 µl RNase-free water."},
              ])

    products["rneasy_plant"] = _add_product(db, q, list_supplier, {
        "name": "RNeasy Plant Mini Kit (50)", "catalogue_number": "74904",
        "category": "RNA Extraction", "pack_quantity": 50, "pack_unit": "preparations",
        "sample_capacity": 50, "nucleic_acid_type": "RNA", "sample_types": ["plant"],
        "extraction_method": "spin_column", "downstream_compatibility": ["rt_pcr", "qpcr", "RNA-seq"],
        "datasheet_url": QIAGEN_HB_RNEASY, "verification_status": "verified",
        "notes": "Cat no. 74904 = 50 preps. Per-prep volumes not seeded; verify handbook.",
    })

    products["quick_dna"] = _add_product(db, z, list_supplier, {
        "name": "Quick-DNA Miniprep Plus Kit (50)", "catalogue_number": "D4068",
        "category": "DNA Extraction", "pack_size_label": "50 preps", "pack_quantity": 50,
        "pack_unit": "preparations", "sample_capacity": 50, "capacity_basis": "preparations",
        "nucleic_acid_type": "DNA",
        "sample_types": ["blood", "saliva", "tissue", "cells", "bacteria", "swab"],
        "extraction_method": "spin_column", "downstream_compatibility": ["pcr", "qpcr", "NGS"],
        "datasheet_url": ZYMO_D4068, "protocol_url": ZYMO_D4068,
        "verification_status": "verified", "specification_version": "Manual v2.0.1 04/26/2023",
        "notes": "Input ≤200 µl biological fluid or ≤25 mg tissue. Minimum elution ≥35 µl.",
        "price_usd": 168.0,
        "components": [
            {"name": "Proteinase K & Storage Buffer", "quantity": 20, "unit": "mg", "storage_condition": "-20°C after mixing"},
            {"name": "BioFluid & Cell Buffer (Red)", "quantity": 12, "unit": "ml"},
            {"name": "Solid Tissue Buffer (Blue)", "quantity": 6, "unit": "ml"},
            {"name": "Genomic Binding Buffer", "quantity": 25, "unit": "ml"},
            {"name": "DNA Pre-Wash Buffer", "quantity": 30, "unit": "ml"},
            {"name": "g-DNA Wash Buffer", "quantity": 50, "unit": "ml"},
            {"name": "DNA Elution Buffer", "quantity": 10, "unit": "ml"},
            {"name": "Zymo-Spin IIC-XLR Columns", "quantity": 50, "unit": "columns"},
            {"name": "Collection Tubes", "quantity": 100, "unit": "tubes"},
        ],
    })
    _protocol(db, products["quick_dna"], "dna_extraction", "Quick-DNA Miniprep Plus – biological fluids/cells",
              "Manual v2.0.1", ZYMO_D4068, reagents=[
                  {"name": "BioFluid & Cell Buffer (Red)", "role": "reagent", "volume_per_reaction_ul": 200},
                  {"name": "Proteinase K", "role": "reagent", "volume_per_reaction_ul": 20},
                  {"name": "Genomic Binding Buffer", "role": "reagent", "volume_per_reaction_ul": 420,
                   "notes": "1 volume relative to digested sample; 420 µl for 200 µl input."},
                  {"name": "DNA Pre-Wash Buffer", "role": "reagent", "volume_per_reaction_ul": 400},
                  {"name": "g-DNA Wash Buffer", "role": "reagent", "volume_per_reaction_ul": 900,
                   "notes": "700 µl + 200 µl washes."},
                  {"name": "DNA Elution Buffer", "role": "reagent", "volume_per_reaction_ul": 50},
              ], steps=[
                  {"name": "Digest", "description": "200 µl sample + 200 µl Red Buffer + 20 µl proteinase K; 55°C 10 min."},
                  {"name": "Bind", "description": "Add 1 volume Genomic Binding Buffer; load column."},
                  {"name": "Wash", "description": "400 µl Pre-Wash; 700 µl + 200 µl g-DNA Wash."},
                  {"name": "Elute", "description": "≥50 µl Elution Buffer, 5 min incubation."},
              ])

    pcr_common = [
        ("taq_2x", "Taq 2X Master Mix (100 × 25 µl)", "M0270S", 100, None, NEB_M0270,
         "25 µl: 12.5 µl 2X mix, 0.5 µl each 10 µM primer, template, water to 25 µl.", [
             {"name": "Taq 2X Master Mix", "role": "mastermix", "volume_per_reaction_ul": 12.5},
             {"name": "Forward primer (10 µM)", "role": "primer", "volume_per_reaction_ul": 0.5,
              "stock_concentration": 10, "final_concentration": 0.2, "concentration_unit": "µM"},
             {"name": "Reverse primer (10 µM)", "role": "primer", "volume_per_reaction_ul": 0.5,
              "stock_concentration": 10, "final_concentration": 0.2, "concentration_unit": "µM"},
             {"name": "Template DNA", "role": "template", "is_variable_volume": True},
         ]),
        ("longamp", "LongAmp Taq 2X Master Mix (100 × 50 µl)", "M0287S", 100, 167.0, NEB_M0287,
         "25 µl: 12.5 µl 2X mix, 1 µl each 10 µM primer, template, water to 25 µl.", [
             {"name": "LongAmp Taq 2X Master Mix", "role": "mastermix", "volume_per_reaction_ul": 12.5},
             {"name": "Forward primer (10 µM)", "role": "primer", "volume_per_reaction_ul": 1.0,
              "stock_concentration": 10, "final_concentration": 0.4, "concentration_unit": "µM"},
             {"name": "Reverse primer (10 µM)", "role": "primer", "volume_per_reaction_ul": 1.0,
              "stock_concentration": 10, "final_concentration": 0.4, "concentration_unit": "µM"},
             {"name": "Template DNA", "role": "template", "is_variable_volume": True},
         ]),
        ("q5", "Q5 High-Fidelity 2X Master Mix (100 × 50 µl)", "M0492S", 100, 226.0, NEB_M0492,
         "25 µl: 12.5 µl 2X mix, 1.25 µl each 10 µM primer, template, water to 25 µl. 2 mM Mg²⁺ at 1X.", [
             {"name": "Q5 High-Fidelity 2X Master Mix", "role": "mastermix", "volume_per_reaction_ul": 12.5},
             {"name": "Forward primer (10 µM)", "role": "primer", "volume_per_reaction_ul": 1.25,
              "stock_concentration": 10, "final_concentration": 0.5, "concentration_unit": "µM"},
             {"name": "Reverse primer (10 µM)", "role": "primer", "volume_per_reaction_ul": 1.25,
              "stock_concentration": 10, "final_concentration": 0.5, "concentration_unit": "µM"},
             {"name": "Template DNA", "role": "template", "is_variable_volume": True},
         ]),
    ]
    for key, name, cat, reactions, price, url, note, reagents in pcr_common:
        products[key] = _add_product(db, n, list_supplier, {
            "name": name, "catalogue_number": cat, "category": "PCR Master Mix",
            "product_type": "reagent", "pack_quantity": reactions, "pack_unit": "reactions",
            "capacity_basis": "reactions", "downstream_compatibility": ["pcr", "colony_pcr"],
            "datasheet_url": url, "protocol_url": url, "verification_status": "verified",
            "storage_condition": "-20°C", "notes": note, "price_usd": price,
        })
        _protocol(db, products[key], "pcr", f"{name} – manufacturer protocol", "NEB current", url,
                  reaction_volume_ul=25, mastermix_x=2, reagents=reagents, steps=[
                      {"name": "Reaction setup", "description": "Assemble on ice; add template and primers."},
                      {"name": "Thermocycling", "description": "See manufacturer protocol for annealing conditions."},
                  ])

    products["quick_load_taq"] = _add_product(db, n, list_supplier, {
        "name": "Quick-Load Taq 2X Master Mix", "catalogue_number": "M0271S",
        "category": "PCR Master Mix", "product_type": "reagent", "pack_quantity": 100,
        "pack_unit": "reactions", "capacity_basis": "reactions",
        "downstream_compatibility": ["pcr"], "protocol_url": "https://neb.com/en/protocols/protocol-for-quick-load-taq-2x-master-mix-m0271",
        "verification_status": "needs_verification",
        "notes": "Protocol composition verified (25 µl: 12.5 µl 2X, 0.5 µl each primer); pack size not verified.",
    })

    products["sybr"] = _add_product(db, b, list_supplier, {
        "name": "iQ SYBR Green Supermix (100 × 50 µl)", "catalogue_number": "1708880",
        "category": "qPCR Master Mix", "product_type": "reagent", "pack_quantity": 100,
        "pack_unit": "reactions", "capacity_basis": "reactions",
        "downstream_compatibility": ["qpcr"], "datasheet_url": BIORAD_1708880,
        "protocol_url": BIORAD_1708880, "verification_status": "verified",
        "storage_condition": "-20°C", "notes": "2X supermix; 20 µl reaction uses 10 µl supermix, primers 300 nM, template, water. Some regional pages mark this size discontinued.",
        "price_usd": 324.0,
    })
    _protocol(db, products["sybr"], "qpcr", "iQ SYBR Green Supermix – 20 µl reaction",
              "Instruction manual 4106212", BIORAD_1708880, reaction_volume_ul=20, mastermix_x=2, reagents=[
                  {"name": "iQ SYBR Green Supermix (2X)", "role": "mastermix", "volume_per_reaction_ul": 10},
                  {"name": "Forward/reverse primer mix", "role": "primer", "final_concentration": 300,
                   "concentration_unit": "nM", "is_variable_volume": True},
                  {"name": "Template cDNA/gDNA", "role": "template", "is_variable_volume": True},
              ], steps=[{"name": "qPCR", "description": "See manufacturer thermal-cycling conditions."}])

    products["iscript"] = _add_product(db, b, list_supplier, {
        "name": "iScript Reverse Transcription Supermix (25 × 20 µl)", "catalogue_number": "1708840",
        "category": "Reverse Transcription", "product_type": "kit", "pack_quantity": 25,
        "pack_unit": "reactions", "capacity_basis": "reactions", "nucleic_acid_type": "RNA",
        "downstream_compatibility": ["rt_pcr", "rt_qpcr"],
        "verification_status": "needs_verification",
        "notes": "Catalogue number and 25 × 20 µl reaction count verified from Bio-Rad reagent selector. Per-reaction protocol not seeded.",
    })

    for key, name, cat, unit, size, url, note in [
        ("dntp", "Deoxynucleotide (dNTP) Solution Mix", "N0447S", "µmol each", 8,
         "https://www.neb.com/en-us/products/n0447-deoxynucleotide-dntp-solution-mix", "8 µmol of each dNTP."),
        ("water", "Nuclease-free Water", "B1500", "bottle", 1,
         "https://www.neb.com/en-us/products/b1500-nuclease-free-water", "Pack volume not verified."),
        ("loading_dye", "Gel Loading Dye, Purple (6X)", "B7024S", "ml", 4,
         "https://www.neb.com/en/products/b7024-gel-loading-dye-purple-6x", "4 ml verified from Q5 PCR Kit manual."),
        ("ladder", "Quick-Load Purple 1 kb Plus DNA Ladder", "N0550S", "ml", 1.25,
         "https://www.neb.com/en/products/n0550s-quick-load-purple-1-kb-plus-dna-ladder", "1.25 ml verified from Q5 PCR Kit manual."),
    ]:
        products[key] = _add_product(db, n, list_supplier, {
            "name": name, "catalogue_number": cat, "category": "Reagent/Consumable",
            "product_type": "reagent", "pack_quantity": size, "pack_unit": unit,
            "datasheet_url": url, "verification_status": "verified" if key in ("dntp", "loading_dye", "ladder") else "needs_verification",
            "notes": note,
        })

    products["q5_kit"] = _add_product(db, n, list_supplier, {
        "name": "Q5 High-Fidelity PCR Kit (50 reactions)", "catalogue_number": "E0555S",
        "category": "PCR Kit", "pack_quantity": 50, "pack_unit": "reactions",
        "capacity_basis": "reactions", "downstream_compatibility": ["pcr", "high_fidelity_pcr"],
        "datasheet_url": "https://www.neb.com/en/en/-/media/nebus/files/manuals/manuale0555",
        "verification_status": "verified", "notes": "Contains Q5 2X Master Mix, nuclease-free water, loading dye and ladder.",
        "components": [
            {"name": "Q5 High-Fidelity 2X Master Mix", "quantity": 1.25, "unit": "ml"},
            {"name": "Nuclease-free Water", "quantity": 1.5, "unit": "ml"},
            {"name": "Gel Loading Dye, Purple (6X)", "quantity": 1, "unit": "ml"},
            {"name": "Quick-Load Purple 1 kb Plus DNA Ladder", "quantity": 1, "unit": "vial"},
        ],
    })

    products["ont_lsk"] = _add_product(db, o, list_supplier, {
        "name": "Ligation Sequencing Kit V14", "catalogue_number": "SQK-LSK114",
        "category": "NGS Library Preparation", "pack_quantity": 1, "pack_unit": "kit",
        "capacity_basis": "kit", "nucleic_acid_type": "DNA",
        "sample_types": ["tissue", "blood", "cells", "bacteria"],
        "downstream_compatibility": ["Nanopore", "long_read_sequencing"],
        "instrument_compatibility": ["MinION", "GridION", "PromethION", "oxford_nanopore"],
        "datasheet_url": ONT_LSK114, "protocol_url": ONT_LSK114,
        "verification_status": "verified", "specification_version": "GDE_9161_v114_revAC_24Sep2025",
        "notes": "Compatible with R10.4.1 flow cells (FLO-MIN114). Required companions: EXP-CTL001, EXP-WSH004, NEB E7672S or E7546/M0467. Number of libraries per kit not verified — enter manually.",
    })
    _protocol(db, products["ont_lsk"], "ngs_library_dna", "ONT Ligation Sequencing V14 – DNA",
              "GDE_9161_v114_revAC", ONT_LSK114, verified=True,
              notes="DNA repair/end-prep (E7546); ligation with supplied LNB; cleanup; FLO-MIN114 flow cell.",
              reagents=[], steps=[
                  {"name": "DNA repair and end-prep", "description": "NEBNext Ultra II End Prep / dA-tailing (E7546)."},
                  {"name": "Adapter ligation", "description": "Ligation Adapter supplied with SQK-LSK114; use supplied LNB."},
                  {"name": "Cleanup", "description": "AMPure XP beads supplied with kit."},
                  {"name": "Sequencing", "description": "Load onto R10.4.1 flow cell FLO-MIN114."},
              ])

    products["neb_rna_lib"] = _add_product(db, n, list_supplier, {
        "name": "NEBNext Ultra II Directional RNA Library Prep Kit for Illumina (24 reactions)",
        "catalogue_number": "E7760S", "category": "NGS Library Preparation",
        "pack_quantity": 24, "pack_unit": "reactions", "capacity_basis": "reactions",
        "nucleic_acid_type": "RNA", "sample_types": ["tissue", "cells", "blood", "plant"],
        "downstream_compatibility": ["RNA-seq", "NGS", "Illumina"],
        "instrument_compatibility": ["Illumina"],
        "datasheet_url": NEB_E7760, "protocol_url": NEB_E7760,
        "verification_status": "verified", "specification_version": "Manual v7.0_4/25",
        "storage_condition": "-20°C", "notes": "Stranded (dUTP) RNA-seq. Input 10 ng–1 µg total RNA with poly(A) enrichment or rRNA depletion. Sample purification beads NOT included (use E7765 if required).",
        "price_usd": 1033.0,
        "components": [
            {"name": "First Strand Synthesis Reaction Buffer", "component_number": "E7421A", "quantity": 0.192, "unit": "ml"},
            {"name": "Random Primers", "component_number": "E7422A", "quantity": 0.048, "unit": "ml"},
            {"name": "First Strand Synthesis Enzyme Mix", "component_number": "E7761A", "quantity": 0.048, "unit": "ml"},
            {"name": "Second Strand Synthesis Enzyme Mix", "component_number": "E7425A", "quantity": 0.096, "unit": "ml"},
            {"name": "Second Strand Synthesis Buffer (dUTP)", "component_number": "E7426A", "quantity": 0.192, "unit": "ml"},
            {"name": "USER Enzyme", "component_number": "E7428A", "quantity": 0.072, "unit": "ml"},
            {"name": "Ultra II End Prep Enzyme Mix", "component_number": "E7646A", "quantity": 0.072, "unit": "ml"},
            {"name": "Ultra II End Prep Reaction Buffer", "component_number": "E7647A", "quantity": 0.168, "unit": "ml"},
            {"name": "Ultra II Ligation Master Mix", "component_number": "E7648A", "quantity": 0.72, "unit": "ml"},
            {"name": "Ultra II Q5 Master Mix", "component_number": "E7649A", "quantity": 0.6, "unit": "ml"},
            {"name": "Ligation Enhancer", "component_number": "E7374A", "quantity": 0.024, "unit": "ml"},
            {"name": "Strand Specificity Reagent", "component_number": "E7766A", "quantity": 0.192, "unit": "ml"},
        ],
    })
    _protocol(db, products["neb_rna_lib"], "ngs_library_rna", "NEBNext Ultra II Directional RNA – stranded mRNA / rRNA-depleted",
              "Manual v7.0_4/25", NEB_E7760, verified=True, notes="Workflows differ by enrichment method; per-reaction volumes must be read from the appropriate manual section.",
              steps=[
                  {"name": "mRNA enrichment or rRNA depletion", "description": "Poly(A) module E7490 or rRNA depletion kit; select explicitly."},
                  {"name": "Fragmentation and first-strand synthesis", "description": "Random primers + First Strand Synthesis Enzyme Mix."},
                  {"name": "Second-strand synthesis (dUTP)", "description": "Strand-specific workflow."},
                  {"name": "End repair / dA-tailing", "description": "NEBNext Ultra II End Prep."},
                  {"name": "Adapter ligation and indexing", "description": "Ligation Master Mix + index primers."},
                  {"name": "USER treatment and PCR enrichment", "description": "Strand specificity reagent + Q5 Master Mix."},
                  {"name": "Cleanup and quantification", "description": "Beads sold separately; Qubit or NEBNext Library Quant E7630."},
              ])

    products["mrna_module"] = _add_product(db, n, list_supplier, {
        "name": "NEBNext Poly(A) mRNA Magnetic Isolation Module (24 reactions)",
        "catalogue_number": "E7490S", "category": "NGS Library Preparation",
        "pack_quantity": 24, "pack_unit": "reactions", "capacity_basis": "reactions",
        "nucleic_acid_type": "RNA", "downstream_compatibility": ["RNA-seq", "NGS"],
        "instrument_compatibility": ["Illumina"], "verification_status": "verified",
        "datasheet_url": "https://www.neb.com/en/products/e7490-nebnext-poly-a-mrna-magnetic-isolation-module",
        "notes": "1–5 µg total RNA input per manufacturer brochure.",
    })
    products["lib_quant"] = _add_product(db, n, list_supplier, {
        "name": "NEBNext Library Quant Kit for Illumina (100 reactions)",
        "catalogue_number": "E7630S", "category": "NGS Quantification",
        "pack_quantity": 100, "pack_unit": "reactions", "capacity_basis": "reactions",
        "downstream_compatibility": ["NGS", "Illumina"], "verification_status": "verified",
        "datasheet_url": "https://www.neb.com/en/products/e7630-nebnext-library-quant-kit-for-illumina",
        "notes": "100/500 reactions (E7630S/L).",
    })

    # Inventory: intentionally includes an expired lot to verify exclusion rules.
    for key, batch, qty, expiry, location in [
        ("dneasy", "DN-2025-04", 18, date.today() + timedelta(days=180), "Fridge A"),
        ("taq_2x", "TQ-2025-11", 65, date.today() + timedelta(days=300), "Freezer 2"),
        ("sybr", "SY-2024-01", 12, date.today() - timedelta(days=45), "Freezer 2"),
        ("loading_dye", "LD-2025-06", 3, date.today() + timedelta(days=400), "Bench"),
    ]:
        db.add(Inventory(
            org_id=org.id, product_id=products[key].id, batch_number=batch,
            quantity_on_hand=qty, unit=products[key].pack_unit, expiry_date=expiry,
            location=location, supplier_id=local_supplier.id,
        ))

    db.add(AuditLog(
        action="seed_database", entity_type="system",
        details={
            "products_seeded": len(products),
            "price_policy": "All prices manually entered; not verified supplier quotations.",
            "exchange_rate_verified": False,
        },
    ))
    db.commit()


def ensure_manufacturer_protocols(db: Session) -> int:
    """Add manufacturer protocols that may be missing from an existing database.

    Databases created before these protocols were catalogued already contain the
    products, so they would otherwise never receive the new records: seed_database
    exits as soon as a user exists.  This function is intentionally idempotent and
    only inserts a protocol when the same product/name pair is absent.
    """
    added = 0

    def add_if_missing(product, workflow_code, name, version, source, **kwargs):
        nonlocal added
        if product is None:
            return
        workflow = db.query(Workflow).filter(Workflow.code == workflow_code).first()
        if workflow is None:
            return
        existing = db.query(Protocol).filter(
            Protocol.product_id == product.id, Protocol.name == name
        ).first()
        if existing is not None:
            return
        _protocol(db, product, workflow_code, name, version, source, **kwargs)
        added += 1

    quick_load_taq = db.query(Product).filter(Product.catalogue_number == "M0271S").first()
    add_if_missing(
        quick_load_taq,
        "pcr",
        "Quick-Load Taq 2X Master Mix – manufacturer protocol",
        "NEB M0271 protocol",
        "https://www.neb.com/en/protocols/protocol-for-quick-load-taq-2x-master-mix-m0271",
        reaction_volume_ul=25,
        mastermix_x=2,
        notes=(
            "Reaction composition (25 µl: 12.5 µl 2X master mix, 0.5 µl each "
            "10 µM primer, template, water to 25 µl) and cycling conditions are "
            "from the NEB M0271 protocol. The product pack size remains unverified."
        ),
        reagents=[
            {"name": "Quick-Load Taq 2X Master Mix", "role": "mastermix",
             "volume_per_reaction_ul": 12.5},
            {"name": "Forward primer (10 µM)", "role": "primer",
             "volume_per_reaction_ul": 0.5, "final_concentration": 0.2,
             "concentration_unit": "µM"},
            {"name": "Reverse primer (10 µM)", "role": "primer",
             "volume_per_reaction_ul": 0.5, "final_concentration": 0.2,
             "concentration_unit": "µM"},
            {"name": "Template DNA", "role": "template", "is_variable_volume": True},
            {"name": "Nuclease-free water", "role": "water", "is_variable_volume": True},
        ],
        steps=[
            {"name": "Reaction setup",
             "description": "Combine 12.5 µl 2X master mix, 0.5 µl each 10 µM primer, template and nuclease-free water to 25 µl."},
            {"name": "Initial denaturation", "temperature_c": "95°C", "duration": "30 seconds"},
            {"name": "30 cycles — denaturation", "temperature_c": "95°C", "duration": "15–30 seconds"},
            {"name": "30 cycles — annealing", "temperature_c": "45–68°C", "duration": "15–60 seconds"},
            {"name": "30 cycles — extension", "temperature_c": "68°C", "duration": "1 minute per kb"},
            {"name": "Final extension", "temperature_c": "68°C", "duration": "5 minutes"},
        ],
    )

    iscript = db.query(Product).filter(Product.catalogue_number == "1708840").first()
    add_if_missing(
        iscript,
        "rt_pcr",
        "iScript Reverse Transcription Supermix – 20 µl reaction",
        "Bio-Rad 10020178/4106228",
        "https://www.bio-rad.com/webroot/web/pdf/lsr/literature/10020178.pdf",
        reaction_volume_ul=20,
        mastermix_x=5,
        notes=(
            "Use 15 µl 5X iScript supermix with 5 µl RNA (up to 1 µg total RNA) "
            "for a 20 µl reaction; adjust with nuclease-free water when the RNA "
            "volume is lower. Priming 25°C/5 min, reverse transcription 46°C/20 min, "
            "RT inactivation 95°C/1 min, optional hold 4°C."
        ),
        reagents=[
            {"name": "iScript Reverse Transcription Supermix (5X)", "role": "mastermix",
             "volume_per_reaction_ul": 15},
            {"name": "RNA template", "role": "template", "volume_per_reaction_ul": 5,
             "is_variable_volume": True},
            {"name": "Nuclease-free water", "role": "water", "is_variable_volume": True},
        ],
        steps=[
            {"name": "Priming", "temperature_c": "25°C", "duration": "5 minutes"},
            {"name": "Reverse transcription", "temperature_c": "46°C", "duration": "20 minutes"},
            {"name": "RT inactivation", "temperature_c": "95°C", "duration": "1 minute"},
            {"name": "Optional hold", "temperature_c": "4°C", "duration": "hold"},
        ],
    )

    loading_dye = db.query(Product).filter(Product.catalogue_number == "B7024S").first()
    add_if_missing(
        loading_dye,
        "gel_electrophoresis",
        "NEB DNA loading dye – agarose gel detection protocol",
        "NEB B7024 protocol",
        "https://www.neb.com/en-us/protocols/protocol-for-all-dna-loading-dyes-b7024",
        reaction_volume_ul=30,
        notes=(
            "The NEB protocol covers preparation of the loading sample. Agarose "
            "percentage, running voltage, staining and imaging are laboratory-"
            "validated conditions and are not supplied as manufacturer specifications."
        ),
        reagents=[
            {"name": "DNA sample", "role": "template", "is_variable_volume": True},
            {"name": "Gel Loading Dye, Purple (6X)", "role": "reagent",
             "volume_per_reaction_ul": 5},
            {"name": "Nuclease-free water", "role": "water", "is_variable_volume": True},
        ],
        steps=[
            {"name": "Prepare loading sample",
             "description": "For a 30 µl loading sample, mix DNA, 5 µl 6X Gel Loading Dye and nuclease-free water to 30 µl."},
            {"name": "Load the gel",
             "description": "Load the prepared sample into the agarose gel wells alongside the DNA ladder."},
            {"name": "Electrophorese",
             "description": "Run the gel under the laboratory's validated voltage and time; record the conditions."},
            {"name": "Visualise",
             "description": "Image the gel with the validated stain and transilluminator."},
        ],
    )

    if added:
        db.commit()
    return added
