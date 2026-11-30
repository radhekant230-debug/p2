/**
 * Isolated Jewellery Shop Inventory Storage & Domain Utilities
 * Uses dedicated `zeyura_inv_v1_*` keys so existing storefront data is never touched.
 */

export const STORAGE_KEYS = {
  ITEMS: 'zeyura_inv_v1_items',
  BILLS: 'zeyura_inv_v1_bills',
  AUDITS: 'zeyura_inv_v1_audits',
  SETTINGS: 'zeyura_inv_v1_settings',
}

export const CATEGORIES = ['Rings', 'Chains', 'Bangles', 'Earrings', 'Gemstones']
export const METAL_TYPES = ['Gold', 'Silver', 'Platinum']
export const PURITIES = ['22K', '18K', '14K', '925', '950']
export const STOCK_STATUSES = ['In Stock', 'Sold', 'Approval/Memo']

export const DEFAULT_SETTINGS = {
  shopName: 'ZEYURA BY ANSHIKA',
  currencySymbol: '₹',
  gstPercent: 3,
  metalRates: {
    'Gold-22K': 7450,
    'Gold-18K': 6120,
    'Gold-14K': 4850,
    'Silver-925': 105,
    'Platinum-950': 3450,
  },
  lowStockThresholds: {
    Rings: 3,
    Chains: 3,
    Bangles: 3,
    Earrings: 3,
    Gemstones: 2,
  },
}

export const SEED_ITEMS = [
  {
    id: 'inv-1001',
    sku: 'ZEY-RNG-22K-1001',
    name: 'Aarav Filigree Signet Ring',
    category: 'Rings',
    metalType: 'Gold',
    purity: '22K',
    grossWeight: 8.45,
    netWeight: 8.45,
    stoneWastageDetails: 'No stone · 4% wastage',
    stoneCharge: 0,
    wastagePercent: 4,
    makingCharges: 5200,
    status: 'In Stock',
    huid: 'HUID92A1',
    notes: 'Hallmarked BIS 916',
    createdAt: '2026-11-10T10:15:00.000Z',
    updatedAt: '2026-11-10T10:15:00.000Z',
  },
  {
    id: 'inv-1002',
    sku: 'ZEY-RNG-18K-1002',
    name: 'Noor Solitaire Diamond Ring',
    category: 'Rings',
    metalType: 'Gold',
    purity: '18K',
    grossWeight: 4.82,
    netWeight: 4.42,
    stoneWastageDetails: '0.40g (2.0ct VVS1 Solitaire) · 3% wastage',
    stoneCharge: 48000,
    wastagePercent: 3,
    makingCharges: 4500,
    status: 'In Stock',
    huid: 'HUID18K2',
    notes: 'IGI Certified Center Stone',
    createdAt: '2026-11-11T09:30:00.000Z',
    updatedAt: '2026-11-11T09:30:00.000Z',
  },
  {
    id: 'inv-1003',
    sku: 'ZEY-CHN-22K-1003',
    name: 'Kashi Rope Link Gold Chain',
    category: 'Chains',
    metalType: 'Gold',
    purity: '22K',
    grossWeight: 18.6,
    netWeight: 18.6,
    stoneWastageDetails: 'Plain gold · 5% wastage',
    stoneCharge: 0,
    wastagePercent: 5,
    makingCharges: 9800,
    status: 'In Stock',
    huid: 'HUID22C3',
    notes: '20-inch lobster clasp',
    createdAt: '2026-11-12T11:00:00.000Z',
    updatedAt: '2026-11-12T11:00:00.000Z',
  },
  {
    id: 'inv-1004',
    sku: 'ZEY-BNG-22K-1004',
    name: 'Meher Kundan Bridal Kada',
    category: 'Bangles',
    metalType: 'Gold',
    purity: '22K',
    grossWeight: 32.5,
    netWeight: 29.8,
    stoneWastageDetails: '2.70g Polki & Meenakari · 6% wastage',
    stoneCharge: 18500,
    wastagePercent: 6,
    makingCharges: 16500,
    status: 'In Stock',
    huid: 'HUID22B4',
    notes: 'Size 2.4 · Screw lock',
    createdAt: '2026-11-13T14:20:00.000Z',
    updatedAt: '2026-11-13T14:20:00.000Z',
  },
  {
    id: 'inv-1005',
    sku: 'ZEY-EAR-18K-1005',
    name: 'Tara Emerald Drop Earrings',
    category: 'Earrings',
    metalType: 'Gold',
    purity: '18K',
    grossWeight: 9.15,
    netWeight: 7.95,
    stoneWastageDetails: '1.20g Zambian Emerald & Diamonds · 4% wastage',
    stoneCharge: 24000,
    wastagePercent: 4,
    makingCharges: 7200,
    status: 'In Stock',
    huid: 'HUID18E5',
    notes: 'Push back with safety screw',
    createdAt: '2026-11-14T16:10:00.000Z',
    updatedAt: '2026-11-14T16:10:00.000Z',
  },
  {
    id: 'inv-1006',
    sku: 'ZEY-RNG-950-1006',
    name: 'Sovereign Platinum Band',
    category: 'Rings',
    metalType: 'Platinum',
    purity: '950',
    grossWeight: 7.2,
    netWeight: 7.2,
    stoneWastageDetails: 'Matte brushed finish · 2% wastage',
    stoneCharge: 0,
    wastagePercent: 2,
    makingCharges: 6800,
    status: 'In Stock',
    huid: 'PT950-06',
    notes: 'PGI Certified Pt950',
    createdAt: '2026-11-15T10:05:00.000Z',
    updatedAt: '2026-11-15T10:05:00.000Z',
  },
  {
    id: 'inv-1007',
    sku: 'ZEY-CHN-925-1007',
    name: 'Luna Sterling Box Chain',
    category: 'Chains',
    metalType: 'Silver',
    purity: '925',
    grossWeight: 14.3,
    netWeight: 14.3,
    stoneWastageDetails: 'Rhodium plated · 0% wastage',
    stoneCharge: 0,
    wastagePercent: 0,
    makingCharges: 1400,
    status: 'In Stock',
    huid: 'AG925-07',
    notes: '18-inch anti-tarnish',
    createdAt: '2026-11-16T12:45:00.000Z',
    updatedAt: '2026-11-16T12:45:00.000Z',
  },
  {
    id: 'inv-1008',
    sku: 'ZEY-GEM-14K-1008',
    name: 'Ceylon Blue Sapphire Pendant',
    category: 'Gemstones',
    metalType: 'Gold',
    purity: '14K',
    grossWeight: 3.9,
    netWeight: 2.75,
    stoneWastageDetails: '1.15g Natural Blue Sapphire · 3% wastage',
    stoneCharge: 36000,
    wastagePercent: 3,
    makingCharges: 3900,
    status: 'Approval/Memo',
    huid: 'HUID14G8',
    notes: 'On memo with VIP client',
    createdAt: '2026-11-17T15:30:00.000Z',
    updatedAt: '2026-11-17T15:30:00.000Z',
  },
  {
    id: 'inv-1009',
    sku: 'ZEY-EAR-925-1009',
    name: 'Ira Oxidised Jhumka Pair',
    category: 'Earrings',
    metalType: 'Silver',
    purity: '925',
    grossWeight: 16.8,
    netWeight: 15.9,
    stoneWastageDetails: '0.90g Pearl drops · 0% wastage',
    stoneCharge: 650,
    wastagePercent: 0,
    makingCharges: 1850,
    status: 'In Stock',
    huid: 'AG925-09',
    notes: 'Handcrafted Jaipur silver',
    createdAt: '2026-11-18T11:20:00.000Z',
    updatedAt: '2026-11-18T11:20:00.000Z',
  },
  {
    id: 'inv-1010',
    sku: 'ZEY-BNG-18K-1010',
    name: 'Rhea Rose Gold Tennis Bangle',
    category: 'Bangles',
    metalType: 'Gold',
    purity: '18K',
    grossWeight: 14.1,
    netWeight: 12.6,
    stoneWastageDetails: '1.50g Pavé Diamonds · 3% wastage',
    stoneCharge: 64000,
    wastagePercent: 3,
    makingCharges: 11200,
    status: 'Sold',
    huid: 'HUID18B0',
    notes: 'Sold in store',
    createdAt: '2026-11-08T17:00:00.000Z',
    updatedAt: '2026-11-19T13:15:00.000Z',
  },
]

function safeParse(raw, fallback) {
  if (!raw) return fallback
  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function loadInventoryItems() {
  if (typeof localStorage === 'undefined') return SEED_ITEMS
  const raw = localStorage.getItem(STORAGE_KEYS.ITEMS)
  if (!raw) {
    localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(SEED_ITEMS))
    return SEED_ITEMS
  }
  const parsed = safeParse(raw, null)
  return Array.isArray(parsed) ? parsed : SEED_ITEMS
}

export function saveInventoryItems(items) {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(items))
}

export function loadBills() {
  if (typeof localStorage === 'undefined') return []
  return safeParse(localStorage.getItem(STORAGE_KEYS.BILLS), [])
}

export function saveBills(bills) {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(bills))
}

export function loadAudits() {
  if (typeof localStorage === 'undefined') return []
  return safeParse(localStorage.getItem(STORAGE_KEYS.AUDITS), [])
}

export function saveAudits(audits) {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.AUDITS, JSON.stringify(audits))
}

export function loadSettings() {
  if (typeof localStorage === 'undefined') return DEFAULT_SETTINGS
  const parsed = safeParse(localStorage.getItem(STORAGE_KEYS.SETTINGS), null)
  if (!parsed) return DEFAULT_SETTINGS
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    metalRates: { ...DEFAULT_SETTINGS.metalRates, ...(parsed.metalRates || {}) },
    lowStockThresholds: {
      ...DEFAULT_SETTINGS.lowStockThresholds,
      ...(parsed.lowStockThresholds || {}),
    },
  }
}

export function saveSettings(settings) {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings))
}

/**
 * Generates a unique SKU such as ZEY-RNG-22K-1011
 */
export function generateNextSku(category, purity, existingItems = []) {
  const catMap = {
    Rings: 'RNG',
    Chains: 'CHN',
    Bangles: 'BNG',
    Earrings: 'EAR',
    Gemstones: 'GEM',
  }
  const catCode = catMap[category] || 'JWL'
  const purCode = String(purity || '22K').replace(/\s+/g, '').toUpperCase()
  const used = new Set(existingItems.map((i) => String(i.sku).toUpperCase()))

  let num = 1001 + existingItems.length
  while (used.has(`ZEY-${catCode}-${purCode}-${num}`)) {
    num++
  }
  return `ZEY-${catCode}-${purCode}-${num}`
}

/**
 * Estimates item retail value based on current metal rate, net weight, wastage, stone charge, and making charges.
 */
export function calculateItemEstimate(item, settings = DEFAULT_SETTINGS) {
  const rateKey = `${item.metalType}-${item.purity}`
  const metalRate = Number(settings?.metalRates?.[rateKey] ?? 0)
  const netWt = Number(item.netWeight || 0)
  const wastagePct = Number(item.wastagePercent || 0)
  const effectiveWeight = netWt * (1 + wastagePct / 100)
  const metalValue = effectiveWeight * metalRate
  const making = Number(item.makingCharges || 0)
  const stone = Number(item.stoneCharge || 0)
  const subtotal = Math.round(metalValue + making + stone)
  return {
    metalRate,
    metalValue: Math.round(metalValue),
    making,
    stone,
    subtotal,
  }
}

export function formatCurrency(amount, symbol = '₹') {
  const num = Number(amount || 0)
  return `${symbol}${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

/**
 * Builds a UTF-8 CSV string from inventory items.
 */
export function buildInventoryCsv(items) {
  const headers = [
    'SKU / Tag ID',
    'Product Name',
    'Category',
    'Metal Type',
    'Purity',
    'Gross Weight (g)',
    'Net Weight (g)',
    'Stone / Wastage Details',
    'Wastage (%)',
    'Stone Charge',
    'Making Charges',
    'Stock Status',
    'HUID / Hallmark',
    'Notes',
    'Updated At',
  ]

  const escapeCell = (val) => {
    const str = String(val ?? '')
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const rows = items.map((item) =>
    [
      item.sku,
      item.name,
      item.category,
      item.metalType,
      item.purity,
      Number(item.grossWeight || 0).toFixed(2),
      Number(item.netWeight || 0).toFixed(2),
      item.stoneWastageDetails || '',
      Number(item.wastagePercent || 0),
      Number(item.stoneCharge || 0),
      Number(item.makingCharges || 0),
      item.status,
      item.huid || '',
      item.notes || '',
      item.updatedAt || '',
    ]
      .map(escapeCell)
      .join(',')
  )

  return '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\r\n')
}

/**
 * Builds an Excel-compatible HTML workbook (.xls) string for clean spreadsheet opening.
 */
export function buildInventoryExcelHtml(items) {
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')

  const rowsHtml = items
    .map(
      (i) => `<tr>
      <td>${esc(i.sku)}</td>
      <td>${esc(i.name)}</td>
      <td>${esc(i.category)}</td>
      <td>${esc(i.metalType)}</td>
      <td>${esc(i.purity)}</td>
      <td>${Number(i.grossWeight || 0).toFixed(2)}</td>
      <td>${Number(i.netWeight || 0).toFixed(2)}</td>
      <td>${esc(i.stoneWastageDetails)}</td>
      <td>${Number(i.makingCharges || 0)}</td>
      <td>${esc(i.status)}</td>
      <td>${esc(i.huid)}</td>
    </tr>`
    )
    .join('')

  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8" /></head>
<body>
<table border="1">
  <thead>
    <tr>
      <th>SKU / Tag ID</th>
      <th>Product Name</th>
      <th>Category</th>
      <th>Metal Type</th>
      <th>Purity</th>
      <th>Gross Weight (g)</th>
      <th>Net Weight (g)</th>
      <th>Stone / Wastage Details</th>
      <th>Making Charges</th>
      <th>Stock Status</th>
      <th>HUID</th>
    </tr>
  </thead>
  <tbody>${rowsHtml}</tbody>
</table>
</body>
</html>`
}

/**
 * Triggers a browser file download.
 */
export function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Computes real-time stock summary grouped by Metal Type and Purity.
 */
export function computeMetalPuritySummary(items) {
  const groups = new Map()

  for (const item of items) {
    const key = `${item.metalType}__${item.purity}`
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        metalType: item.metalType,
        purity: item.purity,
        totalPieces: 0,
        inStockPieces: 0,
        soldPieces: 0,
        memoPieces: 0,
        inStockGrossWeight: 0,
        inStockNetWeight: 0,
        totalGrossWeight: 0,
        totalNetWeight: 0,
      })
    }
    const g = groups.get(key)
    const gross = Number(item.grossWeight || 0)
    const net = Number(item.netWeight || 0)
    g.totalPieces += 1
    g.totalGrossWeight += gross
    g.totalNetWeight += net

    if (item.status === 'In Stock') {
      g.inStockPieces += 1
      g.inStockGrossWeight += gross
      g.inStockNetWeight += net
    } else if (item.status === 'Sold') {
      g.soldPieces += 1
    } else if (item.status === 'Approval/Memo') {
      g.memoPieces += 1
    }
  }

  return Array.from(groups.values()).sort((a, b) =>
    `${a.metalType}-${a.purity}`.localeCompare(`${b.metalType}-${b.purity}`)
  )
}

/**
 * Computes low-stock category alerts based on In Stock count vs configured threshold.
 */
export function computeLowStockAlerts(items, thresholds = DEFAULT_SETTINGS.lowStockThresholds) {
  return CATEGORIES.map((cat) => {
    const inStockCount = items.filter((i) => i.category === cat && i.status === 'In Stock').length
    const threshold = Number(thresholds[cat] ?? 3)
    return {
      category: cat,
      inStockCount,
      threshold,
      isLow: inStockCount <= threshold,
      isOut: inStockCount === 0,
    }
  })
}

/**
 * Reconciles scanned SKUs against system In Stock items for Physical vs System Audit.
 */
export function reconcileStockAudit(items, scannedSkus, scope = { category: 'All', metalType: 'All' }) {
  const expectedItems = items.filter((item) => {
    if (item.status !== 'In Stock') return false
    if (scope.category && scope.category !== 'All' && item.category !== scope.category) return false
    if (scope.metalType && scope.metalType !== 'All' && item.metalType !== scope.metalType) return false
    return true
  })

  const normalizedScans = Array.from(
    new Set(scannedSkus.map((s) => String(s || '').trim().toUpperCase()).filter(Boolean))
  )

  const itemBySku = new Map(items.map((i) => [String(i.sku).trim().toUpperCase(), i]))
  const expectedSkuSet = new Set(expectedItems.map((i) => String(i.sku).trim().toUpperCase()))

  const matched = []
  const unexpected = []

  for (const sku of normalizedScans) {
    if (expectedSkuSet.has(sku)) {
      matched.push(itemBySku.get(sku))
    } else {
      const existing = itemBySku.get(sku)
      unexpected.push({
        sku,
        reason: existing
          ? `System status is "${existing.status}" (${existing.category} · ${existing.metalType} ${existing.purity})`
          : 'Unknown SKU — not found in system database',
        item: existing || null,
      })
    }
  }

  const scannedSet = new Set(normalizedScans)
  const missing = expectedItems.filter((i) => !scannedSet.has(String(i.sku).trim().toUpperCase()))

  return {
    expectedCount: expectedItems.length,
    scannedCount: normalizedScans.length,
    matched,
    missing,
    unexpected,
  }
}
