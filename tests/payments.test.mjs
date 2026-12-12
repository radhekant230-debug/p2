// Payment logic tests — Razorpay is fully mocked; no network, no real keys.
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {
  handleCreateOrder,
  handleVerifyPayment,
  handleOrderStatus,
  handleWebhook,
  handleHealth,
  priceCart,
  orderAccessToken,
  deriveStatus,
  encodeItems,
  decodeItems,
  getConfig,
  __resetWebhookCache,
  SOURCE,
} from '../netlify/lib/payments.mjs'
import { products } from '../src/data/products.js'

const ENV = {
  RAZORPAY_KEY_ID: 'rzp_test_FAKEKEY123456',
  RAZORPAY_KEY_SECRET: 'fake_secret_for_tests_only',
  RAZORPAY_WEBHOOK_SECRET: 'fake_webhook_secret',
  RAZORPAY_MODE: 'test',
}
const TEST_CATALOGUE = [
  {
    id: 1,
    slug: 'test-necklace-set',
    name: 'Test Necklace Set',
    price: 2500,
    sizes: [],
    image: '/images/necklaces/silver-ad-solitaire-necklace-set.jpg',
  },
  {
    id: 2,
    slug: 'test-kada-pair',
    name: 'Test Kada Pair',
    price: 3000,
    sizes: [],
    image: '/images/bangles/antique-gold-floral-polki-kada-pair.jpg',
  },
]
const P1 = TEST_CATALOGUE[0]
const P2 = TEST_CATALOGUE[1]
const customer = {
  name: 'Test Customer',
  email: 'test@example.com',
  phone: '9876543210',
  address: '12 MG Road, Flat 4',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
}
const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex')
const post = (path, body, headers = {}) =>
  new Request(`https://example.test${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

// In-memory fake of the Razorpay REST API.
function fakeRazorpay() {
  const orders = new Map()
  const payments = new Map()
  const calls = []
  let fail = null
  const res = (status, data) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
  const fetch = async (url, init = {}) => {
    calls.push({ url, init })
    if (fail) return typeof fail === 'function' ? fail() : res(fail, { error: { code: 'SERVER_ERROR' } })
    const auth = init.headers?.Authorization
    const expected = 'Basic ' + Buffer.from(`${ENV.RAZORPAY_KEY_ID}:${ENV.RAZORPAY_KEY_SECRET}`).toString('base64')
    if (auth !== expected) return res(401, { error: { code: 'BAD_REQUEST_ERROR', description: 'Authentication failed' } })
    const path = new URL(url).pathname.replace('/v1', '')
    let m
    if (init.method === 'POST' && path === '/orders') {
      const body = JSON.parse(init.body)
      const id = 'order_' + crypto.randomBytes(7).toString('hex')
      const order = { id, entity: 'order', status: 'created', created_at: 1700000000, ...body }
      orders.set(id, order)
      return res(200, order)
    }
    if ((m = /^\/orders\/([^/]+)\/payments$/.exec(path))) {
      if (!orders.has(m[1])) return res(400, { error: { code: 'BAD_REQUEST_ERROR' } })
      return res(200, { items: [...payments.values()].filter((p) => p.order_id === m[1]) })
    }
    if ((m = /^\/orders\/([^/]+)$/.exec(path))) {
      return orders.has(m[1]) ? res(200, orders.get(m[1])) : res(400, { error: { code: 'BAD_REQUEST_ERROR' } })
    }
    if ((m = /^\/payments\/([^/]+)$/.exec(path))) {
      return payments.has(m[1]) ? res(200, payments.get(m[1])) : res(400, { error: { code: 'BAD_REQUEST_ERROR' } })
    }
    return res(404, {})
  }
  const addPayment = (orderId, overrides = {}) => {
    const order = orders.get(orderId)
    const id = 'pay_' + crypto.randomBytes(7).toString('hex')
    const p = { id, order_id: orderId, amount: order.amount, currency: 'INR', status: 'captured', method: 'upi', created_at: 1700000100, ...overrides }
    payments.set(id, p)
    if (p.status === 'captured') order.status = 'paid'
    else if (order.status === 'created') order.status = 'attempted'
    return p
  }
  return { fetch, orders, payments, calls, addPayment, setFail: (v) => (fail = v) }
}

async function createOrder(rzp, body = {}) {
  const res = await handleCreateOrder(
    post('/api/create-order', { items: [{ productId: P1.id, qty: 2 }], customer, ...body }),
    { env: ENV, fetch: rzp.fetch, catalogue: TEST_CATALOGUE }
  )
  return { res, data: await res.json() }
}

beforeEach(() => __resetWebhookCache())

// ------------------------------------------------------------ config

test('missing credentials -> clear configuration-required response, no secrets', async () => {
  const res = await handleCreateOrder(post('/api/create-order', { items: [{ productId: P1.id, qty: 1 }], customer }), { env: {} })
  assert.equal(res.status, 503)
  const data = await res.json()
  assert.equal(data.code, 'PAYMENTS_NOT_CONFIGURED')
})

test('mode/key mismatch is refused (never silently goes live)', () => {
  assert.equal(getConfig({ ...ENV, RAZORPAY_KEY_ID: 'rzp_live_abc' }).ready, false)
  assert.equal(getConfig({ ...ENV, RAZORPAY_MODE: 'live' }).ready, false)
  assert.equal(getConfig(ENV).ready, true)
})

test('health endpoint reports booleans only', async () => {
  const data = await handleHealth(new Request('https://x/api/payments-health'), { env: ENV }).json()
  assert.equal(data.paymentsReady, true)
  assert.ok(!JSON.stringify(data).includes(ENV.RAZORPAY_KEY_SECRET))
  assert.ok(!JSON.stringify(data).includes(ENV.RAZORPAY_WEBHOOK_SECRET))
})

// ------------------------------------------------------------ pricing

test('amount is computed server-side in paise from the catalogue', () => {
  const r = priceCart([{ productId: P1.id, qty: 2 }, { productId: P2.id, qty: 1 }], TEST_CATALOGUE)
  assert.equal(r.totalRupees, P1.price * 2 + P2.price)
  assert.equal(r.amountPaise, (P1.price * 2 + P2.price) * 100)
  assert.equal(r.currency, 'INR')
})

test('client-supplied prices are ignored', () => {
  const r = priceCart([{ productId: P1.id, qty: 1, price: 1, unitPrice: 1 }], TEST_CATALOGUE)
  assert.equal(r.amountPaise, P1.price * 100)
})

test('invalid carts are rejected', () => {
  assert.throws(() => priceCart([], TEST_CATALOGUE), /empty/)
  assert.throws(() => priceCart([{ productId: 999999, qty: 1 }], TEST_CATALOGUE), /no longer available/)
  assert.throws(() => priceCart([{ productId: P1.id, qty: 0 }], TEST_CATALOGUE), /Quantity/)
  assert.throws(() => priceCart([{ productId: P1.id, qty: 1.5 }], TEST_CATALOGUE), /Quantity/)
  assert.throws(() => priceCart([{ productId: P1.id, qty: 11 }], TEST_CATALOGUE), /Quantity/)
  assert.throws(() => priceCart([{ productId: P1.id, qty: 6 }, { productId: P1.id, qty: 6 }], TEST_CATALOGUE), /Quantity/)
  assert.throws(() => priceCart([{ productId: P1.id, qty: 1, size: 'XL' }], TEST_CATALOGUE), /not sold in sizes/)
  if (products.length > 0 && products[0].comingSoon) {
    assert.throws(() => priceCart([{ productId: products[0].id, qty: 1 }]), /no longer available|cannot be purchased online/)
  }
})

test('sized products require a valid size', () => {
  const cat = [{ id: 1, name: 'Ring', price: 1000, sizes: [6, 7] }]
  assert.throws(() => priceCart([{ productId: 1, qty: 1 }], cat), /valid size/)
  assert.equal(priceCart([{ productId: 1, qty: 1, size: '7' }], cat).amountPaise, 100000)
})

test('items round-trip through Razorpay notes', () => {
  const { lines } = priceCart([{ productId: P1.id, qty: 2 }, { productId: P2.id, qty: 1 }], TEST_CATALOGUE)
  const decoded = decodeItems(encodeItems(lines), TEST_CATALOGUE)
  assert.deepEqual(decoded.map((d) => [d.productId, d.qty]), [[P1.id, 2], [P2.id, 1]])
})

// ------------------------------------------------------------ create order

test('creates a Razorpay order with trusted amount, INR and notes', async () => {
  const rzp = fakeRazorpay()
  const { res, data } = await createOrder(rzp)
  assert.equal(res.status, 200)
  assert.equal(data.amount, P1.price * 2 * 100)
  assert.equal(data.currency, 'INR')
  assert.equal(data.keyId, ENV.RAZORPAY_KEY_ID)
  assert.match(data.razorpayOrderId, /^order_/)
  assert.equal(data.accessToken, orderAccessToken(ENV.RAZORPAY_KEY_SECRET, data.razorpayOrderId))
  assert.ok(!JSON.stringify(data).includes(ENV.RAZORPAY_KEY_SECRET))
  const stored = rzp.orders.get(data.razorpayOrderId)
  assert.equal(stored.notes.source, SOURCE)
  assert.equal(stored.notes.phone, '+919876543210')
  assert.equal(stored.receipt, data.orderId)
})

test('stale client total -> 409 PRICE_CHANGED, no order created', async () => {
  const rzp = fakeRazorpay()
  const { res, data } = await createOrder(rzp, { expectedAmount: 1 })
  assert.equal(res.status, 409)
  assert.equal(data.code, 'PRICE_CHANGED')
  assert.equal(rzp.orders.size, 0)
})

test('invalid customer details -> 400 with field errors', async () => {
  const rzp = fakeRazorpay()
  const { res, data } = await createOrder(rzp, { customer: { ...customer, phone: '123', pincode: 'abc' } })
  assert.equal(res.status, 400)
  assert.ok(data.fields.phone && data.fields.pincode)
  assert.equal(rzp.calls.length, 0)
})

test('wrong API credentials -> 503 not configured (no leak)', async () => {
  const rzp = fakeRazorpay()
  const res = await handleCreateOrder(
    post('/api/create-order', { items: [{ productId: P1.id, qty: 1 }], customer }),
    { env: { ...ENV, RAZORPAY_KEY_SECRET: 'wrong' }, fetch: rzp.fetch, catalogue: TEST_CATALOGUE }
  )
  assert.equal(res.status, 503)
})

test('Razorpay outage -> 502, network failure -> 502', async () => {
  const rzp = fakeRazorpay()
  rzp.setFail(500)
  assert.equal((await createOrder(rzp)).res.status, 502)
  rzp.setFail(() => {
    throw new TypeError('fetch failed')
  })
  assert.equal((await createOrder(rzp)).res.status, 502)
})

test('GET on create-order is rejected', async () => {
  const res = await handleCreateOrder(new Request('https://x/api/create-order'), { env: ENV })
  assert.equal(res.status, 405)
})

// ------------------------------------------------------------ verify payment

async function setupPaid(rzp, paymentOverrides) {
  const { data } = await createOrder(rzp)
  const p = rzp.addPayment(data.razorpayOrderId, paymentOverrides)
  const signature = hmac(ENV.RAZORPAY_KEY_SECRET, `${data.razorpayOrderId}|${p.id}`)
  return { order: data, payment: p, signature }
}
const verify = (rzp, body) => handleVerifyPayment(post('/api/verify-payment', body), { env: ENV, fetch: rzp.fetch })

test('valid signature + captured payment -> paid', async () => {
  const rzp = fakeRazorpay()
  const { order, payment, signature } = await setupPaid(rzp)
  const res = await verify(rzp, {
    razorpay_order_id: order.razorpayOrderId,
    razorpay_payment_id: payment.id,
    razorpay_signature: signature,
    accessToken: order.accessToken,
  })
  const data = await res.json()
  assert.equal(res.status, 200)
  assert.equal(data.status, 'paid')
  assert.equal(data.orderId, order.orderId)
})

test('duplicate verify callbacks are idempotent', async () => {
  const rzp = fakeRazorpay()
  const { order, payment, signature } = await setupPaid(rzp)
  const body = { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: payment.id, razorpay_signature: signature, accessToken: order.accessToken }
  const a = await (await verify(rzp, body)).json()
  const b = await (await verify(rzp, body)).json()
  assert.equal(a.status, 'paid')
  assert.deepEqual(a, b)
})

test('authorized (not yet captured) payment -> pending, never paid', async () => {
  const rzp = fakeRazorpay()
  const { order, payment, signature } = await setupPaid(rzp, { status: 'authorized' })
  const data = await (await verify(rzp, { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: payment.id, razorpay_signature: signature, accessToken: order.accessToken })).json()
  assert.equal(data.status, 'pending')
})

test('invalid signature -> 400, Razorpay not even called', async () => {
  const rzp = fakeRazorpay()
  const { order, payment } = await setupPaid(rzp)
  const before = rzp.calls.length
  const res = await verify(rzp, { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: payment.id, razorpay_signature: 'a'.repeat(64), accessToken: order.accessToken })
  assert.equal(res.status, 400)
  assert.equal((await res.json()).code, 'SIGNATURE_INVALID')
  assert.equal(rzp.calls.length, before)
})

test('payment belonging to a different order -> rejected', async () => {
  const rzp = fakeRazorpay()
  const a = await setupPaid(rzp)
  const { data: b } = await createOrder(rzp)
  // attacker signs nothing new; reuse payment from order A against order B
  const sig = hmac(ENV.RAZORPAY_KEY_SECRET, `${b.razorpayOrderId}|${a.payment.id}`) // even with a valid-looking signature
  const res = await verify(rzp, { razorpay_order_id: b.razorpayOrderId, razorpay_payment_id: a.payment.id, razorpay_signature: sig, accessToken: b.accessToken })
  assert.equal(res.status, 400)
  assert.equal((await res.json()).code, 'PAYMENT_MISMATCH')
})

test('incorrect amount -> rejected', async () => {
  const rzp = fakeRazorpay()
  const { order, payment, signature } = await setupPaid(rzp, { amount: 100 })
  const res = await verify(rzp, { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: payment.id, razorpay_signature: signature, accessToken: order.accessToken })
  assert.equal((await res.json()).code, 'PAYMENT_MISMATCH')
})

test('wrong access token -> 403', async () => {
  const rzp = fakeRazorpay()
  const { order, payment, signature } = await setupPaid(rzp)
  const res = await verify(rzp, { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: payment.id, razorpay_signature: signature, accessToken: 'nope' })
  assert.equal(res.status, 403)
})

test('malformed verify body -> 400', async () => {
  const rzp = fakeRazorpay()
  assert.equal((await verify(rzp, {})).status, 400)
  assert.equal((await handleVerifyPayment(post('/api/verify-payment', '{bad'), { env: ENV, fetch: rzp.fetch })).status, 400)
})

// ------------------------------------------------------------ order status (refresh-safe)

const status = (rzp, id, token) =>
  handleOrderStatus(new Request(`https://x/api/order-status?id=${id}&token=${token}`), { env: ENV, fetch: rzp.fetch, catalogue: TEST_CATALOGUE })

test('status reflects Razorpay: created -> failed -> paid; survives refresh', async () => {
  const rzp = fakeRazorpay()
  const { data: o } = await createOrder(rzp)
  let s = await (await status(rzp, o.razorpayOrderId, o.accessToken)).json()
  assert.equal(s.status, 'created')
  assert.equal(s.canRetry, true)
  assert.equal(s.customer.email, 'te**@example.com')

  rzp.addPayment(o.razorpayOrderId, { status: 'failed', error_description: 'Card declined' })
  s = await (await status(rzp, o.razorpayOrderId, o.accessToken)).json()
  assert.equal(s.status, 'failed')
  assert.equal(s.payment.errorDescription, 'Card declined')

  rzp.addPayment(o.razorpayOrderId, { status: 'captured', created_at: 1700000200 })
  for (let i = 0; i < 2; i++) {
    s = await (await status(rzp, o.razorpayOrderId, o.accessToken)).json()
    assert.equal(s.status, 'paid')
    assert.equal(s.canRetry, false)
  }
})

test('status requires the access token', async () => {
  const rzp = fakeRazorpay()
  const { data: o } = await createOrder(rzp)
  assert.equal((await status(rzp, o.razorpayOrderId, 'x')).status, 403)
})

test('unknown order -> 404', async () => {
  const rzp = fakeRazorpay()
  const id = 'order_doesnotexist1'
  assert.equal((await status(rzp, id, orderAccessToken(ENV.RAZORPAY_KEY_SECRET, id))).status, 404)
})

test('deriveStatus never marks unpaid orders as paid', () => {
  const order = { amount: 1000, currency: 'INR', status: 'attempted' }
  assert.equal(deriveStatus(order, []).status, 'created')
  assert.equal(deriveStatus(order, [{ status: 'authorized', amount: 1000, currency: 'INR' }]).status, 'pending')
  assert.equal(deriveStatus(order, [{ status: 'captured', amount: 999, currency: 'INR' }]).status, 'created')
  assert.equal(deriveStatus({ ...order, status: 'paid' }, []).status, 'pending')
})

// ------------------------------------------------------------ webhook

const webhook = (body, sig, id = 'evt_1', env = ENV) =>
  handleWebhook(
    new Request('https://x/api/razorpay-webhook', {
      method: 'POST',
      headers: { 'x-razorpay-signature': sig, 'x-razorpay-event-id': id },
      body,
    }),
    { env, onEvent: env.__onEvent }
  )

const paidEvent = JSON.stringify({
  event: 'order.paid',
  payload: {
    payment: { entity: { id: 'pay_abc123', order_id: 'order_abc123', amount: 250000, status: 'captured' } },
    order: { entity: { id: 'order_abc123', amount: 250000, notes: { source: SOURCE } } },
  },
})

test('webhook with valid signature over raw body -> 200', async () => {
  const res = await webhook(paidEvent, hmac(ENV.RAZORPAY_WEBHOOK_SECRET, paidEvent))
  assert.equal(res.status, 200)
})

test('webhook with invalid signature -> 400', async () => {
  assert.equal((await webhook(paidEvent, 'deadbeef')).status, 400)
})

test('webhook signature is checked against the exact raw body', async () => {
  const sig = hmac(ENV.RAZORPAY_WEBHOOK_SECRET, paidEvent)
  const reformatted = JSON.stringify(JSON.parse(paidEvent), null, 2)
  assert.equal((await webhook(reformatted, sig)).status, 400)
})

test('duplicate webhook deliveries are processed once', async () => {
  let count = 0
  const env = { ...ENV, __onEvent: async () => count++ }
  const sig = hmac(ENV.RAZORPAY_WEBHOOK_SECRET, paidEvent)
  await webhook(paidEvent, sig, 'evt_dup', env)
  const second = await (await webhook(paidEvent, sig, 'evt_dup', env)).json()
  assert.equal(count, 1)
  assert.equal(second.duplicate, true)
})

test('webhook without secret configured -> 503 so Razorpay retries', async () => {
  const res = await webhook(paidEvent, 'x', 'e', { ...ENV, RAZORPAY_WEBHOOK_SECRET: '' })
  assert.equal(res.status, 503)
})

test('webhook handler failure -> 500 so Razorpay retries', async () => {
  const env = { ...ENV, __onEvent: async () => { throw new Error('db down') } }
  const res = await webhook(paidEvent, hmac(ENV.RAZORPAY_WEBHOOK_SECRET, paidEvent), 'evt_fail', env)
  assert.equal(res.status, 500)
})

// ------------------------------------------------------------ added coverage

test('verify rejects a signed payment for an order not created by this site', async () => {
  const rzp = fakeRazorpay()
  const { order, payment, signature } = await setupPaid(rzp)
  rzp.orders.get(order.razorpayOrderId).notes.source = 'someone-else'
  const res = await verify(rzp, { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: payment.id, razorpay_signature: signature, accessToken: order.accessToken })
  assert.equal((await res.json()).code, 'PAYMENT_MISMATCH')
})

test('verify with failed payment status -> failed, never paid', async () => {
  const rzp = fakeRazorpay()
  const { order, payment, signature } = await setupPaid(rzp, { status: 'failed' })
  const data = await (await verify(rzp, { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: payment.id, razorpay_signature: signature, accessToken: order.accessToken })).json()
  assert.equal(data.status, 'failed')
})

test('verify with missing credentials -> 503 not configured, never paid', async () => {
  const res = await handleVerifyPayment(post('/api/verify-payment', { razorpay_order_id: 'order_abcdef', razorpay_payment_id: 'pay_abcdef', razorpay_signature: 'a'.repeat(64) }), { env: {} })
  assert.equal(res.status, 503)
  assert.equal((await res.json()).code, 'PAYMENTS_NOT_CONFIGURED')
})

test('order status with missing credentials -> 503 not configured', async () => {
  const res = await handleOrderStatus(new Request('https://x/api/order-status?id=order_abcdef&token=x'), { env: {} })
  assert.equal((await res.json()).code, 'PAYMENTS_NOT_CONFIGURED')
})

test('payment.failed and unknown webhook events are accepted (200) without side effects', async () => {
  for (const [id, evt] of [['evt_f', 'payment.failed'], ['evt_u', 'account.updated']]) {
    let calls = 0
    const body = JSON.stringify({ event: evt, payload: { payment: { entity: { id: 'pay_x1', order_id: 'order_x1', status: 'failed', amount: 100 } } } })
    const env = { ...ENV, __onEvent: async () => calls++ }
    const res = await webhook(body, hmac(ENV.RAZORPAY_WEBHOOK_SECRET, body), id, env)
    assert.equal(res.status, 200)
    assert.equal(calls, 1)
  }
})

test('webhook signed with the API key secret (wrong secret) is rejected', async () => {
  assert.equal((await webhook(paidEvent, hmac(ENV.RAZORPAY_KEY_SECRET, paidEvent), 'evt_wrong')).status, 400)
})

test('API responses never contain the key secret or webhook secret', async () => {
  const rzp = fakeRazorpay()
  const { order, payment, signature } = await setupPaid(rzp)
  const bodies = [
    JSON.stringify(order),
    await (await verify(rzp, { razorpay_order_id: order.razorpayOrderId, razorpay_payment_id: payment.id, razorpay_signature: signature, accessToken: order.accessToken })).text(),
    await (await status(rzp, order.razorpayOrderId, order.accessToken)).text(),
    await handleHealth(new Request('https://x/'), { env: ENV }).text(),
  ]
  for (const b of bodies) {
    assert.ok(!b.includes(ENV.RAZORPAY_KEY_SECRET))
    assert.ok(!b.includes(ENV.RAZORPAY_WEBHOOK_SECRET))
  }
})

test('frontend source never references server secrets or server env', async () => {
  const { readdir, readFile } = await import('node:fs/promises')
  const path = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const root = fileURLToPath(new URL('../src/', import.meta.url))
  const files = []
  const walk = async (dir) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) await walk(p)
      else if (/\.(jsx?|mjs|css|html)$/.test(e.name)) files.push(p)
    }
  }
  await walk(root)
  assert.ok(files.length > 10)
  for (const f of files) {
    const src = await readFile(f, 'utf8')
    assert.ok(!/KEY_SECRET|WEBHOOK_SECRET|process\.env|VITE_RAZORPAY/.test(src), `secret/env reference in ${f}`)
    assert.ok(!/rzp_(test|live)_[A-Za-z0-9]{6,}/.test(src), `hard-coded Razorpay key in ${f}`)
  }
})
