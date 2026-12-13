// Only in-flight work is shared. Google opening hours never enter a persistent cache.
const pending = new Map()
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
export function matchesVisitPlace(lookup, place) {
  const words = normalize(lookup.name).split(' ').filter(word => word.length > 2 && !['the', 'de', 'des', 'les', 'du', 'museum', 'musee', 'museu', 'tower', 'tour', 'torre'].includes(word))
  const title = normalize(place.displayName)
  if (!words.length || words.filter(word => title.includes(word)).length / words.length < 0.75) return false
  const lat = Number(lookup.latitude), lng = Number(lookup.longitude)
  const foundLat = place.location?.lat(), foundLng = place.location?.lng()
  if (![lat, lng, foundLat, foundLng].every(Number.isFinite)) return false
  const radians = Math.PI / 180
  const distance = Math.hypot((foundLat - lat) * 111320, (foundLng - lng) * 111320 * Math.cos(lat * radians))
  return distance <= 250 && place.businessStatus !== 'CLOSED_PERMANENTLY'
}

export async function queryGoogleVisitHours({ lookup, loadPlaces, authorize }) {
  const { Place } = await loadPlaces()
  // IDs-only search is free; request identity and hours together in ONE authorized detail call.
  const { places } = await Place.searchByText({ textQuery: lookup.query, fields: ['id'], language: 'pt-BR', maxResultCount: 1 })
  if (!places?.[0]) return null
  const permission = await authorize()
  if (!permission.allowed) return null
  const place = places[0]
  await place.fetchFields({ fields: ['regularOpeningHours', 'displayName', 'location', 'businessStatus', 'attributions', 'googleMapsURI'] })
  if (!matchesVisitPlace(permission.lookup || lookup, place)) return null
  const hours = place.regularOpeningHours?.weekdayDescriptions
  if (!hours?.length) return null
  return { hours, url: place.googleMapsURI || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lookup.query)}&query_place_id=${encodeURIComponent(place.id)}`, attributions: place.attributions || [] }
}

export function loadGoogleVisitHours(tripId, activityId, lookup) {
  const key = `${tripId}:${activityId}`
  if (pending.has(key)) return pending.get(key)
  const promise = Promise.all([import('./googleMapsPlacesLoader'), import('./api')]).then(([loader, { default: api }]) => queryGoogleVisitHours({
    lookup,
    loadPlaces: loader.ensurePlacesLibrary,
    authorize: () => api.post(`/trips/${encodeURIComponent(tripId)}/itinerary/visit-details/google-hours`, { activityId }, { timeout: 25000 }).then(res => res.body.data),
  })).catch(() => null).finally(() => pending.delete(key))
  pending.set(key, promise)
  return promise
}
