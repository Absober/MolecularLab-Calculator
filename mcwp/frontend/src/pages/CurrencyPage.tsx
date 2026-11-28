import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeftRight, ShieldAlert } from 'lucide-react'
import { api, errorDetail, formatMoney } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import type { ExchangeRate } from '../lib/types'
import { Badge, Button, Card, ErrorBox, Field, Input, Loading, PageHeader, VerificationBadge } from '../components/ui'

export default function CurrencyPage() {
  const { user } = useAuth()
  const canEdit = user?.role === 'admin' || user?.role === 'lab_manager'
  const [rates, setRates] = useState<ExchangeRate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [conversion, setConversion] = useState<Record<string, unknown> | null>(null)
  const [form, setForm] = useState({ amount: '100', from_code: 'USD', to_code: 'TZS', rate: '' })
  const [newRate, setNewRate] = useState({ rate: '', effective_date: new Date().toISOString().slice(0, 10), source: 'manually_entered', verified: false, note: '' })

  useEffect(() => {
    api.rates()
      .then((data) => {
        setRates(data)
        if (data[0]) setNewRate((current) => ({ ...current, rate: String(data[0].rate) }))
      })
      .catch((err) => setError(errorDetail(err)))
      .finally(() => setLoading(false))
  }, [])

  async function convert(event: FormEvent) {
    event.preventDefault()
    setError('')
    try {
      setConversion(await api.convert({
        amount: Number(form.amount),
        from_code: form.from_code,
        to_code: form.to_code,
        rate: form.rate ? Number(form.rate) : undefined,
      }))
    } catch (err) {
      setError(errorDetail(err))
    }
  }

  async function addRate(event: FormEvent) {
    event.preventDefault()
    setError('')
    try {
      await api.addRate({
        from_code: 'USD', to_code: 'TZS',
        rate: Number(newRate.rate),
        effective_date: newRate.effective_date,
        source: newRate.source,
        verified: newRate.verified,
        note: newRate.note || undefined,
      })
      setRates(await api.rates())
    } catch (err) {
      setError(errorDetail(err))
    }
  }

  return (
    <>
      <PageHeader title="Currency & exchange rates" subtitle="Dual USD/TZS costing with explicit rate provenance. Saved budgets keep the rate used at the time they were created." />

      {error && <div className="mb-4"><ErrorBox message={error} /></div>}

      <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <ShieldAlert size={18} className="mt-0.5 shrink-0" />
        <span>The seeded rate is illustrative and <strong>not verified</strong>. Confirm the rate with your bank or authorised dealer before preparing official budgets.</span>
      </div>

      {loading ? <Loading label="Loading exchange rates…" /> : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <div className="space-y-5">
            <Card>
              <h2 className="mb-3 font-bold text-navy-900">Rate history</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr><th className="px-3 py-2">Effective date</th><th className="px-3 py-2">Pair</th><th className="px-3 py-2 text-right">Rate</th><th className="px-3 py-2">Source</th><th className="px-3 py-2">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rates.map((rate) => (
                      <tr key={rate.id}>
                        <td className="px-3 py-2">{rate.effective_date}</td>
                        <td className="px-3 py-2">{rate.from_code} → {rate.to_code}</td>
                        <td className="px-3 py-2 text-right font-semibold">{rate.rate.toLocaleString()}</td>
                        <td className="px-3 py-2">{rate.source}</td>
                        <td className="px-3 py-2"><VerificationBadge status={rate.verified ? 'verified' : 'needs_verification'} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rates[0]?.note && <p className="mt-3 text-xs leading-relaxed text-slate-500">{rates[0].note}</p>}
            </Card>

            <Card>
              <h2 className="mb-3 flex items-center gap-2 font-bold text-navy-900"><ArrowLeftRight size={18} className="text-teal-500" /> Converter</h2>
              <form className="grid gap-3 sm:grid-cols-5 sm:items-end" onSubmit={convert}>
                <Field label="Amount"><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
                <Field label="From">
                  <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={form.from_code} onChange={(e) => setForm({ ...form, from_code: e.target.value })}><option>USD</option><option>TZS</option></select>
                </Field>
                <Field label="To">
                  <select className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={form.to_code} onChange={(e) => setForm({ ...form, to_code: e.target.value })}><option>USD</option><option>TZS</option></select>
                </Field>
                <Field label="Override rate"><Input type="number" placeholder="optional" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} /></Field>
                <Button type="submit">Convert</Button>
              </form>
              {conversion && (
                <div className="mt-4 rounded-lg bg-navy-900 p-4 text-white">
                  <p className="text-xs text-slate-300">Converted amount</p>
                  <p className="text-2xl font-bold">{formatMoney(Number(conversion.converted_amount || 0), conversion.to_code === 'TZS' ? 'TZS' : 'USD')}</p>
                  <p className="mt-1 text-xs text-slate-300">
                    Rate {String(conversion.rate)} · {String(conversion.rate_source)} · {conversion.rate_verified ? 'verified' : 'unverified'}
                  </p>
                </div>
              )}
            </Card>
          </div>

          {canEdit && (
            <Card>
              <h2 className="mb-3 font-bold text-navy-900">Record a new rate</h2>
              <form className="space-y-3" onSubmit={addRate}>
                <Field label="USD → TZS rate"><Input type="number" step="0.01" required value={newRate.rate} onChange={(e) => setNewRate({ ...newRate, rate: e.target.value })} /></Field>
                <Field label="Effective date"><Input type="date" required value={newRate.effective_date} onChange={(e) => setNewRate({ ...newRate, effective_date: e.target.value })} /></Field>
                <Field label="Source"><Input value={newRate.source} onChange={(e) => setNewRate({ ...newRate, source: e.target.value })} /></Field>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={newRate.verified} onChange={(e) => setNewRate({ ...newRate, verified: e.target.checked })} /> Mark as verified</label>
                <Field label="Note"><textarea className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" rows={3} value={newRate.note} onChange={(e) => setNewRate({ ...newRate, note: e.target.value })} /></Field>
                <Button type="submit" className="w-full">Save rate</Button>
              </form>
              <p className="mt-3 text-xs text-slate-500"><Badge tone="amber">Provenance</Badge> Manual rates remain visibly marked as unverified unless explicitly confirmed.</p>
            </Card>
          )}
        </div>
      )}
    </>
  )
}
