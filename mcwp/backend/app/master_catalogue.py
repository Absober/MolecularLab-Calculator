"""Proposed master molecular-biology catalogue.

This is a structured *coverage list*, not a verified price list. Every product is
deliberately marked `needs_verification`: catalogue numbers, pack sizes,
compatibility, protocols and prices must be checked against current
manufacturer documentation and a supplier quotation before use in costing.

The data is used both by the backend seeder and, via an exported JSON snapshot,
by the static GitHub Pages frontend.
"""
from typing import Any

UNVERIFIED_MANUFACTURER = "Unspecified — verify"

CATEGORIES: list[dict[str, Any]] = [
    {"code": "sample_collection", "name": "Sample collection, preparation and preservation", "parent_code": None, "sort_order": 1},
    {"code": "dna_extraction", "name": "DNA extraction and purification", "parent_code": None, "sort_order": 2},
    {"code": "rna_extraction", "name": "RNA extraction and purification", "parent_code": None, "sort_order": 3},
    {"code": "pcr", "name": "Conventional PCR", "parent_code": None, "sort_order": 4},
    {"code": "cdna", "name": "Reverse transcription and cDNA synthesis", "parent_code": None, "sort_order": 5},
    {"code": "qpcr", "name": "qPCR and digital PCR", "parent_code": None, "sort_order": 6},
    {"code": "sybr_qpcr", "name": "SYBR Green qPCR", "parent_code": "qpcr", "sort_order": 7},
    {"code": "probe_qpcr", "name": "Probe-based qPCR", "parent_code": "qpcr", "sort_order": 8},
    {"code": "dpcr", "name": "Digital PCR", "parent_code": "qpcr", "sort_order": 9},
    {"code": "electrophoresis", "name": "Gel electrophoresis and nucleic acid analysis", "parent_code": None, "sort_order": 10},
    {"code": "cleanup_cloning", "name": "PCR cleanup, DNA cleanup and cloning", "parent_code": None, "sort_order": 11},
    {"code": "ngs_library", "name": "NGS library preparation", "parent_code": None, "sort_order": 12},
    {"code": "dna_library", "name": "DNA library preparation", "parent_code": "ngs_library", "sort_order": 13},
    {"code": "rna_library", "name": "RNA library preparation", "parent_code": "ngs_library", "sort_order": 14},
    {"code": "rna_enrichment", "name": "RNA enrichment and depletion", "parent_code": "ngs_library", "sort_order": 15},
    {"code": "indexing", "name": "Adapters, indexing and multiplexing", "parent_code": "ngs_library", "sort_order": 16},
    {"code": "library_reagents", "name": "Library preparation reagents", "parent_code": "ngs_library", "sort_order": 17},
    {"code": "sequencing", "name": "Sequencing kits, consumables and platforms", "parent_code": None, "sort_order": 18},
    {"code": "illumina_seq", "name": "Illumina sequencing", "parent_code": "sequencing", "sort_order": 19},
    {"code": "nanopore_seq", "name": "Oxford Nanopore sequencing", "parent_code": "sequencing", "sort_order": 20},
    {"code": "pacbio_seq", "name": "PacBio sequencing", "parent_code": "sequencing", "sort_order": 21},
    {"code": "sanger_seq", "name": "Sanger sequencing", "parent_code": "sequencing", "sort_order": 22},
    {"code": "qc", "name": "Nucleic acid quality control and quantification", "parent_code": None, "sort_order": 23},
    {"code": "advanced", "name": "Additional molecular biology workflows", "parent_code": None, "sort_order": 24},
    {"code": "consumables", "name": "Laboratory consumables", "parent_code": None, "sort_order": 25},
]

MANUFACTURERS: list[str] = [
    "Thermo Fisher Scientific", "QIAGEN", "Bio-Rad Laboratories",
    "New England Biolabs", "Promega", "Takara Bio", "Zymo Research",
    "Roche", "Merck", "Agilent Technologies", "Illumina",
    "Oxford Nanopore Technologies", "PacBio", "Beckman Coulter",
    "Macherey-Nagel", "Omega Bio-tek", "Meridian Bioscience",
    "Jena Bioscience", "Eppendorf", "Sartorius", "Cytiva", "Analytik Jena",
    "LGC Biosearch Technologies", "IDT (Integrated DNA Technologies)",
    "Eurofins Genomics", "Macrogen", "BGI Genomics", "GenScript",
    "Azenta Life Sciences", "Biotium", "ABclonal", "TransGen Biotech",
    "Vazyme", "Applied Biological Materials (abm)", "Bioline",
    "KAPA (Roche brand)", "DNA Genotek", "COPAN Diagnostics", "Sarstedt",
    "Greiner Bio-One", "Corning", "DWK Life Sciences", "Axygen", "Labcon",
    "Nippon Genetics", "Applied Biosystems (Thermo Fisher brand)",
    "Invitrogen (Thermo Fisher brand)", UNVERIFIED_MANUFACTURER,
]

_CATEGORY_NAMES = {c["code"]: c["name"] for c in CATEGORIES}
_VERIFY_NOTE = (
    "Proposed master-catalogue entry. Catalogue number, pack size, reagent "
    "components, sample/platform compatibility, protocol, datasheet, shelf life, "
    "supplier and price are NOT verified. Confirm against the current manufacturer "
    "documentation and a supplier quotation before costing or ordering."
)


def P(
    name: str,
    manufacturer: str,
    category_code: str,
    *,
    subcategory: str = "",
    product_type: str = "reagent",
    nucleic_acid_type: str = "",
    sample_types: str = "",
    downstream: str = "",
    platform: str = "",
    pack_size_label: str = "Verify manufacturer pack size",
    notes: str = "",
) -> dict[str, Any]:
    """Build one unverified catalogue record from compact arguments."""
    pack_unit = "units" if product_type in {"consumable", "instrument", "platform"} else "preparations"
    return {
        "name": name.strip(),
        "manufacturer": manufacturer,
        "category": _CATEGORY_NAMES[category_code],
        "subcategory": subcategory,
        "product_type": product_type,
        "nucleic_acid_type": nucleic_acid_type or None,
        "sample_types": [s.strip() for s in sample_types.split("|") if s.strip()],
        "downstream_compatibility": [s.strip() for s in downstream.split("|") if s.strip()],
        "instrument_compatibility": [s.strip() for s in platform.split("|") if s.strip()],
        "pack_size_label": pack_size_label,
        "pack_quantity": 1,
        "pack_unit": pack_unit,
        "verification_status": "needs_verification",
        "notes": f"{_VERIFY_NOTE} {notes}".strip(),
    }


def many(names: str, manufacturer: str, category_code: str, **kwargs: Any) -> list[dict[str, Any]]:
    return [P(line, manufacturer, category_code, **kwargs) for line in names.strip().splitlines() if line.strip()]


PRODUCTS: list[dict[str, Any]] = []

# 1. Sample collection, preparation and preservation
PRODUCTS += many("""
EDTA blood collection tubes
Heparin blood collection tubes
Serum separator tubes
RNA stabilization tubes
Viral transport medium (VTM)
PBS
TE buffer
Tris buffer
Nuclease-free water
RNase-free water
Sterile swabs
Sample collection containers
""", UNVERIFIED_MANUFACTURER, "sample_collection", subcategory="Collection and preservation", product_type="consumable", nucleic_acid_type="both")
PRODUCTS += [P("RNAlater", "Thermo Fisher Scientific", "sample_collection", subcategory="Stabilization", product_type="reagent", nucleic_acid_type="RNA")]
PRODUCTS += [P("DNA/RNA Shield", "Zymo Research", "sample_collection", subcategory="Stabilization", nucleic_acid_type="both")]
PRODUCTS += [P("Universal transport medium (UTM)", "COPAN Diagnostics", "sample_collection", subcategory="Transport", product_type="consumable", nucleic_acid_type="RNA")]
PRODUCTS += [P("Cryovials", "Sarstedt", "sample_collection", subcategory="Storage", product_type="consumable", nucleic_acid_type="both")]

# 2. DNA extraction and purification kits
PRODUCTS += many("""
DNeasy Blood & Tissue Kit
QIAamp DNA Blood Mini Kit
QIAamp DNA Mini Kit
QIAamp DNA Stool Mini Kit
QIAamp Fast DNA Stool Mini Kit
DNeasy PowerSoil Pro Kit
DNeasy PowerWater Kit
DNeasy Plant Mini Kit
DNeasy Plant Pro Kit
QIAamp Viral RNA/DNA-related purification products
MagAttract HMW DNA Kit
""", "QIAGEN", "dna_extraction", subcategory="DNA extraction kit", product_type="kit", nucleic_acid_type="DNA", downstream="PCR|qPCR|NGS")
PRODUCTS += many("""
PureLink Genomic DNA Mini Kit
PureLink Plant Total DNA Purification Kit
MagMAX DNA Multi-Sample Ultra 2.0 Kit
""", "Thermo Fisher Scientific", "dna_extraction", subcategory="DNA extraction kit", product_type="kit", nucleic_acid_type="DNA", downstream="PCR|qPCR|NGS")
PRODUCTS += many("""
Wizard Genomic DNA Purification Kit
Maxwell DNA Purification Kits
""", "Promega", "dna_extraction", subcategory="DNA extraction kit", product_type="kit", nucleic_acid_type="DNA")
PRODUCTS += [P("Monarch Genomic DNA Purification Kit", "New England Biolabs", "dna_extraction", subcategory="DNA extraction kit", product_type="kit", nucleic_acid_type="DNA")]
PRODUCTS += many("""
Quick-DNA Miniprep Plus Kit
Quick-DNA/RNA Viral MagBead Kit
""", "Zymo Research", "dna_extraction", subcategory="DNA extraction kit", product_type="kit", nucleic_acid_type="both")
PRODUCTS += many("""
NucleoSpin Tissue
NucleoSpin Plant II
""", "Macherey-Nagel", "dna_extraction", subcategory="DNA extraction kit", product_type="kit", nucleic_acid_type="DNA")
PRODUCTS += [P("GenElute Genomic DNA Purification Kit", "Merck", "dna_extraction", subcategory="DNA extraction kit", product_type="kit", nucleic_acid_type="DNA")]
PRODUCTS += many("""
Proteinase K
RNase A
ATL buffer
AL buffer
AW1 wash buffer
AW2 wash buffer
AE elution buffer
Guanidine hydrochloride
Guanidinium thiocyanate
SDS
CTAB
Phenol
Chloroform
Isoamyl alcohol
Absolute ethanol
70% ethanol
Isopropanol
TE buffer
Tris-HCl
EDTA
Magnetic silica beads
Silica spin columns
""", UNVERIFIED_MANUFACTURER, "dna_extraction", subcategory="Individual extraction reagent", product_type="reagent", nucleic_acid_type="DNA", notes="Only use with a validated extraction protocol; reagents are not universally interchangeable.")

# 3. RNA extraction and purification kits
PRODUCTS += many("""
RNeasy Mini Kit
RNeasy Plus Mini Kit
RNeasy Plant Mini Kit
RNeasy PowerSoil Total RNA Kit
RNeasy PowerWater Kit
miRNeasy Mini Kit
QIAamp Viral RNA Mini Kit
""", "QIAGEN", "rna_extraction", subcategory="RNA extraction kit", product_type="kit", nucleic_acid_type="RNA", downstream="RT-PCR|qPCR|NGS")
PRODUCTS += many("""
PureLink RNA Mini Kit
TRIzol Reagent
MagMAX mirVana Total RNA Isolation Kit
""", "Thermo Fisher Scientific", "rna_extraction", subcategory="RNA extraction kit", product_type="kit", nucleic_acid_type="RNA", downstream="RT-PCR|qPCR|NGS")
PRODUCTS += many("""
Direct-zol RNA Miniprep Kit
Quick-RNA Miniprep Kit
Quick-RNA Plant Kit
Quick-RNA Fungal/Bacterial Miniprep Kit
""", "Zymo Research", "rna_extraction", subcategory="RNA extraction kit", product_type="kit", nucleic_acid_type="RNA")
PRODUCTS += [P("Monarch Total RNA Miniprep Kit", "New England Biolabs", "rna_extraction", subcategory="RNA extraction kit", product_type="kit", nucleic_acid_type="RNA")]
PRODUCTS += many("""
NucleoSpin RNA Plus
NucleoSpin RNA Plant
""", "Macherey-Nagel", "rna_extraction", subcategory="RNA extraction kit", product_type="kit", nucleic_acid_type="RNA")
PRODUCTS += [P("Maxwell RSC simplyRNA Tissue Kit", "Promega", "rna_extraction", subcategory="RNA extraction kit", product_type="kit", nucleic_acid_type="RNA")]
PRODUCTS += [P("mirVana miRNA Isolation Kit", "Thermo Fisher Scientific", "rna_extraction", subcategory="Small RNA kit", product_type="kit", nucleic_acid_type="RNA")]
PRODUCTS += [P("PureYield RNA Midiprep System", "Promega", "rna_extraction", subcategory="RNA extraction kit", product_type="kit", nucleic_acid_type="RNA")]
PRODUCTS += many("""
TRIzol
Phenol
Chloroform
Guanidinium thiocyanate
β-mercaptoethanol
DTT
RNase-free DNase I
RNase-free water
RNase inhibitor
RNA binding buffer
RNA wash buffer
RNA elution buffer
RNase-free ethanol
RNase decontamination solution
Magnetic RNA purification beads
RNase-free collection tubes
""", UNVERIFIED_MANUFACTURER, "rna_extraction", subcategory="Individual RNA reagent", product_type="reagent", nucleic_acid_type="RNA", notes="Use only with a validated RNase-controlled protocol.")

# 4. Conventional PCR
PRODUCTS += many("""
DreamTaq PCR Master Mix
DreamTaq DNA Polymerase
Platinum II Taq Hot-Start DNA Polymerase
Platinum SuperFi DNA Polymerase
Phusion High-Fidelity DNA Polymerase
""", "Thermo Fisher Scientific", "pcr", subcategory="PCR enzyme or master mix", product_type="kit", nucleic_acid_type="DNA", downstream="PCR")
PRODUCTS += many("""
Taq PCR Master Mix
GoTaq Green Master Mix
GoTaq G2 DNA Polymerase
""", "Promega", "pcr", subcategory="PCR enzyme or master mix", product_type="kit", nucleic_acid_type="DNA", downstream="PCR")
PRODUCTS += many("""
OneTaq DNA Polymerase
OneTaq Quick-Load 2X Master Mix
Q5 High-Fidelity DNA Polymerase
Q5 Hot Start High-Fidelity DNA Polymerase
Taq 2X Master Mix
""", "New England Biolabs", "pcr", subcategory="PCR enzyme or master mix", product_type="kit", nucleic_acid_type="DNA", downstream="PCR")
PRODUCTS += many("""
KAPA Taq DNA Polymerase
KAPA HiFi HotStart ReadyMix
""", "Roche", "pcr", subcategory="PCR enzyme or master mix", product_type="kit", nucleic_acid_type="DNA", downstream="PCR")
PRODUCTS += many("""
EmeraldAmp GT PCR Master Mix
PrimeSTAR GXL DNA Polymerase
Ex Taq DNA Polymerase
SapphireAmp Fast PCR Master Mix
""", "Takara Bio", "pcr", subcategory="PCR enzyme or master mix", product_type="kit", nucleic_acid_type="DNA", downstream="PCR")
PRODUCTS += many("""
SsoAdvanced PCR Supermix
iProof High-Fidelity DNA Polymerase
""", "Bio-Rad Laboratories", "pcr", subcategory="PCR enzyme or master mix", product_type="kit", nucleic_acid_type="DNA", downstream="PCR")
PRODUCTS += many("""
MyTaq DNA Polymerase
MyTaq HS Mix
""", "Meridian Bioscience", "pcr", subcategory="PCR enzyme or master mix", product_type="kit", nucleic_acid_type="DNA", downstream="PCR")
PRODUCTS += many("""
Taq DNA polymerase
High-fidelity DNA polymerase
Hot-start DNA polymerase
dATP
dCTP
dGTP
dTTP
dNTP mix
MgCl₂
PCR buffer
Forward primers
Reverse primers
Nuclease-free water
BSA where specified
Enhancers and GC-rich additives where specified
Positive control DNA
Negative control reagents
PCR-grade mineral oil where required by the method
""", UNVERIFIED_MANUFACTURER, "pcr", subcategory="Individual PCR reagent", product_type="reagent", nucleic_acid_type="DNA", downstream="PCR")

# 5. Reverse transcription and cDNA synthesis
PRODUCTS += many("""
SuperScript IV First-Strand Synthesis System
SuperScript IV VILO Master Mix
High-Capacity cDNA Reverse Transcription Kit
""", "Thermo Fisher Scientific", "cdna", subcategory="cDNA synthesis kit", product_type="kit", nucleic_acid_type="RNA", downstream="qPCR|NGS")
PRODUCTS += many("""
RevertAid First Strand cDNA Synthesis Kit
Maxima H Minus First Strand cDNA Synthesis Kit
""", "Thermo Fisher Scientific", "cdna", subcategory="cDNA synthesis kit", product_type="kit", nucleic_acid_type="RNA")
PRODUCTS += many("""
iScript cDNA Synthesis Kit
iScript Advanced cDNA Synthesis Kit
iScript gDNA Clear cDNA Synthesis Kit
""", "Bio-Rad Laboratories", "cdna", subcategory="cDNA synthesis kit", product_type="kit", nucleic_acid_type="RNA")
PRODUCTS += many("""
GoScript Reverse Transcription System
GoScript Reverse Transcription Mix
""", "Promega", "cdna", subcategory="cDNA synthesis kit", product_type="kit", nucleic_acid_type="RNA")
PRODUCTS += many("""
PrimeScript RT Reagent Kit
PrimeScript II 1st Strand cDNA Synthesis Kit
ReverTra Ace qPCR RT Master Mix
""", "Takara Bio", "cdna", subcategory="cDNA synthesis kit", product_type="kit", nucleic_acid_type="RNA")
PRODUCTS += many("""
LunaScript RT SuperMix Kit
ProtoScript II First Strand cDNA Synthesis Kit
""", "New England Biolabs", "cdna", subcategory="cDNA synthesis kit", product_type="kit", nucleic_acid_type="RNA")
PRODUCTS += many("""
Reverse transcriptase
RNase inhibitor
Oligo(dT) primers
Random hexamers
Gene-specific primers
dNTPs
RT buffer
DTT
RNase-free water
DNase I
Heat-inactivation reagents where applicable
""", UNVERIFIED_MANUFACTURER, "cdna", subcategory="Individual RT reagent", product_type="reagent", nucleic_acid_type="RNA", downstream="qPCR")

# 6. qPCR and dPCR
PRODUCTS += many("""
PowerUp SYBR Green Master Mix
Power SYBR Green PCR Master Mix
PowerTrack SYBR Green Master Mix
""", "Thermo Fisher Scientific", "sybr_qpcr", subcategory="SYBR Green master mix", product_type="kit", nucleic_acid_type="DNA", downstream="qPCR")
PRODUCTS += many("""
SsoAdvanced Universal SYBR Green Supermix
iTaq Universal SYBR Green Supermix
""", "Bio-Rad Laboratories", "sybr_qpcr", subcategory="SYBR Green master mix", product_type="kit", nucleic_acid_type="DNA", downstream="qPCR")
PRODUCTS += many("""
Luna Universal qPCR Master Mix
Luna Universal One-Step RT-qPCR Kit
""", "New England Biolabs", "sybr_qpcr", subcategory="SYBR Green master mix", product_type="kit", nucleic_acid_type="both", downstream="qPCR")
PRODUCTS += many("""
QuantiNova SYBR Green PCR Kit
QuantiNova SYBR Green RT-PCR Kit
""", "QIAGEN", "sybr_qpcr", subcategory="SYBR Green master mix", product_type="kit", nucleic_acid_type="both", downstream="qPCR")
PRODUCTS += many("""
TB Green Premix Ex Taq
TB Green Premix DimerEraser
""", "Takara Bio", "sybr_qpcr", subcategory="SYBR Green master mix", product_type="kit", nucleic_acid_type="DNA", downstream="qPCR")
PRODUCTS += [P("GoTaq qPCR Master Mix", "Promega", "sybr_qpcr", subcategory="SYBR Green master mix", product_type="kit", nucleic_acid_type="DNA", downstream="qPCR")]
PRODUCTS += [P("KAPA SYBR FAST qPCR Master Mix", "Roche", "sybr_qpcr", subcategory="SYBR Green master mix", product_type="kit", nucleic_acid_type="DNA", downstream="qPCR")]
PRODUCTS += [P("FastStart Essential DNA Green Master", "Roche", "sybr_qpcr", subcategory="SYBR Green master mix", product_type="kit", nucleic_acid_type="DNA", downstream="qPCR")]
PRODUCTS += [P("BrightGreen 2X qPCR Master Mix", "Applied Biological Materials (abm)", "sybr_qpcr", subcategory="SYBR Green master mix", product_type="kit", nucleic_acid_type="DNA", downstream="qPCR")]

PRODUCTS += many("""
TaqMan Fast Advanced Master Mix
TaqMan Universal Master Mix II
TaqPath qPCR Master Mix
TaqPath 1-Step RT-qPCR Master Mix
TaqMan Fast Virus 1-Step Master Mix
""", "Thermo Fisher Scientific", "probe_qpcr", subcategory="Probe-based master mix", product_type="kit", nucleic_acid_type="both", downstream="qPCR")
PRODUCTS += many("""
SsoAdvanced Universal Probes Supermix
iTaq Universal Probes Supermix
""", "Bio-Rad Laboratories", "probe_qpcr", subcategory="Probe-based master mix", product_type="kit", nucleic_acid_type="DNA", downstream="qPCR")
PRODUCTS += [P("Luna Universal Probe qPCR Master Mix", "New England Biolabs", "probe_qpcr", subcategory="Probe-based master mix", product_type="kit", nucleic_acid_type="DNA", downstream="qPCR")]
PRODUCTS += [P("QuantiNova Probe PCR Kit", "QIAGEN", "probe_qpcr", subcategory="Probe-based master mix", product_type="kit", nucleic_acid_type="DNA", downstream="qPCR")]
PRODUCTS += [P("KAPA PROBE FAST qPCR Master Mix", "Roche", "probe_qpcr", subcategory="Probe-based master mix", product_type="kit", nucleic_acid_type="DNA", downstream="qPCR")]
PRODUCTS += [P("LightCycler Multiplex RNA Virus Master", "Roche", "probe_qpcr", subcategory="Probe-based master mix", product_type="kit", nucleic_acid_type="RNA", downstream="qPCR")]

PRODUCTS += many("""
QX200 ddPCR Supermix for Probes
QX200 ddPCR EvaGreen Supermix
QX ONE ddPCR reagents
""", "Bio-Rad Laboratories", "dpcr", subcategory="Digital PCR reagent", product_type="kit", nucleic_acid_type="DNA", downstream="dPCR")
PRODUCTS += many("""
QuantStudio Absolute Q reagents
Absolute Q DNA Digital PCR Master Mix
""", "Thermo Fisher Scientific", "dpcr", subcategory="Digital PCR reagent", product_type="kit", nucleic_acid_type="DNA", downstream="dPCR")

PRODUCTS += many("""
SYBR Green dye
TaqMan probes
Hydrolysis probes
Molecular beacons
Fluorescent reference dyes
ROX reference dye
Passive reference dyes
UNG/UDG enzyme
qPCR-grade water
qPCR primers
Positive amplification controls
No-template controls
Reference genes
Standard DNA and RNA templates
""", UNVERIFIED_MANUFACTURER, "qpcr", subcategory="Individual qPCR reagent", product_type="reagent", nucleic_acid_type="both", downstream="qPCR|dPCR")

# 7. Gel electrophoresis and nucleic acid analysis
PRODUCTS += many("""
Agarose
Low-melting-point agarose
TAE buffer
TBE buffer
10X TAE concentrate
10X TBE concentrate
DNA loading dye
RNA loading dye
6X loading buffer
Ethidium bromide
SYBR Safe
GelRed
GelGreen
Midori Green
DNA molecular weight ladder
RNA ladder
Proteinase K
""", UNVERIFIED_MANUFACTURER, "electrophoresis", subcategory="Electrophoresis reagent", product_type="reagent", nucleic_acid_type="both", downstream="gel")
PRODUCTS += many("""
1 kb DNA Ladder
100 bp DNA Ladder
50 bp DNA Ladder
1 kb Plus DNA Ladder
Low Molecular Weight DNA Ladder
High Molecular Weight DNA Ladder
Lambda DNA/HindIII marker
Supercoiled DNA Ladder
RNA Molecular Weight Marker
RNA Century Marker
""", UNVERIFIED_MANUFACTURER, "electrophoresis", subcategory="Ladder or marker", product_type="reagent", nucleic_acid_type="both", downstream="gel")
PRODUCTS += [
    P("GeneRuler DNA Ladder", "Thermo Fisher Scientific", "electrophoresis", subcategory="Ladder or marker", product_type="reagent", nucleic_acid_type="DNA", downstream="gel"),
    P("Quick-Load DNA Ladder", "New England Biolabs", "electrophoresis", subcategory="Ladder or marker", product_type="reagent", nucleic_acid_type="DNA", downstream="gel"),
    P("100 bp DNA Ladder", "Promega", "electrophoresis", subcategory="Ladder or marker", product_type="reagent", nucleic_acid_type="DNA", downstream="gel"),
    P("Precision Plus DNA Standards", "Bio-Rad Laboratories", "electrophoresis", subcategory="Ladder or marker", product_type="reagent", nucleic_acid_type="DNA", downstream="gel"),
    P("TrackIt DNA Ladder", "Thermo Fisher Scientific", "electrophoresis", subcategory="Ladder or marker", product_type="reagent", nucleic_acid_type="DNA", downstream="gel"),
    P("HyperLadder", "Meridian Bioscience", "electrophoresis", subcategory="Ladder or marker", product_type="reagent", nucleic_acid_type="DNA", downstream="gel"),
    P("DirectLoad DNA Ladder", "New England Biolabs", "electrophoresis", subcategory="Ladder or marker", product_type="reagent", nucleic_acid_type="DNA", downstream="gel"),
    P("Agarose products", "Merck", "electrophoresis", subcategory="Agarose", product_type="reagent", nucleic_acid_type="both", downstream="gel"),
    P("GelRed/GelGreen", "Biotium", "electrophoresis", subcategory=" Nucleic acid stain", product_type="reagent", nucleic_acid_type="both", downstream="gel"),
    P("Midori Green", "Nippon Genetics", "electrophoresis", subcategory="Nucleic acid stain", product_type="reagent", nucleic_acid_type="both", downstream="gel"),
    P("SYBR Safe", "Thermo Fisher Scientific", "electrophoresis", subcategory="Nucleic acid stain", product_type="reagent", nucleic_acid_type="DNA", downstream="gel"),
]

# 8. PCR cleanup, DNA cleanup and cloning
PRODUCTS += many("""
QIAquick PCR Purification Kit
QIAquick Gel Extraction Kit
MinElute PCR Purification Kit
""", "QIAGEN", "cleanup_cloning", subcategory="PCR or gel cleanup kit", product_type="kit", nucleic_acid_type="DNA", downstream="NGS|cloning")
PRODUCTS += many("""
Monarch PCR & DNA Cleanup Kit
Monarch DNA Gel Extraction Kit
""", "New England Biolabs", "cleanup_cloning", subcategory="PCR or gel cleanup kit", product_type="kit", nucleic_acid_type="DNA", downstream="NGS|cloning")
PRODUCTS += [P("Wizard SV Gel and PCR Clean-Up System", "Promega", "cleanup_cloning", subcategory="PCR or gel cleanup kit", product_type="kit", nucleic_acid_type="DNA")]
PRODUCTS += [P("PureLink PCR Purification Kit", "Thermo Fisher Scientific", "cleanup_cloning", subcategory="PCR or gel cleanup kit", product_type="kit", nucleic_acid_type="DNA")]
PRODUCTS += [P("NucleoSpin Gel and PCR Clean-up", "Macherey-Nagel", "cleanup_cloning", subcategory="PCR or gel cleanup kit", product_type="kit", nucleic_acid_type="DNA")]
PRODUCTS += [P("DNA Clean & Concentrator", "Zymo Research", "cleanup_cloning", subcategory="PCR or gel cleanup kit", product_type="kit", nucleic_acid_type="DNA")]
PRODUCTS += many("""
AMPure XP Beads
SPRIselect Reagent Kit
""", "Beckman Coulter", "cleanup_cloning", subcategory="Bead cleanup or size selection", product_type="reagent", nucleic_acid_type="DNA", downstream="NGS")
PRODUCTS += [P("KAPA Pure Beads", "Roche", "cleanup_cloning", subcategory="Bead cleanup or size selection", product_type="reagent", nucleic_acid_type="DNA", downstream="NGS")]
PRODUCTS += many("""
Silica magnetic beads
SPRI beads
PEG-based cleanup reagents
Sodium acetate
Ethanol
Isopropanol
Elution buffer
Nuclease-free water
""", UNVERIFIED_MANUFACTURER, "cleanup_cloning", subcategory="Cleanup reagent", product_type="reagent", nucleic_acid_type="DNA")
PRODUCTS += many("""
Restriction enzymes
DNA ligase
T4 DNA Ligase
Gibson Assembly Master Mix
NEBuilder HiFi DNA Assembly Master Mix
DpnI
Exonuclease I
Alkaline phosphatase
""", UNVERIFIED_MANUFACTURER, "cleanup_cloning", subcategory="Cloning and DNA modification", product_type="reagent", nucleic_acid_type="DNA", downstream="cloning")
PRODUCTS += [P("NEBuilder HiFi DNA Assembly Master Mix", "New England Biolabs", "cleanup_cloning", subcategory="Cloning and DNA modification", product_type="kit", nucleic_acid_type="DNA", downstream="cloning")]
PRODUCTS += [P("In-Fusion Cloning Kit", "Takara Bio", "cleanup_cloning", subcategory="Cloning and DNA modification", product_type="kit", nucleic_acid_type="DNA", downstream="cloning")]
PRODUCTS += many("""
TOPO TA Cloning Kit
TOPO Blunt Cloning Kit
""", "Thermo Fisher Scientific", "cleanup_cloning", subcategory="Cloning and DNA modification", product_type="kit", nucleic_acid_type="DNA", downstream="cloning")
PRODUCTS += [P("Competent E. coli cells", "New England Biolabs", "cleanup_cloning", subcategory="Cloning and DNA modification", product_type="reagent", nucleic_acid_type="DNA", downstream="cloning")]
PRODUCTS += many("""
Plasmid miniprep kits
Plasmid midiprep kits
Plasmid maxiprep kits
""", UNVERIFIED_MANUFACTURER, "cleanup_cloning", subcategory="Plasmid purification", product_type="kit", nucleic_acid_type="DNA")

# 9. NGS library preparation
PRODUCTS += many("""
Illumina DNA Prep
Nextera XT DNA Library Preparation Kit
TruSeq DNA PCR-Free
TruSeq DNA Nano
""", "Illumina", "dna_library", subcategory="DNA library kit", product_type="kit", nucleic_acid_type="DNA", downstream="NGS", platform="Illumina")
PRODUCTS += many("""
NEBNext Ultra II DNA Library Prep Kit
NEBNext Ultra II FS DNA Library Prep Kit
NEBNext UltraExpress DNA Library Prep Kit
""", "New England Biolabs", "dna_library", subcategory="DNA library kit", product_type="kit", nucleic_acid_type="DNA", downstream="NGS", platform="Illumina")
PRODUCTS += many("""
KAPA HyperPrep Kit
KAPA HyperPlus Kit
""", "Roche", "dna_library", subcategory="DNA library kit", product_type="kit", nucleic_acid_type="DNA", downstream="NGS", platform="Illumina")
PRODUCTS += many("""
Ion AmpliSeq Library Kit Plus
Ion Xpress Plus Fragment Library Kit
Collibri ES DNA Library Prep Kit
""", "Thermo Fisher Scientific", "dna_library", subcategory="DNA library kit", product_type="kit", nucleic_acid_type="DNA", downstream="NGS")
PRODUCTS += [P("SMARTer ThruPLEX DNA-Seq Kit", "Takara Bio", "dna_library", subcategory="DNA library kit", product_type="kit", nucleic_acid_type="DNA", downstream="NGS")]

PRODUCTS += many("""
Illumina Stranded Total RNA Prep
Illumina RNA Prep with Enrichment
TruSeq Stranded mRNA Library Prep
Ribo-Zero Plus
Ribo-Zero Plus Microbiome
""", "Illumina", "rna_library", subcategory="RNA library kit", product_type="kit", nucleic_acid_type="RNA", downstream="NGS", platform="Illumina")
PRODUCTS += many("""
NEBNext Ultra II Directional RNA Library Prep Kit
NEBNext UltraExpress RNA Library Prep Kit
NEBNext Single Cell/Low Input RNA Library Prep Kit
""", "New England Biolabs", "rna_library", subcategory="RNA library kit", product_type="kit", nucleic_acid_type="RNA", downstream="NGS", platform="Illumina")
PRODUCTS += [P("KAPA RNA HyperPrep Kit", "Roche", "rna_library", subcategory="RNA library kit", product_type="kit", nucleic_acid_type="RNA", downstream="NGS", platform="Illumina")]
PRODUCTS += many("""
SMART-Seq HT Kit
SMART-Seq Stranded Kit
SMARTer Stranded Total RNA-Seq Kit
SMARTer smRNA-Seq Kit
""", "Takara Bio", "rna_library", subcategory="RNA library kit", product_type="kit", nucleic_acid_type="RNA", downstream="NGS")
PRODUCTS += [P("Ion Total RNA-Seq Kit v2", "Thermo Fisher Scientific", "rna_library", subcategory="RNA library kit", product_type="kit", nucleic_acid_type="RNA", downstream="NGS")]

PRODUCTS += many("""
NEBNext Poly(A) mRNA Magnetic Isolation Module
NEBNext rRNA Depletion Kit
NEBNext Globin & rRNA Depletion Kit
""", "New England Biolabs", "rna_enrichment", subcategory="Enrichment or depletion", product_type="kit", nucleic_acid_type="RNA", downstream="NGS")
PRODUCTS += [P("KAPA RNA HyperPrep with RiboErase", "Roche", "rna_enrichment", subcategory="Enrichment or depletion", product_type="kit", nucleic_acid_type="RNA", downstream="NGS")]
PRODUCTS += many("""
Dynabeads mRNA Purification Kit
Dynabeads Oligo(dT)25
""", "Thermo Fisher Scientific", "rna_enrichment", subcategory="Enrichment or depletion", product_type="kit", nucleic_acid_type="RNA", downstream="NGS")

PRODUCTS += many("""
Illumina DNA adapters
Illumina RNA adapters
Unique dual index primers
Single index primers
Nextera Index Kit
TruSeq Index Adapters
""", "Illumina", "indexing", subcategory="Adapter or index", product_type="reagent", nucleic_acid_type="both", downstream="NGS", platform="Illumina")
PRODUCTS += many("""
NEBNext Multiplex Oligos
""", "New England Biolabs", "indexing", subcategory="Adapter or index", product_type="reagent", nucleic_acid_type="both", downstream="NGS")
PRODUCTS += [P("KAPA Dual-Indexed Adapter Kits", "Roche", "indexing", subcategory="Adapter or index", product_type="reagent", nucleic_acid_type="DNA", downstream="NGS")]
PRODUCTS += [P("Ion Xpress Barcode Adapters", "Thermo Fisher Scientific", "indexing", subcategory="Adapter or index", product_type="reagent", nucleic_acid_type="DNA", downstream="NGS")]
PRODUCTS += many("""
Oxford Nanopore Native Barcoding Kits
Oxford Nanopore PCR Barcoding Kits
""", "Oxford Nanopore Technologies", "indexing", subcategory="Adapter or index", product_type="kit", nucleic_acid_type="DNA", downstream="NGS", platform="Oxford Nanopore")

PRODUCTS += many("""
Fragmentation enzyme
Fragmentation buffer
End-repair enzyme mix
dA-tailing enzyme mix
DNA ligase
DNA polymerase
High-fidelity PCR Master Mix
Adapter oligonucleotides
Index primers
Magnetic beads
Size-selection reagents
Library elution buffer
Uracil-DNA glycosylase
""", UNVERIFIED_MANUFACTURER, "library_reagents", subcategory="Library preparation module", product_type="reagent", nucleic_acid_type="both", downstream="NGS", notes="Only combine modules documented as compatible by the manufacturer.")

# 10. Sequencing kits and platforms
PRODUCTS += many("""
Illumina DNA Prep with Enrichment
Illumina RNA Prep with Enrichment
""", "Illumina", "illumina_seq", subcategory="Library preparation", product_type="kit", nucleic_acid_type="both", downstream="NGS", platform="Illumina")
PRODUCTS += many("""
MiSeq reagent kits
NextSeq reagent kits
NextSeq 1000/2000 reagent kits
NovaSeq reagent kits
Flow cells
Sequencing cartridges
Sequencing buffers
Cluster generation reagents
PhiX Control v3
""", "Illumina", "illumina_seq", subcategory="Sequencing consumable", product_type="consumable", downstream="NGS", platform="Illumina", notes="Must be mapped to exact instrument generation and chemistry.")
PRODUCTS += many("""
MiSeq
MiSeq i100
iSeq 100
NextSeq 1000
NextSeq 2000
NovaSeq X
NovaSeq X Plus
""", "Illumina", "illumina_seq", subcategory="Instrument platform", product_type="platform", downstream="NGS", platform="Illumina")

PRODUCTS += many("""
Ligation Sequencing Kit
Rapid Sequencing Kit
Ultra-Long DNA Sequencing Kit
Rapid PCR Barcoding Kit
Native Barcoding Kit
""", "Oxford Nanopore Technologies", "nanopore_seq", subcategory="DNA library kit", product_type="kit", nucleic_acid_type="DNA", downstream="NGS", platform="Oxford Nanopore")
PRODUCTS += many("""
Direct RNA Sequencing Kit
cDNA-PCR Sequencing Kit
PCR-cDNA Barcoding Kit
""", "Oxford Nanopore Technologies", "nanopore_seq", subcategory="RNA library kit", product_type="kit", nucleic_acid_type="RNA", downstream="NGS", platform="Oxford Nanopore")
PRODUCTS += many("""
Flow Cells
Flow Cell Priming Kit
Sequencing buffer
Library beads
Short Fragment Buffer
Loading beads
Adapter mix
Barcoding expansion kits
""", "Oxford Nanopore Technologies", "nanopore_seq", subcategory="Sequencing consumable", product_type="consumable", downstream="NGS", platform="Oxford Nanopore", notes="Map consumables to the exact flow cell and kit chemistry.")
PRODUCTS += many("""
MinION
GridION
PromethION
Flongle
""", "Oxford Nanopore Technologies", "nanopore_seq", subcategory="Instrument platform", product_type="platform", downstream="NGS", platform="Oxford Nanopore")

PRODUCTS += many("""
SMRTbell Prep Kit
SMRTbell prep reagents
SMRTbell cleanup beads
HiFi library preparation reagents
SMRTbell adapter kits
""", "PacBio", "pacbio_seq", subcategory="Library preparation", product_type="kit", nucleic_acid_type="DNA", downstream="NGS", platform="PacBio")
PRODUCTS += many("""
SMRT Cells
Sequel IIe sequencing consumables
Revio sequencing consumables
Sequencing polymerase reagents
Binding kits
Internal control DNA
""", "PacBio", "pacbio_seq", subcategory="Sequencing consumable", product_type="consumable", downstream="NGS", platform="PacBio")
PRODUCTS += many("""
Sequel IIe
Revio
Vega
""", "PacBio", "pacbio_seq", subcategory="Instrument platform", product_type="platform", downstream="NGS", platform="PacBio")

PRODUCTS += many("""
BigDye Terminator v3.1 Cycle Sequencing Kit
BigDye Direct Cycle Sequencing Kit
BigDye Terminator v1.1 Cycle Sequencing Kit
""", "Thermo Fisher Scientific", "sanger_seq", subcategory="Sanger sequencing kit", product_type="kit", nucleic_acid_type="DNA", downstream="Sanger")
PRODUCTS += [P("BigDye XTerminator Purification Kit", "Thermo Fisher Scientific", "sanger_seq", subcategory="Sanger cleanup", product_type="kit", nucleic_acid_type="DNA", downstream="Sanger")]
PRODUCTS += [P("DyeEx 2.0 Spin Kit", "QIAGEN", "sanger_seq", subcategory="Sanger cleanup", product_type="kit", nucleic_acid_type="DNA", downstream="Sanger")]
PRODUCTS += [P("ExoSAP-IT PCR Product Cleanup Reagent", "Thermo Fisher Scientific", "sanger_seq", subcategory="Sanger cleanup", product_type="reagent", nucleic_acid_type="DNA", downstream="Sanger")]

# 11. Quality control and quantification
PRODUCTS += many("""
Qubit dsDNA HS Assay Kit
Qubit dsDNA BR Assay Kit
Qubit RNA HS Assay Kit
Qubit RNA BR Assay Kit
Qubit ssDNA Assay Kit
Quant-iT PicoGreen dsDNA Assay
Quant-iT RiboGreen RNA Assay
""", "Thermo Fisher Scientific", "qc", subcategory="Quantification", product_type="kit", nucleic_acid_type="both")
PRODUCTS += [P("AccuBlue dsDNA Quantitation Kit", "Biotium", "qc", subcategory="Quantification", product_type="kit", nucleic_acid_type="DNA")]
PRODUCTS += many("""
Agilent RNA 6000 Nano Kit
Agilent RNA 6000 Pico Kit
Agilent DNA 1000 Kit
Agilent High Sensitivity DNA Kit
Agilent High Sensitivity RNA ScreenTape
Agilent Genomic DNA ScreenTape
TapeStation D1000 ScreenTape
TapeStation HS D1000 ScreenTape
Fragment Analyzer kits
Femto Pulse DNA analysis kits
""", "Agilent Technologies", "qc", subcategory="Integrity analysis", product_type="kit", nucleic_acid_type="both")
PRODUCTS += many("""
DNA quantification standards
RNA quantification standards
DNA integrity standards
RNA integrity standards
Fluorescent DNA-binding dyes
RNA-binding fluorescent dyes
Library quantification standards
Internal quality controls
NGS library quantification reagents
qPCR-based library quantification standards
""", UNVERIFIED_MANUFACTURER, "qc", subcategory="Quality control reagent", product_type="reagent", nucleic_acid_type="both")

# 12. Advanced workflows
PRODUCTS += many("""
Bacterial DNA kits
16S PCR kits
Metagenomics kits
Fungal DNA extraction kits
Fungal RNA extraction kits
ITS PCR reagents
Plant DNA extraction kits
Plant RNA extraction kits
Plant PCR reagents
Viral DNA extraction kits
Viral RNA extraction kits
Viral RT-PCR kits
Amplicon sequencing kits
Whole-genome sequencing library preparation kits
Target enrichment kits
Hybridization probes
Exome capture kits
Amplicon library preparation and indexing kits
16S rRNA amplification and sequencing kits
Microbial DNA extraction kits
Shotgun library kits
Bisulfite conversion kits
Methylation analysis kits
miRNA extraction kits
miRNA cDNA synthesis kits
Small RNA sequencing kits
Single-cell capture kits
Single-cell barcoding kits
Single-cell library preparation kits
Nanopore library kits
PacBio library kits
Bst polymerase
LAMP master mixes
LAMP primers
RPA kits
RPA enzymes
HDA kits
CRISPR enzymes
Guide RNA
CRISPR detection reagents
""", UNVERIFIED_MANUFACTURER, "advanced", subcategory="Advanced workflow module", product_type="kit", nucleic_acid_type="both", notes="Select only manufacturer-documented, compatible modules for the chosen workflow.")

# 13. Consumables
PRODUCTS += many("""
0.2 mL PCR tubes
0.1 mL PCR tubes
0.5 mL microcentrifuge tubes
1.5 mL microcentrifuge tubes
2.0 mL microcentrifuge tubes
96-well PCR plates
384-well PCR plates
Optical sealing films
PCR plate seals
Filtered pipette tips
RNase-free tips
DNase-free tubes
Serological pipettes
Reservoirs
Deep-well plates
Magnetic bead plates
Spin columns
Collection tubes
Cryovials
Nitrile gloves
Disposable laboratory coats
Nuclease-free water containers
""", UNVERIFIED_MANUFACTURER, "consumables", subcategory="Laboratory consumable", product_type="consumable", nucleic_acid_type="both", notes="Each consumable needs its own verified pack size, unit price, quantity per sample/reaction and wastage factor.")


# A reagent can be proposed in more than one section. Keep one canonical row per
# product/manufacturer pair so the seeder and the static snapshot stay in sync.
_seen_products: set[tuple[str, str]] = set()
_unique_products: list[dict[str, Any]] = []
for _item in PRODUCTS:
    _key = (_item["name"], _item["manufacturer"])
    if _key in _seen_products:
        continue
    _seen_products.add(_key)
    _unique_products.append(_item)
PRODUCTS[:] = _unique_products


def build_product_specifications(item: dict[str, Any]) -> list[dict[str, Any]]:
    """Return the full, explicitly unverified specification record for a product."""
    values: list[tuple[str, str]] = [
        ("Catalogue number", "Not recorded — verify the official SKU"),
        ("Category", item["category"]),
        ("Subcategory", item["subcategory"] or "Not recorded"),
        ("Nucleic acid type", item["nucleic_acid_type"] or "Not verified"),
        ("Sample compatibility", ", ".join(item["sample_types"]) or "Not verified"),
        ("Platform compatibility", ", ".join(item["instrument_compatibility"]) or "Not verified"),
        ("Pack size", item["pack_size_label"]),
        ("Components", "Not recorded — verify kit contents"),
        ("Protocol", "Not recorded — use the current official protocol only"),
        ("Datasheet", "Not recorded — verify the official datasheet"),
        ("Storage conditions", "Not recorded — verify the manufacturer label"),
        ("Shelf life", "Not recorded — verify the manufacturer label"),
        ("Supplier", "Not recorded — obtain current supplier details"),
        ("Price", "Not recorded — obtain a current supplier quotation"),
        ("Currency", "Not recorded — confirm USD or TZS with the supplier"),
        ("Last verified", "Not verified"),
        ("Availability", "Unverified — confirm current availability"),
    ]
    return [
        {
            "key": key,
            "value": value,
            "source_url": None,
            "verification_status": "needs_verification",
        }
        for key, value in values
    ]


def build_static_catalogue() -> dict[str, Any]:
    """Return a JSON-serialisable snapshot for the static frontend."""
    manufacturers = [
        {"id": index + 1, "name": name, "website": None, "country": None}
        for index, name in enumerate(MANUFACTURERS)
    ]
    manufacturer_ids = {m["name"]: m["id"] for m in manufacturers}
    categories = [
        {
            "id": index + 1,
            "code": c["code"],
            "name": c["name"],
            "parent_code": c["parent_code"],
            "sort_order": c["sort_order"],
        }
        for index, c in enumerate(CATEGORIES)
    ]
    products = []
    for index, item in enumerate(PRODUCTS, start=10001):
        products.append({
            "id": index,
            "name": item["name"],
            "catalogue_number": None,
            "manufacturer": item["manufacturer"],
            "manufacturer_id": manufacturer_ids[item["manufacturer"]],
            "catalogue_source": "proposed_master_catalogue",
            "category": item["category"],
            "category_code": next(c["code"] for c in CATEGORIES if c["name"] == item["category"]),
            "product_type": item["product_type"],
            "pack_size_label": item["pack_size_label"],
            "pack_quantity": item["pack_quantity"],
            "pack_unit": item["pack_unit"],
            "sample_capacity": None,
            "capacity_basis": "not verified",
            "nucleic_acid_type": item["nucleic_acid_type"],
            "sample_types": item["sample_types"],
            "extraction_method": None,
            "downstream_compatibility": item["downstream_compatibility"],
            "instrument_compatibility": item["instrument_compatibility"],
            "storage_condition": None,
            "shelf_life": None,
            "datasheet_url": None,
            "protocol_url": None,
            "verification_status": item["verification_status"],
            "specification_version": None,
            "notes": item["notes"],
            "is_active": True,
            "prices": [],
            "components": [],
            "specifications": build_product_specifications(item),
        })
    return {
        "manufacturers": manufacturers,
        "categories": categories,
        "products": products,
        "generated_from": "mcwp/backend/app/master_catalogue.py",
        "warning": "Proposed master catalogue. All records are unverified; confirm catalogue numbers, specifications and prices before use.",
    }
