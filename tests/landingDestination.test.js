import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolveLandingDestination } from '../src/utils/landingDestination.js'
import { collectStep1Errors } from '../src/utils/newTripStep1Validation.js'

test('the public cards seed a destination accepted by the normal city validation', () => {
  const html = readFileSync(new URL('../public/pagina-inicial/index.html', import.meta.url), 'utf8')
  const featuredLinks = [...html.matchAll(/class="destination"[^>]*href="([^"]+)"/g)]
  const expected = [['Malé', 'Maldivas'], ['Paris', 'França'], ['Ubud', 'Indonésia']]
  assert.equal(featuredLinks.length, expected.length)
  featuredLinks.forEach(([, href], index) => {
    const url = new URL(href, 'https://example.com')
    assert.equal(url.pathname, '/trips/new')
    const destination = resolveLandingDestination(url.search)
    assert.deepEqual([destination.city, destination.country], expected[index])
    const errors = collectStep1Errors([destination], { requirePlaceSelection: true })
    assert.equal(errors.some(error => ['city', 'country'].includes(error.field)), false)
  })
})

test('generic links and unknown codes leave the destination blank', () => {
  assert.equal(resolveLandingDestination(''), null)
  assert.equal(resolveLandingDestination('?destino=unknown&city=Paris'), null)
})
