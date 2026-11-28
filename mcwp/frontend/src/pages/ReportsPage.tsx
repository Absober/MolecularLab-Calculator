import { useEffect, useState } from 'react'
import { Download, FileBarChart, FileSpreadsheet, FileText } from 'lucide-react'
import { api, errorDetail } from '../lib/api'
import type { ExperimentProject, ReportRecord } from '../lib/types'
import { Button, Card, EmptyState, ErrorBox, Field, Loading, PageHeader, Select } from '../components/ui'

export default function ReportsPage() {
  const [experiments, setExperiments] = useState<ExperimentProject[]>([])
  const [reports, setReports] = useState<ReportRecord[]>([])
  const [experimentId, setExperimentId] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    Promise.all([api.experiments(), api.reports()])
      .then(([experimentData, reportData]) => {
        setExperiments(experimentData)
        setReports(reportData)
        if (experimentData[0]) setExperimentId(String(experimentData[0].id))
      })
      .catch((err) => setError(errorDetail(err)))
      .finally(() => setLoading(false))
  }, [])

  async function generate(type: 'pdf' | 'excel') {
    if (!experimentId) return
    setBusy(type)
    setError('')
    setMessage('')
    try {
      const report = await api.generateReport(type, { experiment_id: Number(experimentId) })
      setReports((current) => [report, ...current])
      setMessage(`${type.toUpperCase()} report generated: ${report.filename}`)
      await api.downloadReport(report)
    } catch (err) {
      setError(errorDetail(err))
    } finally {
      setBusy('')
    }
  }

  async function download(report: ReportRecord) {
    try {
      await api.downloadReport(report)
    } catch (err) {
      setError(errorDetail(err))
    }
  }

  return (
    <>
      <PageHeader title="Reports" subtitle="Generate PDF and Excel budgets from saved experiment data. Reports carry verification notes, exchange-rate provenance and the prices recorded at planning time." />

      {error && <div className="mb-4"><ErrorBox message={error} /></div>}
      {message && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div>}

      {loading ? <Loading label="Loading reports…" /> : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)]">
          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-bold text-navy-900"><FileBarChart size={18} className="text-teal-500" /> Generate a report</h2>
            {experiments.length === 0 ? (
              <EmptyState title="No experiment projects" description="Create a project in the wizard before generating a report." />
            ) : (
              <>
                <Field label="Experiment project">
                  <Select value={experimentId} onChange={(e) => setExperimentId(e.target.value)}>
                    {experiments.map((experiment) => <option key={experiment.id} value={experiment.id}>{experiment.name}</option>)}
                  </Select>
                </Field>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Button type="button" onClick={() => generate('pdf')} disabled={Boolean(busy)}>
                    <FileText size={16} /> {busy === 'pdf' ? 'Generating…' : 'PDF report'}
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => generate('excel')} disabled={Boolean(busy)}>
                    <FileSpreadsheet size={16} /> {busy === 'excel' ? 'Generating…' : 'Excel report'}
                  </Button>
                </div>
                <p className="mt-4 text-xs leading-relaxed text-slate-500">
                  If the project has a saved calculation, the report uses its line items and exchange-rate snapshot. Otherwise it lists selected kit/prices and flags missing details.
                </p>
              </>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 font-bold text-navy-900">Generated reports</h2>
            {reports.length === 0 ? <EmptyState title="No reports yet" description="Generate a PDF or Excel report to see it here." /> : (
              <div className="divide-y divide-slate-100">
                {reports.map((report) => (
                  <div key={report.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-teal-500/10 text-teal-600">
                        {report.report_type === 'pdf' ? <FileText size={18} /> : <FileSpreadsheet size={18} />}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-navy-900">{report.filename}</p>
                        <p className="text-xs text-slate-500">Experiment #{report.experiment_id} · {new Date(report.generated_at).toLocaleString()}</p>
                      </div>
                    </div>
                    <Button variant="ghost" type="button" onClick={() => download(report)}><Download size={15} /> Download</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </>
  )
}
