import test from 'node:test'
import assert from 'node:assert/strict'
import { getVerifiedPlaceVideoUrls } from '../src/utils/verifiedPlaceVideos.js'
const url = 'https://www.instagram.com/reel/abc/'
const proof = { url, placeName: 'Aventura no Rancho', city: 'Campos do Jordão', version: 1, method: 'indexed_place_match' }
test('link legado sem evidência fica oculto, em vez de mostrar vídeo de outro local', () => {
  assert.deepEqual(getVerifiedPlaceVideoUrls({ name: 'Aventura no Rancho', videoLinks: [url] }), [])
})
test('prova pertence ao nome e à cidade do card; Tarundu não entra em Aventura no Rancho', () => {
  const place = { name: 'Aventura no Rancho', city: 'Campos do Jordão', videoLinks: [url], videoEvidence: [proof] }
  assert.deepEqual(getVerifiedPlaceVideoUrls(place), [url])
  assert.deepEqual(getVerifiedPlaceVideoUrls({ ...place, videoEvidence: [{ ...proof, placeName: 'Tarundu' }] }), [])
  assert.deepEqual(getVerifiedPlaceVideoUrls({ ...place, city: 'Outra cidade' }), [])
})
test('vídeo da atividade confirmada continua no card com nome principal do parque', () => {
  const place = { name: 'Zoom Aventura', videoLinks: [url], placeIdentity: {
    displayName: 'Horto Florestal', videoEvidence: [{ ...proof, placeName: 'Zoom Aventura' }],
  } }
  assert.deepEqual(getVerifiedPlaceVideoUrls(place), [url])
})
