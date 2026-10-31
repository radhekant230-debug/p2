// Browser-side helpers for Razorpay Standard Checkout.
// The browser never decides amounts or payment status — it only relays
// Razorpay's response to the server for verification.

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js'
const HISTORY_KEY = 'zeyura-orders'

let scriptPromise = null

export function loadRazorpayCheckout() {
  if (typeof window !== 'undefined' && window.Razorpay) return Promise.resolve(window.Razorpay)
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = CHECKOUT_SRC
    script.async = true
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Razorpay unavailable')))
    script.onerror = () => {
      scriptPromise = null
      script.remove()
      reject(new Error('Could not load the secure payment window. Please check your connection and try again.'))
    }
    document.body.appendChild(script)
  })
  return scriptPromise
}

export class PaymentApiError extends Error {
  constructor(message, { code, status, fields, data } = {}) {
    super(message)
    this.code = code
    this.status = status
    this.fields = fields
    this.data = data
  }
}

async function request(path, init) {
  let res
  try {
    res = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } })
  } catch {
    throw new PaymentApiError('We could not reach our payment service. Please check your connection and try again.', { code: 'NETWORK_ERROR' })
  }
  let data = null
  try {
    data = await res.json()
  } catch {
    /* non-JSON (e.g. functions not deployed) */
  }
  if (!res.ok || !data?.ok) {
    throw new PaymentApiError(
      data?.message || 'Our payment service is unavailable right now. Please try again shortly or contact us.',
      { code: data?.code || 'SERVICE_UNAVAILABLE', status: res.status, fields: data?.fields, data }
    )
  }
  return data
}

export const createPaymentOrder = (payload) =>
  request('/api/create-order', { method: 'POST', body: JSON.stringify(payload) })

export const verifyPayment = (payload) =>
  request('/api/verify-payment', { method: 'POST', body: JSON.stringify(payload) })

export const fetchOrderStatus = (razorpayOrderId, token) =>
  request(`/api/order-status?id=${encodeURIComponent(razorpayOrderId)}&token=${encodeURIComponent(token)}`, {
    method: 'GET',
  })

// Opens the Razorpay modal. Resolves with { outcome: 'success' | 'dismissed', response }
// and reports individual failed attempts through onFailed (Razorpay lets the
// customer retry inside the same modal).
export async function openCheckout({ keyId, razorpayOrderId, amount, currency, prefill, description, onFailed }) {
  const Razorpay = await loadRazorpayCheckout()
  return new Promise((resolve) => {
    let settled = false
    const rzp = new Razorpay({
      key: keyId,
      order_id: razorpayOrderId,
      amount,
      currency,
      name: 'Zeyura by Anshika',
      description: description || 'Jewellery order',
      image: `${window.location.origin}/favicon.svg`,
      prefill,
      theme: { color: '#111111' },
      retry: { enabled: true },
      modal: {
        confirm_close: true,
        ondismiss: () => {
          if (!settled) {
            settled = true
            resolve({ outcome: 'dismissed' })
          }
        },
      },
      handler: (response) => {
        settled = true
        resolve({ outcome: 'success', response })
      },
    })
    rzp.on('payment.failed', (resp) => {
      onFailed?.(resp?.error?.description || 'The payment was not completed.', resp?.error)
    })
    rzp.open()
  })
}

// ---- Order history kept on this device (no accounts exist on this site)

export function readOrderHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function saveOrderToHistory(entry) {
  try {
    const list = readOrderHistory().filter((o) => o.razorpayOrderId !== entry.razorpayOrderId)
    const prev = readOrderHistory().find((o) => o.razorpayOrderId === entry.razorpayOrderId)
    list.unshift({ ...prev, ...entry })
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 20)))
  } catch {
    /* storage unavailable — order page link still works via its URL */
  }
}

export const findOrderToken = (razorpayOrderId) =>
  readOrderHistory().find((o) => o.razorpayOrderId === razorpayOrderId)?.accessToken || null

export const orderPath = (razorpayOrderId, token) =>
  `/order/${encodeURIComponent(razorpayOrderId)}?t=${encodeURIComponent(token)}`
