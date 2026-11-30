import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Printer, Receipt, Trash2, X } from 'lucide-react'
import ScannerInput from './ScannerInput'
import { calculateItemEstimate, formatCurrency } from '../lib/storage'

export default function PosBillingTab({
  items,
  bills,
  settings,
  queuedSku,
  onClearQueuedSku,
  onCompleteSale,
}) {
  const [billItems, setBillItems] = useState([]) // [{ item, unitPrice }]
  const [scanMessage, setScanMessage] = useState(null) // { type: 'ok'|'err', text }
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [paymentMode, setPaymentMode] = useState('Card')
  const [discount, setDiscount] = useState('0')
  const [gstPercent, setGstPercent] = useState(String(settings.gstPercent ?? 3))
  const [activeReceipt, setActiveReceipt] = useState(null)

  const handleScanSku = (rawSku) => {
    const sku = String(rawSku || '').trim().toUpperCase()
    if (!sku) return

    const found = items.find((i) => i.sku.trim().toUpperCase() === sku)
    if (!found) {
      setScanMessage({ type: 'err', text: `SKU "${sku}" was not found in the stock database.` })
      return
    }
    if (found.status === 'Sold') {
      setScanMessage({
        type: 'err',
        text: `Item "${found.name}" (${found.sku}) is already marked as SOLD.`,
      })
      return
    }
    if (billItems.some((b) => b.item.id === found.id)) {
      setScanMessage({
        type: 'err',
        text: `Item "${found.name}" (${found.sku}) is already added to this bill.`,
      })
      return
    }

    const est = calculateItemEstimate(found, settings)
    setBillItems((prev) => [...prev, { item: found, unitPrice: est.subtotal }])
    setScanMessage({
      type: 'ok',
      text: `Added ${found.name} (${found.sku}) · ${found.metalType} ${found.purity} · Net ${Number(
        found.netWeight
      ).toFixed(2)}g`,
    })
  }

  useEffect(() => {
    if (queuedSku) {
      handleScanSku(queuedSku)
      onClearQueuedSku()
    }
  }, [queuedSku])

  const totals = useMemo(() => {
    const subtotal = billItems.reduce((s, row) => s + Number(row.unitPrice || 0), 0)
    const disc = Math.max(0, Number(discount || 0))
    const taxable = Math.max(0, subtotal - disc)
    const gst = Math.round((taxable * Number(gstPercent || 0)) / 100)
    const grandTotal = taxable + gst
    return { subtotal, disc, taxable, gst, grandTotal }
  }, [billItems, discount, gstPercent])

  const updateLinePrice = (id, value) => {
    const num = Math.max(0, Number(value || 0))
    setBillItems((prev) => prev.map((r) => (r.item.id === id ? { ...r, unitPrice: num } : r)))
  }

  const removeLine = (id) => {
    setBillItems((prev) => prev.filter((r) => r.item.id !== id))
  }

  const finalizeBill = (e) => {
    e.preventDefault()
    if (billItems.length === 0) return

    const invoiceNo = `INV-${Date.now().toString().slice(-6)}`
    const newBill = {
      id: `bill-${Date.now()}`,
      invoiceNo,
      createdAt: new Date().toISOString(),
      customerName: customerName.trim() || 'Walk-in Client',
      customerPhone: customerPhone.trim(),
      paymentMode,
      gstPercent: Number(gstPercent || 0),
      discount: totals.disc,
      subtotal: totals.subtotal,
      gstAmount: totals.gst,
      grandTotal: totals.grandTotal,
      lines: billItems.map((b) => ({
        itemId: b.item.id,
        sku: b.item.sku,
        name: b.item.name,
        category: b.item.category,
        metalType: b.item.metalType,
        purity: b.item.purity,
        netWeight: b.item.netWeight,
        unitPrice: b.unitPrice,
      })),
    }

    onCompleteSale(
      newBill,
      billItems.map((b) => b.item.id)
    )

    setActiveReceipt(newBill)
    setBillItems([])
    setCustomerName('')
    setCustomerPhone('')
    setDiscount('0')
    setScanMessage({
      type: 'ok',
      text: `Sale ${invoiceNo} completed! ${newBill.lines.length} item(s) marked as Sold and deducted from live inventory.`,
    })
  }

  return (
    <div>
      <div className="zinv-split">
        {/* Left: Scanner & Active Bill Items */}
        <div className="zinv-panel">
          <div className="zinv-panel-header">
            <div>
              <h2 className="zinv-panel-title">Barcode Scanning &amp; POS Billing</h2>
              <p style={{ fontSize: '13px', color: 'var(--zinv-muted)' }}>
                Scan via USB scanner or camera to look up items and bill instantly
              </p>
            </div>
          </div>

          <ScannerInput
            onScan={handleScanSku}
            items={items.filter((i) => i.status !== 'Sold')}
            placeholder="Scan barcode / QR or enter SKU (e.g., ZEY-RNG-22K-1001)…"
            buttonLabel="Add to Bill"
          />

          {scanMessage && (
            <div
              className={scanMessage.type === 'err' ? 'zinv-error' : 'zinv-notice'}
              style={{ marginTop: '12px', marginBottom: 0 }}
            >
              {scanMessage.text}
            </div>
          )}

          <div className="zinv-table-wrap" style={{ marginTop: '16px' }}>
            <table className="zinv-table">
              <thead>
                <tr>
                  <th>SKU &amp; Item</th>
                  <th>Metal / Purity</th>
                  <th>Net Wt</th>
                  <th>Amount ({settings.currencySymbol})</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {billItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '28px', color: 'var(--zinv-muted)' }}>
                      No items scanned into current bill yet.
                    </td>
                  </tr>
                ) : (
                  billItems.map(({ item, unitPrice }) => (
                    <tr key={item.id}>
                      <td>
                        <div className="zinv-mono" style={{ fontWeight: 600 }}>
                          {item.sku}
                        </div>
                        <div style={{ fontSize: '13px' }}>{item.name}</div>
                      </td>
                      <td>
                        {item.metalType} · {item.purity}
                      </td>
                      <td className="zinv-mono">{Number(item.netWeight).toFixed(2)}g</td>
                      <td style={{ width: '140px' }}>
                        <input
                          type="number"
                          min="0"
                          className="zinv-input zinv-mono"
                          value={unitPrice}
                          onChange={(e) => updateLinePrice(item.id, e.target.value)}
                          aria-label={`Price for ${item.sku}`}
                        />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="zinv-btn zinv-btn-danger zinv-btn-sm"
                          onClick={() => removeLine(item.id)}
                          aria-label="Remove item from bill"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Customer & Checkout Summary */}
        <div className="zinv-panel">
          <div className="zinv-panel-header">
            <h2 className="zinv-panel-title">Customer Invoice</h2>
            <Receipt size={18} color="var(--zinv-gold-dark)" />
          </div>

          <form onSubmit={finalizeBill}>
            <div className="zinv-form-grid" style={{ gridTemplateColumns: '1fr' }}>
              <div className="zinv-field">
                <label className="zinv-label">Customer Name</label>
                <input
                  type="text"
                  className="zinv-input"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Walk-in Client"
                />
              </div>

              <div className="zinv-field">
                <label className="zinv-label">Phone / Contact</label>
                <input
                  type="text"
                  className="zinv-input"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98..."
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div className="zinv-field">
                  <label className="zinv-label">Payment Mode</label>
                  <select
                    className="zinv-select"
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                  >
                    <option value="Card">Card</option>
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>

                <div className="zinv-field">
                  <label className="zinv-label">GST (%)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    className="zinv-input zinv-mono"
                    value={gstPercent}
                    onChange={(e) => setGstPercent(e.target.value)}
                  />
                </div>
              </div>

              <div className="zinv-field">
                <label className="zinv-label">Discount ({settings.currencySymbol})</label>
                <input
                  type="number"
                  min="0"
                  className="zinv-input zinv-mono"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
              </div>
            </div>

            <div
              style={{
                marginTop: '16px',
                paddingTop: '14px',
                borderTop: '1px solid var(--zinv-line)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                fontSize: '13.5px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--zinv-muted)' }}>Subtotal ({billItems.length} items)</span>
                <span className="zinv-mono">{formatCurrency(totals.subtotal, settings.currencySymbol)}</span>
              </div>
              {totals.disc > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--zinv-green)' }}>
                  <span>Discount</span>
                  <span className="zinv-mono">-{formatCurrency(totals.disc, settings.currencySymbol)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--zinv-muted)' }}>GST ({gstPercent}%)</span>
                <span className="zinv-mono">{formatCurrency(totals.gst, settings.currencySymbol)}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '18px',
                  fontWeight: 600,
                  paddingTop: '8px',
                  borderTop: '1px solid var(--zinv-line)',
                }}
              >
                <span>Grand Total</span>
                <span className="zinv-mono">{formatCurrency(totals.grandTotal, settings.currencySymbol)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="zinv-btn zinv-btn-gold"
              style={{ width: '100%', marginTop: '16px', padding: '12px' }}
              disabled={billItems.length === 0}
            >
              <CheckCircle2 size={16} />
              Complete Sale &amp; Deduct Stock
            </button>
          </form>
        </div>
      </div>

      {/* Recent Bills History */}
      <div className="zinv-panel">
        <div className="zinv-panel-header">
          <h2 className="zinv-panel-title">Recent POS Bills ({bills.length})</h2>
        </div>

        <div className="zinv-table-wrap">
          <table className="zinv-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Items Sold</th>
                <th>Payment</th>
                <th>Grand Total</th>
                <th style={{ textAlign: 'right' }}>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {bills.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: 'var(--zinv-muted)' }}>
                    No POS bills recorded yet. Scan an item above to create your first bill.
                  </td>
                </tr>
              ) : (
                bills.map((bill) => (
                  <tr key={bill.id}>
                    <td className="zinv-mono" style={{ fontWeight: 600 }}>
                      {bill.invoiceNo}
                    </td>
                    <td>{new Date(bill.createdAt).toLocaleString()}</td>
                    <td>
                      <div>{bill.customerName}</div>
                      {bill.customerPhone && (
                        <div style={{ fontSize: '11.5px', color: 'var(--zinv-muted)' }}>{bill.customerPhone}</div>
                      )}
                    </td>
                    <td>{bill.lines.map((l) => l.sku).join(', ')}</td>
                    <td>{bill.paymentMode}</td>
                    <td className="zinv-mono" style={{ fontWeight: 600 }}>
                      {formatCurrency(bill.grandTotal, settings.currencySymbol)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="zinv-btn zinv-btn-outline zinv-btn-sm"
                        onClick={() => setActiveReceipt(bill)}
                      >
                        <Printer size={13} />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice / Receipt Modal */}
      {activeReceipt && (
        <div className="zinv-modal-backdrop" role="dialog" aria-modal="true">
          <div className="zinv-modal" style={{ maxWidth: '580px' }}>
            <div className="zinv-modal-header">
              <div>
                <div className="zinv-kicker">{settings.shopName}</div>
                <h3 className="zinv-panel-title">Tax Invoice · {activeReceipt.invoiceNo}</h3>
              </div>
              <button
                type="button"
                className="zinv-btn zinv-btn-outline zinv-btn-sm"
                onClick={() => setActiveReceipt(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ fontSize: '13px', marginBottom: '14px', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <strong>Billed To:</strong> {activeReceipt.customerName}
                {activeReceipt.customerPhone ? ` (${activeReceipt.customerPhone})` : ''}
              </div>
              <div>
                <strong>Date:</strong> {new Date(activeReceipt.createdAt).toLocaleDateString()}
              </div>
            </div>

            <div className="zinv-table-wrap">
              <table className="zinv-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Description</th>
                    <th>Net Wt</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {activeReceipt.lines.map((l, idx) => (
                    <tr key={idx}>
                      <td className="zinv-mono">{l.sku}</td>
                      <td>
                        {l.name} ({l.metalType} {l.purity})
                      </td>
                      <td className="zinv-mono">{Number(l.netWeight).toFixed(2)}g</td>
                      <td className="zinv-mono" style={{ textAlign: 'right' }}>
                        {formatCurrency(l.unitPrice, settings.currencySymbol)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: '14px', fontSize: '13.5px', display: 'grid', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal</span>
                <span className="zinv-mono">{formatCurrency(activeReceipt.subtotal, settings.currencySymbol)}</span>
              </div>
              {activeReceipt.discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Discount</span>
                  <span className="zinv-mono">-{formatCurrency(activeReceipt.discount, settings.currencySymbol)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>GST ({activeReceipt.gstPercent}%)</span>
                <span className="zinv-mono">{formatCurrency(activeReceipt.gstAmount, settings.currencySymbol)}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '17px',
                  fontWeight: 600,
                  paddingTop: '6px',
                  borderTop: '1px solid var(--zinv-line)',
                }}
              >
                <span>Total Paid ({activeReceipt.paymentMode})</span>
                <span className="zinv-mono">{formatCurrency(activeReceipt.grandTotal, settings.currencySymbol)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px' }}>
              <button type="button" className="zinv-btn zinv-btn-outline" onClick={() => setActiveReceipt(null)}>
                Close
              </button>
              <button type="button" className="zinv-btn zinv-btn-gold" onClick={() => window.print()}>
                <Printer size={15} />
                Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
