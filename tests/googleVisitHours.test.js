import test from 'node:test'
import assert from 'node:assert/strict'
import { queryGoogleVisitHours, matchesVisitPlace } from '../src/services/googleVisitHours.js'

const lookup = { name: 'Musée Rodin', query: 'Musée Rodin Paris', latitude: 48.855, longitude: 2.315 }
const candidate = () => ({ id: 'place-id', displayName: 'Musée Rodin', location: { lat: () => 48.8551, lng: () => 2.315 }, regularOpeningHours: { weekdayDescriptions: ['Terça-feira: 10:00–18:00'] }, attributions: [], googleMapsURI: 'https://maps.google.com/?cid=123' })
test('one IDs-only search and one budget-authorized detail call; no price or review fields', async () => {
  const place = candidate(); const events = []
  place.fetchFields = async ({ fields }) => { events.push('details'); assert.ok(fields.includes('regularOpeningHours')); assert.equal(fields.some(v => /price|reviews|photos/i.test(v)), false) }
  const result = await queryGoogleVisitHours({ lookup, loadPlaces: async () => ({ Place: { searchByText: async args => { events.push('ids'); assert.deepEqual(args.fields, ['id']); return { places: [place] } } } }), authorize: async () => { events.push('budget'); return { allowed: true, lookup } } })
  assert.deepEqual(events, ['ids', 'budget', 'details'])
  assert.deepEqual(result.hours, ['Terça-feira: 10:00–18:00'])
})
test('exhausted budget never fetches billable details', async () => {
  let paid = 0; const place = candidate(); place.fetchFields = async () => { paid++ }
  assert.equal(await queryGoogleVisitHours({ lookup, loadPlaces: async () => ({ Place: { searchByText: async () => ({ places: [place] }) } }), authorize: async () => ({ allowed: false }) }), null)
  assert.equal(paid, 0)
})
test('rejects mismatching names, distant branches, missing coordinates and permanent closure', () => {
  assert.equal(matchesVisitPlace(lookup, candidate()), true)
  assert.equal(matchesVisitPlace({ ...lookup, name: 'Rodin Museum' }, candidate()), true)
  assert.equal(matchesVisitPlace({ ...lookup, name: 'Outro Museum' }, candidate()), false)
  for (const patch of [{ displayName: 'Outro museu' }, { location: { lat: () => 50, lng: () => 2 } }, { location: undefined }, { businessStatus: 'CLOSED_PERMANENTLY' }]) assert.equal(matchesVisitPlace(lookup, { ...candidate(), ...patch }), false)
})
test('no candidate does not reserve budget', async () => {
  let reserved = false
  assert.equal(await queryGoogleVisitHours({ lookup, loadPlaces: async () => ({ Place: { searchByText: async () => ({ places: [] }) } }), authorize: async () => { reserved = true } }), null)
  assert.equal(reserved, false)
})
