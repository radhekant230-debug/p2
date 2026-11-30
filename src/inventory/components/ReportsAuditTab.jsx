import { useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react'
import ScannerInput from './ScannerInput'
import {
  CATEGORIES,
  METAL_TYPES,
  buildInventoryCsv,
  buildInventoryExcelHtml,
  computeLowStockAlerts,
  computeMetalPuritySummary,
  downloadTextFile,
  reconcileStockAudit,
} from '../lib/storage'

export default function ReportsAuditTab({
  items,
  bills,
  audits,
  settings,
  onUpdateSettings,
  onSaveAudit,
  onRestoreBackup,
}) {
  const [auditScopeCat, setAuditScopeCat] = useState('All')
  const [auditScopeMetal, setAuditScopeMetal] = useState('All')
  const [auditorName, setAuditorName] = useState('Store Manager')
  const [scannedSkus, setScannedSkus] = useState([])
  const [auditNotice, setAuditNotice] = useState('')
  const [restoreMode, setRestoreMode] = useState('replace')
  const [backupMessage, setBackupMessage] = useState(null)

  const fileInputRef = useRef(null)

  const metalPuritySummary = useMemo(() => computeMetalPuritySummary(items), [items])
  const lowStockAlerts = useMemo(
    () => computeLowStockAlerts(items, settings.lowStockThresholds),
    [items, settings.lowStockThresholds]
  )

  const auditResult = useMemo(
    () =>
      reconcileStockAudit(items, scannedSkus, {
        category: auditScopeCat,
        metalType: auditScopeMetal,
      }),
    [items, scannedSkus, auditScopeCat, auditScopeMetal]
  )

  const handleAuditScan = (rawSku) => {
    const sku = String(rawSku || '').trim().toUpperCase()
    if (!sku) return
    if (scannedSkus.includes(sku)) {
      setAuditNotice(`SKU ${sku} was already scanned in this audit session.`)
      return
    }
    setScannedSkus((prev) => [sku, ...prev])
    setAuditNotice(`Recorded physical scan: ${sku}`)
  }

  const handleSaveAuditLog = () => {
    const log = {
      id: `audit-${Date.now()}`,
      createdAt: new Date().toISOString(),
      auditor: auditorName.trim() || 'Store Manager',
      scope: `${auditScopeCat} / ${auditScopeMetal}`,
      expectedCount: auditResult.expectedCount,
      scannedCount: auditResult.scannedCount,
      matchedCount: auditResult.matched.length,
      missingSkus: auditResult.missing.map((m) => m.sku),
      unexpectedSkus: auditResult.unexpected.map((u) => u.sku),
    }
    onSaveAudit(log)
    setAuditNotice(`Audit log saved (${log.matchedCount}/${log.expectedCount} matched, ${log.missingSkus.length} missing).`)
  }

  const handleExportCsv = () => {
    const date = new Date().toISOString().slice(0, 10)
    downloadTextFile(`zeyura-inventory-${date}.csv`, buildInventoryCsv(items), 'text/csv;charset=utf-8')
  }

  const handleExportExcel = () => {
    const date = new Date().toISOString().slice(0, 10)
    downloadTextFile(
      `zeyura-inventory-${date}.xls`,
      buildInventoryExcelHtml(items),
      'application/vnd.ms-excel;charset=utf-8'
    )
  }

  const handleDownloadJsonBackup = () => {
    const date = new Date().toISOString().slice(0, 10)
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 'zeyura_inv_v1',
      items,
      bills,
      audits,
      settings,
    }
    downloadTextFile(
      `zeyura-inventory-backup-${date}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    )
    setBackupMessage({ type: 'ok', text: 'Full JSON backup downloaded.' })
  }

  const handleRestoreFile = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!Array.isArray(parsed.items)) {
        throw new Error('Invalid backup file: missing "items" array.')
      }
      onRestoreBackup(parsed, restoreMode)
      setBackupMessage({
        type: 'ok',
        text: `Restored ${parsed.items.length} inventory item(s) using "${restoreMode}" mode.`,
      })
    } catch (err) {
      setBackupMessage({ type: 'err', text: err?.message || 'Failed to parse JSON backup.' })
    } finally {
      e.target.value = ''
    }
  }

  return (
    <div>
      {/* 1. Exports & JSON Backup/Restore */}
      <div className="zinv-panel">
        <div className="zinv-panel-header">
          <div>
            <h2 className="zinv-panel-title">Exports &amp; Data Backup</h2>
            <p style={{ fontSize: '13px', color: 'var(--zinv-muted)' }}>
              Export spreadsheets or download/restore a full JSON snapshot
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button type="button" className="zinv-btn zinv-btn-outline" onClick={handleExportCsv}>
              <Download size={15} />
              Export CSV
            </button>
            <button type="button" className="zinv-btn zinv-btn-outline" onClick={handleExportExcel}>
              <FileSpreadsheet size={15} />
              Export Excel (.xls)
            </button>
            <button type="button" className="zinv-btn zinv-btn-gold" onClick={handleDownloadJsonBackup}>
              <Save size={15} />
              JSON Backup
            </button>
            <select
              className="zinv-select zinv-select-inline"
              value={restoreMode}
              onChange={(e) => setRestoreMode(e.target.value)}
              aria-label="Restore mode"
            >
              <option value="replace">Restore: Replace All</option>
              <option value="merge">Restore: Merge New SKUs</option>
            </select>
            <button
              type="button"
              className="zinv-btn zinv-btn-primary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={15} />
              Restore JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={handleRestoreFile}
            />
          </div>
        </div>

        {backupMessage && (
          <div className={backupMessage.type === 'err' ? 'zinv-error' : 'zinv-notice'} style={{ marginBottom: 0 }}>
            {backupMessage.text}
          </div>
        )}
      </div>

      {/* 2. Low-Stock Category Alerts */}
      <div className="zinv-panel">
        <div className="zinv-panel-header">
          <div>
            <h2 className="zinv-panel-title">Low-Stock Category Alerts</h2>
            <p style={{ fontSize: '13px', color: 'var(--zinv-muted)' }}>
              Categories at or below their minimum In-Stock piece threshold are flagged
            </p>
          </div>
        </div>

        <div className="zinv-alert-grid">
          {lowStockAlerts.map((alert) => (
            <div key={alert.category} className={`zinv-alert-card ${alert.isLow ? 'is-low' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{alert.category}</strong>
                {alert.isLow ? (
                  <span className="zinv-pill zinv-pill-danger">
                    <AlertTriangle size={12} />
                    {alert.isOut ? 'Out of Stock' : 'Low Stock'}
                  </span>
                ) : (
                  <span className="zinv-pill zinv-pill-instock">
                    <CheckCircle2 size={12} />
                    Healthy
                  </span>
                )}
              </div>
              <div style={{ fontSize: '24px', fontFamily: 'var(--serif)', marginTop: '6px' }}>
                {alert.inStockCount} <span style={{ fontSize: '13px', color: 'var(--zinv-muted)' }}>in stock</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px', fontSize: '12px' }}>
                <span style={{ color: 'var(--zinv-muted)' }}>Alert threshold:</span>
                <input
                  type="number"
                  min="0"
                  max="99"
                  className="zinv-input zinv-mono"
                  style={{ width: '62px', padding: '3px 6px', fontSize: '12px' }}
                  value={alert.threshold}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value || 0))
                    onUpdateSettings({
                      ...settings,
                      lowStockThresholds: {
                        ...settings.lowStockThresholds,
                        [alert.category]: val,
                      },
                    })
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Real-Time Stock Summary by Metal & Purity */}
      <div className="zinv-panel">
        <div className="zinv-panel-header">
          <div>
            <h2 className="zinv-panel-title">Real-Time Stock Summary by Metal &amp; Purity</h2>
            <p style={{ fontSize: '13px', color: 'var(--zinv-muted)' }}>
              Live piece counts and gross/net weights grouped by Metal Type &amp; Purity
            </p>
          </div>
        </div>

        <div className="zinv-table-wrap">
          <table className="zinv-table">
            <thead>
              <tr>
                <th>Metal Type</th>
                <th>Purity</th>
                <th>In Stock</th>
                <th>Approval / Memo</th>
                <th>Sold</th>
                <th>Total Pieces</th>
                <th>In-Stock Gross Wt</th>
                <th>In-Stock Net Wt</th>
              </tr>
            </thead>
            <tbody>
              {metalPuritySummary.map((row) => (
                <tr key={row.key}>
                  <td>
                    <strong>{row.metalType}</strong>
                  </td>
                  <td className="zinv-mono">{row.purity}</td>
                  <td className="zinv-mono" style={{ color: 'var(--zinv-green)', fontWeight: 600 }}>
                    {row.inStockPieces}
                  </td>
                  <td className="zinv-mono">{row.memoPieces}</td>
                  <td className="zinv-mono">{row.soldPieces}</td>
                  <td className="zinv-mono">{row.totalPieces}</td>
                  <td className="zinv-mono">{row.inStockGrossWeight.toFixed(2)}g</td>
                  <td className="zinv-mono">
                    <strong>{row.inStockNetWeight.toFixed(2)}g</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Physical vs. System Stock Audit Tool */}
      <div className="zinv-panel">
        <div className="zinv-panel-header">
          <div>
            <h2 className="zinv-panel-title">Physical vs. System Stock Audit</h2>
            <p style={{ fontSize: '13px', color: 'var(--zinv-muted)' }}>
              Scan physical tray pieces to detect missing/unaccounted items and save audit logs
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="zinv-btn zinv-btn-outline zinv-btn-sm"
              onClick={() => {
                setScannedSkus([])
                setAuditNotice('')
              }}
            >
              <RotateCcw size={14} />
              Reset Session
            </button>
            <button
              type="button"
              className="zinv-btn zinv-btn-gold"
              onClick={handleSaveAuditLog}
            >
              <ClipboardCheck size={15} />
              Save Audit Log
            </button>
          </div>
        </div>

        <div className="zinv-toolbar">
          <select
            className="zinv-select zinv-select-inline"
            value={auditScopeCat}
            onChange={(e) => setAuditScopeCat(e.target.value)}
            aria-label="Audit category scope"
          >
            <option value="All">Scope: All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className="zinv-select zinv-select-inline"
            value={auditScopeMetal}
            onChange={(e) => setAuditScopeMetal(e.target.value)}
            aria-label="Audit metal scope"
          >
            <option value="All">Scope: All Metals</option>
            {METAL_TYPES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <input
            type="text"
            className="zinv-input"
            style={{ maxWidth: '220px' }}
            value={auditorName}
            onChange={(e) => setAuditorName(e.target.value)}
            placeholder="Auditor name"
            aria-label="Auditor name"
          />
        </div>

        <ScannerInput
          onScan={handleAuditScan}
          items={items}
          placeholder="Scan physical item barcode / QR for audit…"
          buttonLabel="Mark Physically Present"
        />

        {auditNotice && (
          <div className="zinv-notice" style={{ marginTop: '12px' }}>
            {auditNotice}
          </div>
        )}

        <div className="zinv-kpi-grid" style={{ marginTop: '16px' }}>
          <div className="zinv-kpi-card">
            <div className="zinv-kpi-label">Expected In Stock</div>
            <div className="zinv-kpi-value">{auditResult.expectedCount}</div>
          </div>
          <div className="zinv-kpi-card">
            <div className="zinv-kpi-label">Matched</div>
            <div className="zinv-kpi-value" style={{ color: 'var(--zinv-green)' }}>
              {auditResult.matched.length}
            </div>
          </div>
          <div className="zinv-kpi-card">
            <div className="zinv-kpi-label">Missing / Unaccounted</div>
            <div className="zinv-kpi-value" style={{ color: 'var(--zinv-red)' }}>
              {auditResult.missing.length}
            </div>
          </div>
          <div className="zinv-kpi-card">
            <div className="zinv-kpi-label">Unexpected Scans</div>
            <div className="zinv-kpi-value" style={{ color: 'var(--zinv-amber)' }}>
              {auditResult.unexpected.length}
            </div>
          </div>
        </div>

        {/* Discrepancies & Matched Breakdown */}
        <div className="zinv-split">
          <div>
            <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px', color: 'var(--zinv-red)' }}>
              Missing / Unaccounted Items ({auditResult.missing.length})
            </h3>
            <div className="zinv-table-wrap" style={{ maxHeight: '260px', overflowY: 'auto' }}>
              <table className="zinv-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Product</th>
                    <th>Metal / Purity</th>
                    <th>Net Wt</th>
                  </tr>
                </thead>
                <tbody>
                  {auditResult.missing.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: '18px', color: 'var(--zinv-green)' }}>
                        All expected items accounted for!
                      </td>
                    </tr>
                  ) : (
                    auditResult.missing.map((m) => (
                      <tr key={m.id}>
                        <td className="zinv-mono">{m.sku}</td>
                        <td>{m.name}</td>
                        <td>
                          {m.metalType} {m.purity}
                        </td>
                        <td className="zinv-mono">{Number(m.netWeight).toFixed(2)}g</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px', color: 'var(--zinv-amber)' }}>
              Unexpected / Extra Scans ({auditResult.unexpected.length})
            </h3>
            <div className="zinv-table-wrap" style={{ maxHeight: '260px', overflowY: 'auto' }}>
              <table className="zinv-table">
                <thead>
                  <tr>
                    <th>Scanned SKU</th>
                    <th>Discrepancy Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {auditResult.unexpected.length === 0 ? (
                    <tr>
                      <td colSpan={2} style={{ textAlign: 'center', padding: '18px', color: 'var(--zinv-muted)' }}>
                        No unexpected scans.
                      </td>
                    </tr>
                  ) : (
                    auditResult.unexpected.map((u, idx) => (
                      <tr key={idx}>
                        <td className="zinv-mono">{u.sku}</td>
                        <td style={{ fontSize: '12.5px' }}>{u.reason}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Saved Audit Logs */}
        <h3 style={{ fontSize: '15px', fontWeight: 600, marginTop: '22px', marginBottom: '10px' }}>
          Saved Audit Logs ({audits.length})
        </h3>
        <div className="zinv-table-wrap">
          <table className="zinv-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Auditor</th>
                <th>Scope</th>
                <th>Matched / Expected</th>
                <th>Missing SKUs</th>
                <th>Unexpected SKUs</th>
              </tr>
            </thead>
            <tbody>
              {audits.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '20px', color: 'var(--zinv-muted)' }}>
                    No audit logs saved yet.
                  </td>
                </tr>
              ) : (
                audits.map((log) => (
                  <tr key={log.id}>
                    <td>{new Date(log.createdAt).toLocaleString()}</td>
                    <td>{log.auditor}</td>
                    <td>{log.scope}</td>
                    <td className="zinv-mono">
                      {log.matchedCount} / {log.expectedCount}
                    </td>
                    <td className="zinv-mono" style={{ fontSize: '12px', color: 'var(--zinv-red)' }}>
                      {log.missingSkus.length ? log.missingSkus.join(', ') : 'None'}
                    </td>
                    <td className="zinv-mono" style={{ fontSize: '12px', color: 'var(--zinv-amber)' }}>
                      {log.unexpectedSkus.length ? log.unexpectedSkus.join(', ') : 'None'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
