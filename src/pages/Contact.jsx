import { useState } from 'react'
import { MapPin, Phone, Mail, Clock } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import Reveal from '../components/Reveal'

export default function Contact() {
  const [sent, setSent] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', orderId: '', message: '' })

  const submit = (e) => {
    e.preventDefault()
    setSent(true)
  }

  return (
    <>
      <PageHeader
        eyebrow="Customer Care"
        title="Contact Us"
        text="Our customer support team responds within one business day via email or WhatsApp."
      />

      <section className="section container contact-layout">
        <Reveal>
          <div className="contact-info">
            <h2 className="contact-heading">Customer Support</h2>

            <div className="contact-item">
              <MapPin size={19} strokeWidth={1.2} />
              <div>
                <h3>Boutique Location</h3>
                <p>
                  Pankh by Rashmi Jaiswal
                  <br />
                  Opposite Uma Shanti Apartment, Kanke Road, Ranchi
                </p>
              </div>
            </div>

            <div className="contact-item">
              <Phone size={19} strokeWidth={1.2} />
              <div>
                <h3>WhatsApp Support</h3>
                <p>
                  <a
                    href="https://wa.me/916204208196"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-underline"
                  >
                    +91 62042 08196
                  </a>{' '}
                  (WhatsApp chat &amp; order assistance)
                </p>
              </div>
            </div>

            <div className="contact-item">
              <Mail size={19} strokeWidth={1.2} />
              <div>
                <h3>Support Email</h3>
                <p>
                  <a href="mailto:Infoanshikasnehal@gmail.com" className="link-underline">
                    Infoanshikasnehal@gmail.com
                  </a>
                </p>
              </div>
            </div>

            <div className="contact-item">
              <Clock size={19} strokeWidth={1.2} />
              <div>
                <h3>Support Hours</h3>
                <p>
                  Monday — Saturday, 10:00 AM — 6:00 PM IST
                  <br />
                  Closed on Sundays &amp; public holidays
                </p>
              </div>
            </div>

            <div className="contact-care">
              <h3>Quick Assistance</h3>
              <ul>
                <li>Shipping — free delivery across India on orders above ₹999</li>
                <li>Returns &amp; Exchange — 7-day support with parcel unboxing video</li>
                <li>Anti-tarnish care — protective pouch &amp; care guide included</li>
                <li>Order tracking — SMS &amp; email updates sent upon dispatch</li>
              </ul>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.15}>
          <div className="contact-form-wrap">
            {sent ? (
              <div className="contact-sent">
                <span className="section-eyebrow">Thank you</span>
                <h2 className="section-title">Your inquiry has been received</h2>
                <p>
                  Our support team will get back to you within one business day at{' '}
                  <strong>{form.email}</strong>. For urgent order queries, message us on WhatsApp at
                  +91 62042 08196.
                </p>
                <button
                  className="btn btn-outline btn-margin-top"
                  onClick={() => {
                    setSent(false)
                    setForm({ name: '', email: '', orderId: '', message: '' })
                  }}
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form className="contact-form" onSubmit={submit}>
                <h2 className="contact-heading">Send an Inquiry</h2>

                <div className="form-row">
                  <label className="form-field">
                    <span>Name</span>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your full name"
                    />
                  </label>
                  <label className="form-field">
                    <span>Email</span>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="your@email.com"
                    />
                  </label>
                </div>

                <label className="form-field">
                  <span>Order ID (Optional)</span>
                  <input
                    type="text"
                    value={form.orderId}
                    onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                    placeholder="e.g., ZY-1024"
                  />
                </label>

                <label className="form-field">
                  <span>Message</span>
                  <textarea
                    required
                    rows={6}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Tell us how we can help with your order, sizing, or jewellery care…"
                  />
                </label>

                <button type="submit" className="btn btn-dark btn-block">
                  Send Message
                </button>
              </form>
            )}
          </div>
        </Reveal>
      </section>
    </>
  )
}
