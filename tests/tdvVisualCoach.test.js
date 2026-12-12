import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  readTdvCoachSeen,
  readTdvHintCount,
  writeTdvCoachSeen,
  writeTdvHintCount,
} from '../src/utils/tdvCoachSession.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const readSrc = (rel) => readFileSync(join(root, rel), 'utf8')

test('TDV mostra escolhas diretamente com rótulos permanentes', () => {
  const view = readSrc('src/components/itinerary/TinderView.jsx')
  const header = readSrc('src/components/itinerary/ItineraryHeader.jsx')
  assert.match(header, /Tinder de viagem/)
  assert.match(view, /Quero conhecer/)
  assert.match(view, /Montar meu roteiro/)
  assert.doesNotMatch(view, /<TdvActionCoach|<TdvIntroScreen|ActionHint/)
})

test('coach e contador de rótulos ficam no sessionStorage da viagem', () => {
  const previous = globalThis.sessionStorage
  const store = new Map()
  globalThis.sessionStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, value),
  }

  try {
    assert.equal(readTdvCoachSeen('viagem-a'), false)
    writeTdvCoachSeen('viagem-a')
    assert.equal(readTdvCoachSeen('viagem-a'), true)
    assert.equal(readTdvCoachSeen('viagem-b'), false)
    assert.equal(store.get('goofly:tdv-coach:viagem-a'), '1')

    assert.equal(readTdvHintCount('viagem-a'), 0)
    writeTdvHintCount('viagem-a', 1)
    assert.equal(readTdvHintCount('viagem-a'), 1)
    assert.equal(readTdvHintCount('viagem-b'), 0)
    assert.equal(store.get('goofly:tdv-hints:viagem-a'), '1')
  } finally {
    if (previous === undefined) delete globalThis.sessionStorage
    else globalThis.sessionStorage = previous
  }
})
