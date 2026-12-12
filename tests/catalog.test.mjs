import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { products, categories, collections, formatPrice, isComingSoon } from '../src/data/products.js'
import { priceCart } from '../netlify/lib/payments.mjs'

const rootDir = fileURLToPath(new URL('..', import.meta.url))

test('All original 44 products plus 18 newly merged catalog items equal 62 total products', () => {
  assert.equal(products.length, 62)

  const originalPriced = products.filter((p) => p.id >= 1 && p.id <= 37)
  const firstEarringsBatch = products.filter((p) => p.id >= 38 && p.id <= 44)
  const newCatalogBatch = products.filter((p) => p.id >= 45 && p.id <= 62)

  assert.equal(originalPriced.length, 37)
  assert.equal(firstEarringsBatch.length, 7)
  assert.equal(newCatalogBatch.length, 18)

  for (const item of originalPriced) {
    assert.equal(isComingSoon(item), false)
    assert.equal(typeof item.price, 'number')
    assert.ok(item.price > 0)
    assert.match(formatPrice(item.price), /^₹/)
  }

  for (const item of [...firstEarringsBatch, ...newCatalogBatch]) {
    assert.equal(isComingSoon(item), true)
    assert.equal(item.price, null)
    assert.equal(item.priceLabel, 'Coming Soon')
    assert.equal(formatPrice(item.price), 'Coming Soon')
    assert.equal(item.isNew, true)
    assert.throws(() => priceCart([{ productId: item.id, qty: 1 }]), /cannot be purchased online/)
  }
})

test('Every single product image exists on disk and categories/collections map cleanly', () => {
  const categoryIds = categories.map((c) => c.id)
  const collectionIds = collections.map((c) => c.id)

  for (const item of products) {
    assert.ok(categoryIds.includes(item.category), `Unknown category ${item.category} on ${item.slug}`)
    assert.ok(collectionIds.includes(item.collection), `Unknown collection ${item.collection} on ${item.slug}`)

    const list = Array.isArray(item.images) && item.images.length > 0 ? item.images : [item.image]
    for (const imgPath of list) {
      const diskPath = path.join(rootDir, 'public', imgPath.replace(/^\//, ''))
      assert.ok(existsSync(diskPath), `Missing image asset: ${diskPath}`)
    }
  }
})
