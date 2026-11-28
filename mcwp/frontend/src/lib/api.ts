import type {
  CostResult,
  ExperimentProject,
  ExchangeRate,
  InventoryItem,
  Product,
  ProductRecommendation,
  Protocol,
  ReportRecord,
  SavedCalculation,
  TokenResponse,
  User,
  WarningItem,
  Workflow,
} from './types'

const TOKEN_KEY = 'mcwp_token'
const API_BASE = import.meta.env.VITE_API_URL || ''

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

export class ApiError extends Error {
  status: number
  detail: unknown

  constructor(status: number, detail: unknown) {
    super(typeof detail === 'string' ? detail : `Request failed (${status})`)
    this.status = status
    this.detail = detail
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  // Retry once if the token changed while a request was in flight. This avoids
  // stale unauthenticated requests winning a race with login/session refresh.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const token = getToken()
    const headers = new Headers(options.headers)
    if (token) headers.set('Authorization', `Bearer ${token}`)
    if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json')

    const response = await fetch(`${API_BASE}${path}`, { ...options, headers })
    if (response.status === 401 && !path.includes('/auth/login') && getToken() !== token) {
      continue
    }
    if (response.status === 401 && !path.includes('/auth/login')) {
      clearToken()
    }
    const contentType = response.headers.get('content-type') || ''
    const payload = contentType.includes('json') ? await response.json() : await response.text()
    if (!response.ok) {
      throw new ApiError(response.status, payload)
    }
    return payload as T
  }
  throw new ApiError(401, 'Session changed while the request was in flight')
}

export const api = {
  login: async (email: string, password: string): Promise<TokenResponse> => {
    const result = await request<TokenResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    setToken(result.access_token)
    return result
  },
  me: () => request<User>('/api/auth/me'),
  logout: () => clearToken(),

  health: () => request<Record<string, string>>('/api/health'),
  products: (params: Record<string, string | number | undefined> = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') query.set(key, String(value))
    })
    return request<Product[]>(`/api/products?${query.toString()}`)
  },
  product: (id: number) => request<Product>(`/api/products/${id}`),
  protocols: (params: Record<string, string | number | undefined> = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') query.set(key, String(value))
    })
    return request<Protocol[]>(`/api/protocols?${query.toString()}`)
  },
  workflows: () => request<Workflow[]>('/api/workflows'),
  manufacturers: () => request<Array<{ id: number; name: string; website?: string; country?: string }>>('/api/manufacturers'),
  suppliers: () => request<Array<Record<string, unknown>>>('/api/suppliers'),
  recommend: (payload: Record<string, unknown>) =>
    request<{ criteria: Record<string, unknown>; recommendations: ProductRecommendation[]; warning: string }>(
      '/api/products/recommend',
      { method: 'POST', body: JSON.stringify(payload) },
    ),

  reactions: (payload: Record<string, unknown>) =>
    request<import('./types').ReactionResult>('/api/calculations/samples', {
      method: 'POST', body: JSON.stringify(payload),
    }),
  pcr: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/api/calculations/pcr', { method: 'POST', body: JSON.stringify(payload) }),
  mastermix: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/api/calculations/mastermix', { method: 'POST', body: JSON.stringify(payload) }),
  extraction: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/api/calculations/extraction', { method: 'POST', body: JSON.stringify(payload) }),
  gel: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/api/calculations/gel', { method: 'POST', body: JSON.stringify(payload) }),
  sequencing: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/api/calculations/sequencing', { method: 'POST', body: JSON.stringify(payload) }),
  estimateCosts: (payload: Record<string, unknown>) =>
    request<CostResult & { warnings?: WarningItem[] }>('/api/costs/estimate', {
      method: 'POST', body: JSON.stringify(payload),
    }),

  experiments: () => request<ExperimentProject[]>('/api/experiments'),
  experiment: (id: number) => request<ExperimentProject>(`/api/experiments/${id}`),
  createExperiment: (payload: Record<string, unknown>) =>
    request<ExperimentProject>('/api/experiments', { method: 'POST', body: JSON.stringify(payload) }),
  updateExperiment: (id: number, payload: Record<string, unknown>) =>
    request<ExperimentProject>(`/api/experiments/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  saveCalculation: (payload: Record<string, unknown>) =>
    request<SavedCalculation>('/api/calculations/save', { method: 'POST', body: JSON.stringify(payload) }),
  calculations: () => request<SavedCalculation[]>('/api/calculations'),
  calculation: (id: number) => request<SavedCalculation>(`/api/calculations/${id}`),

  rates: () => request<ExchangeRate[]>('/api/currency/rates'),
  currentRate: () => request<ExchangeRate>('/api/currency/rates/current'),
  addRate: (payload: Record<string, unknown>) =>
    request<ExchangeRate>('/api/currency/rates', { method: 'POST', body: JSON.stringify(payload) }),
  convert: (payload: Record<string, unknown>) =>
    request<Record<string, unknown>>('/api/currency/convert', { method: 'POST', body: JSON.stringify(payload) }),

  inventory: () => request<InventoryItem[]>('/api/inventory'),
  inventoryAlerts: () =>
    request<{ expired: InventoryItem[]; expiring_within_90_days: InventoryItem[]; low_stock: InventoryItem[]; note: string }>(
      '/api/inventory/alerts',
    ),
  addInventory: (payload: Record<string, unknown>) =>
    request<InventoryItem>('/api/inventory', { method: 'POST', body: JSON.stringify(payload) }),
  procurement: (calculationId: number) =>
    request<Record<string, unknown>>(`/api/inventory/procurement?calculation_id=${calculationId}`),

  reports: (experimentId?: number) =>
    request<ReportRecord[]>(`/api/reports${experimentId ? `?experiment_id=${experimentId}` : ''}`),
  generateReport: (type: 'pdf' | 'excel', payload: Record<string, unknown>) =>
    request<ReportRecord>(`/api/reports/${type}`, { method: 'POST', body: JSON.stringify(payload) }),
  downloadReport: async (report: ReportRecord): Promise<void> => {
    const token = getToken()
    const response = await fetch(`${API_BASE}${report.download_url}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!response.ok) throw new ApiError(response.status, 'Report download failed')
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = report.filename
    anchor.click()
    URL.revokeObjectURL(url)
  },
}

export function errorDetail(error: unknown): string {
  if (error instanceof ApiError) {
    if (typeof error.detail === 'string') return error.detail
    if (Array.isArray(error.detail)) {
      return error.detail.map((item: { msg?: string }) => item.msg || JSON.stringify(item)).join('; ')
    }
    if (error.detail && typeof error.detail === 'object') {
      const detail = error.detail as { message?: string; detail?: string }
      return detail.message || detail.detail || JSON.stringify(detail)
    }
  }
  return error instanceof Error ? error.message : 'Unexpected error'
}

export function formatMoney(value: number | null | undefined, currency: 'USD' | 'TZS' = 'USD'): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return new Intl.NumberFormat('en-TZ', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'TZS' ? 0 : 2,
  }).format(value)
}
