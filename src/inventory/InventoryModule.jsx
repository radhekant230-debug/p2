import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart3, Boxes, LogOut, QrCode, ScanBarcode } from 'lucide-react'
import './inventory.css'
import { getAdminSessionEmail, logoutAdmin, useNoIndexMeta } from './lib/auth'
import {
  loadAudits,
  loadBills,
  loadInventoryItems,
  loadSettings,
  saveAudits,
  saveBills,
  saveInventoryItems,
  saveSettings,
} from './lib/storage'
import StockDatabaseTab from './components/StockDatabaseTab'
import BarcodeLabelsTab from './components/BarcodeLabelsTab'
import PosBillingTab from './components/PosBillingTab'
import ReportsAuditTab from './components/ReportsAuditTab'

export default function InventoryModule() {
  useNoIndexMeta()
  const navigate = useNavigate()
  const adminEmail = getAdminSessionEmail()
  const [activeTab, setActiveTab] = useState('stock') // 'stock' | 'labels' | 'pos' | 'reports'
  const [items, setItems] = useState(() => loadInventoryItems())
  const [bills, setBills] = useState(() => loadBills())
  const [audits, setAudits] = useState(() => loadAudits())
  const [settings, setSettings] = useState(() => loadSettings())

  const [selectedTagIds, setSelectedTagIds] = useState(() =>
    loadInventoryItems()
      .filter((i) => i.status === 'In Stock')
      .slice(0, 6)
      .map((i) => i.id)
  )
  const [queuedPosSku, setQueuedPosSku] = useState('')

  useEffect(() => {
    saveInventoryItems(items)
  }, [items])

  useEffect(() => {
    saveBills(bills)
  }, [bills])

  useEffect(() => {
    saveAudits(audits)
  }, [audits])

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  const handleSaveItem = (savedItem) => {
    const now = new Date().toISOString()
    setItems((prev) => {
      const exists = prev.some((i) => i.id === savedItem.id)
      if (exists) {
        return prev.map((i) => (i.id === savedItem.id ? { ...savedItem, updatedAt: now } : i))
      }
      return [{ ...savedItem, createdAt: now, updatedAt: now }, ...prev]
    })
  }

  const handleDeleteItem = (id) => {
    setItems((prev) => prev.filter((i) => i.id !== id))
    setSelectedTagIds((prev) => prev.filter((x) => x !== id))
  }

  const handleCompleteSale = (newBill, soldItemIds) => {
    const soldSet = new Set(soldItemIds)
    const now = new Date().toISOString()
    setItems((prev) =>
      prev.map((item) => (soldSet.has(item.id) ? { ...item, status: 'Sold', updatedAt: now } : item))
    )
    setBills((prev) => [newBill, ...prev])
  }

  const handleSaveAudit = (log) => {
    setAudits((prev) => [log, ...prev])
  }

  const handleRestoreBackup = (backup, mode) => {
    if (mode === 'replace') {
      setItems(backup.items || [])
      if (Array.isArray(backup.bills)) setBills(backup.bills)
      if (Array.isArray(backup.audits)) setAudits(backup.audits)
      if (backup.settings) setSettings({ ...settings, ...backup.settings })
    } else {
      setItems((prev) => {
        const existingSkus = new Set(prev.map((i) => i.sku.toUpperCase()))
        const additions = (backup.items || []).filter(
          (i) => !existingSkus.has(String(i.sku || '').toUpperCase())
        )
        return [...additions, ...prev]
      })
    }
  }

  const inStockCount = items.filter((i) => i.status === 'In Stock').length

  return (
    <section className="zinv-root" aria-label="Jewellery Inventory and Barcode Management">
      <div className="zinv-container">
        <div className="zinv-topbar zinv-no-print">
          <div>
            <div className="zinv-kicker">Back-Office Operations · Isolated Module</div>
            <h1 className="zinv-title">Jewellery Inventory &amp; Barcode System</h1>
            <p className="zinv-subtitle">
              Stock Ledger · 1D/2D Tag Generator · POS Scanner &amp; Billing · Physical Stock Audit
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {adminEmail && (
                <span style={{ fontSize: '12px', color: 'var(--zinv-muted)' }}>
                  Signed in as <strong>{adminEmail}</strong>
                </span>
              )}
              <button
                type="button"
                className="zinv-btn zinv-btn-outline zinv-btn-sm"
                onClick={() => {
                  logoutAdmin()
                  navigate('/zeyura-admin-login', { replace: true })
                }}
              >
                <LogOut size={14} />
                Logout
              </button>
            </div>

            <nav className="zinv-tabs" aria-label="Inventory sections">
            <button
              type="button"
              className={`zinv-tab ${activeTab === 'stock' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('stock')}
            >
              <Boxes size={15} />
              Stock Database
              <span className="zinv-tab-badge">{inStockCount}</span>
            </button>
            <button
              type="button"
              className={`zinv-tab ${activeTab === 'labels' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('labels')}
            >
              <QrCode size={15} />
              Barcode &amp; Tags
            </button>
            <button
              type="button"
              className={`zinv-tab ${activeTab === 'pos' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('pos')}
            >
              <ScanBarcode size={15} />
              Scan &amp; POS Billing
            </button>
            <button
              type="button"
              className={`zinv-tab ${activeTab === 'reports' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('reports')}
            >
              <BarChart3 size={15} />
              Reports &amp; Audit
            </button>
          </nav>
          </div>
        </div>

        {activeTab === 'stock' && (
          <StockDatabaseTab
            items={items}
            settings={settings}
            onSaveItem={handleSaveItem}
            onDeleteItem={handleDeleteItem}
            onOpenTagForItem={(id) => {
              setSelectedTagIds([id])
              setActiveTab('labels')
            }}
            onSendToPos={(sku) => {
              setQueuedPosSku(sku)
              setActiveTab('pos')
            }}
          />
        )}

        {activeTab === 'labels' && (
          <BarcodeLabelsTab
            items={items}
            settings={settings}
            selectedIds={selectedTagIds}
            onChangeSelectedIds={setSelectedTagIds}
          />
        )}

        {activeTab === 'pos' && (
          <PosBillingTab
            items={items}
            bills={bills}
            settings={settings}
            queuedSku={queuedPosSku}
            onClearQueuedSku={() => setQueuedPosSku('')}
            onCompleteSale={handleCompleteSale}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsAuditTab
            items={items}
            bills={bills}
            audits={audits}
            settings={settings}
            onUpdateSettings={setSettings}
            onSaveAudit={handleSaveAudit}
            onRestoreBackup={handleRestoreBackup}
          />
        )}
      </div>
    </section>
  )
}
