import { useMemo, useState } from 'react'
import { CheckSquare, Printer, Square } from 'lucide-react'
import { JewelleryTagCard } from './BarcodeGraphic'

export default function BarcodeLabelsTab({
  items,
  settings,
  selectedIds,
  onChangeSelectedIds,
}) {
  const [format, setFormat] = useState('dual') // 'code128' | 'qr' | 'dual'
  const [compact, setCompact] = useState(true)
  const [showProductName, setShowProductName] = useState(true)
  const [statusFilter, setStatusFilter] = useState('In Stock')

  const visibleItems = useMemo(() => {
    if (statusFilter === 'All') return items
    return items.filter((i) => i.status === statusFilter)
  }, [items, statusFilter])

  const selectedItems = useMemo(() => {
    const set = new Set(selectedIds)
    return items.filter((i) => set.has(i.id))
  }, [items, selectedIds])

  const toggleId = (id) => {
    if (selectedIds.includes(id)) {
      onChangeSelectedIds(selectedIds.filter((x) => x !== id))
    } else {
      onChangeSelectedIds([...selectedIds, id])
    }
  }

  const selectAllVisible = () => {
    onChangeSelectedIds(visibleItems.map((i) => i.id))
  }

  const clearSelection = () => {
    onChangeSelectedIds([])
  }

  const handlePrint = () => {
    document.body.classList.add('zinv-printing-tags')
    window.print()
    setTimeout(() => {
      document.body.classList.remove('zinv-printing-tags')
    }, 400)
  }

  return (
    <div className="zinv-split">
      {/* Left: Selection & Tag Settings (hidden during print) */}
      <div className="zinv-panel zinv-no-print">
        <div className="zinv-panel-header">
          <div>
            <h2 className="zinv-panel-title">Barcode &amp; Jewellery Tag Generator</h2>
            <p style={{ fontSize: '13px', color: 'var(--zinv-muted)' }}>
              Select items to generate 1D Code 128 barcodes &amp; 2D QR labels
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" className="zinv-btn zinv-btn-outline zinv-btn-sm" onClick={selectAllVisible}>
              Select All ({visibleItems.length})
            </button>
            <button type="button" className="zinv-btn zinv-btn-outline zinv-btn-sm" onClick={clearSelection}>
              Clear
            </button>
          </div>
        </div>

        {/* Tag Options */}
        <div className="zinv-toolbar" style={{ paddingBottom: '12px', borderBottom: '1px solid var(--zinv-line)' }}>
          <select
            className="zinv-select zinv-select-inline"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            aria-label="Barcode format"
          >
            <option value="dual">Dual: Code 128 + QR</option>
            <option value="code128">1D: Code 128 Only</option>
            <option value="qr">2D: QR Code Only</option>
          </select>

          <select
            className="zinv-select zinv-select-inline"
            value={compact ? 'compact' : 'standard'}
            onChange={(e) => setCompact(e.target.value === 'compact')}
            aria-label="Tag size"
          >
            <option value="compact">Compact Jewellery Tag</option>
            <option value="standard">Standard Retail Label</option>
          </select>

          <select
            className="zinv-select zinv-select-inline"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter items by status"
          >
            <option value="In Stock">In Stock Only</option>
            <option value="All">All Statuses</option>
          </select>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showProductName}
              onChange={(e) => setShowProductName(e.target.checked)}
            />
            Show Product Name
          </label>
        </div>

        {/* Item Checklist */}
        <div className="zinv-table-wrap" style={{ maxHeight: '470px', overflowY: 'auto' }}>
          <table className="zinv-table">
            <thead>
              <tr>
                <th style={{ width: '36px' }}></th>
                <th>SKU / Tag ID</th>
                <th>Product</th>
                <th>Purity</th>
                <th>Net Wt</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((item) => {
                const checked = selectedIds.includes(item.id)
                return (
                  <tr
                    key={item.id}
                    onClick={() => toggleId(item.id)}
                    style={{ cursor: 'pointer', background: checked ? 'var(--zinv-gold-soft)' : undefined }}
                  >
                    <td>{checked ? <CheckSquare size={16} /> : <Square size={16} color="#999" />}</td>
                    <td className="zinv-mono">{item.sku}</td>
                    <td>{item.name}</td>
                    <td>{item.purity}</td>
                    <td className="zinv-mono">{Number(item.netWeight).toFixed(2)}g</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right: Live Print-Ready Tag Preview */}
      <div className="zinv-panel">
        <div className="zinv-panel-header zinv-no-print">
          <div>
            <h2 className="zinv-panel-title">Print-Ready Tag Sheet ({selectedItems.length})</h2>
            <p style={{ fontSize: '13px', color: 'var(--zinv-muted)' }}>
              Displays SKU, Purity, Net Weight &amp; scannable barcodes
            </p>
          </div>
          <button
            type="button"
            className="zinv-btn zinv-btn-gold"
            disabled={selectedItems.length === 0}
            onClick={handlePrint}
          >
            <Printer size={16} />
            Print Tags ({selectedItems.length})
          </button>
        </div>

        {selectedItems.length === 0 ? (
          <div className="zinv-notice zinv-no-print">
            Select one or more items on the left to preview and print compact jewellery tags.
          </div>
        ) : (
          <div className="zinv-tag-grid">
            {selectedItems.map((item) => (
              <JewelleryTagCard
                key={item.id}
                item={item}
                format={format}
                compact={compact}
                showProductName={showProductName}
                shopName={settings.shopName}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
