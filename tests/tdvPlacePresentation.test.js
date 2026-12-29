import test from 'node:test'
import assert from 'node:assert/strict'
import { getTdvPlacePresentation } from '../src/utils/tdvPlacePresentation.js'
import { saveTdvDeckSession, readTdvDeckSession } from '../src/utils/tdvDeckSession.js'
import { likeEntryFromTdvPlace } from '../src/utils/tdvLikeEntry.js'

test('local é o título e operador fica secundário quando a relação foi confirmada', () => {
  assert.deepEqual(getTdvPlacePresentation({ name: 'Zoom Aventura', placeIdentity: {
    displayName: 'Horto Florestal', operatorName: 'Zoom Aventura',
  } }), { name: 'Horto Florestal', operator: 'Zoom Aventura' })
})
test('estabelecimento que é o próprio local mantém seu nome sem duplicação', () => {
  assert.deepEqual(getTdvPlacePresentation({ name: 'Zoom Bike Park', placeIdentity: {
    displayName: 'Zoom Bike Park', operatorName: 'Zoom Bike Park',
  } }), { name: 'Zoom Bike Park', operator: '' })
})
test('não inventa local a partir de campos avulsos ou de bairro', () => {
  assert.deepEqual(getTdvPlacePresentation({ name: 'Museu do Louvre', venueName: 'Local inventado', operatorName: 'Operador' }),
    { name: 'Museu do Louvre', operator: '' })
})

test('baralho legado volta pelo servidor; novo backup e curtida preservam o nome do local', () => {
  const previous = globalThis.sessionStorage
  const data = new Map([['goofly:tdv-deck:trip', JSON.stringify([{ id: 'old', name: 'Nome antigo' }])]])
  globalThis.sessionStorage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) }
  try {
    assert.deepEqual(readTdvDeckSession('trip'), [])
    const place = { id: 'verified', name: 'Zoom Aventura', placeIdentity: { displayName: 'Horto Florestal', operatorName: 'Zoom Aventura' } }
    saveTdvDeckSession('trip', [place])
    assert.deepEqual(readTdvDeckSession('trip'), [place])
    assert.equal(getTdvPlacePresentation(likeEntryFromTdvPlace(place)).name, 'Horto Florestal')
  } finally {
    if (previous === undefined) delete globalThis.sessionStorage
    else globalThis.sessionStorage = previous
  }
})
