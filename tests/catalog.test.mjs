import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { products, categories, collections, formatPrice, isComingSoon } from '../src/data/products.js'

const rootDir = fileURLToPath(new URL('..', import.meta.url))

test('Catalog strictly defines Necklaces, Earrings, and Bangles categories and 3 Featured Collections', () => {
  assert.deepEqual(
    categories.map((c) => c.name),
    ['Necklaces', 'Earrings', 'Bangles']
  )
  assert.deepEqual(
    collections.map((c) => c.name),
    ['AD Sets', 'Festive Kundan', 'Anti-Tarnish Daily Wear']
  )
})

test('All 18 products from products.json are imported as Coming Soon & New Arrivals with valid images', () => {
  assert.equal(products.length, 18)

  const necklaces = products.filter((p) => p.category === 'necklaces')
  const earrings = products.filter((p) => p.category === 'earrings')
  const bangles = products.filter((p) => p.category === 'bangles')
  assert.equal(necklaces.length, 9)
  assert.equal(earrings.length, 4)
  assert.equal(bangles.length, 5)

  const adSets = products.filter((p) => p.collection === 'ad-sets')
  const festiveKundan = products.filter((p) => p.collection === 'festive-kundan')
  const antiTarnish = products.filter((p) => p.collection === 'anti-tarnish-daily-wear')
  assert.equal(adSets.length, 4)
  assert.equal(festiveKundan.length, 13)
  assert.equal(antiTarnish.length, 1)

  for (const item of products) {
    assert.match(item.id, /^zeyura-\d{2}$/)
    assert.equal(item.isNew, true)
    assert.equal(item.inStock, false)
    assert.equal(item.comingSoon, true)
    assert.equal(item.price, null)
    assert.equal(item.priceLabel, 'Coming Soon')
    assert.equal(item.status, 'Coming Soon')
    assert.equal(isComingSoon(item), true)
    assert.equal(formatPrice(item.price), 'Coming Soon')
    assert.ok(item.name.length > 0)
    assert.ok(item.description.length > 0)

    const diskPath = path.join(rootDir, 'public', item.image.replace(/^\//, ''))
    assert.ok(existsSync(diskPath), `Missing image asset: ${diskPath}`)
  }
})
