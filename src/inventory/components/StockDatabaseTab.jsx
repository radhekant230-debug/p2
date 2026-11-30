import { useMemo, useState } from 'react'
import { Edit3, Plus, Printer, Search, ShoppingBag, Trash2, X } from 'lucide-react'
import {
  CATEGORIES,
  METAL_TYPES,
  PURITIES,
  STOCK_STATUSES,
  calculateItemEstimate,
  formatCurrency,
  generateNextSku,
} from '../lib/storage'

const EMPTY_FORM = {
  id: '',
  sku: '',
  name: '',
  category: 'Rings',
  metalType: 'Gold',
  purity: '22K',
  grossWeight: '',
  netWeight: '',
  stoneWastageDetails: '',
  wastagePercent: '3',
  stoneCharge: '0',
  makingCharges: '',
  status: 'In Stock',
  huid: '',
  notes: '',
}

function StatusPill({ status }) {
  const cls =
    status === 'In Stock'
      ? 'zinv-pill-instock'
      : status === 'Sold'
      ? 'zinv-pill-sold'
      : 'zinv-pill-memo'
  return <span className={`zinv-pill ${cls}`}>{status}</span>
}

export default function StockDatabaseTab({
  items,
  settings,
  onSaveItem,
  onDeleteItem,
  onOpenTagForItem,
  onSendToPos,
}) {
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState('All')
  const [filterMetal, setFilterMetal] = useState('All')
  const [filterPurity, setFilterPurity] = useState('All')
  const [filterStatus, setFilterStatus] = useState('All')

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((item) => {
      if (filterCat !== 'All' && item.category !== filterCat) return false
      if (filterMetal !== 'All' && item.metalType !== filterMetal) return false
      if (filterPurity !== 'All' && item.purity !== filterPurity) return false
      if (filterStatus !== 'All' && item.status !== filterStatus) return false
      if (q) {
        const hay = `${item.sku} ${item.name} ${item.stoneWastageDetails || ''} ${item.huid || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [items, search, filterCat, filterMetal, filterPurity, filterStatus])

  const kpis = useMemo(() => {
    const inStock = items.filter((i) => i.status === 'In Stock')
    const sold = items.filter((i) => i.status === 'Sold')
    const memo = items.filter((i) => i.status === 'Approval/Memo')
    const inStockNet = inStock.reduce((s, i) => s + Number(i.netWeight || 0), 0)
    const inStockVal = inStock.reduce((s, i) => s + calculateItemEstimate(i, settings).subtotal, 0)
    return {
      total: items.length,
      inStockCount: inStock.length,
      soldCount: sold.length,
      memoCount: memo.length,
      inStockNet,
      inStockVal,
    }
  }, [items, settings])

  const openAddModal = () => {
    const sku = generateNextSku('Rings', '22K', items)
    setForm({ ...EMPTY_FORM, sku })
    setFormError('')
    setModalOpen(true)
  }

  const openEditModal = (item) => {
    setForm({
      ...EMPTY_FORM,
      ...item,
      grossWeight: String(item.grossWeight ?? ''),
      netWeight: String(item.netWeight ?? ''),
      wastagePercent: String(item.wastagePercent ?? '0'),
      stoneCharge: String(item.stoneCharge ?? '0'),
      makingCharges: String(item.makingCharges ?? '0'),
    })
    setFormError('')
    setModalOpen(true)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const sku = form.sku.trim().toUpperCase()
    const name = form.name.trim()
    const gross = Number(form.grossWeight)
    const net = Number(form.netWeight)
    const making = Number(form.makingCharges || 0)
    const wastage = Number(form.wastagePercent || 0)
    const stoneCharge = Number(form.stoneCharge || 0)

    if (!sku) return setFormError('SKU / Tag ID is required.')
    if (!name) return setFormError('Product Name is required.')
    if (Number.isNaN(gross) || gross <= 0) return setFormError('Gross Weight must be greater than 0.')
    if (Number.isNaN(net) || net <= 0) return setFormError('Net Weight must be greater than 0.')
    if (net > gross) return setFormError('Net Weight cannot exceed Gross Weight.')
    if (Number.isNaN(making) || making < 0) return setFormError('Making Charges must be 0 or more.')

    const duplicate = items.find(
      (i) => i.sku.trim().toUpperCase() === sku && i.id !== form.id
    )
    if (duplicate) {
      return setFormError(`SKU "${sku}" already exists (${duplicate.name}). Use a unique SKU.`)
    }

    onSaveItem({
      ...form,
      id: form.id || `inv-${Date.now()}`,
      sku,
      name,
      grossWeight: Number(gross.toFixed(3)),
      netWeight: Number(net.toFixed(3)),
      wastagePercent: Number(wastage.toFixed(2)),
      stoneCharge: Number(stoneCharge.toFixed(2)),
      makingCharges: Number(making.toFixed(2)),
      stoneWastageDetails: form.stoneWastageDetails.trim(),
      huid: form.huid.trim().toUpperCase(),
      notes: form.notes.trim(),
    })

    setModalOpen(false)
  }

  return (
    <div>
      {/* KPI Strip */}
      <div className="zinv-kpi-grid">
        <div className="zinv-kpi-card">
          <div className="zinv-kpi-label">In Stock Pieces</div>
          <div className="zinv-kpi-value">{kpis.inStockCount}</div>
          <div className="zinv-kpi-sub">of {kpis.total} total catalogued</div>
        </div>
        <div className="zinv-kpi-card">
          <div className="zinv-kpi-label">In-Stock Net Weight</div>
          <div className="zinv-kpi-value">{kpis.inStockNet.toFixed(2)}g</div>
          <div className="zinv-kpi-sub">Across Gold, Silver &amp; Platinum</div>
        </div>
        <div className="zinv-kpi-card">
          <div className="zinv-kpi-label">Est. Stock Valuation</div>
          <div className="zinv-kpi-value">{formatCurrency(kpis.inStockVal, settings.currencySymbol)}</div>
          <div className="zinv-kpi-sub">Based on configured metal rates</div>
        </div>
        <div className="zinv-kpi-card">
          <div className="zinv-kpi-label">Sold / On Memo</div>
          <div className="zinv-kpi-value">
            {kpis.soldCount} / {kpis.memoCount}
          </div>
          <div className="zinv-kpi-sub">Sold items · Approval/Memo</div>
        </div>
      </div>

      {/* Main Stock Panel */}
      <div className="zinv-panel">
        <div className="zinv-panel-header">
          <div>
            <h2 className="zinv-panel-title">Jewellery Stock Database</h2>
            <p style={{ fontSize: '13px', color: 'var(--zinv-muted)' }}>
              Showing {filtered.length} of {items.length} pieces
            </p>
          </div>
          <button type="button" className="zinv-btn zinv-btn-gold" onClick={openAddModal}>
            <Plus size={16} />
            Add Jewellery Item
          </button>
        </div>

        {/* Search & Filters */}
        <div className="zinv-toolbar">
          <div className="zinv-search-wrap">
            <Search size={15} className="zinv-search-icon" />
            <input
              type="text"
              className="zinv-input"
              placeholder="Search SKU, product name, stone details, HUID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="zinv-select zinv-select-inline"
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className="zinv-select zinv-select-inline"
            value={filterMetal}
            onChange={(e) => setFilterMetal(e.target.value)}
            aria-label="Filter by metal"
          >
            <option value="All">All Metals</option>
            {METAL_TYPES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            className="zinv-select zinv-select-inline"
            value={filterPurity}
            onChange={(e) => setFilterPurity(e.target.value)}
            aria-label="Filter by purity"
          >
            <option value="All">All Purities</option>
            {PURITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            className="zinv-select zinv-select-inline"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All Statuses</option>
            {STOCK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="zinv-table-wrap">
          <table className="zinv-table">
            <thead>
              <tr>
                <th>SKU / Tag ID</th>
                <th>Product</th>
                <th>Category</th>
                <th>Metal &amp; Purity</th>
                <th>Gross / Net (g)</th>
                <th>Stone / Wastage</th>
                <th>Making</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '32px', color: 'var(--zinv-muted)' }}>
                    No jewellery items match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="zinv-mono" style={{ fontWeight: 600 }}>
                        {item.sku}
                      </div>
                      {item.huid && (
                        <div style={{ fontSize: '11px', color: 'var(--zinv-muted)' }}>HUID: {item.huid}</div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{item.name}</div>
                      {item.notes && (
                        <div style={{ fontSize: '11.5px', color: 'var(--zinv-muted)' }}>{item.notes}</div>
                      )}
                    </td>
                    <td>{item.category}</td>
                    <td>
                      <strong>{item.metalType}</strong> · {item.purity}
                    </td>
                    <td className="zinv-mono">
                      {Number(item.grossWeight).toFixed(2)}g / <strong>{Number(item.netWeight).toFixed(2)}g</strong>
                    </td>
                    <td style={{ maxWidth: '210px', fontSize: '12.5px', color: 'var(--zinv-muted)' }}>
                      {item.stoneWastageDetails || '—'}
                    </td>
                    <td className="zinv-mono">
                      {formatCurrency(item.makingCharges, settings.currencySymbol)}
                    </td>
                    <td>
                      <StatusPill status={item.status} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="zinv-btn zinv-btn-outline zinv-btn-sm"
                          title="Print Barcode / Jewellery Tag"
                          onClick={() => onOpenTagForItem(item.id)}
                        >
                          <Printer size={13} />
                        </button>
                        {item.status !== 'Sold' && (
                          <button
                            type="button"
                            className="zinv-btn zinv-btn-outline zinv-btn-sm"
                            title="Add to POS Billing"
                            onClick={() => onSendToPos(item.sku)}
                          >
                            <ShoppingBag size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="zinv-btn zinv-btn-outline zinv-btn-sm"
                          title="Edit Item"
                          onClick={() => openEditModal(item)}
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="zinv-btn zinv-btn-danger zinv-btn-sm"
                          title="Delete Item"
                          onClick={() => {
                            if (window.confirm(`Delete "${item.name}" (${item.sku}) from inventory?`)) {
                              onDeleteItem(item.id)
                            }
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="zinv-modal-backdrop" role="dialog" aria-modal="true">
          <div className="zinv-modal">
            <div className="zinv-modal-header">
              <h3 className="zinv-panel-title">{form.id ? 'Edit Jewellery Item' : 'Add New Jewellery Item'}</h3>
              <button
                type="button"
                className="zinv-btn zinv-btn-outline zinv-btn-sm"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            {formError && <div className="zinv-error">{formError}</div>}

            <form onSubmit={handleSubmit}>
              <div className="zinv-form-grid">
                <div className="zinv-field">
                  <label className="zinv-label">SKU / Tag ID *</label>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <input
                      type="text"
                      className="zinv-input zinv-mono"
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                      required
                    />
                    <button
                      type="button"
                      className="zinv-btn zinv-btn-outline zinv-btn-sm"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          sku: generateNextSku(f.category, f.purity, items),
                        }))
                      }
                    >
                      Auto
                    </button>
                  </div>
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">Product Name *</label>
                  <input
                    type="text"
                    className="zinv-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Kashi Rope Gold Chain"
                    required
                  />
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">Category *</label>
                  <select
                    className="zinv-select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">Metal Type *</label>
                  <select
                    className="zinv-select"
                    value={form.metalType}
                    onChange={(e) => {
                      const metal = e.target.value
                      const suggestedPurity =
                        metal === 'Silver' ? '925' : metal === 'Platinum' ? '950' : '22K'
                      setForm({ ...form, metalType: metal, purity: suggestedPurity })
                    }}
                  >
                    {METAL_TYPES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">Purity *</label>
                  <select
                    className="zinv-select"
                    value={form.purity}
                    onChange={(e) => setForm({ ...form, purity: e.target.value })}
                  >
                    {PURITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">Stock Status *</label>
                  <select
                    className="zinv-select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    {STOCK_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">Gross Weight (g) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="zinv-input zinv-mono"
                    value={form.grossWeight}
                    onChange={(e) => setForm({ ...form, grossWeight: e.target.value })}
                    required
                  />
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">Net Weight (g) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="zinv-input zinv-mono"
                    value={form.netWeight}
                    onChange={(e) => setForm({ ...form, netWeight: e.target.value })}
                    required
                  />
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">Making Charges ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    className="zinv-input zinv-mono"
                    value={form.makingCharges}
                    onChange={(e) => setForm({ ...form, makingCharges: e.target.value })}
                  />
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">Wastage (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    className="zinv-input zinv-mono"
                    value={form.wastagePercent}
                    onChange={(e) => setForm({ ...form, wastagePercent: e.target.value })}
                  />
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">Stone Charge ({settings.currencySymbol})</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    className="zinv-input zinv-mono"
                    value={form.stoneCharge}
                    onChange={(e) => setForm({ ...form, stoneCharge: e.target.value })}
                  />
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">HUID / Hallmark</label>
                  <input
                    type="text"
                    className="zinv-input zinv-mono"
                    value={form.huid}
                    onChange={(e) => setForm({ ...form, huid: e.target.value.toUpperCase() })}
                    placeholder="Optional"
                  />
                </div>

                <div className="zinv-field zinv-field-full">
                  <label className="zinv-label">Stone / Wastage Details</label>
                  <input
                    type="text"
                    className="zinv-input"
                    value={form.stoneWastageDetails}
                    onChange={(e) => setForm({ ...form, stoneWastageDetails: e.target.value })}
                    placeholder="e.g., 0.40g VVS1 Diamonds · 4% wastage"
                  />
                </div>

                <div className="zinv-field zinv-field-full">
                  <label className="zinv-label">Notes</label>
                  <input
                    type="text"
                    className="zinv-input"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Size, clasp type, certificate reference…"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                <button type="button" className="zinv-btn zinv-btn-outline" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="zinv-btn zinv-btn-gold">
                  {form.id ? 'Save Changes' : 'Add to Inventory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
