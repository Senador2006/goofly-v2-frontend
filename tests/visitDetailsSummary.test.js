import test from 'node:test'
import assert from 'node:assert/strict'
import { summarizeVisitPrices, summarizeVisitHours } from '../src/utils/visitDetailsSummary.js'
const values = (...texts) => texts.map(value => ({ value }))

test('preços curtos preservam faixa publicada e unidade', () => {
  assert.equal(summarizeVisitPrices(values('BRL 300–450 · por quadriciclo')), 'R$300–R$450/quadriciclo')
  assert.equal(summarizeVisitPrices(values('$10 - $30')), '$10–$30')
  assert.equal(summarizeVisitPrices(values('14 €')), '€14')
})
test('combina ingressos identificados como combinados sem chamar isso de entrada individual', () => {
  assert.equal(summarizeVisitPrices(values('Trecho da fonte: “€14Combined ticket: Musée Rodin + Orsay”', 'Trecho da fonte: “€25Combined ticket: Musée Rodin + Quai Branly”')), '€14–€25 · combinados')
})
test('não mistura moedas, produtos desconhecidos ou sinal de reserva numa faixa inventada', () => {
  assert.equal(summarizeVisitPrices(values('$10', '€30')), '$10 · opções')
  assert.equal(summarizeVisitPrices(values('€14 Entrada', '€25 Visita guiada')), '€14 · opções')
  assert.equal(summarizeVisitPrices(values('R$50 sinal de reserva', 'R$300 por quadriciclo')), 'R$300/quadriciclo')
  assert.equal(summarizeVisitPrices([]), 'A confirmar')
  assert.equal(summarizeVisitPrices(values('€1 200')), 'A confirmar')
  assert.equal(summarizeVisitPrices(values('$10 - €30')), 'A confirmar')
})
test('horários publicados ficam curtos sem inferir dias de fechamento', () => {
  assert.equal(summarizeVisitHours(values('Open from Tuesday to Sunday, from 10:00 a.m. to 6:00 p.m.')), 'Ter–Dom 10:00–18:00')
  assert.equal(summarizeVisitHours(values('Segunda, Terça: 09:00–18:00')), 'Seg, Ter 09:00–18:00')
  assert.equal(summarizeVisitHours(values('Terça: 12:00 p.m.–6:00 p.m.')), 'Ter 12:00–18:00')
})
test('horário de loja não vira horário do museu e dias variáveis não são omitidos', () => {
  assert.equal(summarizeVisitHours(values('The Musée Rodin shop is open from Tuesday to Sunday, from 10:00 a.m. to 6:00 p.m.')), 'A confirmar')
  assert.equal(summarizeVisitHours(values('Segunda: 09:00–18:00', 'Terça: 10:00–17:00', 'Sábado: 09:00–12:00')), 'Variam por dia · ver fontes')
  assert.equal(summarizeVisitHours(values('Verifique o calendário de eventos para informações específicas sobre abertura em datas especiais.')), 'Ver horários nas fontes')
})
