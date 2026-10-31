import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { formatPrice } from '../data/products'
import { orderPath, readOrderHistory } from '../lib/payments'

const statusLabel = {
  paid: 'Paid',
  pending: 'Confirming',
  created: 'Awaiting payment',
  failed: 'Payment failed',
  refunded: 'Refunded',
}

export default function Account() {
  const orders = readOrderHistory().filter((o) => o.razorpayOrderId && o.accessToken)

  return (
    <>
      <PageHeader
        eyebrow="Private Client Area"
        title="Your Account"
        text="Client accounts are managed personally by our advisors."
      />
      {orders.length > 0 && (
        <section className="section container order-history">
          <h2 className="cart-summary-title">Orders on this device</h2>
          <dl className="spec-list">
            {orders.map((o) => (
              <div key={o.razorpayOrderId}>
                <dt>
                  <Link to={orderPath(o.razorpayOrderId, o.accessToken)}>{o.orderId || o.razorpayOrderId}</Link>
                </dt>
                <dd>
                  {o.amount ? `${formatPrice(o.amount / 100)} · ` : ''}
                  {statusLabel[o.status] || 'View status'}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <section className="section container">
        <div className="empty-state">
          <p>
            Zeyura by Anshika is a demonstration boutique — accounts and authentication are intentionally
            not connected; payments are processed securely by Razorpay. Our client advisors would be pleased to assist you with
            any enquiry.
          </p>
          <Link to="/contact" className="btn btn-outline btn-margin-top">
            Contact Client Services
          </Link>
        </div>
      </section>
    </>
  )
}
