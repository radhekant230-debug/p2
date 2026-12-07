import { Link } from 'react-router-dom'
import Hero from '../components/Hero'
import CollectionCard from '../components/CollectionCard'
import ProductCard from '../components/ProductCard'
import ProductGrid from '../components/ProductGrid'
import EditorialSection from '../components/EditorialSection'
import LuxuryServices from '../components/LuxuryServices'
import Newsletter from '../components/Newsletter'
import Reveal from '../components/Reveal'
import { collections, products } from '../data/products'

export default function Home() {
  const featured = products.filter((p) => p.isFeatured).slice(0, 8)
  const newArrivals = products.filter((p) => p.isNew).slice(0, 4)

  return (
    <>
      <Hero />

      {/* Featured collections */}
      <section className="section container">
        <Reveal>
          <div className="section-heading center">
            <span className="section-eyebrow">Curated Worlds</span>
            <h2 className="section-title">Featured Collections</h2>
            <p className="section-intro">
              Four signature edits — from anti-tarnish daily wear to festive Kundan and AD sets.
            </p>
          </div>
        </Reveal>
        <div className="collections-grid">
          {collections.map((collection, i) => (
            <CollectionCard key={collection.id} collection={collection} index={i} />
          ))}
        </div>
      </section>

      <EditorialSection
        image="/images/editorial-craft.png"
        alt="A master jeweller setting a diamond in the Maison atelier"
        eyebrow="CURATED FOR YOUR LIFESTYLE"
        title="Style, Craft & Innovation"
        text="At Zeyura by Anshika, we bring together timeless elegance and everyday utility under one roof. From intricately crafted fine and imitation jewellery to chic fashion accessories and smart modern electronics — every piece is handpicked for quality, design, and effortless sophistication."
        ctaLabel="EXPLORE ALL COLLECTIONS"
        ctaTo="/collections"
      />

      {/* Featured products */}
      <section className="section section-alt">
        <div className="container">
          <Reveal>
            <div className="section-heading split">
              <div>
                <span className="section-eyebrow">Signature Pieces</span>
                <h2 className="section-title">Featured Creations</h2>
              </div>
              <Link to="/shop" className="link-underline heading-link">
                View All Jewellery
              </Link>
            </div>
          </Reveal>
          <ProductGrid products={featured} />
        </div>
      </section>

      <EditorialSection
        image="/images/editorial-muse.png"
        alt="Model wearing an American Diamond pendant and gold-plated drop earring"
        eyebrow="The New Season"
        title="Effortless Sparkle, Every Day"
        text="Fashion jewellery is made to be layered, styled, and enjoyed without worry. Our new season pieces pair lightweight anti-tarnish finishes with brilliant AD and crystal detailing."
        ctaLabel="Shop New Arrivals"
        ctaTo="/shop?new=1"
        align="right"
      />

      {/* New arrivals strip — horizontal on mobile */}
      <section className="section container">
        <Reveal>
          <div className="section-heading split">
            <div>
              <span className="section-eyebrow">Just Arrived</span>
              <h2 className="section-title">New Arrivals</h2>
            </div>
            <Link to="/shop?new=1" className="link-underline heading-link">
              See All New Pieces
            </Link>
          </div>
        </Reveal>
        <div className="product-grid">
          {newArrivals.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} />
          ))}
        </div>
      </section>

      <LuxuryServices />
      <Newsletter />
    </>
  )
}
