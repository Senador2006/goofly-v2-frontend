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
