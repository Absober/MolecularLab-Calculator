export interface TokenResponse {
  access_token: string
  token_type: string
  role: string
  full_name: string
}

export interface User {
  id: number
  email: string
  full_name: string
  role: string
  org_id?: number | null
}

export interface Manufacturer {
  id: number
  name: string
  website?: string
  country?: string
}

export interface Category {
  id: number
  code: string
  name: string
  parent_code?: string | null
  sort_order?: number
}

export interface ProductSpecification {
  id?: number
  product_id?: number
  key: string
  value?: string | null
  source_url?: string | null
  verification_status: string
  last_verified?: string | null
  supplier?: string | null
}

export interface Price {
  id: number
  product_id: number
  supplier?: string | null
  currency_code: string
  amount: number
  price_source: string
  quote_date?: string | null
  valid_until?: string | null
  note?: string | null
}

export interface Product {
  id: number
  name: string
  catalogue_number?: string | null
  manufacturer?: string | null
  manufacturer_id: number
  category: string
  category_code?: string | null
  catalogue_source?: 'seeded_baseline' | 'proposed_master_catalogue'
  product_type: string
  pack_size_label?: string | null
  pack_quantity: number
  pack_unit: string
  sample_capacity?: number | null
  capacity_basis?: string | null
  nucleic_acid_type?: string | null
  sample_types: string[]
  extraction_method?: string | null
  downstream_compatibility: string[]
  instrument_compatibility: string[]
  storage_condition?: string | null
  shelf_life?: string | null
  datasheet_url?: string | null
  protocol_url?: string | null
  verification_status: string
  specification_version?: string | null
  notes?: string | null
  is_active: boolean
  components?: Array<Record<string, unknown>>
  prices?: Price[]
  specifications?: ProductSpecification[]
}

export interface ProtocolReagent {
  id?: number
  name: string
  role: string
  volume_per_reaction_ul?: number | null
  stock_concentration?: number | null
  final_concentration?: number | null
  concentration_unit?: string | null
  is_variable_volume?: boolean
  included_in_mastermix?: boolean
  notes?: string | null
}

export interface ProtocolStep {
  id?: number
  step_number: number
  name: string
  description?: string | null
  temperature_c?: string | null
  duration?: string | null
  notes?: string | null
}

export interface Protocol {
  id: number
  product_id: number
  product_name?: string | null
  manufacturer?: string | null
  manufacturer_id?: number | null
  workflow_id: number
  workflow_code?: string | null
  name: string
  version: string
  source_url?: string | null
  verification_status: string
  reaction_volume_ul?: number | null
  mastermix_concentration_x?: number | null
  notes?: string | null
  reagents?: ProtocolReagent[]
  steps?: ProtocolStep[]
}

export interface Workflow {
  id: number
  code: string
  name: string
  category: string
  description?: string | null
  requires_sequencing_engine: boolean
}

export interface WarningItem {
  severity: 'error' | 'warning' | 'info' | string
  field: string
  message: string
}

export interface ReactionResult {
  samples: number
  replicates: number
  controls: number
  total_reactions: number
  wastage_reactions: number
  formula: string
  [key: string]: unknown
}

export interface CalculationResult {
  [key: string]: unknown
  warnings?: WarningItem[]
  validation_issues?: WarningItem[]
  protocol?: Record<string, unknown> | null
  totals?: CostResult
  costs?: CostResult
}

export interface CostLine {
  name: string
  manufacturer?: string | null
  catalogue_number?: string | null
  quantity_required?: number | null
  packs_required?: number | null
  pack_size?: number | null
  unit_cost_usd?: number | null
  line_cost_usd: number
  line_cost_tzs?: number | null
  source?: string | null
  [key: string]: unknown
}

export interface CostResult {
  line_items?: CostLine[]
  subtotal_usd: number
  subtotal_tzs: number
  shipping_usd: number
  shipping_tzs: number
  other_usd: number
  other_tzs: number
  total_usd: number
  total_tzs: number
  cost_per_sample_usd: number
  cost_per_sample_tzs: number
  exchange_rate: number
  exchange_rate_date?: string | null
  [key: string]: unknown
}

export interface SavedCalculation {
  id: number
  name: string
  workflow_code: string
  project_id?: number | null
  created_at: string
  totals_usd: number
  totals_tzs: number
  cost_per_sample_usd: number
  cost_per_sample_tzs: number
  exchange_rate?: number | null
  exchange_rate_date?: string | null
  protocol_versions?: Record<string, unknown>
  price_snapshot?: Array<Record<string, unknown>>
  input?: Record<string, unknown>
  result?: Record<string, unknown>
  items?: CostLine[]
}

export interface ExperimentSample {
  id?: number
  sample_type: string
  nucleic_acid_type?: string | null
  count: number
  replicates: number
  controls: number
  sample_volume_ul?: number | null
  notes?: string | null
}

export interface ExperimentStage {
  id?: number
  workflow_id?: number | null
  protocol_id?: number | null
  selected_product_id?: number | null
  configuration?: Record<string, unknown>
  sequence: number
}

export interface ExperimentProject {
  id: number
  name: string
  researcher?: string | null
  objective?: string | null
  experiment_date?: string | null
  status: string
  created_at: string
  org_id?: number | null
  samples: ExperimentSample[]
  stages: ExperimentStage[]
}

export interface ReportRecord {
  id: number
  experiment_id: number
  calculation_id?: number | null
  report_type: string
  filename: string
  generated_at: string
  download_url: string
}

export interface ExchangeRate {
  id: number
  from_code: string
  to_code: string
  rate: number
  effective_date: string
  source: string
  verified: boolean
  note?: string | null
  created_at: string
}

export interface LiveExchangeRate {
  base: string
  quote: string
  rate: number
  updated_at: string
  source: string
  source_url: string
  verified: boolean
  note: string
}

export interface InventoryItem {
  id: number
  product_id: number
  product_name?: string | null
  catalogue_number?: string | null
  batch_number?: string | null
  quantity_on_hand: number
  unit: string
  expiry_date?: string | null
  location?: string | null
  is_expired: boolean
  supplier?: string | null
}

export interface ProductRecommendation {
  product_id: number
  name: string
  catalogue_number?: string | null
  manufacturer?: string | null
  compatible: boolean
  score: number
  reasons: string[]
  incompatible_reasons: string[]
  warnings: WarningItem[]
  verification_status: string
  [key: string]: unknown
}
