import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Reveal from '../components/Reveal'
import { formatPrice } from '../data/products'
import { useShop } from '../context/ShopContext'
import {
  createPaymentOrder,
  openCheckout,
  orderPath,
  saveOrderToHistory,
  verifyPayment,
} from '../lib/payments'

const emptyForm = { name: '', email: '', phone: '', address: '', city: '', state: '', pincode: '' }

const fields = [
  { name: 'name', label: 'Full name', type: 'text', autoComplete: 'name', placeholder: 'Your full name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', placeholder: 'your@email.com' },
  { name: 'phone', label: 'Mobile', type: 'tel', autoComplete: 'tel-national', placeholder: '10-digit mobile number', inputMode: 'numeric' },
  { name: 'address', label: 'Address', type: 'text', autoComplete: 'street-address', placeholder: 'House, street, area' },
  { name: 'city', label: 'City', type: 'text', autoComplete: 'address-level2', placeholder: 'City' },
  { name: 'state', label: 'State', type: 'text', autoComplete: 'address-level1', placeholder: 'State' },
  { name: 'pincode', label: 'PIN code', type: 'text', autoComplete: 'postal-code', placeholder: '6-digit PIN', inputMode: 'numeric' },
]

const busyLabels = {
  creating: 'Preparing secure payment…',
  paying: 'Complete payment in the Razorpay window…',
  verifying: 'Verifying your payment…',
}

export default function Checkout() {
  const { cartLines, subtotal } = useShop()
  const navigate = useNavigate()
  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [phase, setPhase] = useState('form') // form | creating | paying | verifying
  const [message, setMessage] = useState(null) // { tone: 'error' | 'info', text }
  const currentOrder = useRef(null) // reused for retries while the bag and details are unchanged

  const items = useMemo(
    () => cartLines.map((l) => ({ productId: l.productId, size: l.size, qty: l.qty })),
    [cartLines]
  )
  const busy = phase !== 'form'

  if (cartLines.length === 0 && !busy) {
    return (
      <>
        <PageHeader eyebrow="Secure Checkout" title="Checkout" />
        <section className="section container">
          <div className="empty-state">
            <p>Your shopping bag is empty.</p>
            <Link to="/shop" className="btn btn-outline btn-margin-top">
              Discover Jewellery
            </Link>
          </div>
        </section>
      </>
    )
  }

  const update = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }))
    if (fieldErrors[name]) setFieldErrors((errs) => ({ ...errs, [name]: undefined }))
  }

  const pay = async (e) => {
    e.preventDefault()
    if (busy) return
    setMessage(null)
    setFieldErrors({})

    const signature = JSON.stringify({ items, form })
    let order = currentOrder.current?.signature === signature ? currentOrder.current : null

    try {
      if (!order) {
        setPhase('creating')
        const data = await createPaymentOrder({ items, customer: form, expectedAmount: subtotal })
        order = { ...data, signature }
        currentOrder.current = order
        saveOrderToHistory({
          orderId: data.orderId,
          razorpayOrderId: data.razorpayOrderId,
          accessToken: data.accessToken,
          amount: data.amount,
          createdAt: Date.now(),
          status: 'created',
        })
      }

      setPhase('paying')
      let lastFailure = null
      const result = await openCheckout({
        keyId: order.keyId,
        razorpayOrderId: order.razorpayOrderId,
        amount: order.amount,
        currency: order.currency,
        prefill: order.prefill,
        description: `Order ${order.orderId}`,
        onFailed: (text) => {
          lastFailure = text
        },
      })

      if (result.outcome === 'dismissed') {
        setPhase('form')
        setMessage(
          lastFailure
            ? { tone: 'error', text: `Payment failed: ${lastFailure} No money has been taken for this attempt — you can try again.` }
            : { tone: 'info', text: 'Payment was cancelled. Your bag is saved — you can try again whenever you are ready.' }
        )
        return
      }

      setPhase('verifying')
      let verifyError = null
      let status = 'pending'
      try {
        const v = await verifyPayment({ ...result.response, accessToken: order.accessToken })
        status = v.status
      } catch (err) {
        verifyError = err.message
      }
      saveOrderToHistory({ razorpayOrderId: order.razorpayOrderId, status })
      currentOrder.current = null
      // The order page re-checks the status with Razorpay, so a refresh or a
      // lost verify response can never show a false result.
      navigate(orderPath(order.razorpayOrderId, order.accessToken), {
        replace: true,
        state: { justPaid: true, verifyError },
      })
    } catch (err) {
      setPhase('form')
      if (err.fields) setFieldErrors(err.fields)
      if (err.code === 'PRICE_CHANGED') currentOrder.current = null
      setMessage({
        tone: 'error',
        text:
          err.code === 'PAYMENTS_NOT_CONFIGURED'
            ? 'Online payments are being set up and are not available yet. Please contact us to complete your order.'
            : err.message,
      })
    }
  }

  return (
    <>
      <PageHeader eyebrow="Secure Checkout" title="Checkout" />

      <section className="section container cart-page checkout-page">
        <Reveal>
          <form className="contact-form checkout-form" onSubmit={pay} noValidate>
            <h2 className="contact-heading">Delivery Details</h2>

            <div className="form-row">
              {fields.slice(0, 2).map((f) => (
                <Field key={f.name} f={f} value={form[f.name]} onChange={update(f.name)} error={fieldErrors[f.name]} disabled={busy} />
              ))}
            </div>
            <Field f={fields[2]} value={form.phone} onChange={update('phone')} error={fieldErrors.phone} disabled={busy} />
            <Field f={fields[3]} value={form.address} onChange={update('address')} error={fieldErrors.address} disabled={busy} />
            <div className="form-row">
              {fields.slice(4, 6).map((f) => (
                <Field key={f.name} f={f} value={form[f.name]} onChange={update(f.name)} error={fieldErrors[f.name]} disabled={busy} />
              ))}
            </div>
            <Field f={fields[6]} value={form.pincode} onChange={update('pincode')} error={fieldErrors.pincode} disabled={busy} />

            {message && (
              <p className={`checkout-message ${message.tone}`} role={message.tone === 'error' ? 'alert' : 'status'}>
                {message.text}
              </p>
            )}

            <button type="submit" className="btn btn-dark btn-block" disabled={busy} aria-busy={busy}>
              {busy ? busyLabels[phase] : `Pay ${formatPrice(subtotal)} Securely`}
            </button>
            <p className="cart-note checkout-secure">
              <Lock size={12} strokeWidth={1.4} aria-hidden="true" /> Payments are processed securely by Razorpay —
              UPI, cards, net banking and wallets. We never see or store your card or UPI details.
            </p>
          </form>
        </Reveal>

        <Reveal delay={0.1}>
          <aside className="cart-summary">
            <h2 className="cart-summary-title">Order Summary</h2>
            {cartLines.map((line) => (
              <div className="summary-row" key={line.key}>
                <span>
                  {line.product.name}
                  {line.size ? ` · Size ${line.size}` : ''} × {line.qty}
                </span>
                <span>{formatPrice(line.product.price * line.qty)}</span>
              </div>
            ))}
            <div className="summary-row">
              <span>Shipping</span>
              <span>Complimentary</span>
            </div>
            <div className="summary-row total">
              <span>Total</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <Link to="/cart" className="btn btn-underline btn-block">
              Edit Shopping Bag
            </Link>
          </aside>
        </Reveal>
      </section>
    </>
  )
}

function Field({ f, value, onChange, error, disabled }) {
  const id = `checkout-${f.name}`
  return (
    <label className="form-field" htmlFor={id}>
      <span>{f.label}</span>
      <input
        id={id}
        name={f.name}
        type={f.type}
        required
        value={value}
        onChange={onChange}
        placeholder={f.placeholder}
        autoComplete={f.autoComplete}
        inputMode={f.inputMode}
        disabled={disabled}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <small className="field-error" id={`${id}-error`}>
          {error}
        </small>
      )}
    </label>
  )
}
