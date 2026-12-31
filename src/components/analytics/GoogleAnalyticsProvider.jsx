import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { initGoogleAds } from '../../utils/googleAds'
import {
  getGaMeasurementId,
  initGoogleAnalytics,
  isGaAdminPath,
  trackGaPageView,
} from '../../utils/googleAnalytics'

/**
 * Completa o snippet do index.html na SPA: page_view em cada troca de rota
 * (o HTML já disparou o primeiro). Pula /admin como o Meta Pixel.
 */
export function GoogleAnalyticsProvider({ children }) {
  const location = useLocation()
  const skipFirstPageViewRef = useRef(true)
  const excluded = isGaAdminPath(location.pathname) ||
    /^\/(forgot-password|reset-password)(\/|$)/.test(location.pathname)

  useEffect(() => {
    if (!excluded) initGoogleAds()
    const measurementId = getGaMeasurementId()
    if (!measurementId || excluded) return
    initGoogleAnalytics(measurementId)
  }, [excluded])

  useEffect(() => {
    if (!getGaMeasurementId()) return
    if (excluded) {
      skipFirstPageViewRef.current = false
      return
    }

    if (skipFirstPageViewRef.current) {
      skipFirstPageViewRef.current = false
      return
    }

    trackGaPageView(location.pathname, location.search)
  }, [location.pathname, location.search, excluded])

  return children
}
