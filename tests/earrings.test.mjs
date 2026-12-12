import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { products, categories, formatPrice, isComingSoon } from '../src/data/products.js'
import { priceCart } from '../netlify/lib/payments.mjs'

const rootDir = fileURLToPath(new URL('..', import.meta.url))

test('Earrings category is registered alongside existing categories', () => {
  const ids = categories.map((c) => c.id)
  assert.ok(ids.includes('earrings'))
  assert.ok(ids.includes('necklaces'))
  assert.ok(ids.includes('rings'))
  assert.ok(ids.includes('bangles'))
  assert.ok(ids.includes('bracelets'))
  assert.ok(ids.includes('sets'))
})

test('All 7 original Earrings plus 4 newly added Earrings are registered as Coming Soon & New Arrivals with valid images', () => {
  const earrings = products.filter((p) => p.category === 'earrings')
  assert.equal(earrings.length, 11)

  for (const item of earrings) {
    assert.equal(item.isNew, true)
    assert.equal(item.inStock, false)
    assert.equal(item.comingSoon, true)
    assert.equal(item.price, null)
    assert.equal(item.priceLabel, 'Coming Soon')
    assert.equal(isComingSoon(item), true)
    assert.equal(formatPrice(item.price), 'Coming Soon')
    assert.ok(item.material && item.material.length > 0)
    assert.ok(item.description && item.description.length > 0)
    assert.ok(Array.isArray(item.images) && item.images.length >= 1)

    for (const imgPath of item.images) {
      const diskPath = path.join(rootDir, 'public', imgPath.replace(/^\//, ''))
      assert.ok(existsSync(diskPath), `Missing image asset: ${diskPath}`)
    }
  }

  const gulbahar = earrings.find((p) => p.slug === 'gulbahar-polki-ruby-floral-studs')
  assert.ok(gulbahar)
  assert.equal(gulbahar.images.length, 2)
})

test('Existing 37 priced products remain unaffected and Coming Soon items cannot be priced for checkout', () => {
  const priced = products.filter((p) => !isComingSoon(p))
  assert.equal(priced.length, 37)
  for (const item of priced) {
    assert.equal(isComingSoon(item), false)
    assert.match(formatPrice(item.price), /^₹/)
  }

  const firstEarring = products.find((p) => p.category === 'earrings')
  assert.throws(() => priceCart([{ productId: firstEarring.id, qty: 1 }]), /cannot be purchased online/)
})
