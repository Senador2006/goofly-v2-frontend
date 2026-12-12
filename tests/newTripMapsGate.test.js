import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const readSrc = (rel) => readFileSync(join(root, rel), 'utf8')

test('NewTrip mantém autocomplete e libera manual somente após falha', () => {
  const newTrip = readSrc('src/pages/NewTrip.jsx')
  const probe = readSrc('src/hooks/useGoogleMapsProbe.js')
  const wizard = readSrc('src/hooks/useNewTripWizard.js')
  const alerts = readSrc('src/components/planning/newTrip/NewTripFormAlerts.jsx')
  const destinations = readSrc('src/components/planning/newTrip/NewTripStepDestinations.jsx')
  const loader = readSrc('src/services/googleMapsPlacesLoader.js')
  const step1 = readSrc('src/utils/newTripStep1Validation.js')

  assert.match(loader, /probeGoogleMapsPlaces/)
  assert.match(probe, /probeGoogleMapsPlaces/)
  assert.match(newTrip, /useGoogleMapsProbe/)
  assert.match(wizard, /requirePlaceSelection:\s*!mapsUnavailable/)
  assert.match(wizard, /mapsUnavailable/)
  assert.match(alerts, /Busca automática indisponível/)
  assert.match(step1, /requirePlaceSelection = true/)
  assert.match(destinations, /disabled={loading \|\| !mapsUnavailable}/)
  assert.match(destinations, /onUnavailable={onMapsFailure}/)
})
