import { beforeEach, afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { initGoogleAds, trackGoogleAdsPurchase } from '../src/utils/googleAds.js'

const target = 'AW-17706935136/SRD7CICmsdYdEODGqftB'
let calls
beforeEach(() => {
  calls = []
  globalThis.window = { gtag: (...args) => calls.push(args), __GA_MEASUREMENT_ID__: 'G-EXISTING' }
  globalThis.sessionStorage = { getItem: () => null }
})
afterEach(() => { delete globalThis.window; delete globalThis.sessionStorage })
const approved = { status: 'approved', paymentId: '123456', transaction_amount: 29.99 }
test('compra aprovada envia valor, moeda e transação estável sem dados pessoais', () => {
  assert.equal(trackGoogleAdsPurchase(approved, {}, target), true)
  assert.deepEqual(calls.at(-1), ['event', 'conversion', {
    send_to: target, value: 29.99, currency: 'BRL', transaction_id: 'mp_123456',
  }])
  assert.equal(window.__GA_MEASUREMENT_ID__, 'G-EXISTING')
})
test('repetição não conta duas vezes e outra compra continua permitida', () => {
  trackGoogleAdsPurchase(approved, {}, target)
  assert.equal(trackGoogleAdsPurchase(approved, {}, target), false)
  assert.equal(trackGoogleAdsPurchase({ ...approved, paymentId: '456' }, {}, target), true)
  assert.equal(calls.filter(x => x[0] === 'event').length, 2)
  assert.equal(calls.filter(x => x[0] === 'config').length, 1)
})
test('PIX recuperado usa ID do provedor e valor da cotação do servidor', () => {
  assert.equal(trackGoogleAdsPurchase({ status: 'paid', providerPaymentId: '777' }, { value: 29.99 }, target), true)
  assert.equal(calls.at(-1)[2].value, 29.99)
})
test('pending, recusado, estornado e desbloqueio sem prova não viram compra', () => {
  for (const status of ['pending', 'processing', 'refused', 'refunded', 'charged_back', undefined]) {
    assert.equal(trackGoogleAdsPurchase({ ...approved, status, planningUnlocked: true }, {}, target), false)
  }
  assert.equal(calls.length, 0)
})
test('QA e admin não enviam compras nem carregam a tag', () => {
  assert.equal(trackGoogleAdsPurchase(approved, { role: 'admin' }, target), false)
  globalThis.sessionStorage = { getItem: () => '1' }
  assert.equal(initGoogleAds(target), false)
  assert.equal(trackGoogleAdsPurchase(approved, {}, target), false)
  assert.equal(calls.length, 0)
})
test('configuração ausente e valores inválidos não disparam', () => {
  assert.equal(trackGoogleAdsPurchase(approved), false)
  for (const transaction_amount of [0, -1, 'invalid', Infinity]) {
    assert.equal(trackGoogleAdsPurchase({ ...approved, transaction_amount }, {}, target), false)
  }
  assert.equal(trackGoogleAdsPurchase({ ...approved, paymentId: null }, {}, target), false)
  assert.equal(calls.length, 0)
})
test('bloqueio da tag não impede desbloqueio e permite nova tentativa', () => {
  window.gtag = () => { throw new Error('blocked') }
  assert.equal(trackGoogleAdsPurchase(approved, {}, target), false)
  window.gtag = (...args) => calls.push(args)
  assert.equal(trackGoogleAdsPurchase(approved, {}, target), true)
})
