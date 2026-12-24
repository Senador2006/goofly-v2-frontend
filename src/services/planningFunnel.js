import api from './api'
import { trackGaEvent } from '../utils/googleAnalytics'
import { readFunnelEntry, isQaSession } from '../utils/funnelAttribution'

const key = 'goofly:planning-funnel-attempt'
let pendingStep = Promise.resolve()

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
  pendingStep = pendingStep.catch(() => {}).then(() => sendPlanningStep(event))
  return pendingStep
}

async function sendPlanningStep(event) {
  for (let retry = 0; retry < 2; retry++) {
    try {
      const response = await api.post('/trips/funnel/events', event, { timeout: 8000, _skipAuthRetry: true })
      if (response.body?.data?.recorded && !event.isTest && !isQaSession()) {
        trackGaEvent(`planning_${event.stage}`, event.origin ? { entry_source: event.origin } : {})
      }
      return
    } catch (error) {
      const status = error.response?.status
      if (retry || (status && status < 500 && status !== 429)) return
      await new Promise(resolve => setTimeout(resolve, 350))
    }
  }
}
