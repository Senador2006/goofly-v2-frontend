export const TRIP_DRAFT_KEY = 'goofly:new-trip-draft:v1'
const MAX_AGE = 24 * 60 * 60 * 1000

function storage() {
  try { return globalThis.sessionStorage } catch { return null }
}

export function readTripDraft(initialDestination, now = Date.now()) {
  try {
    const draft = JSON.parse(storage()?.getItem(TRIP_DRAFT_KEY) || 'null')
    const data = draft?.formData
    if (draft?.version !== 1 || !Number.isFinite(draft.savedAt) || now - draft.savedAt > MAX_AGE || draft.savedAt > now ||
      !Array.isArray(data?.destinations) || !data.destinations.length ||
      !data.destinations.every(d => d && typeof d.id === 'string' && typeof d.city === 'string') ||
      !Array.isArray(data.accommodations) || !Array.isArray(data.interests) ||
      !Array.isArray(data.avoidPreferences) || !Array.isArray(data.prioritizePreferences) ||
      !data.travelers || !Number.isFinite(data.travelers.adults)) return null
    if (initialDestination?.city && initialDestination.city !== data.destinations[0].city) return null
    return { ...draft, step: Math.min(4, Math.max(1, Number(draft.step) || 1)), maxReachedStep: Math.min(4, Math.max(1, Number(draft.maxReachedStep) || 1)) }
  } catch { return null }
}

export function saveTripDraft({ formData, step, maxReachedStep, createKey }, now = Date.now()) {
  try {
    storage()?.setItem(TRIP_DRAFT_KEY, JSON.stringify({ version: 1, savedAt: now, formData, step, maxReachedStep, createKey }))
  } catch { /* A navegação continua quando o armazenamento não está disponível. */ }
}

export function clearTripDraft() {
  try { storage()?.removeItem(TRIP_DRAFT_KEY) } catch { /* best effort */ }
}
