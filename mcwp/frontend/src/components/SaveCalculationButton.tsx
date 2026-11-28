import { useState } from 'react'
import { Save } from 'lucide-react'
import { api, errorDetail } from '../lib/api'
import type { SavedCalculation } from '../lib/types'
import { Button, ErrorBox } from './ui'

export default function SaveCalculationButton({ name, workflowCode, projectId, input, result, onSaved }: {
  name: string
  workflowCode: string
  projectId?: number | null
  input: Record<string, unknown>
  result: Record<string, unknown>
  onSaved?: (calculation: SavedCalculation) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState<SavedCalculation | null>(null)

  async function save() {
    setBusy(true)
    setError('')
    setSaved(null)
    try {
      const calculation = await api.saveCalculation({
        name,
        workflow_code: workflowCode,
        project_id: projectId,
        input_data: input,
        result,
        protocol_versions: (result.protocol as Record<string, unknown> | undefined) || {},
        price_snapshot: ((result.totals as Record<string, unknown> | undefined)?.line_items || []) as Array<Record<string, unknown>>,
      })
      setSaved(calculation)
      onSaved?.(calculation)
    } catch (err) {
      setError(errorDetail(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2">
      <Button type="button" variant="secondary" onClick={save} disabled={busy}>
        <Save size={16} /> {busy ? 'Saving…' : saved ? 'Save again' : 'Save reproducible budget'}
      </Button>
      {error && <ErrorBox message={error} />}
      {saved && <p className="text-sm text-emerald-700">Saved budget #{saved.id} with the original inputs, prices and exchange rate.</p>}
    </div>
  )
}
