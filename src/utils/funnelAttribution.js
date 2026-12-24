export const FUNNEL_ENTRY_KEY = 'goofly:funnel-entry:v1'
export const QA_SESSION_KEY = 'goofly:qa-session'
const fields = ['source', 'medium', 'campaign', 'content', 'term']
const MAX_AGE = 24 * 60 * 60 * 1000

export function cleanCampaignValue(value) {
  if (typeof value !== 'string' || /@|https?:|[\r\n]/i.test(value)) return ''
  return value.trim().replace(/[^\p{L}\p{N} _.-]/gu, '').slice(0, 100)
}

function session() { try { return globalThis.sessionStorage } catch { return null } }

export function readFunnelEntry(storage = session(), now = Date.now()) {
  try {
    const value = JSON.parse(storage?.getItem(FUNNEL_ENTRY_KEY) || 'null')
    if (!value || !Number.isFinite(value.savedAt) || now - value.savedAt > MAX_AGE || value.savedAt > now) return {}
    return Object.fromEntries(fields.map(field => [field, cleanCampaignValue(value[field])]).filter(([, value]) => value))
  } catch { return {} }
}

export function isQaSession(storage = session()) {
  try { return storage?.getItem(QA_SESSION_KEY) === '1' } catch { return false }
}

export function captureFunnelEntry(search = '', storage = session(), now = Date.now()) {
  const params = new URLSearchParams(search)
  const values = Object.fromEntries(fields.map(field => [field, cleanCampaignValue(params.get('utm_' + field))]).filter(([, value]) => value))
  try {
    if (Object.keys(values).length) storage?.setItem(FUNNEL_ENTRY_KEY, JSON.stringify({ savedAt: now, ...values }))
    if (params.get('qa') === '1') storage?.setItem(QA_SESSION_KEY, '1')
    if (params.get('qa') === '0') storage?.removeItem(QA_SESSION_KEY)
  } catch { /* Não interfere na navegação. */ }
  return readFunnelEntry(storage, now)
}

export function carryFunnelEntry(root = document) {
  const values = readFunnelEntry()
  root.querySelectorAll('a[href]').forEach(link => {
    const target = new URL(link.href, location.href)
    if (target.origin !== location.origin || !['/trips/new', '/login', '/register'].includes(target.pathname)) return
    for (const [field, value] of Object.entries(values)) if (!target.searchParams.has('utm_' + field)) target.searchParams.set('utm_' + field, value)
    if (isQaSession()) target.searchParams.set('qa', '1')
    link.href = target.href
  })
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  captureFunnelEntry(window.location.search)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => carryFunnelEntry(), { once: true })
  else carryFunnelEntry()
}
