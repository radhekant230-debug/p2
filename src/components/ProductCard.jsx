import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, Eye, ShoppingBag, X } from 'lucide-react'
import { formatPrice, categories, collections, isComingSoon } from '../data/products'
import { useShop } from '../context/ShopContext'
import { prefersReducedMotion } from '../lib/motionPref'
import QuickView from './QuickView'

function ImageLightbox({ src, alt, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <motion.div
      className="lightbox"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
    >
      <motion.button
        className="lightbox-close"
        aria-label="Close"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.25 }}
        onClick={(e) => { e.stopPropagation(); onClose() }}
      >
        <X size={22} strokeWidth={1.4} />
      </motion.button>
      <motion.img
        className="lightbox-image"
        src={src}
        alt={alt}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
      />
    </motion.div>
  )
}

export default function ProductCard({ product, index = 0 }) {
  const { isWishlisted, toggleWishlist, addToCart } = useShop()
  const [quickView, setQuickView] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const wishlisted = isWishlisted(product.id)
  const categoryName = categories.find((c) => c.id === product.category)?.name
  const collectionName =
    product.collectionTag || collections.find((c) => c.id === product.collection)?.name
  const comingSoon = isComingSoon(product)

  const isLabGrown = product.diamondType === 'lab-grown'
  const diamondBadge = product.diamondType ? (
    isLabGrown ? 'Lab-Grown' : 'Natural'
  ) : null

  return (
    <>
      <motion.article
        className="product-card"
        initial={prefersReducedMotion ? false : { opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.8, delay: (index % 4) * 0.1, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="product-card-media">
          <Link to={`/product/${product.slug}`} aria-label={product.name} className="product-card-media-link">
            <img src={product.image} alt={product.name} loading="lazy" />
          </Link>

          <button
            className="product-card-zoom"
            aria-label="View larger image"
            onClick={() => setLightboxOpen(true)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3M14 8h4m-4 4v4" /></svg>
          </button>

          {product.isNew && <span className="product-badge">New</span>}
          {!product.isNew && comingSoon && (
            <span className="product-badge">Coming Soon</span>
          )}
          {diamondBadge && !product.isNew && !comingSoon && (
            <span className={`product-badge diamond-badge ${isLabGrown ? 'lab-grown' : 'natural'}`}>
              {diamondBadge}
            </span>
          )}

          <button
            className={`product-wishlist ${wishlisted ? 'is-active' : ''}`}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            onClick={() => toggleWishlist(product.id)}
          >
            <Heart size={17} strokeWidth={1.3} fill={wishlisted ? 'currentColor' : 'none'} />
          </button>

          <div className="product-card-actions">
            <button className="product-action" onClick={() => setQuickView(true)}>
              <Eye size={15} strokeWidth={1.3} /> Quick View
            </button>
            {comingSoon ? (
              <button
                type="button"
                className="product-action product-action-disabled"
                disabled
                aria-disabled="true"
              >
                Coming Soon
              </button>
            ) : (
              <button
                className="product-action product-action-primary"
                onClick={() => addToCart(product.id, product.sizes[0] ?? null)}
              >
                <ShoppingBag size={15} strokeWidth={1.3} /> Add to Bag
              </button>
            )}
          </div>
        </div>

        <div className="product-card-body">
          <Link to={`/product/${product.slug}`}>
            <h3 className="product-card-name">{product.name}</h3>
          </Link>
          <div className="product-card-category-row">
            <span className="product-card-category">
              {categoryName}
              {comingSoon && collectionName ? ` · ${collectionName}` : ''}
            </span>
            {diamondBadge && (
              <span className={`product-card-diamond ${isLabGrown ? 'lab-grown' : 'natural'}`}>
                {diamondBadge}
              </span>
            )}
          </div>
          {comingSoon && product.description && (
            <p className="product-card-desc">{product.description}</p>
          )}
          <span className={`product-card-price ${comingSoon ? 'is-coming-soon' : ''}`}>
            {comingSoon ? (product.priceLabel || 'Coming Soon') : formatPrice(product.price)}
          </span>
        </div>
      </motion.article>

      {quickView && <QuickView product={product} onClose={() => setQuickView(false)} />}
      {lightboxOpen && (
        <ImageLightbox
          src={product.image}
          alt={product.name}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  )
}
