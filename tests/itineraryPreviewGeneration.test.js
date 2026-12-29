import test from 'node:test'
import assert from 'node:assert/strict'
import { getPremiumDayTotals } from '../src/utils/itineraryPremiumHelpers.js'
import { buildDateToDayMap } from '../src/utils/itineraryDayHelpers.js'

test('un-generated paid days are locked without inventing activity counts', () => {
  const restriction = { previewOnlyGenerated: true, totalDays: 30, previewDays: 1,
    totalByDay: { 1: 4 }, visibleByDay: { 1: 4 } }
  assert.deepEqual(getPremiumDayTotals(restriction, 1), { totalOnDay: 4, visibleOnDay: 4 })
  assert.deepEqual(getPremiumDayTotals(restriction, 30), {
    totalOnDay: 0, visibleOnDay: 0, ungeneratedLocked: true,
  })
  assert.equal(getPremiumDayTotals(restriction, 31).ungeneratedLocked, undefined)
})

test('transfer date is one calendar day, preserving a 30-day month', () => {
  const map = buildDateToDayMap({ destinations: [
    { arrivalDate: '2030-05-01', departureDate: '2030-05-15' },
    { arrivalDate: '2030-05-15', departureDate: '2030-05-30' },
  ] })
  assert.equal(map.size, 30)
  assert.equal(map.get('2030-05-15'), 15)
  assert.equal(map.get('2030-05-30'), 30)
})
