import api from './api'
import { trackGaEvent } from '../utils/googleAnalytics'
import { readFunnelEntry, isQaSession } from '../utils/funnelAttribution'
import { createPlanningFunnelRecorder } from '../utils/planningFunnelRecorder'

const key = 'goofly:planning-funnel-attempt'
const record = createPlanningFunnelRecorder({
  isQaSession,
  send: event => api.post('/trips/funnel/events', event, { timeout: 8000, _skipAuthRetry: true })
    .then(response => response.body?.data?.recorded),
  trackEvent: event => trackGaEvent(`planning_${event.stage}`, event.origin ? { entry_source: event.origin } : {}),
})

export function getPlanningAttempt(origin) {
  let previous
  try { previous = JSON.parse(sessionStorage.getItem(key)) } catch { /* storage unavailable */ }
  const isTest = isQaSession()
  const attribution = readFunnelEntry()
  const sameAttribution = JSON.stringify(previous?.attribution || {}) === JSON.stringify(attribution)
  if ((previous?.origin === origin || origin === 'direct') && previous?.attemptId && Boolean(previous.isTest) === isTest && sameAttribution) return previous
  const attempt = { attemptId: globalThis.crypto?.randomUUID?.(), origin, attribution, isTest }
  try { sessionStorage.setItem(key, JSON.stringify(attempt)) } catch { /* storage unavailable */ }
  return attempt
}

export function clearPlanningAttempt(attempt) {
  try {
    if (JSON.parse(sessionStorage.getItem(key))?.attemptId === attempt.attemptId) sessionStorage.removeItem(key)
  } catch { /* storage unavailable */ }
}

export function recordPlanningStep(event) {
  return record(event)
}
