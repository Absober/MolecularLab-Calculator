import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle, ArrowRight, Calculator, Database, FileBarChart, FlaskConical, PackageCheck,
} from 'lucide-react'
import {
  Bar, BarChart, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { api, errorDetail, formatMoney } from '../lib/api'
import type { CalculationResult, CostLine, ExperimentProject, ExchangeRate, InventoryItem, Product, SavedCalculation } from '../lib/types'
import { Badge, Card, EmptyState, ErrorBox, Loading, PageHeader, StatCard } from '../components/ui'

interface Alerts {
  expired: InventoryItem[]
  expiring_within_90_days: InventoryItem[]
  low_stock: InventoryItem[]
}

const chartColors = ['#0F9D8F', '#12304F', '#6FD8CB', '#F59E0B', '#0EA5E9', '#8B5CF6']

export default function DashboardPage() {
  const [calculations, setCalculations] = useState<SavedCalculation[]>([])
  const [experiments, setExperiments] = useState<ExperimentProject[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [rate, setRate] = useState<ExchangeRate | null>(null)
  const [alerts, setAlerts] = useState<Alerts | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.calculations(), api.experiments(), api.products(), api.currentRate(), api.inventoryAlerts(),
    ])
      .then(([calculationData, experimentData, productData, rateData, alertData]) => {
        setCalculations(calculationData)
        setExperiments(experimentData)
        setProducts(productData)
        setRate(rateData)
        setAlerts(alertData as Alerts)
      })
      .catch((err) => setError(errorDetail(err)))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loading label="Loading dashboard…" />
  if (error) return <ErrorBox message={error} />

  const latest = calculations[0]
  const latestResult = (latest?.result || {}) as CalculationResult
  const totals = (latestResult.totals || latestResult.costs) as SavedCalculation | CalculationResult | undefined
  const lineItems = Array.isArray((totals as { line_items?: CostLine[] })?.line_items)
    ? (totals as { line_items: CostLine[] }).line_items
    : latest?.items || []

  const workflowTotals = Object.values(calculations.reduce<Record<string, { workflow: string; usd: number }>>((acc, calc) => {
    const key = calc.workflow_code || 'other'
    acc[key] = acc[key] || { workflow: key, usd: 0 }
    acc[key].usd += calc.totals_usd || 0
    return acc
  }, {})).map((item) => ({ ...item, usd: Math.round(item.usd * 100) / 100 }))

  const itemChart = lineItems.slice(0, 6).map((item) => ({
    name: item.name?.toString().slice(0, 26) || 'Item',
    value: Number(item.line_cost_usd || 0),
  }))

  const alertCount = alerts ? alerts.expired.length + alerts.expiring_within_90_days.length : 0

  return (
    <>
      <PageHeader
        title="Planning dashboard"
        subtitle="Saved budgets, catalogue coverage and inventory risk at a glance. All costs remain traceable to the exchange rate used when the budget was saved."
        action={<Link to="/wizard" className="inline-flex items-center gap-2 rounded-lg bg-teal-500 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-400"><FlaskConical size={16} /> New experiment</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Saved budgets" value={String(calculations.length)} sublabel="Reproducible snapshots" />
        <StatCard label="Experiment projects" value={String(experiments.length)} sublabel="Draft and completed plans" tone="teal" />
        <StatCard label="Verified catalogue" value={`${products.filter((p) => p.verification_status === 'verified').length}/${products.length}`} sublabel="Products with checked specifications" tone="teal" />
        <StatCard label="Inventory alerts" value={String(alertCount)} sublabel="Expired or expiring within 90 days" tone="amber" />
      </div>

      {rate && (
        <div className="mt-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2">
            <AlertTriangle size={17} className="mt-0.5 shrink-0" />
            <span>
              Active illustrative rate: <strong>1 USD = {rate.rate.toLocaleString()} TZS</strong> ({rate.effective_date}).
              {rate.verified ? ' Marked verified.' : ' Not verified — confirm with your bank or authorised dealer before official budgets.'}
            </span>
          </div>
          <Link to="/currency" className="text-sm font-semibold underline">Manage rates</Link>
        </div>
      )}

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-navy-900">Budget by workflow</h2>
              <p className="text-xs text-slate-500">Saved USD totals grouped by workflow code</p>
            </div>
            <Calculator size={18} className="text-teal-500" />
          </div>
          {workflowTotals.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workflowTotals} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                  <XAxis dataKey="workflow" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(value: number) => formatMoney(value)} />
                  <Bar dataKey="usd" name="USD" fill="#0F9D8F" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No saved budgets yet" description="Run a calculator and save the result to see workflow cost trends." />}
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-navy-900">Latest budget composition</h2>
              <p className="text-xs text-slate-500">{latest?.name || 'No saved calculation selected'}</p>
            </div>
            <Badge tone={latest ? 'teal' : 'slate'}>{latest?.workflow_code || '—'}</Badge>
          </div>
          {itemChart.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={itemChart} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>
                    {itemChart.map((_, index) => <Cell key={index} fill={chartColors[index % chartColors.length]} />)}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatMoney(value)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState title="No line items recorded" description="Save a cost estimate with line items to visualise the budget composition." />}
        </Card>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-3 font-bold text-navy-900">Recent activity</h2>
          {calculations.length ? (
            <div className="divide-y divide-slate-100">
              {calculations.slice(0, 5).map((calc) => (
                <Link key={calc.id} to={`/calculations/${calc.id}`} className="flex items-center justify-between gap-4 py-3 text-sm hover:text-teal-600">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{calc.name}</p>
                    <p className="text-xs text-slate-500">{calc.workflow_code} · {new Date(calc.created_at).toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatMoney(calc.totals_usd)}</p>
                    <p className="text-xs text-slate-500">{formatMoney(calc.totals_tzs, 'TZS')}</p>
                  </div>
                  <ArrowRight size={16} className="text-slate-400" />
                </Link>
              ))}
            </div>
          ) : <EmptyState title="Nothing saved yet" description="Saved budgets appear here with their original exchange rate and protocol versions." />}
        </Card>

        <div className="space-y-5">
          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Quick actions</h2>
            <div className="space-y-2">
              {[
                { to: '/wizard', label: 'Start experiment wizard', icon: FlaskConical },
                { to: '/calculators', label: 'Open calculators', icon: Calculator },
                { to: '/products', label: 'Browse kit database', icon: Database },
                { to: '/reports', label: 'Generate reports', icon: FileBarChart },
                { to: '/inventory', label: 'Check inventory', icon: PackageCheck },
              ].map((action) => (
                <Link key={action.to} to={action.to} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-navy-900 hover:border-teal-500 hover:bg-teal-50">
                  <action.icon size={16} className="text-teal-500" />
                  {action.label}
                </Link>
              ))}
            </div>
          </Card>
          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Catalogue status</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Total products</span><strong>{products.length}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Verified specs</span><strong className="text-emerald-600">{products.filter((p) => p.verification_status === 'verified').length}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Need verification</span><strong className="text-amber-600">{products.filter((p) => p.verification_status !== 'verified').length}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Low stock items</span><strong>{alerts?.low_stock.length ?? 0}</strong></div>
            </div>
          </Card>
        </div>
      </div>
    </>
  )
}
