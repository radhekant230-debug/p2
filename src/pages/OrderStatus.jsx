import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Reveal from '../components/Reveal'
import { formatPrice } from '../data/products'
import { useShop } from '../context/ShopContext'
import {
  fetchOrderStatus,
  findOrderToken,
  openCheckout,
  readOrderHistory,
  saveOrderToHistory,
  verifyPayment,
} from '../lib/payments'

const POLL_MS = 3000
const MAX_POLLS = 20

const copy = {
  paid: { eyebrow: 'Thank you', title: 'Your order is confirmed', text: 'Your payment has been verified. Our atelier will prepare your pieces and contact you about delivery.' },
  pending: { eyebrow: 'Almost there', title: 'Confirming your payment', text: 'Your bank has authorised the payment and we are waiting for final confirmation from Razorpay. This page updates automatically — there is no need to pay again.' },
  created: { eyebrow: 'Awaiting payment', title: 'Payment not completed', text: 'We have not received a payment for this order yet. You can complete it securely below.' },
  failed: { eyebrow: 'Payment unsuccessful', title: 'Your payment did not go through', text: 'No money was taken for the failed attempt. You can try again with the same or a different payment method.' },
  refunded: { eyebrow: 'Refunded', title: 'This order has been refunded', text: 'The refund has been issued to your original payment method.' },
}

export default function OrderStatus() {
  const { orderId: razorpayOrderId } = useParams()
  const [params] = useSearchParams()
  const location = useLocation()
  const { clearCart } = useShop()
  const token = params.get('t') || findOrderToken(razorpayOrderId)
  const justPaid = Boolean(location.state?.justPaid)

  const [order, setOrder] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [retrying, setRetrying] = useState(false)
  const [notice, setNotice] = useState(location.state?.verifyError || null)
  const polls = useRef(0)

  const load = useCallback(async () => {
    if (!token) {
      setError({ code: 'ORDER_ACCESS_DENIED', message: 'This order can only be viewed from the device it was placed on.' })
      setLoading(false)
      return null
    }
    try {
      const data = await fetchOrderStatus(razorpayOrderId, token)
      setOrder(data)
      setError(null)
      saveOrderToHistory({ razorpayOrderId, accessToken: token, orderId: data.orderId, amount: data.amount, status: data.status })
      return data
    } catch (err) {
      setError({ code: err.code, message: err.message })
      return null
    } finally {
      setLoading(false)
    }
  }, [razorpayOrderId, token])

  useEffect(() => {
    polls.current = 0
    load()
  }, [load])

  // Poll while Razorpay is still finalising (or just after the checkout handler).
  useEffect(() => {
    if (!order) return
    const shouldPoll = order.status === 'pending' || (justPaid && order.status === 'created')
    if (!shouldPoll || polls.current >= MAX_POLLS) return
    const t = setTimeout(() => {
      polls.current += 1
      load()
    }, POLL_MS)
    return () => clearTimeout(t)
  }, [order, justPaid, load])

  // Empty the bag exactly once, only after the server confirms payment, and
  // only on the device where checkout started (entries created at checkout
  // carry createdAt) — opening a confirmation link elsewhere keeps that bag.
  useEffect(() => {
    if (order?.status !== 'paid') return
    const entry = readOrderHistory().find((o) => o.razorpayOrderId === razorpayOrderId)
    if (entry && entry.createdAt && !entry.cartCleared) {
      clearCart()
      saveOrderToHistory({ razorpayOrderId, cartCleared: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.status, razorpayOrderId])

  const retry = async () => {
    if (!order || retrying) return
    setRetrying(true)
    setNotice(null)
    try {
      let failure = null
      const result = await openCheckout({
        keyId: order.keyId,
        razorpayOrderId: order.razorpayOrderId,
        amount: order.amount,
        currency: order.currency,
        prefill: order.prefill,
        description: `Order ${order.orderId}`,
        onFailed: (text) => {
          failure = text
        },
      })
      if (result.outcome === 'success') {
        try {
          await verifyPayment({ ...result.response, accessToken: token })
        } catch (err) {
          setNotice(err.message)
        }
        polls.current = 0
      } else if (failure) {
        setNotice(`Payment failed: ${failure}`)
      } else {
        setNotice('Payment was cancelled.')
      }
      await load()
    } catch (err) {
      setNotice(err.message)
    } finally {
      setRetrying(false)
    }
  }

  if (loading) {
    return (
      <>
        <PageHeader eyebrow="Your Order" title="Order Status" />
        <section className="section container">
          <div className="empty-state" role="status">
            <p>Checking your payment status…</p>
          </div>
        </section>
      </>
    )
  }

  if (error && !order) {
    const notConfigured = error.code === 'PAYMENTS_NOT_CONFIGURED'
    return (
      <>
        <PageHeader eyebrow="Your Order" title="Order Status" />
        <section className="section container">
          <div className="empty-state">
            <p>
              {notConfigured
                ? 'Order status is temporarily unavailable. Please contact us with your order reference.'
                : error.message}
            </p>
            <div className="order-actions">
              {!['ORDER_ACCESS_DENIED', 'ORDER_NOT_FOUND', 'INVALID_ORDER_ID'].includes(error.code) && (
                <button className="btn btn-dark" onClick={() => { setLoading(true); load() }}>
                  Try Again
                </button>
              )}
              <Link to="/contact" className="btn btn-outline">
                Contact Client Services
              </Link>
            </div>
          </div>
        </section>
      </>
    )
  }

  const c = copy[order.status] || copy.created
  const isPolling = order.status === 'pending' || (justPaid && order.status === 'created' && polls.current < MAX_POLLS)

  return (
    <>
      <PageHeader eyebrow={c.eyebrow} title={c.title} text={c.text} />

      <section className="section container cart-page order-page">
        <Reveal>
          <div className="order-details">
            <dl className="spec-list order-meta">
              <div>
                <dt>Order reference</dt>
                <dd>{order.orderId}</dd>
              </div>
              {order.payment?.id && (
                <div>
                  <dt>Payment ID</dt>
                  <dd>{order.payment.id}</dd>
                </div>
              )}
              {order.payment?.method && order.status === 'paid' && (
                <div>
                  <dt>Paid via</dt>
                  <dd className="order-method">{order.payment.method}</dd>
                </div>
              )}
              <div>
                <dt>Deliver to</dt>
                <dd>
                  {order.customer.name}, {order.customer.city}, {order.customer.state} {order.customer.pincode}
                </dd>
              </div>
              {order.customer.email && (
                <div>
                  <dt>Confirmation email</dt>
                  <dd>{order.customer.email}</dd>
                </div>
              )}
            </dl>

            {order.mode === 'test' && (
              <p className="checkout-message info">Test mode — no real money was charged.</p>
            )}
            {isPolling && (
              <p className="checkout-message info" role="status">
                Waiting for confirmation from Razorpay…
              </p>
            )}
            {order.status === 'failed' && order.payment?.errorDescription && (
              <p className="checkout-message error">{order.payment.errorDescription}</p>
            )}
            {notice && order.status !== 'paid' && <p className="checkout-message error" role="alert">{notice}</p>}

            <div className="order-actions">
              {order.canRetry && !isPolling && (
                <button className="btn btn-dark" onClick={retry} disabled={retrying} aria-busy={retrying}>
                  {retrying ? 'Opening secure payment…' : `Pay ${formatPrice(order.amount / 100)} Now`}
                </button>
              )}
              {order.status === 'paid' ? (
                <Link to="/shop" className="btn btn-outline">
                  Continue Shopping
                </Link>
              ) : (
                <Link to="/contact" className="btn btn-outline">
                  Need Help?
                </Link>
              )}
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <aside className="cart-summary">
            <h2 className="cart-summary-title">Order Summary</h2>
            {order.items.map((item) => (
              <div className="summary-row" key={`${item.productId}-${item.size ?? ''}`}>
                <span>
                  {item.slug ? <Link to={`/product/${item.slug}`}>{item.name}</Link> : item.name}
                  {item.size ? ` · Size ${item.size}` : ''} × {item.qty}
                </span>
              </div>
            ))}
            <div className="summary-row total">
              <span>{order.status === 'paid' ? 'Total paid' : 'Total due'}</span>
              <span>{formatPrice(order.amount / 100)}</span>
            </div>
          </aside>
        </Reveal>
      </section>
    </>
  )
}
