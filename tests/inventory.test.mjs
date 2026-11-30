import test from 'node:test'
import assert from 'node:assert/strict'
import { encodeCode128 } from '../src/inventory/lib/code128.js'
import { encodeQRCode } from '../src/inventory/lib/qrcode.js'
import {
  SEED_ITEMS,
  buildInventoryCsv,
  computeLowStockAlerts,
  computeMetalPuritySummary,
  generateNextSku,
  reconcileStockAudit,
} from '../src/inventory/lib/storage.js'

test('Code 128 encodes SKU with valid module count', () => {
  const res = encodeCode128('ZEY-RNG-22K-1001')
  assert.equal(res.text, 'ZEY-RNG-22K-1001')
  // Start(1) + 16 chars + Checksum(1) = 18 * 11 + Stop(13) = 211 modules
  assert.equal(res.totalModules, 211)
  assert.ok(res.bars.length > 0)
})

test('QR Code generates valid square boolean matrix', () => {
  const qr = encodeQRCode('ZEY-RNG-22K-1001')
  assert.ok(qr.size >= 21)
  assert.equal(qr.modules.length, qr.size)
  assert.equal(qr.modules[0].length, qr.size)
  // Top-left finder corner must be dark (true)
  assert.equal(qr.modules[0][0], true)
  assert.equal(qr.modules[0][6], true)
})

test('Stock summary groups accurately by Metal Type and Purity', () => {
  const summary = computeMetalPuritySummary(SEED_ITEMS)
  const gold22 = summary.find((g) => g.metalType === 'Gold' && g.purity === '22K')
  assert.ok(gold22)
  assert.equal(gold22.inStockPieces, 3)
  assert.ok(gold22.inStockNetWeight > 50)
})

test('Low-stock alerts flag categories below threshold', () => {
  const alerts = computeLowStockAlerts(SEED_ITEMS, {
    Rings: 3,
    Chains: 3,
    Bangles: 3,
    Earrings: 3,
    Gemstones: 2,
  })
  const gemstones = alerts.find((a) => a.category === 'Gemstones')
  assert.equal(gemstones.inStockCount, 0)
  assert.equal(gemstones.isLow, true)
  assert.equal(gemstones.isOut, true)
})

test('Physical vs System Stock Audit detects matched, missing, and unexpected SKUs', () => {
  const result = reconcileStockAudit(SEED_ITEMS, ['ZEY-RNG-22K-1001', 'ZEY-BNG-18K-1010', 'UNKNOWN-999'])
  assert.equal(result.matched.length, 1)
  assert.equal(result.matched[0].sku, 'ZEY-RNG-22K-1001')
  assert.equal(result.unexpected.length, 2)
  assert.ok(result.missing.length > 0)
})

test('SKU generator avoids collisions and CSV export includes BOM + headers', () => {
  const nextSku = generateNextSku('Rings', '22K', SEED_ITEMS)
  assert.ok(nextSku.startsWith('ZEY-RNG-22K-'))
  const csv = buildInventoryCsv(SEED_ITEMS)
  assert.ok(csv.startsWith('\uFEFFSKU / Tag ID,Product Name'))
})

test('Admin auth validates credentials and manages sessionStorage session', async () => {
  const store = new Map()
  globalThis.sessionStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  }

  const {
    FALLBACK_ADMIN_EMAIL,
    FALLBACK_ADMIN_PASSWORD,
    isAdminAuthenticated,
    loginAdmin,
    logoutAdmin,
  } = await import('../src/inventory/lib/auth.js')

  assert.equal(isAdminAuthenticated(), false)
  const bad = loginAdmin('wrong@zeyura.com', 'badpass')
  assert.equal(bad.ok, false)
  assert.equal(isAdminAuthenticated(), false)

  const good = loginAdmin(FALLBACK_ADMIN_EMAIL, FALLBACK_ADMIN_PASSWORD)
  assert.equal(good.ok, true)
  assert.equal(isAdminAuthenticated(), true)

  logoutAdmin()
  assert.equal(isAdminAuthenticated(), false)
})
