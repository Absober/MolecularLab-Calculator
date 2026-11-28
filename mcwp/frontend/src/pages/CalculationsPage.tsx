import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ClipboardList, GitCompareArrows, Receipt } from 'lucide-react'
import { api, errorDetail, formatMoney } from '../lib/api'
import type { CostLine, SavedCalculation } from '../lib/types'
import { Badge, Card, EmptyState, ErrorBox, KeyValue, Loading, PageHeader } from '../components/ui'
import SaveCalculationButton from '../components/SaveCalculationButton'

export default function CalculationsPage() {
  const { id } = useParams()
  const calculationId = id ? Number(id) : null
  const [calculations, setCalculations] = useState<SavedCalculation[]>([])
  const [detail, setDetail] = useState<SavedCalculation | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (calculationId) {
      api.calculation(calculationId)
        .then(setDetail)
        .catch((err) => setError(errorDetail(err)))
        .finally(() => setLoading(false))
    } else {
      api.calculations()
        .then(setCalculations)
        .catch((err) => setError(errorDetail(err)))
        .finally(() => setLoading(false))
    }
  }, [calculationId])

  if (loading) return <Loading label="Loading saved budgets…" />
  if (error) return <ErrorBox message={error} />

  if (calculationId && detail) {
    const totals = (detail.result?.totals || detail.result?.costs || {}) as Record<string, unknown>
    return (
      <>
        <PageHeader
          title={detail.name}
          subtitle={`Workflow: ${detail.workflow_code} · Saved ${new Date(detail.created_at).toLocaleString()}`}
          action={<Link to="/calculations" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-600"><ArrowLeft size={16} /> All budgets</Link>}
        />
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
          <div className="space-y-5">
            <Card>
              <h2 className="mb-3 flex items-center gap-2 font-bold text-navy-900"><Receipt size={18} className="text-teal-500" /> Line items</h2>
              {detail.items?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr><th className="px-3 py-2">Item</th><th className="px-3 py-2">Cat. no.</th><th className="px-3 py-2 text-right">Packs</th><th className="px-3 py-2 text-right">USD</th><th className="px-3 py-2 text-right">TZS</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detail.items.map((item: CostLine, index) => (
                        <tr key={index}>
                          <td className="px-3 py-2"><p className="font-medium">{item.name}</p><p className="text-xs text-slate-500">{item.manufacturer || '—'}</p></td>
                          <td className="px-3 py-2">{item.catalogue_number || '—'}</td>
                          <td className="px-3 py-2 text-right">{String(item.packs_required ?? '—')}</td>
                          <td className="px-3 py-2 text-right">{formatMoney(Number(item.line_cost_usd || 0))}</td>
                          <td className="px-3 py-2 text-right">{formatMoney(Number(item.line_cost_tzs || 0), 'TZS')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <EmptyState title="No line items" description="This saved calculation has no detailed product lines." />}
            </Card>

            <Card>
              <h2 className="mb-3 flex items-center gap-2 font-bold text-navy-900"><GitCompareArrows size={18} className="text-teal-500" /> Reproducibility snapshot</h2>
              <pre className="overflow-x-auto rounded-lg bg-navy-950 p-4 text-xs leading-relaxed text-teal-200">{JSON.stringify({ input: detail.input, result: detail.result }, null, 2)}</pre>
              <div className="mt-4">
                <SaveCalculationButton
                  name={`${detail.name} (copy)`}
                  workflowCode={detail.workflow_code}
                  projectId={detail.project_id}
                  input={detail.input || {}}
                  result={detail.result || {}}
                />
              </div>
            </Card>
          </div>

          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Financial summary</h2>
            <KeyValue label="Subtotal" value={formatMoney(Number(totals.subtotal_usd ?? detail.totals_usd))} />
            <KeyValue label="Shipping" value={formatMoney(Number(totals.shipping_usd ?? 0))} />
            <KeyValue label="Other" value={formatMoney(Number(totals.other_usd ?? 0))} />
            <KeyValue label="Total USD" value={formatMoney(detail.totals_usd)} />
            <KeyValue label="Total TZS" value={formatMoney(detail.totals_tzs, 'TZS')} />
            <KeyValue label="Cost per sample USD" value={formatMoney(detail.cost_per_sample_usd)} />
            <KeyValue label="Cost per sample TZS" value={formatMoney(detail.cost_per_sample_tzs, 'TZS')} />
            <KeyValue label="Exchange rate used" value={detail.exchange_rate ? `1 USD = ${detail.exchange_rate.toLocaleString()} TZS` : 'not recorded'} />
            <KeyValue label="Rate date" value={detail.exchange_rate_date || 'not recorded'} />
            <div className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Saved budgets are not recalculated when the exchange rate changes.</div>
          </Card>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader title="Saved budgets" subtitle="Reproducible calculation snapshots with original inputs, protocol versions, prices and exchange rate." />
      {calculations.length === 0 ? (
        <EmptyState title="No saved budgets" description="Run a calculator and save the result to build a reproducible cost history." />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-3 py-2">Name</th><th className="px-3 py-2">Workflow</th><th className="px-3 py-2 text-right">Total USD</th><th className="px-3 py-2 text-right">Total TZS</th><th className="px-3 py-2">Rate</th><th className="px-3 py-2">Saved</th><th className="px-3 py-2">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {calculations.map((calc) => (
                  <tr key={calc.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2"><Link className="font-semibold text-teal-700 hover:underline" to={`/calculations/${calc.id}`}>{calc.name}</Link></td>
                    <td className="px-3 py-2">{calc.workflow_code}</td>
                    <td className="px-3 py-2 text-right">{formatMoney(calc.totals_usd)}</td>
                    <td className="px-3 py-2 text-right">{formatMoney(calc.totals_tzs, 'TZS')}</td>
                    <td className="px-3 py-2">{calc.exchange_rate ? calc.exchange_rate.toLocaleString() : '—'}</td>
                    <td className="px-3 py-2 text-slate-500">{new Date(calc.created_at).toLocaleDateString()}</td>
                    <td className="px-3 py-2"><Badge tone="teal"><ClipboardList size={12} className="mr-1 inline" />Snapshot</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  )
}
