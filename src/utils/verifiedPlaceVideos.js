import { getPlaceVideoUrls } from './placeImages.js'
const key = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(museum|musee)\b/g, 'museu').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function getVerifiedPlaceVideoUrls(place) {
  const proof = [place?.placeIdentity?.videoEvidence, place?.videoEvidence].flatMap(value => Array.isArray(value) ? value : [])
  const names = [place?.name, place?.placeName, place?.title].map(key).filter(Boolean)
  return getPlaceVideoUrls(place).filter(url => proof.some(item => {
    const name = key(item?.placeName)
    return item?.version === 1 && item.method === 'indexed_place_match' && item.url === url &&
      Boolean(key(item.city)) && name.length >= 5 &&
      (!place?.city || key(place.city) === key(item.city)) &&
      names.some(candidate => (` ${candidate} `).includes(` ${name} `))
  }))
}
