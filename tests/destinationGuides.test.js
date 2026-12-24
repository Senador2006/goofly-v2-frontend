import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { seoPages } from '../scripts/seo-pages.mjs'
import { resolveLandingDestination } from '../src/utils/landingDestination.js'
import { collectStep1Errors } from '../src/utils/newTripStep1Validation.js'

const cases = [
  ['roteiro-campos-do-jordao-3-dias', 'Campos do Jordão', 'Brasil', [-23, -22], [-46, -45]],
  ['roteiro-nova-york-5-dias', 'Nova York', 'Estados Unidos', [40, 41], [-75, -73]],
  ['roteiro-orlando-7-dias', 'Orlando', 'Estados Unidos', [28, 29], [-82, -81]],
]

for (const [path, city, country, latRange, lngRange] of cases) {
  test(`public guide ${path} opens the expected valid city, not another destination`, () => {
    const page = seoPages.find(page => page.path === path)
    assert.ok(page, 'public page must be emitted by the build')
    const links = [...page.html.matchAll(/class="cta" href="([^"]+)"/g)]
    assert.equal(links.length, 2)
    for (const [, href] of links) {
      const url = new URL(href.replaceAll('&amp;', '&'), 'https://www.goofly.com.br')
      assert.equal(url.pathname, '/trips/new')
      const destination = resolveLandingDestination(url.search)
      assert.deepEqual([destination?.city, destination?.country], [city, country])
      const { latitude, longitude } = destination.coordinates
      assert.ok(latitude > latRange[0] && latitude < latRange[1])
      assert.ok(longitude > lngRange[0] && longitude < lngRange[1])
      assert.equal(collectStep1Errors([destination], { requirePlaceSelection: true })
        .some(error => ['city', 'country'].includes(error.field)), false)
    }
    const home = readFileSync(new URL('../public/pagina-inicial/index.html', import.meta.url), 'utf8')
    const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8')
    assert.ok(home.includes(`href="/${path}/"`), 'guide must be discoverable from home')
    assert.ok(sitemap.includes(`<loc>https://www.goofly.com.br/${path}/</loc>`))
    assert.ok(page.html.includes(`rel="canonical" href="https://www.goofly.com.br/${path}/"`))
    assert.equal((page.html.match(/<h1>/g) || []).length, 1)
    assert.doesNotMatch(page.html, /<iframe|<video|<img|fetch\(/)
  })
}
