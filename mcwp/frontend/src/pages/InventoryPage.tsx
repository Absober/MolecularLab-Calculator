import { useEffect, useState, type FormEvent } from 'react'
import { AlertTriangle, PackageCheck, Plus } from 'lucide-react'
import { api, errorDetail } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import type { InventoryItem, Product } from '../lib/types'
import { Badge, Button, Card, EmptyState, ErrorBox, Field, Input, Loading, PageHeader, Select } from '../components/ui'

interface Alerts {
  expired: InventoryItem[]
  expiring_within_90_days: InventoryItem[]
  low_stock: InventoryItem[]
  note: string
}

export default function InventoryPage() {
  const { user } = useAuth()
  const canEdit = user?.role === 'admin' || user?.role === 'lab_manager'
  const [items, setItems] = useState<InventoryItem[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [alerts, setAlerts] = useState<Alerts | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({ product_id: '', batch_number: '', quantity_on_hand: '1', expiry_date: '', location: '' })

  useEffect(() => {
    Promise.all([api.inventory(), api.inventoryAlerts(), api.products()])
      .then(([inventoryData, alertData, productData]) => {
        setItems(inventoryData)
        setAlerts(alertData as Alerts)
        setProducts(productData)
        if (productData[0]) setForm((current) => ({ ...current, product_id: String(productData[0].id) }))
      })
      .catch((err) => setError(errorDetail(err)))
      .finally(() => setLoading(false))
  }, [])

  async function refresh() {
    const [inventoryData, alertData] = await Promise.all([api.inventory(), api.inventoryAlerts()])
    setItems(inventoryData)
    setAlerts(alertData as Alerts)
  }

  async function addItem(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSuccess('')
    try {
      await api.addInventory({
        product_id: Number(form.product_id),
        batch_number: form.batch_number || undefined,
        quantity_on_hand: Number(form.quantity_on_hand),
        expiry_date: form.expiry_date || undefined,
        location: form.location || undefined,
      })
      setSuccess('Inventory lot added. Expired stock is automatically excluded from calculations.')
      await refresh()
    } catch (err) {
      setError(errorDetail(err))
    }
  }

  return (
    <>
      <PageHeader title="Inventory" subtitle="Track usable stock by batch and expiry date. Calculations exclude expired lots automatically." />

      {error && <div className="mb-4"><ErrorBox message={error} /></div>}
      {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{success}</div>}

      {loading ? <Loading label="Loading inventory…" /> : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card><p className="text-xs font-semibold uppercase text-slate-500">Expired</p><p className="mt-2 text-2xl font-bold text-rose-600">{alerts?.expired.length ?? 0}</p></Card>
            <Card><p className="text-xs font-semibold uppercase text-slate-500">Expiring in 90 days</p><p className="mt-2 text-2xl font-bold text-amber-600">{alerts?.expiring_within_90_days.length ?? 0}</p></Card>
            <Card><p className="text-xs font-semibold uppercase text-slate-500">Low stock</p><p className="mt-2 text-2xl font-bold text-navy-900">{alerts?.low_stock.length ?? 0}</p></Card>
          </div>

          {alerts?.expired.length ? (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <p className="flex items-center gap-2 font-semibold"><AlertTriangle size={16} /> Expired lots excluded from usable stock</p>
              <ul className="mt-2 list-disc pl-5">
                {alerts.expired.map((item) => <li key={item.id}>{item.product_name} · batch {item.batch_number || '—'} · expired {item.expiry_date}</li>)}
              </ul>
            </div>
          ) : null}

          <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)]">
            <Card>
              <h2 className="mb-3 flex items-center gap-2 font-bold text-navy-900"><PackageCheck size={18} className="text-teal-500" /> Stock lots</h2>
              {items.length === 0 ? <EmptyState title="No inventory recorded" description="Add a lot to begin tracking usable stock." /> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr><th className="px-3 py-2">Product</th><th className="px-3 py-2">Batch</th><th className="px-3 py-2 text-right">On hand</th><th className="px-3 py-2">Expiry</th><th className="px-3 py-2">Location</th><th className="px-3 py-2">Status</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-3 py-2"><p className="font-medium">{item.product_name}</p><p className="text-xs text-slate-500">{item.catalogue_number || '—'}</p></td>
                          <td className="px-3 py-2">{item.batch_number || '—'}</td>
                          <td className="px-3 py-2 text-right">{item.quantity_on_hand} {item.unit}</td>
                          <td className="px-3 py-2">{item.expiry_date || '—'}</td>
                          <td className="px-3 py-2">{item.location || '—'}</td>
                          <td className="px-3 py-2">{item.is_expired ? <Badge tone="red">Expired</Badge> : <Badge tone="green">Usable</Badge>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            {canEdit && (
              <Card>
                <h2 className="mb-3 flex items-center gap-2 font-bold text-navy-900"><Plus size={18} className="text-teal-500" /> Add stock lot</h2>
                <form className="space-y-3" onSubmit={addItem}>
                  <Field label="Product">
                    <Select required value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
                      {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
                    </Select>
                  </Field>
                  <Field label="Batch number"><Input value={form.batch_number} onChange={(e) => setForm({ ...form, batch_number: e.target.value })} /></Field>
                  <Field label="Quantity on hand"><Input type="number" min="0" required value={form.quantity_on_hand} onChange={(e) => setForm({ ...form, quantity_on_hand: e.target.value })} /></Field>
                  <Field label="Expiry date"><Input type="date" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} /></Field>
                  <Field label="Location"><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
                  <Button type="submit" className="w-full">Add lot</Button>
                </form>
              </Card>
            )}
          </div>
        </>
      )}
    </>
  )
}
