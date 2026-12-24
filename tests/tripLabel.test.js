import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { formatTripLabel, formatTripSchedule } from '../src/utils/tripLabel.js'

describe('formatTripLabel', () => {
  it('mostra a janela completa para distinguir viagens à mesma cidade, incluindo campos legados', () => {
    assert.equal(formatTripSchedule({ destinations: [{ arrival_date: '2027-01-10', departure_date: '2027-01-13' }] }), '10/01/27 - 13/01/27')
    assert.equal(formatTripSchedule({ destinations: [{ arrivalDate: '2027-02-05' }, { departureDate: '2027-02-12' }] }), '05/02/27 - 12/02/27')
    assert.equal(formatTripSchedule({ destinations: [{ arrivalDate: 'invalid', departureDate: 'invalid' }] }), '')
    assert.equal(formatTripSchedule(null), '')
  })
  it('usa cidade do primeiro destino', () => {
    assert.equal(formatTripLabel({ id: 1, destinations: [{ city: 'Lisboa', country: 'Portugal' }] }), 'Lisboa')
  })

  it('fallback para Viagem {id} sem destinos', () => {
    assert.equal(formatTripLabel({ id: 42 }), 'Viagem 42')
  })

  it('fallback genérico sem trip', () => {
    assert.equal(formatTripLabel(null), 'Viagem')
  })
})
