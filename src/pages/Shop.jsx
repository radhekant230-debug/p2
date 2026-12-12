import { useMemo } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import ProductGrid from '../components/ProductGrid'
import { products, categories, collections } from '../data/products'

const sortOptions = [
  { id: 'featured', label: 'Featured' },
  { id: 'name', label: 'A — Z' },
  { id: 'category', label: 'By Category' },
]

const categoryDescriptions = {
  necklaces: 'Statement chokers, Hasli collars, and AD necklace sets — launching soon.',
  earrings: 'Faceted AD drop earrings and solitaire daily-wear studs — launching soon.',
  bangles: 'Hand-finished Kundan, Polki, and Meenakari kada bangle pairs — launching soon.',
}

export default function Shop({ initialCategory = null }) {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const category = params.get('category') ?? initialCategory
  const collection = params.get('collection')
  const isNew = params.get('new') === '1'
  const sort = params.get('sort') || 'featured'

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)

    if (initialCategory && key !== 'sort') {
      const qs = next.toString()
      navigate(qs ? `/shop?${qs}` : '/shop')
      return
    }
    setParams(next, { replace: true })
  }

  const clearFilters = () => {
    const next = new URLSearchParams(collection ? { collection } : {})
    if (initialCategory || location.pathname !== '/shop') {
      const qs = next.toString()
      navigate(qs ? `/shop?${qs}` : '/shop')
      return
    }
    setParams(next, { replace: true })
  }

  const filtered = useMemo(() => {
    let list = [...products]
    if (category) list = list.filter((p) => p.category === category)
    if (collection) list = list.filter((p) => p.collection === collection)
    if (isNew) list = list.filter((p) => p.isNew)
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'category') list.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
    return list
  }, [category, collection, isNew, sort])

  const activeCollection = collections.find((c) => c.id === collection)
  const activeCategory = categories.find((c) => c.id === category)

  const title = isNew
    ? 'New Arrivals'
    : activeCollection
      ? activeCollection.name
      : activeCategory
        ? activeCategory.name
        : 'Imitation Jewellery'

  const eyebrow = activeCollection
    ? activeCollection.tagline
    : 'The Imitation Jewellery Collection'

  const text = activeCollection
    ? activeCollection.description
    : activeCategory
      ? categoryDescriptions[activeCategory.id]
      : 'Every piece in our upcoming imitation jewellery range, crafted for timeless elegance — launching soon.'

  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} text={text} />

      <section className="section container shop-section">
        <div className="shop-toolbar">
          <div className="filter-chips">
            <button
              className={`filter-chip ${!category && !isNew ? 'is-active' : ''}`}
              onClick={clearFilters}
            >
              All Imitation Jewellery
            </button>

            {categories.map((c) => (
              <button
                key={c.id}
                className={`filter-chip ${category === c.id ? 'is-active' : ''}`}
                onClick={() => setParam('category', category === c.id ? null : c.id)}
              >
                {c.name}
              </button>
            ))}

            <button
              className={`filter-chip ${isNew ? 'is-active' : ''}`}
              onClick={() => setParam('new', isNew ? null : '1')}
            >
              New Arrivals
            </button>
          </div>

          <div className="shop-toolbar-right">
            <span className="result-count">
              {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
            </span>
            <label className="sort-select">
              <span className="visually-hidden">Sort by</span>
              <select value={sort} onChange={(e) => setParam('sort', e.target.value)}>
                {sortOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <ProductGrid products={filtered} />
      </section>
    </>
  )
}
