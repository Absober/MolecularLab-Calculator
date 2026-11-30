import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowUpRight, ExternalLink, Search, ShieldCheck } from 'lucide-react'
import { api, errorDetail, formatMoney } from '../lib/api'
import type { Category, Manufacturer, Price, Product } from '../lib/types'
import { Badge, Card, EmptyState, ErrorBox, Field, Input, Loading, PageHeader, Select, VerificationBadge } from '../components/ui'

const PAGE_SIZE = 60

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [categoryNames, setCategoryNames] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [manufacturerId, setManufacturerId] = useState('')
  const [verification, setVerification] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [selected, setSelected] = useState<Product | null>(null)

  useEffect(() => {
    Promise.all([api.products(), api.manufacturers(), api.categories()])
      .then(([productData, manufacturerData, categoryData]) => {
        setProducts(productData)
        setManufacturers(manufacturerData)
        setCategories(categoryData)
        const names = new Set(categoryData.map((item) => item.name))
        productData.forEach((product) => names.add(product.category))
        setCategoryNames(Array.from(names).sort())
      })
      .catch((err) => setError(errorDetail(err)))
      .finally(() => setLoading(false))
  }, [])

  async function applyFilters() {
    setLoading(true)
    try {
      setProducts(await api.products({
        q: query,
        category: category || undefined,
        manufacturer_id: manufacturerId ? Number(manufacturerId) : undefined,
        verification_status: verification || undefined,
      }))
      setVisibleCount(PAGE_SIZE)
    } catch (err) {
      setError(errorDetail(err))
    } finally {
      setLoading(false)
    }
  }

  async function openProduct(id: number) {
    try {
      setSelected(await api.product(id))
    } catch (err) {
      setError(errorDetail(err))
    }
  }

  const categoryOptions = [
    ...categories.map((item) => ({ name: item.name, parent: item.parent_code })),
    ...categoryNames.filter((name) => !categories.some((item) => item.name === name)).map((name) => ({ name, parent: null })),
  ]
  const visibleProducts = products.slice(0, visibleCount)
  const unverifiedCount = products.filter((product) => product.verification_status !== 'verified').length

  return (
    <>
      <PageHeader
        title="Kit & reagent database"
        subtitle="Manufacturer catalogue numbers, pack capacities and specification sources across the full sample-to-sequencing workflow."
      />

      {error && <div className="mb-4"><ErrorBox message={error} /></div>}

      <div className="mb-5 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <AlertTriangle size={18} className="mt-0.5 shrink-0" />
        <div>
          <p className="font-bold">Proposed master catalogue — browse only, not a verified price list</p>
          <p className="mt-1">
            {unverifiedCount} of {products.length} displayed records need verification. No catalogue number,
            pack size, availability, protocol, datasheet or price was invented for these entries. Confirm each
            product against the current manufacturer documentation and a supplier quotation before costing or ordering.
          </p>
        </div>
      </div>

      <Card className="mb-5">
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end">
          <Field label="Search name or catalogue number"><Input value={query} placeholder="e.g. 69504, Q5, SYBR" onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && applyFilters()} /></Field>
          <Field label="Workflow category">
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categoryOptions.map((item) => <option key={item.name} value={item.name}>{item.parent ? `↳ ${item.name}` : item.name}</option>)}
            </Select>
          </Field>
          <Field label="Manufacturer">
            <Select value={manufacturerId} onChange={(e) => setManufacturerId(e.target.value)}>
              <option value="">All manufacturers</option>
              {manufacturers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </Select>
          </Field>
          <Field label="Verification">
            <Select value={verification} onChange={(e) => setVerification(e.target.value)}>
              <option value="">All records</option>
              <option value="verified">Verified only</option>
              <option value="needs_verification">Needs verification</option>
            </Select>
          </Field>
          <button className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800" onClick={applyFilters}>
            <Search size={16} className="mr-2 inline" />Filter
          </button>
        </div>
      </Card>

      {loading ? <Loading label="Loading catalogue…" /> : products.length === 0 ? (
        <EmptyState title="No products match" description="Try a different search term or clear the filters." />
      ) : (
        <>
          <p className="mb-3 text-xs text-slate-500">Showing {visibleProducts.length} of {products.length} records</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleProducts.map((product) => (
              <Card key={product.id} className="flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">{product.manufacturer}</p>
                    <h2 className="mt-1 font-bold leading-snug text-navy-900">{product.name}</h2>
                    <p className="mt-1 text-xs text-slate-500">Cat. {product.catalogue_number || 'not recorded'} · {product.category}</p>
                  </div>
                  <VerificationBadge status={product.verification_status} />
                </div>
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><span className="text-slate-500">Pack</span><span className="text-right font-medium">{product.pack_size_label || `${product.pack_quantity} ${product.pack_unit}`}</span></div>
                  {product.sample_capacity && <div className="flex justify-between"><span className="text-slate-500">Capacity</span><span className="font-medium">{product.sample_capacity} ({product.capacity_basis})</span></div>}
                  {product.nucleic_acid_type && <div className="flex justify-between"><span className="text-slate-500">Nucleic acid</span><span className="font-medium">{product.nucleic_acid_type}</span></div>}
                  {product.extraction_method && <div className="flex justify-between"><span className="text-slate-500">Method</span><span className="font-medium">{product.extraction_method}</span></div>}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {product.downstream_compatibility.slice(0, 4).map((item) => <Badge key={item}>{item}</Badge>)}
                </div>
                <div className="mt-auto pt-4">
                  {product.prices && product.prices.length > 0 ? (
                    <p className="text-sm">
                      <span className="text-slate-500">Recorded price: </span>
                      <strong>{formatMoney(product.prices[0].amount, product.prices[0].currency_code as 'USD' | 'TZS')}</strong>
                      <span className="ml-2 text-xs text-amber-700">manually entered · unverified</span>
                    </p>
                  ) : <p className="text-xs text-slate-500">No price recorded — supplier quotation required; not usable for costing.</p>}
                  <button className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-600 hover:underline" onClick={() => openProduct(product.id)}>
                    View specification <ArrowUpRight size={15} />
                  </button>
                </div>
              </Card>
            ))}
          </div>
          {visibleCount < products.length && (
            <div className="mt-6 text-center">
              <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy-800 hover:bg-slate-50" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
                Show {Math.min(PAGE_SIZE, products.length - visibleCount)} more
              </button>
            </div>
          )}
        </>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelected(null)}>
          <div className="h-full w-full max-w-2xl overflow-y-auto bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">{selected.manufacturer}</p>
                <h2 className="mt-1 text-xl font-bold text-navy-900">{selected.name}</h2>
                <p className="text-sm text-slate-500">Cat. {selected.catalogue_number || '—'} · {selected.specification_version || 'Version not recorded'}</p>
              </div>
              <button className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100" onClick={() => setSelected(null)}>✕</button>
            </div>

            <div className="mt-4"><VerificationBadge status={selected.verification_status} /></div>

            {selected.notes && <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">{selected.notes}</p>}

            <h3 className="mt-6 font-bold text-navy-900">Specification fields</h3>
            <div className="mt-2 divide-y divide-slate-100 text-sm">
              {(selected.specifications || []).map((spec, index) => (
                <div key={`${spec.key}-${index}`} className="flex justify-between gap-4 py-2">
                  <span className="text-slate-500">{spec.key}</span>
                  <span className="text-right">
                    {spec.value || '—'}
                    {spec.verification_status !== 'verified' && <span className="ml-2 text-xs text-amber-700">unverified</span>}
                  </span>
                </div>
              ))}
              {(!selected.specifications || selected.specifications.length === 0) && (
                <p className="py-2 text-slate-500">No specification fields recorded.</p>
              )}
            </div>

            {selected.components && selected.components.length > 0 && (
              <>
                <h3 className="mt-6 font-bold text-navy-900">Kit components</h3>
                <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Component</th><th className="px-3 py-2">Qty</th><th className="px-3 py-2">Unit</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {selected.components.map((component, index) => (
                        <tr key={index}>
                          <td className="px-3 py-2">{String(component.name)}</td>
                          <td className="px-3 py-2">{String(component.quantity)}</td>
                          <td className="px-3 py-2">{String(component.unit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <h3 className="mt-6 font-bold text-navy-900">Recorded prices</h3>
            <div className="mt-2 space-y-2">
              {(selected.prices || []).map((price: Price) => (
                <div key={price.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <strong>{formatMoney(price.amount, price.currency_code as 'USD' | 'TZS')}</strong>
                    <Badge tone="amber">{price.price_source || 'price'} · unverified</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{price.supplier || 'Supplier not recorded'} · {price.quote_date || 'Date not recorded'}</p>
                  {price.note && <p className="mt-2 text-xs leading-relaxed text-amber-800">{price.note}</p>}
                </div>
              ))}
              {(!selected.prices || selected.prices.length === 0) && <p className="text-sm text-slate-500">No price recorded. Obtain a current supplier quotation before costing.</p>}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {selected.datasheet_url && <a className="inline-flex items-center gap-1 text-sm font-semibold text-teal-600 hover:underline" href={selected.datasheet_url} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Manufacturer datasheet</a>}
              {selected.protocol_url && <a className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:underline" href={selected.protocol_url} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Protocol source</a>}
            </div>
            <p className="mt-6 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800"><ShieldCheck size={15} className="mt-0.5 shrink-0" /> Prices are manually entered observations and are not verified Tanzanian supplier quotations.</p>
          </div>
        </div>
      )}
    </>
  )
}
