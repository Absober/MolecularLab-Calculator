"""Relational schema for MCWP.

Schema is portable between SQLite (development) and PostgreSQL (production).
JSON columns are stored as Text to avoid backend-specific JSON dialect issues.
"""
from datetime import datetime, date, timezone

from sqlalchemy import (
    Column, Integer, String, Float, Boolean, Text, DateTime, Date, ForeignKey, JSON, LargeBinary
)
from sqlalchemy.orm import relationship

from .database import Base


def _utcnow():
    """Naive UTC timestamp compatible with SQLite and PostgreSQL DateTime columns."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class TimestampMixin:
    created_at = Column(DateTime, default=_utcnow, nullable=False)


class Organization(Base, TimestampMixin):
    __tablename__ = "organizations"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False, unique=True)
    code = Column(String(40), unique=True)
    country = Column(String(80), default="Tanzania")
    is_active = Column(Boolean, default=True)


class User(Base, TimestampMixin):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    email = Column(String(200), unique=True, index=True, nullable=False)
    full_name = Column(String(200), nullable=False)
    hashed_password = Column(String(300), nullable=False)
    role = Column(String(30), default="researcher")  # admin | researcher | lab_manager
    is_active = Column(Boolean, default=True)
    organization = relationship("Organization")


class Manufacturer(Base, TimestampMixin):
    __tablename__ = "manufacturers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), unique=True, nullable=False)
    website = Column(String(300))
    country = Column(String(80))


class Supplier(Base, TimestampMixin):
    __tablename__ = "suppliers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), unique=True, nullable=False)
    country = Column(String(80), default="Tanzania")
    contact_email = Column(String(200))
    website = Column(String(300))
    is_local = Column(Boolean, default=True)
    note = Column(Text)


class Currency(Base):
    __tablename__ = "currencies"
    code = Column(String(10), primary_key=True)
    name = Column(String(80), nullable=False)
    symbol = Column(String(10))


class ExchangeRate(Base, TimestampMixin):
    __tablename__ = "exchange_rates"
    id = Column(Integer, primary_key=True, index=True)
    from_code = Column(String(10), nullable=False, default="USD")
    to_code = Column(String(10), nullable=False, default="TZS")
    rate = Column(Float, nullable=False)
    effective_date = Column(Date, default=date.today, nullable=False)
    source = Column(String(120), default="manually_entered")
    verified = Column(Boolean, default=False)
    note = Column(Text)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)


class Category(Base):
    """Workflow hierarchy for the proposed master catalogue."""
    __tablename__ = "categories"
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(60), unique=True, nullable=False, index=True)
    name = Column(String(200), nullable=False)
    parent_code = Column(String(60), nullable=True)
    sort_order = Column(Integer, default=0)
    description = Column(Text, nullable=True)


class Product(Base, TimestampMixin):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True, index=True)
    manufacturer_id = Column(Integer, ForeignKey("manufacturers.id"), nullable=False)
    name = Column(String(300), nullable=False)
    catalogue_number = Column(String(80), index=True)
    category = Column(String(80), nullable=False, index=True)
    product_type = Column(String(30), default="kit")  # kit|reagent|consumable|service
    pack_size_label = Column(String(120))
    pack_quantity = Column(Float, nullable=False, default=1)
    pack_unit = Column(String(40), default="preparations")  # preparations|reactions|ml|units|tests
    sample_capacity = Column(Float, nullable=True)
    capacity_basis = Column(String(40), default="preparations")  # preparation vs reaction distinction
    nucleic_acid_type = Column(String(20), nullable=True)  # DNA|RNA|both
    sample_types = Column(JSON, default=list)  # ["blood","tissue",...]
    extraction_method = Column(String(50), nullable=True)  # spin_column|magnetic_beads|manual
    downstream_compatibility = Column(JSON, default=list)  # ["pcr","qPCR","NGS",...]
    instrument_compatibility = Column(JSON, default=list)
    storage_condition = Column(String(120))
    shelf_life = Column(String(120))
    datasheet_url = Column(String(500))
    protocol_url = Column(String(500))
    verification_status = Column(String(30), default="needs_verification")  # verified|needs_verification
    specification_version = Column(String(60))
    notes = Column(Text)
    is_active = Column(Boolean, default=True)
    manufacturer = relationship("Manufacturer")
    components = relationship("ProductComponent", back_populates="product", cascade="all, delete-orphan")
    specifications = relationship("ProductSpecification", back_populates="product", cascade="all, delete-orphan")
    prices = relationship("Price", back_populates="product", cascade="all, delete-orphan")
    protocols = relationship("Protocol", back_populates="product", cascade="all, delete-orphan")


class ProductSpecification(Base):
    """Manufacturer/product/specification level of the master catalogue."""
    __tablename__ = "product_specifications"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    key = Column(String(80), nullable=False)
    value = Column(Text, nullable=True)
    source_url = Column(String(500), nullable=True)
    verification_status = Column(String(30), default="needs_verification")
    last_verified = Column(Date, nullable=True)
    supplier = Column(String(200), nullable=True)
    product = relationship("Product", back_populates="specifications")


class ProductComponent(Base):
    __tablename__ = "product_components"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    name = Column(String(200), nullable=False)
    component_number = Column(String(80))
    quantity = Column(Float, nullable=False)
    unit = Column(String(40), nullable=False)
    storage_condition = Column(String(120))
    notes = Column(Text)
    product = relationship("Product", back_populates="components")


class Workflow(Base):
    __tablename__ = "workflows"
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(60), unique=True, nullable=False)
    name = Column(String(200), nullable=False)
    category = Column(String(80), nullable=False)
    description = Column(Text)
    requires_sequencing_engine = Column(Boolean, default=False)


class Protocol(Base):
    __tablename__ = "protocols"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    workflow_id = Column(Integer, ForeignKey("workflows.id"), nullable=False)
    name = Column(String(250), nullable=False)
    version = Column(String(60), default="1.0")
    source_url = Column(String(500))
    verification_status = Column(String(30), default="needs_verification")
    reaction_volume_ul = Column(Float, nullable=True)
    mastermix_concentration_x = Column(Float, nullable=True)
    notes = Column(Text)
    created_at = Column(DateTime, default=_utcnow, nullable=False)
    product = relationship("Product", back_populates="protocols")
    workflow = relationship("Workflow")
    reagents = relationship("ProtocolReagent", back_populates="protocol", cascade="all, delete-orphan")
    steps = relationship("ProtocolStep", back_populates="protocol", cascade="all, delete-orphan")


class ProtocolStep(Base):
    __tablename__ = "protocol_steps"
    id = Column(Integer, primary_key=True, index=True)
    protocol_id = Column(Integer, ForeignKey("protocols.id"), nullable=False)
    step_number = Column(Integer, nullable=False)
    name = Column(String(200), nullable=False)
    description = Column(Text)
    temperature_c = Column(String(60))
    duration = Column(String(60))
    notes = Column(Text)
    protocol = relationship("Protocol", back_populates="steps")


class ProtocolReagent(Base):
    __tablename__ = "protocol_reagents"
    id = Column(Integer, primary_key=True, index=True)
    protocol_id = Column(Integer, ForeignKey("protocols.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    name = Column(String(200), nullable=False)
    role = Column(String(40), default="reagent")  # mastermix|primer|template|water|reagent|consumable
    volume_per_reaction_ul = Column(Float, nullable=True)
    stock_concentration = Column(Float, nullable=True)
    final_concentration = Column(Float, nullable=True)
    concentration_unit = Column(String(30), nullable=True)
    is_variable_volume = Column(Boolean, default=False)
    included_in_mastermix = Column(Boolean, default=True)
    notes = Column(Text)
    protocol = relationship("Protocol", back_populates="reagents")
    product = relationship("Product")


class Price(Base, TimestampMixin):
    __tablename__ = "prices"
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True)
    currency_code = Column(String(10), nullable=False, default="USD")
    amount = Column(Float, nullable=False)
    price_source = Column(String(50), default="manually_entered")
    quote_date = Column(Date, nullable=True)
    valid_until = Column(Date, nullable=True)
    note = Column(Text)
    product = relationship("Product", back_populates="prices")
    supplier = relationship("Supplier")


class ExperimentProject(Base, TimestampMixin):
    __tablename__ = "experiment_projects"
    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    name = Column(String(250), nullable=False)
    researcher = Column(String(200))
    objective = Column(Text)
    experiment_date = Column(Date, nullable=True)
    status = Column(String(30), default="draft")
    owner = relationship("User")
    samples = relationship("ExperimentSample", back_populates="project", cascade="all, delete-orphan")
    stages = relationship("ExperimentStage", back_populates="project", cascade="all, delete-orphan")
    calculations = relationship("Calculation", back_populates="project", cascade="all, delete-orphan")


class ExperimentSample(Base):
    __tablename__ = "experiment_samples"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("experiment_projects.id"), nullable=False)
    sample_type = Column(String(60), nullable=False)
    nucleic_acid_type = Column(String(20))
    count = Column(Integer, nullable=False, default=1)
    replicates = Column(Integer, default=1)
    controls = Column(Integer, default=0)
    sample_volume_ul = Column(Float, nullable=True)
    notes = Column(Text)
    project = relationship("ExperimentProject", back_populates="samples")


class ExperimentStage(Base):
    __tablename__ = "experiment_stages"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("experiment_projects.id"), nullable=False)
    workflow_id = Column(Integer, ForeignKey("workflows.id"), nullable=True)
    protocol_id = Column(Integer, ForeignKey("protocols.id"), nullable=True)
    selected_product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    configuration = Column(JSON, default=dict)
    sequence = Column(Integer, default=1)
    project = relationship("ExperimentProject", back_populates="stages")
    workflow = relationship("Workflow")


class Calculation(Base, TimestampMixin):
    __tablename__ = "calculations"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("experiment_projects.id"), nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String(250), nullable=False)
    workflow_code = Column(String(60), nullable=False)
    input_snapshot = Column(JSON, nullable=False)
    result_snapshot = Column(JSON, nullable=False)
    protocol_versions = Column(JSON, default=dict)
    price_snapshot = Column(JSON, default=list)
    exchange_rate_id = Column(Integer, ForeignKey("exchange_rates.id"), nullable=True)
    exchange_rate_value = Column(Float, nullable=True)
    exchange_rate_date = Column(Date, nullable=True)
    totals_usd = Column(Float, default=0)
    totals_tzs = Column(Float, default=0)
    cost_per_sample_usd = Column(Float, default=0)
    cost_per_sample_tzs = Column(Float, default=0)
    project = relationship("ExperimentProject", back_populates="calculations")
    items = relationship("CalculationItem", back_populates="calculation", cascade="all, delete-orphan")
    exchange_rate = relationship("ExchangeRate")


class CalculationItem(Base):
    __tablename__ = "calculation_items"
    id = Column(Integer, primary_key=True, index=True)
    calculation_id = Column(Integer, ForeignKey("calculations.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    name = Column(String(250), nullable=False)
    manufacturer = Column(String(200))
    catalogue_number = Column(String(80))
    quantity_required = Column(Float, default=0)
    unit = Column(String(40))
    packs_required = Column(Integer, default=0)
    pack_size = Column(Float, nullable=True)
    unit_cost_usd = Column(Float, default=0)
    line_cost_usd = Column(Float, default=0)
    line_cost_tzs = Column(Float, default=0)
    source = Column(String(80))
    notes = Column(Text)
    calculation = relationship("Calculation", back_populates="items")


class Inventory(Base):
    __tablename__ = "inventory"
    id = Column(Integer, primary_key=True, index=True)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    batch_number = Column(String(80))
    quantity_on_hand = Column(Float, nullable=False, default=0)
    unit = Column(String(40), default="preparations")
    expiry_date = Column(Date, nullable=True)
    location = Column(String(120))
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True)
    updated_at = Column(DateTime, default=_utcnow, onupdate=_utcnow)
    product = relationship("Product")
    supplier = relationship("Supplier")


class SupplierOrder(Base, TimestampMixin):
    __tablename__ = "suppliers_orders"
    id = Column(Integer, primary_key=True, index=True)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=False)
    order_date = Column(Date, default=date.today)
    status = Column(String(40), default="draft")
    total_usd = Column(Float, default=0)
    notes = Column(Text)
    supplier = relationship("Supplier")


class Report(Base, TimestampMixin):
    __tablename__ = "reports"
    id = Column(Integer, primary_key=True, index=True)
    calculation_id = Column(Integer, ForeignKey("calculations.id"), nullable=True)
    experiment_id = Column(Integer, ForeignKey("experiment_projects.id"), nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    generated_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    report_type = Column(String(40))
    file_format = Column(String(10))
    file_path = Column(String(500))
    filename = Column(String(300))
    content = Column(LargeBinary, nullable=True)
    generated_at = Column(DateTime, default=_utcnow, nullable=False)
    calculation = relationship("Calculation")
    experiment = relationship("ExperimentProject")


class AuditLog(Base, TimestampMixin):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(80), nullable=False)
    entity_type = Column(String(80))
    entity_id = Column(Integer, nullable=True)
    details = Column(JSON, default=dict)
