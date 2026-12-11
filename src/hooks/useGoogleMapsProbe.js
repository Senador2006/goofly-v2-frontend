import { useCallback, useEffect, useState } from 'react'
import {
  getGoogleMapsKeyStatus,
  probeGoogleMapsPlaces,
} from '../services/googleMapsPlacesLoader'

export function useGoogleMapsProbe() {
  const [mapsStatus, setMapsStatus] = useState(() => getGoogleMapsKeyStatus())

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const status = await probeGoogleMapsPlaces()
      if (!cancelled) setMapsStatus(previous => previous === 'request_failed' ? previous : status)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const reportMapsFailure = useCallback(() => setMapsStatus('request_failed'), [])

  return {
    reportMapsFailure,
    mapsStatus,
    mapsReady: mapsStatus === 'ready',
    mapsUnavailable: mapsStatus === 'missing_key' || mapsStatus === 'load_failed' || mapsStatus === 'request_failed',
  }
}
