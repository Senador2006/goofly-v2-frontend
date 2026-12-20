import api from './api'
import { trackGaEvent } from '../utils/googleAnalytics'

const key = 'goofly:planning-funnel-attempt'
let pendingStep = Promise.resolve()

export function getPlanningAttempt(origin) {
  let previous
  try { previous = JSON.parse(sessionStorage.getItem(key)) } catch { /* storage unavailable */ }
  if (previous?.origin === origin && previous.attemptId) return previous
  const attempt = { attemptId: globalThis.crypto?.randomUUID?.(), origin }
  try { sessionStorage.setItem(key, JSON.stringify(attempt)) } catch { /* storage unavailable */ }
  return attempt
}

export function clearPlanningAttempt(attempt) {
  try {
    if (JSON.parse(sessionStorage.getItem(key))?.attemptId === attempt.attemptId) sessionStorage.removeItem(key)
  } catch { /* storage unavailable */ }
}

export function recordPlanningStep(event) {
  pendingStep = pendingStep.then(() => sendPlanningStep(event))
  return pendingStep
}

async function sendPlanningStep(event) {
  try {
    const response = await api.post('/trips/funnel/events', event, { timeout: 8000, _skipAuthRetry: true })
    if (response.body?.data?.recorded) {
      trackGaEvent(`planning_${event.stage}`, event.origin ? { entry_source: event.origin } : {})
    }
  } catch {
    // Tracking must never block planning or checkout.
  }
}
