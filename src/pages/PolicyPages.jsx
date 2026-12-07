import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import Reveal from '../components/Reveal'

function PolicyShell({ eyebrow, title, subtitle, children }) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} text={subtitle} />
      <section className="section container">
        <Reveal>
          <div
            style={{
              maxWidth: '820px',
              margin: '0 auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '32px',
              lineHeight: 1.85,
              fontSize: '15px',
              color: 'var(--black)',
            }}
          >
            {children}
          </div>
        </Reveal>
      </section>
    </>
  )
}

function PolicySection({ heading, children }) {
  return (
    <div style={{ borderBottom: '1px solid var(--line)', paddingBottom: '26px' }}>
      <h2
        style={{
          fontFamily: 'var(--serif)',
          fontSize: '26px',
          fontWeight: 400,
          marginBottom: '12px',
        }}
      >
        {heading}
      </h2>
      <div style={{ color: 'var(--grey)', display: 'grid', gap: '10px' }}>{children}</div>
    </div>
  )
}

export function ShippingPolicy() {
  return (
    <PolicyShell
      eyebrow="Customer Care"
      title="Shipping Policy"
      subtitle="Reliable, pan-India delivery with careful protective packaging on every Zeyura by Anshika order."
    >
      <PolicySection heading="Order Processing Time">
        <p>
          All confirmed orders are quality-checked, packed in protective jewellery pouches/boxes, and
          dispatched within <strong>1–2 business days</strong> (Monday to Saturday, excluding
          public holidays). Orders placed after 2:00 PM IST are processed on the next business day.
        </p>
      </PolicySection>

      <PolicySection heading="Standard Delivery Across India">
        <ul style={{ paddingLeft: '20px', display: 'grid', gap: '8px' }}>
          <li>
            <strong>Estimated Delivery Time:</strong> <strong>4–7 business days</strong> across
            serviceable pin codes in India.
          </li>
          <li>
            <strong>Shipping Charges:</strong> <strong>Free shipping</strong> on all orders above{' '}
            <strong>₹999</strong>. For orders below ₹999, a flat shipping fee of{' '}
            <strong>₹79</strong> applies.
          </li>
        </ul>
      </PolicySection>

      <PolicySection heading="Express Delivery (Metro Cities)">
        <p>
          Need your jewellery sooner for an upcoming wedding or celebration? Express shipping is
          available across major Indian metro cities (Delhi NCR, Mumbai, Bengaluru, Hyderabad,
          Chennai, Kolkata, Pune, and Ahmedabad) with delivery in <strong>2–4 business days</strong>.
        </p>
      </PolicySection>

      <PolicySection heading="Order Tracking & Delivery Updates">
        <p>
          Once your parcel is handed over to our courier partner, you will receive your tracking
          number and live tracking link via <strong>SMS and Email</strong>. If you have any delivery
          concerns, reach out to{' '}
          <a href="mailto:Infoanshikasnehal@gmail.com" className="link-underline">
            Infoanshikasnehal@gmail.com
          </a>{' '}
          or WhatsApp us at <strong>+91 62042 08196</strong>.
        </p>
      </PolicySection>
    </PolicyShell>
  )
}

export function ReturnsExchangePolicy() {
  return (
    <PolicyShell
      eyebrow="Customer Care"
      title="Returns & Exchange Policy"
      subtitle="7-day easy return and exchange for damaged, defective, or incorrect items."
    >
      <PolicySection heading="7-Day Easy Return & Exchange">
        <p>
          We offer a <strong>7-day return or exchange</strong> from the date of delivery if you
          receive an item that is damaged in transit, defective, or different from what you ordered.
        </p>
      </PolicySection>

      <PolicySection heading="Mandatory 360° Unboxing Video">
        <p>
          To claim a return, replacement, or missing-item resolution, customers{' '}
          <strong>must share a clear, uncut 360-degree parcel unboxing video</strong> within{' '}
          <strong>48 hours of delivery</strong>:
        </p>
        <ul style={{ paddingLeft: '20px', display: 'grid', gap: '8px' }}>
          <li>Show the sealed parcel label clearly before opening.</li>
          <li>Record the entire opening process in a single continuous video without cuts or pauses.</li>
          <li>Clearly show the product condition or missing piece inside the box.</li>
          <li>
            Send the video along with your Order ID to{' '}
            <a href="mailto:Infoanshikasnehal@gmail.com" className="link-underline">
              Infoanshikasnehal@gmail.com
            </a>{' '}
            or WhatsApp <strong>+91 62042 08196</strong>.
          </li>
        </ul>
      </PolicySection>

      <PolicySection heading="Hygiene & Condition Guidelines">
        <ul style={{ paddingLeft: '20px', display: 'grid', gap: '8px' }}>
          <li>
            Returned items must be <strong>unused, unworn, and unwashed</strong>, with original
            Zeyura tags, protective pouches, and intact packaging.
          </li>
          <li>
            <strong>Earrings &amp; Studs:</strong> Due to strict hygiene reasons, earrings and ear
            studs are only eligible for return or exchange if received damaged or defective (verified
            via unboxing video).
          </li>
        </ul>
      </PolicySection>

      <PolicySection heading="Refunds & Store Credit Timeline">
        <p>
          Once your returned parcel passes our quality check, refunds are processed within{' '}
          <strong>5–7 business days</strong> to your original payment method (UPI, card, or bank
          account). Alternatively, you can opt for <strong>instant store credit</strong> to
          exchange for another design right away.
        </p>
      </PolicySection>
    </PolicyShell>
  )
}

export function JewelleryCareGuide() {
  return (
    <PolicyShell
      eyebrow="Customer Care"
      title="Jewellery Care Guide"
      subtitle="Simple everyday habits to keep your anti-tarnish, gold-plated, Kundan, and American Diamond jewellery looking radiant."
    >
      <PolicySection heading="1. Keep Away from Moisture & Chemicals">
        <p>
          Avoid direct contact with perfumes, deodorants, hairsprays, lotions, soaps, and water.
          Chemicals and moisture can dull the sheen of 18K gold plating, rhodium finishes, and
          delicate Kundan or faux-pearl work over time.
        </p>
      </PolicySection>

      <PolicySection heading="2. Wear Jewellery Last, Remove First">
        <p>
          Always put on your jewellery <strong>last</strong> after applying makeup, skincare, and
          fragrance. Remove your pieces before showering, swimming, working out, or sleeping to
          prevent sweat tarnish and accidental bending.
        </p>
      </PolicySection>

      <PolicySection heading="3. Wipe Gently After Every Wear">
        <p>
          After wearing, gently wipe each piece with a{' '}
          <strong>soft, dry microfiber or cotton cloth</strong> to remove natural skin oils and
          dust before storing. Never use harsh abrasive cleaners or toothpaste on plated jewellery.
        </p>
      </PolicySection>

      <PolicySection heading="4. Store Individually in Airtight Pouches">
        <p>
          Store every necklace, bangle, ring, and earring set separately in the{' '}
          <strong>zip-lock pouch or soft cloth box</strong> provided with your order. Keeping pieces
          separated prevents scratches, stone loosening, and oxidation from air exposure.
        </p>
      </PolicySection>
    </PolicyShell>
  )
}

const faqs = [
  {
    q: 'Is Zeyura jewellery anti-tarnish and skin-friendly?',
    a: 'Yes. Our everyday and contemporary collections are crafted with tarnish-resistant 18K gold, rose-gold, and rhodium plating over skin-safe, nickel-free and lead-free alloy bases so they stay gentle on sensitive skin.',
  },
  {
    q: 'How long does the gold or rhodium plating last?',
    a: 'With proper care (avoiding water, perfume, and sweat, and storing pieces in airtight zip-lock pouches), our anti-tarnish and plated finishes retain their shine for many months to years of regular wear.',
  },
  {
    q: 'Do you offer Cash on Delivery (COD)?',
    a: 'Currently, we accept secure prepaid payments via UPI, Debit/Credit Cards, Net Banking, and Wallets through Razorpay, as well as direct order confirmation via WhatsApp.',
  },
  {
    q: 'How can I track my order after placing it?',
    a: 'Once your order is dispatched (within 1–2 business days), you will automatically receive an SMS and email containing your courier tracking ID and live status link.',
  },
  {
    q: 'How do returns and exchanges work?',
    a: 'We offer a 7-day return or exchange for damaged, defective, or incorrect items. Simply share an uncut 360° parcel unboxing video within 48 hours of delivery to Infoanshikasnehal@gmail.com or WhatsApp +91 62042 08196.',
  },
  {
    q: 'Are earrings eligible for return or exchange?',
    a: 'For hygiene reasons, earrings and studs cannot be returned for size or preference changes. However, if an earring arrives damaged or defective, we happily replace or refund it upon verifying your unboxing video.',
  },
  {
    q: 'What are your shipping charges and delivery timelines?',
    a: 'Orders above ₹999 ship free across India (₹79 flat fee below ₹999). Standard pan-India delivery takes 4–7 business days, and metro-city express delivery takes 2–4 business days.',
  },
]

export function FaqPage() {
  return (
    <PolicyShell
      eyebrow="Customer Care"
      title="Frequently Asked Questions"
      subtitle="Everything you need to know about our imitation jewellery, plating quality, shipping, and returns."
    >
      {faqs.map((item) => (
        <PolicySection key={item.q} heading={item.q}>
          <p>{item.a}</p>
        </PolicySection>
      ))}
      <p style={{ color: 'var(--grey)' }}>
        Still have a question? Visit our{' '}
        <Link to="/contact" className="link-underline">
          Contact Us
        </Link>{' '}
        page or write to{' '}
        <a href="mailto:Infoanshikasnehal@gmail.com" className="link-underline">
          Infoanshikasnehal@gmail.com
        </a>
        .
      </p>
    </PolicyShell>
  )
}

export function PrivacyPolicy() {
  return (
    <PolicyShell
      eyebrow="Legal"
      title="Privacy Policy"
      subtitle="How Zeyura by Anshika collects, protects, and uses your personal information in accordance with Indian data protection norms."
    >
      <PolicySection heading="Information We Collect">
        <p>
          When you browse or place an order on Zeyura by Anshika, we collect only the information
          necessary to process and deliver your order: your <strong>full name</strong>,{' '}
          <strong>email address</strong>, <strong>mobile number</strong>, and{' '}
          <strong>shipping address (including PIN code)</strong>.
        </p>
      </PolicySection>

      <PolicySection heading="Payment Security">
        <p>
          All online payments are processed securely through PCI-DSS compliant third-party payment
          gateways (such as Razorpay). Zeyura by Anshika{' '}
          <strong>never sees, processes, or stores</strong> your raw credit/debit card numbers, CVV,
          or UPI PINs on our servers.
        </p>
      </PolicySection>

      <PolicySection heading="Cookies & Analytics">
        <p>
          We use essential browser storage and cookies to remember items in your shopping bag and
          wishlist, along with basic privacy-respecting analytics to improve site performance. See
          our{' '}
          <Link to="/cookie-policy" className="link-underline">
            Cookie Policy
          </Link>{' '}
          for full details.
        </p>
      </PolicySection>

      <PolicySection heading="Your Data Rights (IT Act & DPDP Act)">
        <p>
          In accordance with the Information Technology Act and India&apos;s Digital Personal Data
          Protection (DPDP) framework, you have the right to access, correct, or request deletion of
          your personal data at any time. To submit a data request, email{' '}
          <a href="mailto:Infoanshikasnehal@gmail.com" className="link-underline">
            Infoanshikasnehal@gmail.com
          </a>
          .
        </p>
      </PolicySection>
    </PolicyShell>
  )
}

export function TermsConditions() {
  return (
    <PolicyShell
      eyebrow="Legal"
      title="Terms & Conditions"
      subtitle="Please review these terms carefully before placing an order with Zeyura by Anshika."
    >
      <PolicySection heading="Product Finish & Colour Disclaimer">
        <p>
          Every effort is made to photograph our imitation, Kundan, Polki, and AD jewellery
          accurately. However, slight variations in gold/silver tone, stone hue, or sheen may occur
          due to studio lighting and individual device screen settings.
        </p>
      </PolicySection>

      <PolicySection heading="Pricing & Taxes">
        <p>
          All prices listed on our website are in <strong>Indian Rupees (INR ₹)</strong> and are
          inclusive of applicable taxes unless stated otherwise at checkout. We reserve the right to
          update pricing or promotional offers without prior notice.
        </p>
      </PolicySection>

      <PolicySection heading="Order Cancellations">
        <p>
          Orders may be cancelled for a full refund <strong>before dispatch</strong> (typically
          within 12 hours of placing the order). Once a parcel has been handed over to our courier
          partner, cancellation is no longer possible and our{' '}
          <Link to="/returns-exchange" className="link-underline">
            Returns &amp; Exchange Policy
          </Link>{' '}
          applies.
        </p>
      </PolicySection>

      <PolicySection heading="Intellectual Property & Governing Law">
        <p>
          All brand assets, logos, product photography, and website content belong exclusively to
          Zeyura by Anshika and may not be reproduced without written permission. These terms are
          governed by the laws of <strong>India</strong>, and any disputes shall be subject to the
          exclusive jurisdiction of Indian courts.
        </p>
      </PolicySection>
    </PolicyShell>
  )
}

export function CookiePolicy() {
  return (
    <PolicyShell
      eyebrow="Legal"
      title="Cookie Policy"
      subtitle="How cookies and local browser storage keep your shopping experience smooth and reliable."
    >
      <PolicySection heading="Essential Cookies & Local Storage">
        <p>
          Essential cookies and browser storage are strictly necessary for core site features —
          including keeping items in your shopping bag, saving your wishlist, maintaining checkout
          progress, and ensuring secure session handling.
        </p>
      </PolicySection>

      <PolicySection heading="Performance & Analytics Cookies">
        <p>
          Analytics cookies help us understand aggregate visitor traffic, popular jewellery
          categories, and page load performance so we can continuously improve browsing speed and
          usability across mobile and desktop devices.
        </p>
      </PolicySection>

      <PolicySection heading="Managing or Disabling Cookies">
        <p>
          You can control, clear, or block cookies anytime through your web browser&apos;s privacy
          settings (Chrome, Safari, Edge, or Firefox). Please note that disabling essential storage
          may prevent your shopping bag or wishlist from saving between page visits.
        </p>
      </PolicySection>
    </PolicyShell>
  )
}
