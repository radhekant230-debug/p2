import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatPrice, isComingSoon, categories, collections } from '../data/products'
import { useShop } from '../context/ShopContext'

export default function QuickView({ product, onClose }) {
  const { addToCart, isWishlisted, toggleWishlist } = useShop()
  const [size, setSize] = useState(product.sizes[0] ?? null)
  const [activeImage, setActiveImage] = useState(0)
  const wishlisted = isWishlisted(product.id)
  const comingSoon = isComingSoon(product)
  const categoryName = product.categoryName || categories.find((c) => c.id === product.category)?.name
  const collectionName = product.collectionName || collections.find((c) => c.id === product.collection)?.name
  const gallery =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [product.image]

  useEffect(() => {
    setSize(product.sizes[0] ?? null)
    setActiveImage(0)
  }, [product])

  return (
    <AnimatePresence>
      <motion.div
        className="modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
        onClick={onClose}
      >
        <motion.div
          className="quick-view"
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-label={`Quick view — ${product.name}`}
        >
          <button className="modal-close" aria-label="Close quick view" onClick={onClose}>
            <X size={20} strokeWidth={1.2} />
          </button>

          <div className="quick-view-media">
            <img src={gallery[activeImage] ?? product.image} alt={product.name} />
            {gallery.length > 1 && (
              <div className="quick-view-thumbs" role="group" aria-label="Product images">
                {gallery.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    className={`quick-view-thumb ${activeImage === i ? 'is-active' : ''}`}
                    onClick={() => setActiveImage(i)}
                    aria-label={`View image ${i + 1}`}
                  >
                    <img src={src} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="quick-view-body">
            <span className="product-card-category">
              {categoryName}
              {collectionName ? ` · ${collectionName}` : ''}
            </span>
            <h3>{product.name}</h3>
            <p className={`quick-view-price ${comingSoon ? 'is-coming-soon' : ''}`}>
              {comingSoon ? (product.priceLabel || 'Coming Soon') : formatPrice(product.price)}
            </p>
            <p className="quick-view-desc">{product.description || product.shortDescription}</p>
            {product.material && (
              <p className="quick-view-material">
                <span>Material:</span> {product.material}
              </p>
            )}

            {product.sizes.length > 0 && (
              <div className="size-selector compact">
                <span className="size-selector-label">{product.sizeLabel}</span>
                <div className="size-options">
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      className={`size-option ${size === s ? 'is-active' : ''}`}
                      onClick={() => setSize(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="quick-view-actions">
              {comingSoon ? (
                <button
                  type="button"
                  className="btn btn-disabled btn-block"
                  disabled
                  aria-disabled="true"
                >
                  Coming Soon
                </button>
              ) : (
                <button
                  className="btn btn-dark btn-block"
                  onClick={() => {
                    addToCart(product.id, size)
                    onClose()
                  }}
                >
                  Add to Bag
                </button>
              )}
              <button
                className={`btn-icon-square ${wishlisted ? 'is-active' : ''}`}
                aria-label="Toggle wishlist"
                onClick={() => toggleWishlist(product.id)}
              >
                <Heart size={18} strokeWidth={1.3} fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>

            <Link to={`/product/${product.slug}`} className="link-underline" onClick={onClose}>
              View full details
            </Link>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
