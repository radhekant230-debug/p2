// Razorpay payment logic for Zeyura by Anshika (Netlify Functions).
//
// Design notes
// - No database exists in this project, so Razorpay is the system of record:
//   each Razorpay Order carries the customer + shipping details and the cart in
//   its `notes`, and its amount is computed here from the trusted catalogue.
// - Every handler takes a standard Request and returns a Response, with `env`
//   and `fetch` injected so the logic can be unit-tested with mocked Razorpay
//   responses (see tests/payments.test.mjs).
// - Secrets are read from env only and are never returned or logged.

import crypto from 'node:crypto'
import { products } from '../../src/data/products.js'

export const SOURCE = 'zeyura-web'
const RZP_API = 'https://api.razorpay.com/v1'
const MAX_LINES = 25
const MAX_QTY_PER_LINE = 10
const MAX_BODY_BYTES = 20_000

// ---------------------------------------------------------------- helpers

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })

const fail = (status, code, message) => json(status, { ok: false, code, message })

const log = (level, event, data = {}) => {
  // Never pass secrets or customer PII into here.
  const line = JSON.stringify({ at: new Date().toISOString(), event, ...data })
  ;(level === 'error' ? console.error : level === 'warn' ? console.warn : console.info)(line)
}

export const safeEqual = (a, b) => {
  const ba = Buffer.from(String(a ?? ''), 'utf8')
  const bb = Buffer.from(String(b ?? ''), 'utf8')
  if (ba.length !== bb.length || ba.length === 0) return false
  return crypto.timingSafeEqual(ba, bb)
}

const hmacHex = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex')

async function readJson(req) {
  const raw = await req.text()
  if (raw.length > MAX_BODY_BYTES) throw Object.assign(new Error('too large'), { code: 'BODY_TOO_LARGE' })
  try {
    return JSON.parse(raw || '{}')
  } catch {
    throw Object.assign(new Error('bad json'), { code: 'INVALID_JSON' })
  }
}

// ---------------------------------------------------------------- config

export function getConfig(env = process.env) {
  const keyId = (env.RAZORPAY_KEY_ID || '').trim()
  const keySecret = (env.RAZORPAY_KEY_SECRET || '').trim()
  const webhookSecret = (env.RAZORPAY_WEBHOOK_SECRET || '').trim()
  const mode = (env.RAZORPAY_MODE || 'test').trim().toLowerCase()

  const problems = []
  if (!keyId) problems.push('RAZORPAY_KEY_ID is not set')
  if (!keySecret) problems.push('RAZORPAY_KEY_SECRET is not set')
  if (mode !== 'test' && mode !== 'live') problems.push('RAZORPAY_MODE must be "test" or "live"')
  if (keyId && mode === 'test' && !keyId.startsWith('rzp_test_'))
    problems.push('RAZORPAY_MODE is "test" but RAZORPAY_KEY_ID is not a test key (rzp_test_...)')
  if (keyId && mode === 'live' && !keyId.startsWith('rzp_live_'))
    problems.push('RAZORPAY_MODE is "live" but RAZORPAY_KEY_ID is not a live key (rzp_live_...)')

  return { keyId, keySecret, webhookSecret, mode, ready: problems.length === 0, problems }
}

const notConfigured = (cfg) => {
  log('warn', 'payments.not_configured', { problems: cfg.problems })
  return fail(
    503,
    'PAYMENTS_NOT_CONFIGURED',
    'Online payments are not configured yet. Please try again later or contact us to complete your order.'
  )
}

// Stateless access token so order status (which includes shipping details)
// can only be read by the browser that created the order.
export const orderAccessToken = (keySecret, razorpayOrderId) =>
  crypto
    .createHmac('sha256', keySecret)
    .update(`order-access:${razorpayOrderId}`)
    .digest('base64url')
    .slice(0, 32)

export const verifyCheckoutSignature = (keySecret, orderId, paymentId, signature) =>
  safeEqual(hmacHex(keySecret, `${orderId}|${paymentId}`), signature)

export const verifyWebhookSignature = (webhookSecret, rawBody, signature) =>
  safeEqual(hmacHex(webhookSecret, rawBody), signature)

// ---------------------------------------------------------------- cart pricing (trusted)

export function priceCart(items, catalogue = products) {
  if (!Array.isArray(items) || items.length === 0) throw validation('Your bag is empty.')
  if (items.length > MAX_LINES) throw validation(`A single order can contain at most ${MAX_LINES} different pieces.`)

  const merged = new Map()
  for (const raw of items) {
    const productId = Number(raw?.productId)
    const qty = Number(raw?.qty)
    const size = raw?.size === undefined || raw?.size === null || raw?.size === '' ? null : String(raw.size)
    const product = catalogue.find((p) => p.id === productId)
    if (!Number.isInteger(productId) || !product) throw validation('One of the pieces in your bag is no longer available.')
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY_PER_LINE)
      throw validation(`Quantity must be between 1 and ${MAX_QTY_PER_LINE}.`)
    const sizes = Array.isArray(product.sizes) ? product.sizes.map(String) : []
    if (sizes.length > 0 && (size === null || !sizes.includes(size)))
      throw validation(`Please choose a valid size for ${product.name}.`)
    if (sizes.length === 0 && size !== null) throw validation(`${product.name} is not sold in sizes.`)
    if (!Number.isSafeInteger(product.price) || product.price <= 0) throw validation(`${product.name} cannot be purchased online.`)

    const key = `${productId}::${size ?? ''}`
    const prev = merged.get(key)
    const nextQty = (prev?.qty ?? 0) + qty
    if (nextQty > MAX_QTY_PER_LINE) throw validation(`Quantity must be between 1 and ${MAX_QTY_PER_LINE}.`)
    merged.set(key, { productId, size, qty: nextQty, unitPrice: product.price, name: product.name })
  }

  const lines = [...merged.values()]
  const totalRupees = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0)
  const amountPaise = totalRupees * 100 // Razorpay expects the smallest currency unit
  if (!Number.isSafeInteger(amountPaise) || amountPaise < 100) throw validation('Order total is invalid.')
  return { lines, totalRupees, amountPaise, currency: 'INR' }
}

const validation = (message) => Object.assign(new Error(message), { code: 'VALIDATION_ERROR' })

// Cart <-> Razorpay notes (each note value max 256 chars, max 15 keys)
export const encodeItems = (lines) =>
  lines.map((l) => `${l.productId}x${l.qty}${l.size !== null ? `:${l.size.replace(/[,:x]/g, '')}` : ''}`).join(',')

export function decodeItems(str, catalogue = products) {
  if (!str) return []
  return String(str)
    .split(',')
    .map((part) => {
      const m = /^(\d+)x(\d+)(?::(.+))?$/.exec(part)
      if (!m) return null
      const product = catalogue.find((p) => p.id === Number(m[1]))
      return {
        productId: Number(m[1]),
        qty: Number(m[2]),
        size: m[3] ?? null,
        name: product?.name ?? `Item ${m[1]}`,
        slug: product?.slug ?? null,
        image: product?.image ?? null,
        unitPrice: product?.price ?? null,
      }
    })
    .filter(Boolean)
}

// ---------------------------------------------------------------- customer validation

const clean = (v) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim()

export function validateCustomer(input) {
  const c = {
    name: clean(input?.name),
    email: clean(input?.email).toLowerCase(),
    phone: clean(input?.phone).replace(/[\s-]/g, ''),
    address: clean(input?.address),
    city: clean(input?.city),
    state: clean(input?.state),
    pincode: clean(input?.pincode),
  }
  const errors = {}
  if (c.name.length < 2 || c.name.length > 80) errors.name = 'Please enter your full name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email) || c.email.length > 120) errors.email = 'Please enter a valid email address.'
  if (!/^(\+91)?[6-9]\d{9}$/.test(c.phone)) errors.phone = 'Please enter a valid 10-digit Indian mobile number.'
  if (c.address.length < 5 || c.address.length > 240) errors.address = 'Please enter your delivery address.'
  if (c.city.length < 2 || c.city.length > 60) errors.city = 'Please enter your city.'
  if (c.state.length < 2 || c.state.length > 60) errors.state = 'Please enter your state.'
  if (!/^[1-9]\d{5}$/.test(c.pincode)) errors.pincode = 'Please enter a valid 6-digit PIN code.'
  if (Object.keys(errors).length) throw Object.assign(new Error('Please check your details.'), { code: 'VALIDATION_ERROR', fields: errors })
  if (!c.phone.startsWith('+91')) c.phone = `+91${c.phone}`
  return c
}

const maskEmail = (email = '') => {
  const [user, domain] = String(email).split('@')
  if (!domain) return ''
  return `${user.slice(0, 2)}${'*'.repeat(Math.max(1, user.length - 2))}@${domain}`
}

// ---------------------------------------------------------------- Razorpay REST client

export function razorpayClient(cfg, fetchImpl = globalThis.fetch) {
  const auth = 'Basic ' + Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString('base64')
  const call = async (method, path, body) => {
    let res
    try {
      res = await fetchImpl(`${RZP_API}${path}`, {
        method,
        headers: { Authorization: auth, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(10_000),
      })
    } catch (err) {
      throw Object.assign(new Error('Razorpay unreachable'), { code: 'GATEWAY_UNREACHABLE', cause: err?.name })
    }
    let data = null
    try {
      data = await res.json()
    } catch {
      /* non-JSON */
    }
    if (!res.ok) {
      throw Object.assign(new Error('Razorpay API error'), {
        code: res.status === 401 ? 'GATEWAY_AUTH_FAILED' : 'GATEWAY_ERROR',
        status: res.status,
        gatewayCode: data?.error?.code,
        gatewayReason: data?.error?.reason,
      })
    }
    return data
  }
  return {
    createOrder: (body) => call('POST', '/orders', body),
    fetchOrder: (id) => call('GET', `/orders/${encodeURIComponent(id)}`),
    fetchOrderPayments: (id) => call('GET', `/orders/${encodeURIComponent(id)}/payments`),
    fetchPayment: (id) => call('GET', `/payments/${encodeURIComponent(id)}`),
  }
}

const gatewayFailure = (err, context) => {
  log('error', `${context}.gateway_error`, {
    code: err.code,
    status: err.status,
    gatewayCode: err.gatewayCode,
    gatewayReason: err.gatewayReason,
  })
  if (err.code === 'GATEWAY_AUTH_FAILED')
    return fail(503, 'PAYMENTS_NOT_CONFIGURED', 'Online payments are temporarily unavailable. Please contact us to complete your order.')
  return fail(502, 'GATEWAY_ERROR', 'We could not reach the payment provider. Please try again in a moment.')
}

const newReceipt = () => {
  const d = new Date()
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`
  return `ZY-${ymd}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
}

const ORDER_ID_RE = /^order_[A-Za-z0-9]{6,40}$/
const PAYMENT_ID_RE = /^pay_[A-Za-z0-9]{6,40}$/
const SIGNATURE_RE = /^[a-f0-9]{64}$/

// Derive a single status from the Razorpay order + its payments.
export function deriveStatus(order, payments = []) {
  const captured = payments.find((p) => p.status === 'captured' && p.amount === order.amount && p.currency === order.currency)
  if (captured) return { status: 'paid', payment: captured }
  const refunded = payments.find((p) => p.status === 'refunded')
  if (refunded) return { status: 'refunded', payment: refunded }
  const authorized = payments.find((p) => p.status === 'authorized')
  if (authorized || order.status === 'paid') return { status: 'pending', payment: authorized ?? null }
  if (payments.length > 0 && payments.every((p) => p.status === 'failed')) {
    const last = [...payments].sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0))[0]
    return { status: 'failed', payment: last }
  }
  return { status: 'created', payment: null }
}

// ---------------------------------------------------------------- handlers

export async function handleCreateOrder(
  req,
  { env = process.env, fetch: fetchImpl = globalThis.fetch, catalogue = products } = {}
) {
  if (req.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED', 'Use POST.')
  const cfg = getConfig(env)
  if (!cfg.ready) return notConfigured(cfg)

  let body, cart, customer
  try {
    body = await readJson(req)
    cart = priceCart(body.items, catalogue)
    customer = validateCustomer(body.customer)
  } catch (err) {
    if (err.code === 'VALIDATION_ERROR') return json(400, { ok: false, code: err.code, message: err.message, fields: err.fields })
    return fail(400, err.code || 'BAD_REQUEST', 'Invalid request.')
  }

  // The browser's displayed total is only used to detect a stale cart.
  if (body.expectedAmount !== undefined && Number(body.expectedAmount) !== cart.totalRupees) {
    return json(409, {
      ok: false,
      code: 'PRICE_CHANGED',
      message: 'Prices in your bag have been updated. Please review the new total before paying.',
      amount: cart.totalRupees,
    })
  }

  const items = encodeItems(cart.lines)
  if (items.length > 256) return fail(400, 'VALIDATION_ERROR', 'Your bag has too many different pieces for a single order.')

  const receipt = newReceipt()
  const rzp = razorpayClient(cfg, fetchImpl)
  let order
  try {
    order = await rzp.createOrder({
      amount: cart.amountPaise,
      currency: cart.currency,
      receipt,
      notes: {
        source: SOURCE,
        receipt,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        state: customer.state,
        pincode: customer.pincode,
        items,
      },
    })
  } catch (err) {
    return gatewayFailure(err, 'create_order')
  }

  if (!order?.id || order.amount !== cart.amountPaise || order.currency !== 'INR') {
    log('error', 'create_order.unexpected_response', { hasId: Boolean(order?.id) })
    return fail(502, 'GATEWAY_ERROR', 'We could not start the payment. Please try again.')
  }

  log('info', 'create_order.ok', { razorpayOrderId: order.id, receipt, amount: order.amount, mode: cfg.mode })

  return json(200, {
    ok: true,
    keyId: cfg.keyId, // public key id — safe to expose
    mode: cfg.mode,
    orderId: receipt,
    razorpayOrderId: order.id,
    accessToken: orderAccessToken(cfg.keySecret, order.id),
    amount: order.amount,
    currency: order.currency,
    prefill: { name: customer.name, email: customer.email, contact: customer.phone },
  })
}

export async function handleVerifyPayment(req, { env = process.env, fetch: fetchImpl = globalThis.fetch } = {}) {
  if (req.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED', 'Use POST.')
  const cfg = getConfig(env)
  if (!cfg.ready) return notConfigured(cfg)

  let body
  try {
    body = await readJson(req)
  } catch (err) {
    return fail(400, err.code || 'BAD_REQUEST', 'Invalid request.')
  }
  const orderId = String(body.razorpay_order_id ?? '')
  const paymentId = String(body.razorpay_payment_id ?? '')
  const signature = String(body.razorpay_signature ?? '')
  const token = String(body.accessToken ?? '')

  if (!ORDER_ID_RE.test(orderId) || !PAYMENT_ID_RE.test(paymentId) || !SIGNATURE_RE.test(signature))
    return fail(400, 'INVALID_PAYMENT_RESPONSE', 'The payment response was incomplete. If money was deducted, it will be confirmed automatically.')

  if (!safeEqual(orderAccessToken(cfg.keySecret, orderId), token)) {
    log('warn', 'verify.token_mismatch', { razorpayOrderId: orderId })
    return fail(403, 'ORDER_ACCESS_DENIED', 'This order could not be verified from this browser.')
  }

  if (!verifyCheckoutSignature(cfg.keySecret, orderId, paymentId, signature)) {
    log('warn', 'verify.signature_invalid', { razorpayOrderId: orderId, paymentId })
    return fail(400, 'SIGNATURE_INVALID', 'Payment verification failed. If money was deducted, please contact us with your payment ID.')
  }

  const rzp = razorpayClient(cfg, fetchImpl)
  let order, payment
  try {
    ;[order, payment] = await Promise.all([rzp.fetchOrder(orderId), rzp.fetchPayment(paymentId)])
  } catch (err) {
    return gatewayFailure(err, 'verify')
  }

  // Never trust the browser: cross-check everything against Razorpay.
  if (
    order?.notes?.source !== SOURCE ||
    payment?.order_id !== order.id ||
    payment.amount !== order.amount ||
    payment.currency !== 'INR' ||
    order.currency !== 'INR'
  ) {
    log('error', 'verify.mismatch', { razorpayOrderId: orderId, paymentId })
    return fail(400, 'PAYMENT_MISMATCH', 'This payment does not match your order. Please contact us with your payment ID.')
  }

  const status = payment.status === 'captured' ? 'paid' : payment.status === 'failed' ? 'failed' : 'pending'
  log('info', 'verify.ok', { razorpayOrderId: orderId, paymentId, paymentStatus: payment.status, status })

  return json(200, {
    ok: true,
    status,
    orderId: order.receipt,
    razorpayOrderId: order.id,
    paymentId: payment.id,
    amount: order.amount,
    currency: order.currency,
  })
}

export async function handleOrderStatus(
  req,
  { env = process.env, fetch: fetchImpl = globalThis.fetch, catalogue = products } = {}
) {
  if (req.method !== 'GET') return fail(405, 'METHOD_NOT_ALLOWED', 'Use GET.')
  const cfg = getConfig(env)
  if (!cfg.ready) return notConfigured(cfg)

  const url = new URL(req.url)
  const orderId = url.searchParams.get('id') ?? ''
  const token = url.searchParams.get('token') ?? ''
  if (!ORDER_ID_RE.test(orderId)) return fail(400, 'INVALID_ORDER_ID', 'Invalid order reference.')
  if (!safeEqual(orderAccessToken(cfg.keySecret, orderId), token))
    return fail(403, 'ORDER_ACCESS_DENIED', 'This order can only be viewed from the device it was placed on.')

  const rzp = razorpayClient(cfg, fetchImpl)
  let order, payments
  try {
    ;[order, payments] = await Promise.all([rzp.fetchOrder(orderId), rzp.fetchOrderPayments(orderId)])
  } catch (err) {
    if (err.status === 400 || err.status === 404) return fail(404, 'ORDER_NOT_FOUND', 'Order not found.')
    return gatewayFailure(err, 'order_status')
  }
  if (order?.notes?.source !== SOURCE) return fail(404, 'ORDER_NOT_FOUND', 'Order not found.')

  const list = Array.isArray(payments?.items) ? payments.items : []
  const { status, payment } = deriveStatus(order, list)
  const n = order.notes

  return json(200, {
    ok: true,
    status,
    canRetry: status === 'created' || status === 'failed',
    keyId: cfg.keyId,
    mode: cfg.mode,
    orderId: order.receipt,
    razorpayOrderId: order.id,
    amount: order.amount,
    currency: order.currency,
    createdAt: order.created_at,
    items: decodeItems(n.items, catalogue),
    customer: { name: n.name, email: maskEmail(n.email), city: n.city, state: n.state, pincode: n.pincode },
    prefill: { name: n.name, email: n.email, contact: n.phone },
    payment: payment
      ? {
          id: payment.id,
          status: payment.status,
          method: payment.method,
          errorDescription: payment.status === 'failed' ? payment.error_description ?? null : null,
        }
      : null,
  })
}

// Duplicate deliveries are harmless (handlers are idempotent and Razorpay
// remains the source of truth); this cache just avoids repeated log noise
// within one warm function instance.
const seenEvents = new Set()

export async function handleWebhook(req, { env = process.env, onEvent } = {}) {
  if (req.method !== 'POST') return fail(405, 'METHOD_NOT_ALLOWED', 'Use POST.')
  const cfg = getConfig(env)
  if (!cfg.webhookSecret) {
    log('error', 'webhook.not_configured')
    return fail(503, 'WEBHOOK_NOT_CONFIGURED', 'Webhook secret not configured.') // Razorpay will retry
  }

  const raw = await req.text() // exact raw body is required for the signature
  const signature = req.headers.get('x-razorpay-signature') ?? ''
  if (!verifyWebhookSignature(cfg.webhookSecret, raw, signature)) {
    log('warn', 'webhook.signature_invalid')
    return fail(400, 'SIGNATURE_INVALID', 'Invalid signature.')
  }

  let event
  try {
    event = JSON.parse(raw)
  } catch {
    return fail(400, 'INVALID_JSON', 'Invalid JSON.')
  }

  const eventId = req.headers.get('x-razorpay-event-id') ?? ''
  if (eventId && seenEvents.has(eventId)) {
    return json(200, { ok: true, duplicate: true })
  }
  if (eventId) {
    seenEvents.add(eventId)
    if (seenEvents.size > 1000) seenEvents.delete(seenEvents.values().next().value)
  }

  const payment = event?.payload?.payment?.entity ?? null
  const order = event?.payload?.order?.entity ?? null
  const summary = {
    type: event?.event,
    eventId: eventId || undefined,
    razorpayOrderId: order?.id ?? payment?.order_id ?? null,
    paymentId: payment?.id ?? null,
    paymentStatus: payment?.status ?? null,
    amount: payment?.amount ?? order?.amount ?? null,
    ours: order ? order?.notes?.source === SOURCE : undefined,
  }

  if (order && payment && payment.amount !== order.amount) {
    log('error', 'webhook.amount_mismatch', summary)
  }

  switch (event?.event) {
    case 'order.paid':
    case 'payment.captured':
      log('info', 'webhook.payment_success', summary)
      break
    case 'payment.authorized':
      log('info', 'webhook.payment_authorized', summary)
      break
    case 'payment.failed':
      log('warn', 'webhook.payment_failed', { ...summary, errorCode: payment?.error_code ?? null })
      break
    case 'refund.processed':
    case 'refund.created':
      log('info', 'webhook.refund', summary)
      break
    default:
      log('info', 'webhook.ignored', summary)
  }

  // Extension point for future fulfilment (e-mail, inventory, etc.).
  if (typeof onEvent === 'function') {
    try {
      await onEvent(event, summary)
    } catch (err) {
      log('error', 'webhook.handler_failed', { type: summary.type, message: err?.message })
      return fail(500, 'HANDLER_FAILED', 'Temporary failure.') // Razorpay retries
    }
  }

  return json(200, { ok: true })
}

export function handleHealth(req, { env = process.env } = {}) {
  const cfg = getConfig(env)
  return json(200, {
    ok: true,
    paymentsReady: cfg.ready,
    mode: cfg.mode,
    keyIdConfigured: Boolean(cfg.keyId),
    keySecretConfigured: Boolean(cfg.keySecret),
    webhookSecretConfigured: Boolean(cfg.webhookSecret),
    problems: cfg.problems,
  })
}

// test helper
export const __resetWebhookCache = () => seenEvents.clear()
