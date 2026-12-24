// City centers used by the featured destination links. The query only selects a known preset.
const destinations = new Map([
  ['paris', ['Paris', 'França', 48.8533, 2.3489]],
  ['male', ['Malé', 'Maldivas', 4.17521, 73.50916]],
  ['ubud', ['Ubud', 'Indonésia', -8.5079, 115.2651]],
  ['campos-do-jordao', ['Campos do Jordão', 'Brasil', -22.7394, -45.5914]],
  ['nova-york', ['Nova York', 'Estados Unidos', 40.7128, -74.006]],
  ['orlando', ['Orlando', 'Estados Unidos', 28.5383, -81.3792]],
])

export function resolveLandingDestination(search) {
  const preset = destinations.get(new URLSearchParams(search).get('destino'))
  if (!preset) return null
  const [city, country, latitude, longitude] = preset
  return { city, country, coordinates: { latitude, longitude } }
}
