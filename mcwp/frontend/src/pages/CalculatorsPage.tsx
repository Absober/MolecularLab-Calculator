import { useEffect, useState } from 'react'
import { Calculator, FlaskConical, Play, Plus, Trash2 } from 'lucide-react'
import { api, errorDetail, formatMoney } from '../lib/api'
import { protocolLabel, protocolVersionLabel } from '../lib/protocols'
import type { CostResult, ExchangeRate, Price, Product, Protocol, WarningItem } from '../lib/types'
import { Badge, Button, Card, ErrorBox, Field, Input, KeyValue, PageHeader, Select, VerificationBadge, WarningList, cx } from '../components/ui'
import SaveCalculationButton from '../components/SaveCalculationButton'

type Tab = 'pcr' | 'extraction' | 'mastermix' | 'gel' | 'sequencing' | 'cost'

interface CostRow {
  name: string
  productId: string
  quantity: string
  packsRequired: string
  packSize: string
  unitCost: string
  currency: 'USD' | 'TZS'
}

const emptyCostRow: CostRow = {
  name: '', productId: '', quantity: '1', packsRequired: '', packSize: '', unitCost: '', currency: 'USD',
}

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'pcr', label: 'PCR / Master Mix' },
  { id: 'extraction', label: 'DNA / RNA Extraction' },
  { id: 'mastermix', label: 'Custom Reagent Mix' },
  { id: 'gel', label: 'Agarose Gel' },
  { id: 'sequencing', label: 'Sequencing' },
  { id: 'cost', label: 'Cost Estimator' },
]

function asWarnings(result: Record<string, unknown>): WarningItem[] {
  const warnings = result.warnings || result.validation_issues || []
  return Array.isArray(warnings) ? warnings as WarningItem[] : []
}

function ComponentsTable({ components }: { components: Array<Record<string, unknown>> }) {
  if (!components.length) return null
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2">Component</th>
            <th className="px-3 py-2">Role</th>
            <th className="px-3 py-2 text-right">µL / reaction</th>
            <th className="px-3 py-2 text-right">Total µL</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {components.map((component, index) => (
            <tr key={`${String(component.name)}-${index}`}>
              <td className="px-3 py-2 font-medium text-navy-900">{String(component.name ?? '—')}</td>
              <td className="px-3 py-2 text-slate-500">{String(component.role ?? '—')}</td>
              <td className="px-3 py-2 text-right">{String(component.volume_per_reaction_ul ?? component.volume_per_preparation_ul ?? '—')}</td>
              <td className="px-3 py-2 text-right">{String(component.total_with_wastage_ul ?? component.total_ul ?? component.total_volume_ul ?? '—')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function CalculatorsPage() {
  const [tab, setTab] = useState<Tab>('pcr')
  const [products, setProducts] = useState<Product[]>([])
  const [protocols, setProtocols] = useState<Protocol[]>([])
  const [rate, setRate] = useState<ExchangeRate | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Record<string, unknown> | null>(null)

  const [samples, setSamples] = useState('10')
  const [replicates, setReplicates] = useState('2')
  const [controls, setControls] = useState('2')
  const [wastage, setWastage] = useState('10')
  const [reactionVolume, setReactionVolume] = useState('20')
  const [mastermixX, setMastermixX] = useState('2')
  const [primerForward, setPrimerForward] = useState('0.5')
  const [primerReverse, setPrimerReverse] = useState('0.5')
  const [templateUl, setTemplateUl] = useState('1')
  const [pipettingWastage, setPipettingWastage] = useState('5')
  const [protocolId, setProtocolId] = useState('')
  const [productId, setProductId] = useState('')
  const [nucleicAcid, setNucleicAcid] = useState('DNA')
  const [sampleType, setSampleType] = useState('blood')

  const [gelVolume, setGelVolume] = useState('50')
  const [gelPercent, setGelPercent] = useState('1.5')
  const [gels, setGels] = useState('1')
  const [samplesPerGel, setSamplesPerGel] = useState('24')
  const [gelProtocolId, setGelProtocolId] = useState('')

  const [platform, setPlatform] = useState('illumina')
  const [targetReads, setTargetReads] = useState('1000000')
  const [readLength, setReadLength] = useState('150')
  const [usableThroughput, setUsableThroughput] = useState('')
  const [flowCellPrice, setFlowCellPrice] = useState('')
  const [libraryKitPrice, setLibraryKitPrice] = useState('')
  const [libraryPackSize, setLibraryPackSize] = useState('')

  const [rateValue, setRateValue] = useState('2600')
  const [shipping, setShipping] = useState('0')
  const [costRows, setCostRows] = useState<CostRow[]>([{ ...emptyCostRow }])

  useEffect(() => {
    Promise.all([api.products({ verification_status: 'verified' }), api.protocols(), api.currentRate()])
      .then(([productData, protocolData, rateData]) => {
        setProducts(productData)
        setProtocols(protocolData)
        setRate(rateData)
        setRateValue(String(rateData.rate))
        const firstPcr = protocolData.find((p) => p.workflow_code?.includes('pcr'))
        if (firstPcr) setProtocolId(String(firstPcr.id))
        const firstGel = protocolData.find((p) => p.workflow_code === 'gel_electrophoresis')
        if (firstGel) setGelProtocolId(String(firstGel.id))
        const firstExtraction = productData.find((p) => p.catalogue_number === '69504')
          || productData.find((p) => p.category.toLowerCase().includes('extraction'))
        if (firstExtraction) setProductId(String(firstExtraction.id))
      })
      .catch((err) => setError(errorDetail(err)))
      .finally(() => setLoading(false))
  }, [])

  const common = {
    samples: Number(samples),
    replicates: Number(replicates),
    controls: Number(controls),
    wastage_pct: Number(wastage) / 100,
  }

  const pcrProtocols = protocols.filter((p) => p.workflow_code?.includes('pcr') || p.workflow_code === 'qpcr')
  const gelProtocols = protocols.filter((p) => p.workflow_code === 'gel_electrophoresis')
  const extractionProducts = products.filter((p) => p.category.toLowerCase().includes('extraction'))
  const selectedProtocol = protocols.find((p) => String(p.id) === protocolId)
  const selectedGelProtocol = protocols.find((p) => String(p.id) === gelProtocolId)

  function updateCostRow(index: number, patch: Partial<CostRow>) {
    setCostRows((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  function chooseCostProduct(index: number, productIdValue: string) {
    const product = products.find((p) => String(p.id) === productIdValue)
    if (!product) return updateCostRow(index, { productId: productIdValue })
    const price: Price | undefined = product.prices?.[0]
    updateCostRow(index, {
      productId: productIdValue,
      name: product.name,
      packsRequired: '1',
      packSize: String(product.pack_quantity),
      unitCost: price ? String(price.amount) : '',
      currency: price?.currency_code === 'TZS' ? 'TZS' : 'USD',
    })
  }

  async function runCalculation() {
    setError('')
    setResult(null)
    try {
      let output: Record<string, unknown>
      if (tab === 'pcr') {
        output = await api.pcr({
          ...common,
          protocol_id: protocolId ? Number(protocolId) : undefined,
          reaction_volume_ul: Number(reactionVolume),
          mastermix_concentration_x: Number(mastermixX),
          forward_primer_ul: Number(primerForward),
          reverse_primer_ul: Number(primerReverse),
          template_ul: Number(templateUl),
          pipetting_wastage_pct: Number(pipettingWastage) / 100,
        })
      } else if (tab === 'extraction') {
        output = await api.extraction({
          ...common,
          nucleic_acid_type: nucleicAcid,
          sample_type: sampleType,
          product_id: Number(productId),
          extraction_method: undefined,
        })
      } else if (tab === 'mastermix') {
        output = await api.mastermix({
          ...common,
          protocol_id: protocolId ? Number(protocolId) : undefined,
          reaction_volume_ul: Number(reactionVolume),
          reagents: [],
        })
      } else if (tab === 'gel') {
        output = await api.gel({
          gel_volume_ml: Number(gelVolume),
          agarose_concentration_pct: Number(gelPercent),
          number_of_gels: Number(gels),
          samples_per_gel: Number(samplesPerGel),
        })
      } else if (tab === 'sequencing') {
        output = await api.sequencing({
          samples: Number(samples),
          target_reads_per_sample: Number(targetReads),
          read_length_bp: Number(readLength),
          platform,
          usable_throughput_reads: usableThroughput ? Number(usableThroughput) : undefined,
          flow_cell_price_usd: flowCellPrice ? Number(flowCellPrice) : undefined,
          library_kit_price_usd: libraryKitPrice ? Number(libraryKitPrice) : undefined,
          library_kit_pack_size: libraryPackSize ? Number(libraryPackSize) : undefined,
          costing_mode: flowCellPrice || libraryKitPrice ? 'in_house' : 'reagent_only',
          exchange_rate: Number(rateValue),
        })
      } else {
        output = await api.estimateCosts({
          samples: Number(samples),
          exchange_rate: Number(rateValue),
          rate_date: new Date().toISOString().slice(0, 10),
          shipping_usd: Number(shipping),
          shipping_currency: 'USD',
          other_usd: 0,
          items: costRows
            .filter((row) => row.name || row.productId)
            .map((row) => ({
              name: row.name || 'Unnamed item',
              product_id: row.productId ? Number(row.productId) : undefined,
              quantity: Number(row.quantity || 0),
              packs_required: row.packsRequired ? Number(row.packsRequired) : 0,
              pack_size: row.packSize ? Number(row.packSize) : undefined,
              unit_cost: Number(row.unitCost || 0),
              currency: row.currency,
            })),
        }) as Record<string, unknown>
      }
      setResult(output)
    } catch (err) {
      setError(errorDetail(err))
    }
  }

  const warnings = result ? asWarnings(result) : []
  const components = result && Array.isArray(result.components) ? result.components as Array<Record<string, unknown>> : []
  const totals = result ? (result as CostResult) : null

  return (
    <>
      <PageHeader
        title="Calculators"
        subtitle="Every volume, pack size and protocol value comes from the selected manufacturer record. Missing specifications are returned as warnings, never replaced with generic assumptions."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() => { setTab(item.id); setResult(null); setError('') }}
            className={cx(
              'rounded-lg border px-3 py-2 text-sm font-semibold transition',
              tab === item.id
                ? 'border-teal-500 bg-teal-500 text-white'
                : 'border-slate-300 bg-white text-slate-600 hover:border-teal-500 hover:text-teal-600',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && <div className="mb-4"><ErrorBox message={error} /></div>}
      {loading ? <div className="text-sm text-slate-500">Loading catalogue…</div> : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <Calculator size={18} className="text-teal-500" />
              <h2 className="font-bold text-navy-900">Inputs</h2>
            </div>

            <div className="space-y-4">
              {(tab === 'pcr' || tab === 'extraction' || tab === 'mastermix' || tab === 'cost') && (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <Field label="Samples"><Input type="number" min="1" value={samples} onChange={(e) => setSamples(e.target.value)} /></Field>
                  <Field label="Replicates"><Input type="number" min="1" value={replicates} onChange={(e) => setReplicates(e.target.value)} /></Field>
                  <Field label="Controls"><Input type="number" min="0" value={controls} onChange={(e) => setControls(e.target.value)} /></Field>
                  <Field label="Wastage %"><Input type="number" min="0" max="100" value={wastage} onChange={(e) => setWastage(e.target.value)} /></Field>
                </div>
              )}

              {(tab === 'pcr' || tab === 'mastermix') && (
                <>
                  <Field label="Manufacturer protocol" hint={selectedProtocol?.source_url ? 'Source: ' + selectedProtocol.source_url : undefined}>
                    <Select value={protocolId} onChange={(e) => setProtocolId(e.target.value)}>
                      <option value="">No protocol selected (values must be verified manually)</option>
                      {pcrProtocols.map((protocol) => (
                        <option key={protocol.id} value={protocol.id}>{protocolLabel(protocol)} — {protocol.name}</option>
                      ))}
                    </Select>
                  </Field>
                  {selectedProtocol && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="teal">{selectedProtocol.manufacturer || 'Manufacturer not recorded'}</Badge>
                      <VerificationBadge status={selectedProtocol.verification_status} />
                      <span className="text-xs text-slate-500">{protocolVersionLabel(selectedProtocol)}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <Field label="Reaction volume (µL)"><Input type="number" value={reactionVolume} onChange={(e) => setReactionVolume(e.target.value)} /></Field>
                    <Field label="Master mix X"><Input type="number" value={mastermixX} onChange={(e) => setMastermixX(e.target.value)} /></Field>
                    <Field label="Forward primer (µL)"><Input type="number" step="0.1" value={primerForward} onChange={(e) => setPrimerForward(e.target.value)} /></Field>
                    <Field label="Reverse primer (µL)"><Input type="number" step="0.1" value={primerReverse} onChange={(e) => setPrimerReverse(e.target.value)} /></Field>
                    <Field label="Template (µL)"><Input type="number" step="0.1" value={templateUl} onChange={(e) => setTemplateUl(e.target.value)} /></Field>
                    <Field label="Pipetting wastage %"><Input type="number" value={pipettingWastage} onChange={(e) => setPipettingWastage(e.target.value)} /></Field>
                  </div>
                </>
              )}

              {tab === 'extraction' && (
                <>
                  <Field label="Extraction kit" hint="A manufacturer-specific kit is required; no generic extraction protocol is substituted.">
                    <Select value={productId} onChange={(e) => setProductId(e.target.value)}>
                      <option value="">Select a kit</option>
                      {extractionProducts.map((product) => (
                        <option key={product.id} value={product.id}>{product.name} · {product.catalogue_number || '—'}</option>
                      ))}
                    </Select>
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Nucleic acid">
                      <Select value={nucleicAcid} onChange={(e) => setNucleicAcid(e.target.value)}><option>DNA</option><option>RNA</option></Select>
                    </Field>
                    <Field label="Sample type"><Input value={sampleType} onChange={(e) => setSampleType(e.target.value)} /></Field>
                  </div>
                </>
              )}

              {tab === 'gel' && (
                <>
                  <Field label="Detection protocol reference" hint="The manufacturer's loading and detection protocol. Gel chemistry inputs remain laboratory-validated values.">
                    <Select value={gelProtocolId} onChange={(e) => setGelProtocolId(e.target.value)}>
                      <option value="">No manufacturer detection protocol selected</option>
                      {gelProtocols.map((protocol) => (
                        <option key={protocol.id} value={protocol.id}>{protocolLabel(protocol)} — {protocol.name}</option>
                      ))}
                    </Select>
                  </Field>
                  {selectedGelProtocol && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="teal">{selectedGelProtocol.manufacturer || 'Manufacturer not recorded'}</Badge>
                      <VerificationBadge status={selectedGelProtocol.verification_status} />
                      <span className="text-xs text-slate-500">{protocolVersionLabel(selectedGelProtocol)}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <Field label="Gel volume (mL)"><Input type="number" value={gelVolume} onChange={(e) => setGelVolume(e.target.value)} /></Field>
                    <Field label="Agarose %"><Input type="number" step="0.1" value={gelPercent} onChange={(e) => setGelPercent(e.target.value)} /></Field>
                    <Field label="Number of gels"><Input type="number" value={gels} onChange={(e) => setGels(e.target.value)} /></Field>
                    <Field label="Samples per gel"><Input type="number" value={samplesPerGel} onChange={(e) => setSamplesPerGel(e.target.value)} /></Field>
                  </div>
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    The selected protocol covers manufacturer-specified loading and handling. Agarose percentage and running conditions are laboratory-validated and must be recorded from your own run.
                  </div>
                </>
              )}

              {tab === 'sequencing' && (
                <>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <Field label="Samples"><Input type="number" value={samples} onChange={(e) => setSamples(e.target.value)} /></Field>
                    <Field label="Target reads / sample"><Input type="number" value={targetReads} onChange={(e) => setTargetReads(e.target.value)} /></Field>
                    <Field label="Read length (bp)"><Input type="number" value={readLength} onChange={(e) => setReadLength(e.target.value)} /></Field>
                    <Field label="Platform">
                      <Select value={platform} onChange={(e) => setPlatform(e.target.value)}>
                        <option value="illumina">Illumina (illustrative)</option>
                        <option value="oxford_nanopore">Oxford Nanopore (illustrative)</option>
                        <option value="pacbio">PacBio (illustrative)</option>
                      </Select>
                    </Field>
                    <Field label="Usable reads / run" hint="Leave blank to use the explicitly unverified illustrative profile."><Input type="number" value={usableThroughput} onChange={(e) => setUsableThroughput(e.target.value)} /></Field>
                    <Field label="Flow cell price (USD)"><Input type="number" value={flowCellPrice} onChange={(e) => setFlowCellPrice(e.target.value)} /></Field>
                    <Field label="Library kit price (USD)"><Input type="number" value={libraryKitPrice} onChange={(e) => setLibraryKitPrice(e.target.value)} /></Field>
                    <Field label="Library kit pack size"><Input type="number" value={libraryPackSize} onChange={(e) => setLibraryPackSize(e.target.value)} /></Field>
                  </div>
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    Platform throughput profiles are illustrative and unverified. Supply a verified usable throughput and current supplier prices for procurement decisions.
                  </div>
                </>
              )}

              {tab === 'cost' && (
                <>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    <Field label="Exchange rate (TZS per USD)"><Input type="number" value={rateValue} onChange={(e) => setRateValue(e.target.value)} /></Field>
                    <Field label="Shipping (USD)"><Input type="number" value={shipping} onChange={(e) => setShipping(e.target.value)} /></Field>
                    <div className="flex items-end"><Button variant="ghost" type="button" onClick={() => rate && setRateValue(String(rate.rate))}>Use recorded rate</Button></div>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-navy-900">Cost items</h3>
                      <Button variant="ghost" type="button" onClick={() => setCostRows((rows) => [...rows, { ...emptyCostRow }])}><Plus size={15} /> Add item</Button>
                    </div>
                    {costRows.map((row, index) => (
                      <div key={index} className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 md:grid-cols-12">
                        <div className="md:col-span-4">
                          <Field label="Product (optional)">
                            <Select value={row.productId} onChange={(e) => chooseCostProduct(index, e.target.value)}>
                              <option value="">Manual item</option>
                              {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
                            </Select>
                          </Field>
                        </div>
                        <div className="md:col-span-3"><Field label="Item name"><Input value={row.name} onChange={(e) => updateCostRow(index, { name: e.target.value })} /></Field></div>
                        <div className="md:col-span-1"><Field label="Qty"><Input type="number" value={row.quantity} onChange={(e) => updateCostRow(index, { quantity: e.target.value })} /></Field></div>
                        <div className="md:col-span-1"><Field label="Packs"><Input type="number" value={row.packsRequired} onChange={(e) => updateCostRow(index, { packsRequired: e.target.value })} /></Field></div>
                        <div className="md:col-span-1"><Field label="Pack"><Input type="number" value={row.packSize} onChange={(e) => updateCostRow(index, { packSize: e.target.value })} /></Field></div>
                        <div className="md:col-span-1"><Field label="Unit cost"><Input type="number" value={row.unitCost} onChange={(e) => updateCostRow(index, { unitCost: e.target.value })} /></Field></div>
                        <div className="flex items-end gap-2 md:col-span-1">
                          <Field label="Currency">
                            <Select value={row.currency} onChange={(e) => updateCostRow(index, { currency: e.target.value as 'USD' | 'TZS' })}>
                              <option>USD</option><option>TZS</option>
                            </Select>
                          </Field>
                          <button className="mb-1 text-slate-400 hover:text-rose-600" onClick={() => setCostRows((rows) => rows.filter((_, i) => i !== index))} aria-label="Remove item"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <Button type="button" onClick={runCalculation} className="w-full"><Play size={16} /> Calculate</Button>
            </div>
          </Card>

          <div className="space-y-5">
            <Card>
              <div className="mb-4 flex items-center gap-2">
                <FlaskConical size={18} className="text-teal-500" />
                <h2 className="font-bold text-navy-900">Result</h2>
              </div>
              {!result ? (
                <p className="py-10 text-center text-sm text-slate-500">Enter inputs and click Calculate.</p>
              ) : (
                <div className="space-y-4">
                  <WarningList warnings={warnings} />
                  {components.length > 0 && <ComponentsTable components={components} />}

                  {Boolean(result.reactions) && <KeyValue label="Total reactions" value={String((result.reactions as Record<string, unknown>).total_reactions ?? '—')} />}
                  {Boolean(result.kit_requirement) && <KeyValue label="Kits required" value={String((result.kit_requirement as Record<string, unknown>).packs_required ?? '—')} />}
                  {Boolean(result.inventory) && <KeyValue label="Kits to purchase" value={String((result.inventory as Record<string, unknown>).kits_to_purchase ?? '—')} />}
                  {result.sequencing_runs !== undefined && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        ['Runs', result.sequencing_runs],
                        ['Flow cells', result.flow_cells_required],
                        ['Libraries', result.libraries_required],
                        ['Reads required', result.reads_required],
                      ].map(([label, value]) => (
                        <div key={String(label)} className="rounded-lg bg-slate-50 p-3">
                          <p className="text-xs text-slate-500">{String(label)}</p>
                          <p className="font-bold text-navy-900">{String(value)}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {result.agarose_g_total !== undefined && <KeyValue label="Total agarose" value={`${String(result.agarose_g_total)} g`} />}

                  {totals && totals.total_usd !== undefined && (
                    <>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="rounded-lg bg-navy-900 p-4 text-white"><p className="text-xs text-slate-300">Total USD</p><p className="text-xl font-bold">{formatMoney(totals.total_usd)}</p></div>
                        <div className="rounded-lg bg-teal-500 p-4 text-white"><p className="text-xs text-teal-50">Total TZS</p><p className="text-xl font-bold">{formatMoney(totals.total_tzs, 'TZS')}</p></div>
                        <div className="rounded-lg bg-slate-100 p-4"><p className="text-xs text-slate-500">Per sample</p><p className="text-xl font-bold text-navy-900">{formatMoney(totals.cost_per_sample_usd)}</p></div>
                      </div>
                      {totals.line_items && totals.line_items.length > 0 && (
                        <div className="overflow-x-auto rounded-lg border border-slate-200">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                              <tr><th className="px-3 py-2">Item</th><th className="px-3 py-2">Currency</th><th className="px-3 py-2 text-right">USD</th><th className="px-3 py-2 text-right">TZS</th></tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {totals.line_items.map((item, index) => (
                                <tr key={index}>
                                  <td className="px-3 py-2">{String(item.name)}</td>
                                  <td className="px-3 py-2 text-slate-500">{String(item.currency)}</td>
                                  <td className="px-3 py-2 text-right">{formatMoney(Number(item.line_cost_usd || 0))}</td>
                                  <td className="px-3 py-2 text-right">{formatMoney(Number(item.line_cost_tzs || 0), 'TZS')}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}

                  <div className="border-t border-slate-200 pt-4">
                    <SaveCalculationButton
                      name={`${tab.toUpperCase()} calculation — ${samples} samples`}
                      workflowCode={tab === 'sequencing' ? 'dna_sequencing' : tab === 'extraction' ? 'dna_extraction' : tab === 'gel' ? 'gel_electrophoresis' : tab === 'cost' ? 'cost_estimate' : 'pcr'}
                      input={{ ...common, tab }}
                      result={result}
                    />
                  </div>
                </div>
              )}
            </Card>

            {(tab === 'pcr' || tab === 'mastermix') && selectedProtocol && (
              <Card>
                <h2 className="font-bold text-navy-900">Selected amplification protocol</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge tone="teal">{selectedProtocol.manufacturer || 'Manufacturer not recorded'}</Badge>
                  <VerificationBadge status={selectedProtocol.verification_status} />
                </div>
                <p className="mt-2 text-sm text-slate-600">{protocolLabel(selectedProtocol)}</p>
                <p className="text-sm text-slate-500">{protocolVersionLabel(selectedProtocol)}</p>
                {selectedProtocol.source_url && (
                  <a className="mt-2 inline-block text-sm font-semibold text-teal-700 underline" href={selectedProtocol.source_url} target="_blank" rel="noreferrer">
                    Manufacturer protocol source
                  </a>
                )}
              </Card>
            )}

            {tab === 'gel' && selectedGelProtocol && (
              <Card>
                <h2 className="font-bold text-navy-900">Selected detection protocol</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge tone="teal">{selectedGelProtocol.manufacturer || 'Manufacturer not recorded'}</Badge>
                  <VerificationBadge status={selectedGelProtocol.verification_status} />
                </div>
                <p className="mt-2 text-sm text-slate-600">{protocolLabel(selectedGelProtocol)}</p>
                <p className="text-sm text-slate-500">{protocolVersionLabel(selectedGelProtocol)}</p>
                {selectedGelProtocol.source_url && (
                  <a className="mt-2 inline-block text-sm font-semibold text-teal-700 underline" href={selectedGelProtocol.source_url} target="_blank" rel="noreferrer">
                    Manufacturer protocol source
                  </a>
                )}
              </Card>
            )}
          </div>
        </div>
      )}
    </>
  )
}
