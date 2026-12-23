import test from 'node:test'
import assert from 'node:assert/strict'
import { formatDate } from '../src/utils/formatters.js'
import { TRIP_DRAFT_KEY, readTripDraft, saveTripDraft, clearTripDraft } from '../src/utils/newTripDraft.js'

test('datas de calendário preservam o dia em fusos a leste e oeste de UTC', () => {
  const previous = process.env.TZ
  try {
    for (const zone of ['America/Sao_Paulo', 'America/Los_Angeles', 'Pacific/Auckland', 'UTC']) {
      process.env.TZ = zone
      assert.equal(formatDate('2027-01-20'), '20/01/27', zone)
      assert.equal(formatDate('2028-02-29'), '29/02/28', zone)
      assert.equal(formatDate('2027-02-29'), '')
      assert.equal(formatDate('invalid'), '')
    }
  } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous }
})

test('rascunho recupera formulário, etapa e chave de criação; expira e limpa após concluir', () => {
  const previous = globalThis.sessionStorage
  const values = new Map()
  globalThis.sessionStorage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) }
  try {
    const formData = { destinations: [{ id: 'dest-1', city: 'Paris', arrivalDate: '2027-01-20' }], accommodations: [], interests: ['arte'], avoidPreferences: [], prioritizePreferences: [], travelers: { adults: 2, children: 0 } }
    saveTripDraft({ formData, step: 3, maxReachedStep: 3, createKey: 'same-attempt' }, 1000)
    assert.deepEqual(readTripDraft(null, 2000).formData, formData)
    assert.equal(readTripDraft({ city: 'Paris' }, 2000).step, 3)
    assert.equal(readTripDraft(null, 2000).createKey, 'same-attempt')
    assert.equal(readTripDraft({ city: 'Ubud' }, 2000), null)
    assert.equal(readTripDraft(null, 1000 + 24 * 3600 * 1000 + 1), null)
    clearTripDraft()
    assert.equal(readTripDraft(null, 2000), null)
    values.set(TRIP_DRAFT_KEY, '{broken')
    assert.equal(readTripDraft(null, 2000), null)
    globalThis.sessionStorage = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
    assert.equal(readTripDraft(null), null)
    assert.doesNotThrow(() => saveTripDraft({ formData }))
  } finally { if (previous === undefined) delete globalThis.sessionStorage; else globalThis.sessionStorage = previous }
})
