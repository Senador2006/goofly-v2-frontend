import { it } from 'node:test'
import assert from 'node:assert/strict'
import { buildTransportLegs, getTransportAdvice, transportDirectionsUrl } from '../src/utils/itineraryTransport.js'

it('distingue Orlando, Nova York, Paris e cidades sem guia validado', () => {
  assert.equal(getTransportAdvice('Orlando', 'Estados Unidos').mode, 'driving')
  assert.match(getTransportAdvice('Nova Iorque', 'EUA').title, /metrô/)
  assert.match(getTransportAdvice('Paris', 'França').title, /metrô/)
  assert.equal(getTransportAdvice('Paris', 'Estados Unidos').source, undefined)
  assert.equal(getTransportAdvice('Campos do Jordão', 'Brasil').source, undefined)
})

it('só oferece instruções entre paradas consecutivas com coordenadas utilizáveis', () => {
  const stop = (activityId, coords, usedFallback = false) => ({ activityId, name: activityId, coords, usedFallback })
  const legs = buildTransportLegs([
    stop('hotel', [48.85, 2.3]),
    undefined,
    stop('café', [48.86, 2.31]),
    stop('museu', [48.86, 2.31]),
    stop('jardim', [48.87, 2.32]),
    stop('ponte', [48.85, 2.34], true),
  ])
  assert.deepEqual(legs.map(leg => leg.label), ['museu → jardim'])
  const url = new URL(transportDirectionsUrl(legs[0].from, legs[0].to, 'transit'))
  assert.equal(url.searchParams.get('origin'), '48.86,2.31')
  assert.equal(url.searchParams.get('destination'), '48.87,2.32')
  assert.equal(url.searchParams.get('travelmode'), 'transit')
})
