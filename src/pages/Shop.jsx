import { useMemo } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import ProductGrid from '../components/ProductGrid'
import { products, categories, collections } from '../data/products'

const sortOptions = [
  { id: 'featured', label: 'Featured' },
  { id: 'price-asc', label: 'Price — Low to High' },
  { id: 'price-desc', label: 'Price — High to Low' },
  { id: 'name', label: 'A — Z' },
]

const categoryDescriptions = {
  necklaces: 'Necklaces and chains in gold- and silver-toned finishes.',
  earrings: 'Statement studs, kundan jhumkas, and American Diamond danglers — coming soon.',
  rings: 'Rings set with cubic zirconia and coloured crystals.',
  bangles: 'Bangles in pairs and singles, from pavé to stone-set.',
  bracelets: 'Bracelets, cuffs and kadas for every occasion.',
  sets: 'Matching necklace and earring sets for festivals and weddings.',
}

const collectionAliases = {
  'ad-sets': 'high-jewellery',
  'festive-kundan': 'bridal',
  'anti-tarnish-daily-wear': 'timeless',
}

export default function Shop({ initialCategory = null }) {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const category = params.get('category') ?? initialCategory
  const rawCollection = params.get('collection')
  const collection = collectionAliases[rawCollection] ?? rawCollection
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
    if (sort === 'price-asc' || sort === 'price-desc') {
      list.sort((a, b) => {
        const ap = typeof a.price === 'number' ? a.price : null
        const bp = typeof b.price === 'number' ? b.price : null
        if (ap === null && bp === null) return 0
        if (ap === null) return 1
        if (bp === null) return -1
        return sort === 'price-asc' ? ap - bp : bp - ap
      })
    }
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name))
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
      : 'Every piece in our imitation jewellery range, finished by hand and priced for every day.'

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
