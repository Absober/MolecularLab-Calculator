import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowLeftRight, CheckCircle2, RefreshCw, ShieldAlert, TrendingUp, Wifi, WifiOff,
} from 'lucide-react'
import { api, errorDetail, formatMoney, STATIC_MODE } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import type { ExchangeRate, LiveExchangeRate } from '../lib/types'
import {
  Badge, Button, Card, ErrorBox, Field, Input, Loading, PageHeader, Select, VerificationBadge,
} from '../components/ui'

type RateBasis = 'recorded' | 'live' | 'manual'

function formatRate(rate: number | null | undefined): string {
  if (!rate || !Number.isFinite(rate)) return '—'
  return rate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function CurrencyPage() {
  const { user } = useAuth()
  const canEdit = user?.role === 'admin' || user?.role === 'lab_manager'

  const [rates, setRates] = useState<ExchangeRate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [liveRate, setLiveRate] = useState<LiveExchangeRate | null>(null)
  const [liveLoading, setLiveLoading] = useState(true)
  const [liveError, setLiveError] = useState('')

  const [amount, setAmount] = useState('100')
  const [fromCode, setFromCode] = useState<'USD' | 'TZS'>('USD')
  const [toCode, setToCode] = useState<'USD' | 'TZS'>('TZS')
  const [rateBasis, setRateBasis] = useState<RateBasis>('recorded')
  const [manualRate, setManualRate] = useState('')

  const [newRate, setNewRate] = useState({
    rate: '',
    effective_date: new Date().toISOString().slice(0, 10),
    source: 'manually_entered',
    verified: false,
    note: '',
  })

  async function refreshLive() {
    setLiveLoading(true)
    setLiveError('')
    try {
      const data = await api.liveRate()
      setLiveRate(data)
      setManualRate((current) => current || String(data.rate))
    } catch (err) {
      setLiveError(errorDetail(err))
    } finally {
      setLiveLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    api.rates()
      .then((data) => {
        if (!active) return
        setRates(data)
        if (data[0]) setNewRate((current) => ({ ...current, rate: String(data[0].rate) }))
      })
      .catch((err) => { if (active) setError(errorDetail(err)) })
      .finally(() => { if (active) setLoading(false) })
    void refreshLive()
    return () => { active = false }
    // The page intentionally fetches once on mount; refreshLive is triggered by the refresh button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const recordedRate = rates[0]?.rate ?? 0
  const effectiveRate = rateBasis === 'live'
    ? liveRate?.rate ?? 0
    : rateBasis === 'manual'
      ? Number(manualRate)
      : recordedRate
  const rateReady = Number.isFinite(effectiveRate) && effectiveRate > 0
  const numericAmount = Number(amount)

  const converted = useMemo(() => {
    if (!rateReady || !Number.isFinite(numericAmount) || numericAmount < 0) return null
    if (fromCode === toCode) return numericAmount
    return fromCode === 'USD' && toCode === 'TZS'
      ? numericAmount * effectiveRate
      : numericAmount / effectiveRate
  }, [effectiveRate, fromCode, numericAmount, rateReady, toCode])

  const rateProvenance = rateBasis === 'live' && liveRate
    ? {
        label: 'Live market rate',
        source: liveRate.source,
        date: liveRate.updated_at,
        verified: false,
        note: liveRate.note,
      }
    : rateBasis === 'manual'
      ? {
          label: 'Manual override',
          source: 'Entered on this page',
          date: '',
          verified: false,
          note: 'A manual override is caller-supplied and must be verified before it is used for an official budget.',
        }
      : rates[0]
        ? {
            label: 'Recorded rate',
            source: rates[0].source,
            date: rates[0].effective_date,
            verified: rates[0].verified,
            note: rates[0].note || '',
          }
        : {
            label: 'No recorded rate',
            source: '—',
            date: '',
            verified: false,
            note: 'No exchange rate has been recorded yet.',
          }

  function prefillLiveRate() {
    if (!liveRate) return
    setNewRate((current) => ({
      ...current,
      rate: liveRate.rate.toFixed(2),
      effective_date: new Date().toISOString().slice(0, 10),
      source: `${liveRate.source} (live market rate, unverified)`,
      verified: false,
      note: `Indicative live rate fetched ${liveRate.updated_at}. Confirm with the laboratory's bank or authorised dealer before official use.`,
    }))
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
      <PageHeader
        title="Currency & exchange rates"
        subtitle="Convert between USD and TZS with a live market feed or a recorded laboratory rate. Saved budgets keep the rate used at the time they were created."
      />

      {error && <div className="mb-4"><ErrorBox message={error} /></div>}

      <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <ShieldAlert size={18} className="mt-0.5 shrink-0" />
        <span>
          The seeded/recorded rate is illustrative and <strong>not verified</strong>. The live feed is an indicative
          market mid-rate, not a bank quotation. Confirm with your bank or authorised dealer before preparing official budgets.
        </span>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="space-y-5">
          <Card className="overflow-hidden border-teal-200 bg-gradient-to-br from-teal-50 via-white to-white">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal-700">
                  {liveRate ? <Wifi size={14} /> : <WifiOff size={14} />} Live currency rate
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-navy-900">
                  {liveLoading && !liveRate
                    ? 'Fetching…'
                    : liveRate
                      ? `1 USD = ${formatRate(liveRate.rate)} TZS`
                      : 'Unavailable'}
                </p>
                {liveRate && (
                  <p className="mt-1 text-xs text-slate-600">
                    Updated {liveRate.updated_at} ·{' '}
                    <a
                      className="font-semibold text-teal-700 underline decoration-teal-300 underline-offset-2 hover:text-teal-600"
                      href={liveRate.source_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {liveRate.source}
                    </a>
                  </p>
                )}
                <p className="mt-2 max-w-xl text-xs leading-relaxed text-slate-500">
                  {liveRate?.note || 'Fetches a public exchange-rate feed with a fallback source. Live rates are indicative and are never treated as verified bank quotations.'}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-start gap-2">
                <Button variant="ghost" onClick={refreshLive} disabled={liveLoading}>
                  <RefreshCw size={16} className={liveLoading ? 'animate-spin' : ''} /> Refresh
                </Button>
                <Badge tone="amber">Indicative · unverified</Badge>
              </div>
            </div>

            {liveError && <div className="mt-4"><ErrorBox message={`Live rate feed unavailable: ${liveError}`} /></div>}

            {liveRate && (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => setRateBasis('live')}><TrendingUp size={16} /> Use in converter</Button>
                {canEdit && !STATIC_MODE && (
                  <Button variant="ghost" onClick={prefillLiveRate}><CheckCircle2 size={16} /> Prefill rate record</Button>
                )}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-bold text-navy-900">
              <ArrowLeftRight size={18} className="text-teal-500" /> Currency converter
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Amount">
                <Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </Field>
              <Field label="From">
                <Select value={fromCode} onChange={(e) => setFromCode(e.target.value as 'USD' | 'TZS')}>
                  <option>USD</option><option>TZS</option>
                </Select>
              </Field>
              <Field label="To">
                <Select value={toCode} onChange={(e) => setToCode(e.target.value as 'USD' | 'TZS')}>
                  <option>USD</option><option>TZS</option>
                </Select>
              </Field>
              <Field label="Rate basis">
                <Select value={rateBasis} onChange={(e) => setRateBasis(e.target.value as RateBasis)}>
                  <option value="recorded">Recorded ({formatRate(recordedRate)})</option>
                  <option value="live" disabled={!liveRate}>Live ({liveRate ? formatRate(liveRate.rate) : 'unavailable'})</option>
                  <option value="manual">Manual override</option>
                </Select>
              </Field>
            </div>

            {rateBasis === 'manual' && (
              <div className="mt-3 max-w-xs">
                <Field label="USD → TZS rate">
                  <Input type="number" min="0" step="0.01" value={manualRate} onChange={(e) => setManualRate(e.target.value)} />
                </Field>
              </div>
            )}

            <div className="mt-4 rounded-xl bg-navy-900 p-4 text-white">
              <p className="text-xs text-slate-300">{fromCode} → {toCode}</p>
              <p className="mt-1 text-2xl font-bold">
                {converted === null ? '—' : formatMoney(converted, toCode)}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                {rateReady ? `1 USD = ${formatRate(effectiveRate)} TZS` : 'Select or enter a positive rate'}
              </p>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Badge tone={rateProvenance.verified ? 'green' : 'amber'}>
                {rateProvenance.verified ? 'Verified' : 'Unverified'}
              </Badge>
              <span>{rateProvenance.label} · {rateProvenance.source}</span>
              {rateProvenance.date && <span>· {rateProvenance.date}</span>}
            </div>
            {rateProvenance.note && <p className="mt-2 text-xs leading-relaxed text-slate-500">{rateProvenance.note}</p>}
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              The live rate is a public-market indication; the recorded rate is the laboratory's own entry. Neither is a
              bank quotation until it is explicitly verified.
            </p>
          </Card>

          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Rate history</h2>
            {loading ? <Loading label="Loading exchange rates…" /> : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Effective date</th>
                        <th className="px-3 py-2">Pair</th>
                        <th className="px-3 py-2 text-right">Rate</th>
                        <th className="px-3 py-2">Source</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rates.length === 0 && (
                        <tr><td colSpan={5} className="px-3 py-6 text-center text-sm text-slate-500">No recorded rates yet.</td></tr>
                      )}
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
              </>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          {canEdit && !STATIC_MODE ? (
            <Card>
              <h2 className="mb-3 font-bold text-navy-900">Record a new rate</h2>
              <form className="space-y-3" onSubmit={addRate}>
                <Field label="USD → TZS rate">
                  <Input type="number" step="0.01" required value={newRate.rate} onChange={(e) => setNewRate({ ...newRate, rate: e.target.value })} />
                </Field>
                <Field label="Effective date">
                  <Input type="date" required value={newRate.effective_date} onChange={(e) => setNewRate({ ...newRate, effective_date: e.target.value })} />
                </Field>
                <Field label="Source">
                  <Input value={newRate.source} onChange={(e) => setNewRate({ ...newRate, source: e.target.value })} />
                </Field>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={newRate.verified} onChange={(e) => setNewRate({ ...newRate, verified: e.target.checked })} />
                  Mark as verified
                </label>
                <Field label="Note">
                  <textarea
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    rows={3}
                    value={newRate.note}
                    onChange={(e) => setNewRate({ ...newRate, note: e.target.value })}
                  />
                </Field>
                <Button type="submit" className="w-full">Save rate</Button>
              </form>
              <p className="mt-3 text-xs text-slate-500">
                <Badge tone="amber">Provenance</Badge> Manual rates remain visibly marked as unverified unless explicitly confirmed.
              </p>
            </Card>
          ) : (
            <Card>
              <h2 className="mb-2 font-bold text-navy-900">Recording rates</h2>
              <p className="text-sm leading-relaxed text-slate-600">
                {STATIC_MODE
                  ? 'This GitHub Pages demo is a read-only static site. The live converter works in your browser, but saving a new rate needs the full backend.'
                  : 'Only administrators and laboratory managers can record an exchange rate. The live converter is available to every signed-in user.'}
              </p>
            </Card>
          )}

          <Card>
            <h2 className="mb-2 font-bold text-navy-900">How provenance works</h2>
            <ul className="space-y-2 text-sm leading-relaxed text-slate-600">
              <li><strong className="text-navy-900">Live feed:</strong> public-market indication refreshed from a CORS-enabled source, with an automatic fallback.</li>
              <li><strong className="text-navy-900">Recorded rate:</strong> the laboratory's own entry, with its effective date, source and verification status.</li>
              <li><strong className="text-navy-900">Saved budgets:</strong> keep the rate used when the budget was created, so a later rate change does not rewrite history.</li>
              <li><strong className="text-navy-900">Verification:</strong> a market feed or manual entry is not a bank quotation. Mark it verified only after confirmation.</li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  )
}
