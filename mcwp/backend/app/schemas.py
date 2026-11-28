from datetime import date
from typing import Any, Optional, List

from pydantic import BaseModel, Field, validator


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    full_name: str


class UserCreate(BaseModel):
    email: str
    full_name: str
    password: str = Field(min_length=8)
    role: str = "researcher"
    org_id: Optional[int] = None


class ReactionRequest(BaseModel):
    samples: int = Field(ge=1)
    replicates: int = Field(default=1, ge=1)
    controls: int = Field(default=0, ge=0)
    wastage_pct: float = Field(default=0.10, ge=0, le=1)


class MasterMixRequest(ReactionRequest):
    protocol_id: Optional[int] = None
    reaction_volume_ul: float = Field(default=20, gt=0, le=200)
    mastermix_concentration_x: float = Field(default=2.0, gt=0)
    forward_primer_ul: float = Field(default=0.5, ge=0)
    reverse_primer_ul: float = Field(default=0.5, ge=0)
    template_ul: float = Field(default=1.0, ge=0)
    pipetting_wastage_pct: float = Field(default=0.05, ge=0, le=1)


class ReagentInput(BaseModel):
    name: str
    role: str = "reagent"
    volume_per_reaction_ul: Optional[float] = None
    stock_concentration: Optional[float] = None
    final_concentration: Optional[float] = None
    concentration_unit: Optional[str] = None
    product_id: Optional[int] = None


class CustomMixRequest(ReactionRequest):
    protocol_id: Optional[int] = None
    reaction_volume_ul: float = Field(default=25, gt=0, le=200)
    reagents: List[ReagentInput] = Field(default_factory=list)
    pipetting_wastage_pct: float = Field(default=0.05, ge=0, le=1)


class ExtractionRequest(BaseModel):
    nucleic_acid_type: str = Field(pattern="^(DNA|RNA)$")
    sample_type: str
    samples: int = Field(ge=1)
    replicates: int = Field(default=1, ge=1)
    controls: int = Field(default=0, ge=0)
    wastage_pct: float = Field(default=0.10, ge=0, le=1)
    extraction_method: Optional[str] = None
    product_id: Optional[int] = None
    elution_volume_ul: Optional[float] = None


class RecommendationRequest(BaseModel):
    workflow_code: str
    nucleic_acid_type: Optional[str] = None
    sample_type: Optional[str] = None
    extraction_method: Optional[str] = None
    downstream: List[str] = Field(default_factory=list)
    platform: Optional[str] = None
    samples: Optional[int] = None


class CostItemInput(BaseModel):
    name: str
    quantity: float = Field(ge=0)
    unit: str = "units"
    packs_required: int = Field(default=0, ge=0)
    pack_size: Optional[float] = None
    unit_cost: float = Field(ge=0)
    currency: str = "USD"
    product_id: Optional[int] = None
    supplier: Optional[str] = None


class CostRequest(BaseModel):
    items: List[CostItemInput] = Field(default_factory=list)
    samples: int = Field(ge=1)
    shipping_usd: float = Field(default=0, ge=0)
    shipping_currency: str = "USD"
    other_usd: float = Field(default=0, ge=0)
    exchange_rate: float = Field(gt=0)
    rate_date: Optional[date] = None


class SequencingRequest(BaseModel):
    samples: int = Field(ge=1)
    target_reads_per_sample: int = Field(ge=1)
    read_length_bp: int = Field(ge=1)
    platform: str
    flow_cell_type: Optional[str] = None
    usable_throughput_reads: Optional[float] = Field(default=None, gt=0)
    utilization_factor: float = Field(default=0.8, gt=0, le=1)
    libraries_per_sample: int = Field(default=1, ge=1)
    library_kit_pack_size: Optional[int] = None
    library_kit_price_usd: Optional[float] = None
    flow_cell_price_usd: Optional[float] = None
    sequencing_kit_price_per_run_usd: Optional[float] = None
    service_price_per_sample_usd: Optional[float] = None
    costing_mode: str = Field(default="reagent_only", pattern="^(reagent_only|in_house|service)$")
    exchange_rate: float = Field(gt=0)
    library_type: Optional[str] = None
    strandedness: Optional[str] = None
    read_configuration: Optional[str] = None


class ProjectCreate(BaseModel):
    name: str
    researcher: Optional[str] = None
    objective: Optional[str] = None
    experiment_date: Optional[date] = None
    org_id: Optional[int] = None
    samples: List[dict] = Field(default_factory=list)
    stages: List[dict] = Field(default_factory=list)


class SaveCalculationRequest(BaseModel):
    name: str
    workflow_code: str
    project_id: Optional[int] = None
    input_data: dict
    result: dict
    exchange_rate_id: Optional[int] = None
    protocol_versions: dict = Field(default_factory=dict)
    price_snapshot: list = Field(default_factory=list)


class ReportCreateRequest(BaseModel):
    experiment_id: int
    filename: Optional[str] = None
    calculation_id: Optional[int] = None
