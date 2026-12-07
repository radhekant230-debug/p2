import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import EditorialSection from '../components/EditorialSection'
import Reveal from '../components/Reveal'
import Newsletter from '../components/Newsletter'

const values = [
  {
    title: 'Thoughtful Curation',
    text: 'Every piece is handpicked for finish, comfort, and everyday wearability — from delicate anti-tarnish hoops to statement festive Kundan and American Diamond sets.',
  },
  {
    title: 'Skin-Safe Plating & Stones',
    text: 'Our jewellery features cubic zirconia (AD), Kundan, Polki, and faux pearls set in 18K gold-plated, rose-gold, and rhodium finishes tested for lasting shine.',
  },
  {
    title: 'Jewellery & Modern Lifestyle',
    text: 'Alongside fashion and imitation jewellery, Zeyura by Anshika brings together chic everyday accessories and modern electronics designed for effortless living.',
  },
]

export default function About() {
  return (
    <>
      <PageHeader
        eyebrow="Our Story"
        title="Effortless Elegance, Every Day"
        text="Zeyura by Anshika is a modern lifestyle boutique bringing together anti-tarnish imitation jewellery, festive Kundan & AD sets, everyday accessories, and smart electronics."
      />

      <EditorialSection
        image="/images/editorial-craft.png"
        alt="Crafted imitation jewellery and gemstone setting"
        eyebrow="The Brand"
        title="Luxury Aesthetics, Accessible Craft"
        text="We believe refined style shouldn't be locked away in a safe. Each Zeyura piece is crafted with high-grade alloy bases, tarnish-resistant 18K gold and rhodium plating, and precision-cut American Diamonds — giving you fine-jewellery brilliance for both daily wear and grand celebrations."
        ctaLabel="Explore Collections"
        ctaTo="/collections"
      />

      <section className="section container">
        <Reveal>
          <div className="section-heading center">
            <span className="section-eyebrow">Our Convictions</span>
            <h2 className="section-title">What We Hold To</h2>
          </div>
        </Reveal>
        <div className="values-grid">
          {values.map((value, i) => (
            <Reveal key={value.title} delay={i * 0.1}>
              <div className="value-item">
                <span className="collection-index">{String(i + 1).padStart(2, '0')}</span>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="quote-band">
        <Reveal className="container">
          <blockquote>
            “Great style should feel effortless every day — combining timeless jewellery craft
            with modern accessories you can wear and enjoy without worry.”
          </blockquote>
          <cite>— Anshika, Founder &amp; Creative Director</cite>
        </Reveal>
      </section>

      <EditorialSection
        image="/images/editorial-muse.png"
        alt="Model wearing Zeyura imitation jewellery"
        eyebrow="Quality Check"
        title="Precision Plating & Stone Setting"
        text="Before any necklace, bangle, ring, or accessory reaches you, it undergoes a multi-step finish inspection — checking clasp security, stone alignment, smooth edges, and uniform 18K gold or rhodium plating so every piece feels lightweight and comfortable all day."
        ctaLabel="Contact Our Team"
        ctaTo="/contact"
        align="right"
      />

      <section className="section container careers-band">
        <Reveal className="section-heading center">
          <span className="section-eyebrow">Direct Assistance</span>
          <h2 className="section-title">Styled &amp; Assisted Personal Shopping</h2>
          <p className="section-intro">
            Need help choosing a festive set, sizing, or placing a bulk order?{' '}
            <Link to="/contact" className="link-underline">
              Connect with our team
            </Link>
            .
          </p>
        </Reveal>
      </section>

      <Newsletter />
    </>
  )
}
