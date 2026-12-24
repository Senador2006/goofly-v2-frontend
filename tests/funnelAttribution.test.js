import test from 'node:test'
import assert from 'node:assert/strict'
import { captureFunnelEntry, readFunnelEntry, isQaSession, cleanCampaignValue } from '../src/utils/funnelAttribution.js'
import { trackMetaEvent } from '../src/utils/metaPixel.js'
import { trackGaEvent } from '../src/utils/googleAnalytics.js'

test('origem de campanha persiste durante navegação e expira após um dia, sem URLs ou emails', () => {
  const values = new Map()
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) }
  const expected = { source: 'instagram', medium: 'cpc', campaign: 'Ferias 2027' }
  assert.deepEqual(captureFunnelEntry('?utm_source=instagram&utm_medium=cpc&utm_campaign=Ferias%202027', storage, 1000), expected)
  assert.deepEqual(captureFunnelEntry('', storage, 2000), expected)
  assert.deepEqual(readFunnelEntry(storage, 24 * 3600 * 1000 + 1001), {})
  assert.equal(cleanCampaignValue('email@example.test'), '')
  assert.equal(cleanCampaignValue('https://private.example.test'), '')
  assert.equal(cleanCampaignValue('x'.repeat(200)).length, 100)
  captureFunnelEntry('?qa=1', storage)
  assert.equal(isQaSession(storage), true)
  captureFunnelEntry('?qa=0', storage)
  assert.equal(isQaSession(storage), false)
})

test('sessão QA não envia eventos de teste ao Meta ou GA, mesmo com SDK carregado', () => {
  const previousWindow = globalThis.window, previousStorage = globalThis.sessionStorage
  let events = 0
  globalThis.window = { fbq: () => events++, gtag: () => events++ }
  globalThis.sessionStorage = { getItem: () => '1' }
  try {
    trackMetaEvent('Purchase', { value: 29.99 })
    trackGaEvent('purchase', { value: 29.99 })
    assert.equal(events, 0)
  } finally {
    if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow
    if (previousStorage === undefined) delete globalThis.sessionStorage; else globalThis.sessionStorage = previousStorage
  }
})

import { resolveFunnelOrigin } from '../src/utils/funnelOrigin.js'
function memory() { const values = new Map(); return { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) } }
const context = (pathname, referrer = '') => ({ pathname, referrer, origin: 'https://www.goofly.com.br' })
test('busca orgânica continua atribuída ao Google após guia, formulário e login, sem guardar referência privada', () => {
  const storage = memory()
  const entry = captureFunnelEntry('', storage, 1000, context('/roteiro-orlando-7-dias/', 'https://www.google.com/search?q=private'))
  assert.deepEqual(entry, { channel: 'organic_search', landingPath: '/roteiro-orlando-7-dias/', guidePath: '/roteiro-orlando-7-dias/' })
  assert.deepEqual(captureFunnelEntry('?origem=guia&destino=orlando', storage, 2000, context('/trips/new', 'https://www.goofly.com.br/roteiro-orlando-7-dias/')), entry)
  assert.deepEqual(captureFunnelEntry('', storage, 3000, context('/login', 'https://accounts.google.com/')), entry)
  assert.equal(resolveFunnelOrigin('?origem=guia&destino=orlando', '', true), 'guide')
  assert.equal(resolveFunnelOrigin('?origem=ajuda', '', false), 'help')
})
test('campanha paga, guia e entrada no produto são dimensões independentes; sem UTMs internas falsas', () => {
  const storage = memory()
  captureFunnelEntry('?utm_source=instagram&utm_medium=cpc&utm_campaign=ferias', storage, 1000, context('/'))
  const entry = captureFunnelEntry('', storage, 2000, context('/roteiro-paris-3-dias/', 'https://www.goofly.com.br/'))
  assert.equal(entry.channel, 'paid_social'); assert.equal(entry.source, 'instagram'); assert.equal(entry.landingPath, '/'); assert.equal(entry.guidePath, '/roteiro-paris-3-dias/')
  assert.equal(resolveFunnelOrigin('?origem=vsl', '', true), 'vsl')
  assert.equal(resolveFunnelOrigin('', '', true), 'featured')
})
test('não atribui Google a host falso, nem guarda URL privada; dados antigos não ganham canal inventado', () => {
  const storage = memory()
  assert.equal(captureFunnelEntry('', storage, 1000, context('/trips/private-id', 'https://www.google.com.evil.test/')).channel, 'referral')
  assert.equal(readFunnelEntry(storage, 1000).landingPath, undefined)
  const legacy = memory()
  legacy.setItem('goofly:funnel-entry:v1', JSON.stringify({ savedAt: 1000, campaign: 'old' }))
  assert.deepEqual(captureFunnelEntry('', legacy, 2000, context('/trips/new')), { campaign: 'old' })
})
