import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, FlaskConical, Sparkles } from 'lucide-react'
import { api, errorDetail, formatMoney } from '../lib/api'
import { protocolLabel, protocolVersionLabel } from '../lib/protocols'
import type { CostResult, ExchangeRate, Product, ProductRecommendation, Protocol, WarningItem, Workflow } from '../lib/types'
import {
  Badge, Button, Card, ErrorBox, Field, Input, KeyValue, PageHeader, Select, Textarea, VerificationBadge, WarningList, cx,
} from '../components/ui'

const steps = [
  { title: 'Project', description: 'Name, researcher and objective' },
  { title: 'Samples', description: 'Counts, replicates and controls' },
  { title: 'Extraction', description: 'Manufacturer kit and protocol' },
  { title: 'Amplification', description: 'PCR / RT-PCR / qPCR protocol' },
  { title: 'Detection', description: 'Gel or real-time detection' },
  { title: 'Sequencing', description: 'Optional run planning' },
  { title: 'Review & save', description: 'Cost, save and report' },
]

interface SampleRow {
  sample_type: string
  nucleic_acid_type: string
  count: string
  replicates: string
  controls: string
}

interface CostLineInput {
  name: string
  quantity: number
  packs_required: number
  pack_size: number | undefined
  unit_cost: number
  currency: 'USD' | 'TZS'
  product_id?: number
}

export default function WizardPage() {
  const [step, setStep] = useState(1)
  const [products, setProducts] = useState<Product[]>([])
  const [protocols, setProtocols] = useState<Protocol[]>([])
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [rate, setRate] = useState<ExchangeRate | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [name, setName] = useState('')
  const [researcher, setResearcher] = useState('')
  const [objective, setObjective] = useState('')
  const [experimentDate, setExperimentDate] = useState(new Date().toISOString().slice(0, 10))
  const [samples, setSamples] = useState<SampleRow[]>([{
    sample_type: 'blood', nucleic_acid_type: 'DNA', count: '10', replicates: '2', controls: '2',
  }])
  const [wastage, setWastage] = useState('10')

  const [extractionProductId, setExtractionProductId] = useState('')
  const [extractionResult, setExtractionResult] = useState<Record<string, unknown> | null>(null)
  const [recommendations, setRecommendations] = useState<ProductRecommendation[]>([])

  const [pcrProtocolId, setPcrProtocolId] = useState('')
  const [reactionVolume, setReactionVolume] = useState('20')
  const [pcrResult, setPcrResult] = useState<Record<string, unknown> | null>(null)

  const [detection, setDetection] = useState<'gel' | 'qpcr'>('gel')
  const [gelVolume, setGelVolume] = useState('50')
  const [gelPercent, setGelPercent] = useState('1.5')
  const [gels, setGels] = useState('1')
  const [gelProtocolId, setGelProtocolId] = useState('')
  const [qpcrProtocolId, setQpcrProtocolId] = useState('')
  const [detectionResult, setDetectionResult] = useState<Record<string, unknown> | null>(null)

  const [includeSequencing, setIncludeSequencing] = useState(false)
  const [platform, setPlatform] = useState('illumina')
  const [targetReads, setTargetReads] = useState('1000000')
  const [readLength, setReadLength] = useState('150')
  const [usableThroughput, setUsableThroughput] = useState('')
  const [sequencingResult, setSequencingResult] = useState<Record<string, unknown> | null>(null)

  const [costResult, setCostResult] = useState<CostResult | null>(null)
  const [savedProjectId, setSavedProjectId] = useState<number | null>(null)
  const [savedCalculationId, setSavedCalculationId] = useState<number | null>(null)

  useEffect(() => {
    Promise.all([api.products({ verification_status: 'verified' }), api.protocols(), api.workflows(), api.currentRate()])
      .then(([productData, protocolData, workflowData, rateData]) => {
        setProducts(productData)
        setProtocols(protocolData)
        setWorkflows(workflowData)
        setRate(rateData)
        const extraction = productData.find((p) => p.catalogue_number === '69504') || productData.find((p) => p.category.toLowerCase().includes('extraction'))
        if (extraction) setExtractionProductId(String(extraction.id))
        const pcr = protocolData.find((p) => p.workflow_code === 'pcr')
        if (pcr) setPcrProtocolId(String(pcr.id))
        const qpcr = protocolData.find((p) => p.workflow_code === 'qpcr')
        if (qpcr) setQpcrProtocolId(String(qpcr.id))
        const gel = protocolData.find((p) => p.workflow_code === 'gel_electrophoresis')
        if (gel) setGelProtocolId(String(gel.id))
      })
      .catch((err) => setError(errorDetail(err)))
      .finally(() => setLoading(false))
  }, [])

  const extractionProducts = products.filter((p) => p.category.toLowerCase().includes('extraction'))
  const pcrProtocols = protocols.filter((p) => ['pcr', 'hot_start_pcr', 'high_fidelity_pcr', 'rt_pcr'].includes(p.workflow_code || ''))
  const qpcrProtocols = protocols.filter((p) => ['qpcr', 'rt_qpcr'].includes(p.workflow_code || ''))
  const gelProtocols = protocols.filter((p) => p.workflow_code === 'gel_electrophoresis')

  const selectedPcrProtocol = protocols.find((p) => String(p.id) === pcrProtocolId)
  const selectedGelProtocol = protocols.find((p) => String(p.id) === gelProtocolId)
  const selectedQpcrProtocol = protocols.find((p) => String(p.id) === qpcrProtocolId)
  const selectedDetectionProtocol = detection === 'gel' ? selectedGelProtocol : selectedQpcrProtocol

  const totalSamples = samples.reduce((sum, row) => sum + Number(row.count || 0), 0)
  const totalSampleReactions = samples.reduce((sum, row) => sum + Number(row.count || 0) * Number(row.replicates || 1) + Number(row.controls || 0), 0)
  const wastageReactions = Math.ceil(totalSampleReactions * (1 + Number(wastage) / 100))

  function updateSample(index: number, patch: Partial<SampleRow>) {
    setSamples((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  function collectWarnings(): WarningItem[] {
    const all: WarningItem[] = []
    for (const result of [extractionResult, pcrResult, detectionResult, sequencingResult]) {
      if (!result) continue
      const warnings = (result.warnings || result.validation_issues) as WarningItem[] | undefined
      if (Array.isArray(warnings)) all.push(...warnings)
    }
    return all
  }

  async function calculateStep() {
    setError('')
    setBusy(true)
    try {
      if (step === 3) {
        if (!extractionProductId) throw new Error('Select a manufacturer-specific extraction kit.')
        setExtractionResult(await api.extraction({
          nucleic_acid_type: samples[0]?.nucleic_acid_type || 'DNA',
          sample_type: samples[0]?.sample_type || 'unknown',
          samples: totalSamples,
          replicates: 1,
          controls: 0,
          wastage_pct: Number(wastage) / 100,
          product_id: Number(extractionProductId),
        }))
      } else if (step === 4) {
        if (!pcrProtocolId) throw new Error('Select a manufacturer protocol for amplification.')
        setPcrResult(await api.pcr({
          samples: totalSamples,
          replicates: 1,
          controls: 0,
          wastage_pct: Number(wastage) / 100,
          protocol_id: Number(pcrProtocolId),
          reaction_volume_ul: Number(reactionVolume),
        }))
      } else if (step === 5) {
        if (detection === 'gel') {
          if (!gelProtocolId) throw new Error('Select a manufacturer detection protocol for the agarose gel.')
          setDetectionResult(await api.gel({
            gel_volume_ml: Number(gelVolume),
            agarose_concentration_pct: Number(gelPercent),
            number_of_gels: Number(gels),
            samples_per_gel: totalSampleReactions,
          }))
        } else {
          if (!qpcrProtocolId) throw new Error('Select a qPCR protocol.')
          setDetectionResult(await api.pcr({
            samples: totalSamples, replicates: 1, controls: 0,
            wastage_pct: Number(wastage) / 100,
            protocol_id: Number(qpcrProtocolId),
            reaction_volume_ul: 20,
          }))
        }
      } else if (step === 6) {
        setSequencingResult(await api.sequencing({
          samples: totalSamples,
          target_reads_per_sample: Number(targetReads),
          read_length_bp: Number(readLength),
          platform,
          usable_throughput_reads: usableThroughput ? Number(usableThroughput) : undefined,
          exchange_rate: Number(rate?.rate || 2600),
        }))
      } else if (step === 7) {
        await saveAndCost()
      }
    } catch (err) {
      setError(errorDetail(err))
    } finally {
      setBusy(false)
    }
  }

  function stepBlocker(target: number): string | null {
    if (target >= 4 && !extractionProductId) return 'Select a manufacturer-specific extraction kit before continuing.'
    if (target >= 5 && !pcrProtocolId) return 'Select a manufacturer amplification protocol before continuing.'
    if (target >= 6 && detection === 'gel' && !gelProtocolId) return 'Select a manufacturer detection protocol for the agarose gel.'
    if (target >= 6 && detection === 'qpcr' && !qpcrProtocolId) return 'Select a manufacturer qPCR protocol.'
    return null
  }

  function goToStep(target: number) {
    const blocker = stepBlocker(target)
    if (blocker) {
      setError(blocker)
      return
    }
    setError('')
    setStep(target)
  }

  async function recommendKits() {
    setError('')
    setBusy(true)
    try {
      const response = await api.recommend({
        workflow_code: samples[0]?.nucleic_acid_type === 'RNA' ? 'rna_extraction' : 'dna_extraction',
        nucleic_acid_type: samples[0]?.nucleic_acid_type || 'DNA',
        sample_type: samples[0]?.sample_type || 'blood',
        downstream: detection === 'qpcr' ? ['qPCR'] : ['pcr'],
        samples: totalSamples,
      })
      setRecommendations(response.recommendations)
    } catch (err) {
      setError(errorDetail(err))
    } finally {
      setBusy(false)
    }
  }

  async function saveAndCost() {
    const items: CostLineInput[] = []
    const extractionProduct = products.find((p) => String(p.id) === extractionProductId)
    const packs = extractionResult
      ? Number((extractionResult.kit_requirement as Record<string, unknown> | undefined)?.packs_required || 1)
      : 1
    if (extractionProduct) {
      const price = extractionProduct.prices?.[0]
      items.push({
        name: extractionProduct.name,
        product_id: extractionProduct.id,
        quantity: packs * extractionProduct.pack_quantity,
        packs_required: packs,
        pack_size: extractionProduct.pack_quantity,
        unit_cost: price ? Number(price.amount) : 0,
        currency: (price?.currency_code as 'USD' | 'TZS') || 'USD',
      })
    }
    const pcrProtocol = protocols.find((p) => String(p.id) === pcrProtocolId)
    if (pcrProtocol) {
      const pcrProduct = products.find((p) => p.id === pcrProtocol.product_id)
      const price = pcrProduct?.prices?.[0]
      items.push({
        name: pcrProduct?.name || pcrProtocol.name,
        product_id: pcrProduct?.id,
        quantity: 1,
        packs_required: 1,
        pack_size: pcrProduct?.pack_quantity,
        unit_cost: price ? Number(price.amount) : 0,
        currency: (price?.currency_code as 'USD' | 'TZS') || 'USD',
      })
    }
    if (detection === 'gel') {
      items.push({
        name: 'Agarose and buffer (manual quotation required)',
        quantity: Number((detectionResult?.agarose_g_total as number | undefined) || 0),
        packs_required: 0,
        pack_size: undefined,
        unit_cost: 0,
        currency: 'USD',
      })
    }
    if (includeSequencing && sequencingResult) {
      items.push({
        name: `Sequencing run — ${platform}`,
        quantity: Number(sequencingResult.sequencing_runs || 0),
        packs_required: 0,
        pack_size: undefined,
        unit_cost: 0,
        currency: 'USD',
      })
    }

    const costs = await api.estimateCosts({
      samples: totalSamples || 1,
      exchange_rate: Number(rate?.rate || 2600),
      rate_date: new Date().toISOString().slice(0, 10),
      shipping_usd: 0,
      shipping_currency: 'USD',
      other_usd: 0,
      items,
    })
    setCostResult(costs)

    const stagePayload: Array<Record<string, unknown>> = []
    const appendStage = (code: string, productId?: number, protocolId?: number, configuration: Record<string, unknown> = {}) => {
      const workflow = workflows.find((w) => w.code === code)
      if (workflow) stagePayload.push({ workflow_id: workflow.id, selected_product_id: productId, protocol_id: protocolId, configuration, sequence: stagePayload.length + 1 })
    }
    appendStage(samples[0]?.nucleic_acid_type === 'RNA' ? 'rna_extraction' : 'dna_extraction', extractionProductId ? Number(extractionProductId) : undefined, undefined, { wastage_pct: Number(wastage) / 100 })
    appendStage('pcr', pcrProtocol?.product_id, pcrProtocolId ? Number(pcrProtocolId) : undefined, { reaction_volume_ul: Number(reactionVolume) })
    appendStage(
      detection === 'gel' ? 'gel_electrophoresis' : 'qpcr',
      undefined,
      detection === 'gel' && gelProtocolId
        ? Number(gelProtocolId)
        : detection === 'qpcr' && qpcrProtocolId
          ? Number(qpcrProtocolId)
          : undefined,
      detectionResult || {},
    )
    if (includeSequencing) appendStage('dna_sequencing', undefined, undefined, sequencingResult || {})

    const project = await api.createExperiment({
      name: name || `Untitled experiment ${new Date().toISOString().slice(0, 10)}`,
      researcher: researcher || undefined,
      objective: objective || undefined,
      experiment_date: experimentDate,
      samples: samples.map((row) => ({
        sample_type: row.sample_type,
        nucleic_acid_type: row.nucleic_acid_type,
        count: Number(row.count),
        replicates: Number(row.replicates),
        controls: Number(row.controls),
      })),
      stages: stagePayload,
    })
    setSavedProjectId(project.id)

    const saved = await api.saveCalculation({
      name: `${project.name} — budget`,
      workflow_code: includeSequencing ? 'dna_sequencing' : 'pcr',
      project_id: project.id,
      input_data: {
        samples: totalSamples,
        replicates: samples[0]?.replicates,
        controls: samples[0]?.controls,
        wastage_pct: Number(wastage) / 100,
        extraction_product_id: extractionProductId,
        pcr_protocol_id: pcrProtocolId,
        detection,
        gel_protocol_id: detection === 'gel' ? gelProtocolId : undefined,
        qpcr_protocol_id: detection === 'qpcr' ? qpcrProtocolId : undefined,
        include_sequencing: includeSequencing,
      },
      result: { totals: costs, extraction: extractionResult, pcr: pcrResult, detection: detectionResult, sequencing: sequencingResult },
      protocol_versions: {
        pcr: pcrProtocol ? { id: pcrProtocol.id, version: pcrProtocol.version } : {},
        gel: detection === 'gel' && selectedGelProtocol
          ? { id: selectedGelProtocol.id, version: selectedGelProtocol.version }
          : {},
        qpcr: detection === 'qpcr' && selectedQpcrProtocol
          ? { id: selectedQpcrProtocol.id, version: selectedQpcrProtocol.version }
          : {},
      },
      price_snapshot: costs.line_items || [],
    })
    setSavedCalculationId(saved.id)
  }

  if (loading) return <div className="py-10 text-center text-sm text-slate-500">Loading wizard data…</div>

  const warnings = collectWarnings()

  return (
    <>
      <PageHeader title="Experiment wizard" subtitle="A seven-step planning workflow. Each calculation keeps its manufacturer source and flags any specification that must be verified." />

      <div className="mb-5 grid grid-cols-2 gap-2 md:grid-cols-7">
        {steps.map((item, index) => {
          const number = index + 1
          const active = step === number
          const complete = step > number
          return (
            <button
              key={item.title}
              onClick={() => goToStep(number)}
              className={cx(
                'rounded-xl border p-3 text-left transition',
                active ? 'border-teal-500 bg-teal-500 text-white' : complete ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-white',
              )}
            >
              <div className="flex items-center justify-between">
                <span className={cx('text-xs font-bold', active ? 'text-white' : 'text-slate-500')}>STEP {number}</span>
                {complete && <Check size={14} className="text-emerald-600" />}
              </div>
              <p className={cx('mt-1 text-sm font-semibold', active ? 'text-white' : 'text-navy-900')}>{item.title}</p>
              <p className={cx('hidden text-[11px] md:block', active ? 'text-teal-50' : 'text-slate-500')}>{item.description}</p>
            </button>
          )
        })}
      </div>

      {error && <div className="mb-4"><ErrorBox message={error} /></div>}

      <Card>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
          <div>
            <h2 className="text-xl font-bold text-navy-900">{steps[step - 1].title}</h2>
            <p className="mt-1 text-sm text-slate-600">{steps[step - 1].description}</p>

            <div className="mt-5 space-y-4">
              {step === 1 && (
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Project name" className="md:col-span-2"><Input value={name} placeholder="e.g. Blood DNA qPCR screening" onChange={(e) => setName(e.target.value)} /></Field>
                  <Field label="Researcher"><Input value={researcher} onChange={(e) => setResearcher(e.target.value)} /></Field>
                  <Field label="Experiment date"><Input type="date" value={experimentDate} onChange={(e) => setExperimentDate(e.target.value)} /></Field>
                  <Field label="Objective" className="md:col-span-2"><Textarea rows={4} value={objective} placeholder="State the scientific objective and reporting requirements." onChange={(e) => setObjective(e.target.value)} /></Field>
                </div>
              )}

              {step === 2 && (
                <>
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                    <Field label="Wastage %"><Input type="number" min="0" max="100" value={wastage} onChange={(e) => setWastage(e.target.value)} /></Field>
                  </div>
                  {samples.map((row, index) => (
                    <div key={index} className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 md:grid-cols-5">
                      <Field label="Sample type"><Input value={row.sample_type} onChange={(e) => updateSample(index, { sample_type: e.target.value })} /></Field>
                      <Field label="Nucleic acid"><Select value={row.nucleic_acid_type} onChange={(e) => updateSample(index, { nucleic_acid_type: e.target.value })}><option>DNA</option><option>RNA</option></Select></Field>
                      <Field label="Count"><Input type="number" min="1" value={row.count} onChange={(e) => updateSample(index, { count: e.target.value })} /></Field>
                      <Field label="Replicates"><Input type="number" min="1" value={row.replicates} onChange={(e) => updateSample(index, { replicates: e.target.value })} /></Field>
                      <Field label="Controls"><Input type="number" min="0" value={row.controls} onChange={(e) => updateSample(index, { controls: e.target.value })} /></Field>
                    </div>
                  ))}
                  <Button variant="ghost" type="button" onClick={() => setSamples((rows) => [...rows, { sample_type: 'tissue', nucleic_acid_type: 'DNA', count: '10', replicates: '2', controls: '1' }])}>Add sample group</Button>
                </>
              )}

              {step === 3 && (
                <>
                  <Field label="Extraction kit" hint="Manufacturer kit is mandatory. No generic extraction protocol is substituted.">
                    <Select value={extractionProductId} onChange={(e) => setExtractionProductId(e.target.value)}>
                      <option value="">Select a kit</option>
                      {extractionProducts.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.catalogue_number || '—'}</option>)}
                    </Select>
                  </Field>
                  <Button type="button" variant="secondary" onClick={recommendKits} disabled={busy}><Sparkles size={16} /> Recommend compatible kits</Button>
                  {recommendations.length > 0 && (
                    <div className="space-y-2">
                      {recommendations.slice(0, 4).map((rec) => (
                        <button key={rec.product_id} className="flex w-full items-center justify-between rounded-lg border border-slate-200 p-3 text-left text-sm hover:border-teal-500" onClick={() => setExtractionProductId(String(rec.product_id))}>
                          <span><strong>{rec.name}</strong><span className="block text-xs text-slate-500">{rec.manufacturer} · score {rec.score}</span></span>
                          <Badge tone={rec.verification_status === 'verified' ? 'green' : 'amber'}>{rec.verification_status}</Badge>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              {step === 4 && (
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Amplification protocol" className="md:col-span-2" hint="The product manufacturer and protocol version are carried through to the saved budget.">
                    <Select value={pcrProtocolId} onChange={(e) => setPcrProtocolId(e.target.value)}>
                      <option value="">Select a manufacturer protocol</option>
                      {pcrProtocols.map((protocol) => <option key={protocol.id} value={protocol.id}>{protocolLabel(protocol)} — {protocol.name}</option>)}
                    </Select>
                  </Field>
                  <Field label="Reaction volume (µL)"><Input type="number" value={reactionVolume} onChange={(e) => setReactionVolume(e.target.value)} /></Field>
                  {selectedPcrProtocol && (
                    <div className="md:col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="teal">{selectedPcrProtocol.manufacturer || 'Manufacturer not recorded'}</Badge>
                        <VerificationBadge status={selectedPcrProtocol.verification_status} />
                      </div>
                      <p className="mt-2 font-semibold text-navy-900">{protocolVersionLabel(selectedPcrProtocol)}</p>
                      {selectedPcrProtocol.source_url && (
                        <a className="mt-1 inline-block text-teal-700 underline" href={selectedPcrProtocol.source_url} target="_blank" rel="noreferrer">Manufacturer protocol source</a>
                      )}
                    </div>
                  )}
                </div>
              )}

              {step === 5 && (
                <>
                  <Field label="Detection method">
                    <Select value={detection} onChange={(e) => setDetection(e.target.value as 'gel' | 'qpcr')}>
                      <option value="gel">Agarose gel electrophoresis</option>
                      <option value="qpcr">qPCR / real-time detection</option>
                    </Select>
                  </Field>
                  {detection === 'gel' ? (
                    <>
                      <Field label="Gel detection protocol" hint="Required. The selected manufacturer's loading and detection protocol is recorded with the experiment.">
                        <Select value={gelProtocolId} onChange={(e) => setGelProtocolId(e.target.value)}>
                          <option value="">Select a manufacturer detection protocol</option>
                          {gelProtocols.map((protocol) => <option key={protocol.id} value={protocol.id}>{protocolLabel(protocol)} — {protocol.name}</option>)}
                        </Select>
                      </Field>
                      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                        <Field label="Gel volume (mL)"><Input type="number" value={gelVolume} onChange={(e) => setGelVolume(e.target.value)} /></Field>
                        <Field label="Agarose %"><Input type="number" step="0.1" value={gelPercent} onChange={(e) => setGelPercent(e.target.value)} /></Field>
                        <Field label="Gels"><Input type="number" value={gels} onChange={(e) => setGels(e.target.value)} /></Field>
                        <Field label="Samples per gel"><Input type="number" value={totalSampleReactions} readOnly /></Field>
                      </div>
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                        Gel volume, agarose percentage and running conditions are laboratory-validated inputs, not manufacturer specifications. The selected protocol supplies the loading and detection steps.
                      </div>
                    </>
                  ) : (
                    <Field label="qPCR protocol" hint="Required. The selected manufacturer's real-time protocol is recorded with the experiment.">
                      <Select value={qpcrProtocolId} onChange={(e) => setQpcrProtocolId(e.target.value)}>
                        <option value="">Select a manufacturer protocol</option>
                        {qpcrProtocols.map((protocol) => <option key={protocol.id} value={protocol.id}>{protocolLabel(protocol)} — {protocol.name}</option>)}
                      </Select>
                    </Field>
                  )}
                  {selectedDetectionProtocol && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="teal">{selectedDetectionProtocol.manufacturer || 'Manufacturer not recorded'}</Badge>
                        <VerificationBadge status={selectedDetectionProtocol.verification_status} />
                      </div>
                      <p className="mt-2 font-semibold text-navy-900">{protocolVersionLabel(selectedDetectionProtocol)}</p>
                      {selectedDetectionProtocol.source_url && (
                        <a className="mt-1 inline-block text-teal-700 underline" href={selectedDetectionProtocol.source_url} target="_blank" rel="noreferrer">Manufacturer protocol source</a>
                      )}
                    </div>
                  )}
                </>
              )}

              {step === 6 && (
                <>
                  <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={includeSequencing} onChange={(e) => setIncludeSequencing(e.target.checked)} /> Include sequencing run planning</label>
                  {includeSequencing && (
                    <div className="grid gap-3 md:grid-cols-4">
                      <Field label="Platform"><Select value={platform} onChange={(e) => setPlatform(e.target.value)}><option value="illumina">Illumina</option><option value="oxford_nanopore">Oxford Nanopore</option><option value="pacbio">PacBio</option></Select></Field>
                      <Field label="Target reads / sample"><Input type="number" value={targetReads} onChange={(e) => setTargetReads(e.target.value)} /></Field>
                      <Field label="Read length"><Input type="number" value={readLength} onChange={(e) => setReadLength(e.target.value)} /></Field>
                      <Field label="Usable reads / run"><Input type="number" value={usableThroughput} onChange={(e) => setUsableThroughput(e.target.value)} /></Field>
                    </div>
                  )}
                </>
              )}

              {step === 7 && (
                <div className="space-y-4">
                  <div className="grid gap-3 md:grid-cols-3">
                    <KeyValue label="Project" value={name || 'Untitled'} />
                    <KeyValue label="Samples" value={String(totalSamples)} />
                    <KeyValue label="Reactions with wastage" value={String(wastageReactions)} />
                  </div>
                  {warnings.length > 0 && <WarningList warnings={warnings} />}
                  {costResult && (
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-lg bg-navy-900 p-4 text-white"><p className="text-xs text-slate-300">Total USD</p><p className="text-xl font-bold">{formatMoney(costResult.total_usd)}</p></div>
                      <div className="rounded-lg bg-teal-500 p-4 text-white"><p className="text-xs text-teal-50">Total TZS</p><p className="text-xl font-bold">{formatMoney(costResult.total_tzs, 'TZS')}</p></div>
                      <div className="rounded-lg bg-slate-100 p-4"><p className="text-xs text-slate-500">Per sample</p><p className="text-xl font-bold text-navy-900">{formatMoney(costResult.cost_per_sample_usd)}</p></div>
                    </div>
                  )}
                  {savedProjectId && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                      Project #{savedProjectId} and reproducible budget #{savedCalculationId} saved.
                      <div className="mt-2 flex flex-wrap gap-3">
                        <Link className="font-semibold underline" to={`/calculations/${savedCalculationId}`}>View budget</Link>
                        <Link className="font-semibold underline" to="/reports">Generate report</Link>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-7 flex items-center justify-between border-t border-slate-200 pt-5">
              <Button variant="ghost" type="button" onClick={() => setStep((s) => Math.max(1, s - 1))} disabled={step === 1}><ArrowLeft size={16} /> Back</Button>
              <div className="flex gap-2">
                {step >= 3 && step < 7 && <Button type="button" onClick={calculateStep} disabled={busy}>{busy ? 'Calculating…' : 'Calculate step'}</Button>}
                {step < 7 ? (
                  <Button type="button" variant="secondary" onClick={() => goToStep(Math.min(7, step + 1))}>Next <ArrowRight size={16} /></Button>
                ) : (
                  <Button type="button" onClick={calculateStep} disabled={busy}>{busy ? 'Saving…' : 'Save project & budget'}</Button>
                )}
              </div>
            </div>
          </div>

          <aside className="space-y-4 border-l border-slate-200 pl-0 lg:pl-5">
            <div className="rounded-xl bg-navy-900 p-4 text-white">
              <p className="flex items-center gap-2 text-sm font-semibold"><FlaskConical size={16} className="text-teal-300" /> Plan summary</p>
              <div className="mt-3 space-y-2 text-xs text-slate-300">
                <div className="flex justify-between"><span>Sample groups</span><strong className="text-white">{samples.length}</strong></div>
                <div className="flex justify-between"><span>Samples</span><strong className="text-white">{totalSamples}</strong></div>
                <div className="flex justify-between"><span>Reactions + wastage</span><strong className="text-white">{wastageReactions}</strong></div>
                <div className="flex justify-between"><span>Detection</span><strong className="text-white">{detection.toUpperCase()}</strong></div>
                <div className="flex justify-between"><span>Sequencing</span><strong className="text-white">{includeSequencing ? 'Yes' : 'No'}</strong></div>
              </div>
            </div>
            <Card>
              <h3 className="text-sm font-bold text-navy-900">Selected specifications</h3>
              <div className="mt-2 space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-700">Extraction kit</p>
                  <p className="text-slate-500">{products.find((p) => String(p.id) === extractionProductId)?.name || 'Not selected'}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-700">Amplification protocol</p>
                  <p className="text-slate-500">{selectedPcrProtocol ? protocolLabel(selectedPcrProtocol) : 'Not selected'}</p>
                  {selectedPcrProtocol && <p className="text-slate-400">{selectedPcrProtocol.name} · {selectedPcrProtocol.version}</p>}
                </div>
                {selectedPcrProtocol && (
                  <VerificationBadge status={selectedPcrProtocol.verification_status} />
                )}
                <div>
                  <p className="font-semibold text-slate-700">Detection protocol</p>
                  <p className="text-slate-500">{selectedDetectionProtocol ? protocolLabel(selectedDetectionProtocol) : 'Not selected'}</p>
                  {selectedDetectionProtocol && <p className="text-slate-400">{selectedDetectionProtocol.name} · {selectedDetectionProtocol.version}</p>}
                </div>
                {selectedDetectionProtocol && (
                  <VerificationBadge status={selectedDetectionProtocol.verification_status} />
                )}
                <div>
                  <p className="font-semibold text-slate-700">Exchange rate</p>
                  <p className="text-slate-500">{rate ? `1 USD = ${rate.rate.toLocaleString()} TZS` : 'Not loaded'}</p>
                  {rate && !rate.verified && <Badge tone="amber">Unverified</Badge>}
                </div>
              </div>
            </Card>
            <p className="text-xs leading-relaxed text-slate-500">Complete all steps before saving. Missing manufacturer specifications remain visible as warnings and must be checked manually.</p>
          </aside>
        </div>
      </Card>
    </>
  )
}
