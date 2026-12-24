export const FUNNEL_ENTRY_KEY = 'goofly:funnel-entry:v1'
export const QA_SESSION_KEY = 'goofly:qa-session'
const fields = ['source', 'medium', 'campaign', 'content', 'term']
export const channels = ['organic_search', 'paid_search', 'paid_social', 'social', 'email', 'referral', 'campaign', 'direct']
export function cleanPublicPath(value) {
  if (typeof value !== 'string') return ''
  return ['/', '/ajuda/', '/roteiro-de-viagem/', '/roteiro-paris-3-dias/', '/roteiro-campos-do-jordao-3-dias/', '/roteiro-nova-york-5-dias/', '/roteiro-orlando-7-dias/'].includes(value) ? value : ''
}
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
    return { ...Object.fromEntries(fields.map(field => [field, cleanCampaignValue(value[field])]).filter(([, value]) => value)),
      ...(channels.includes(value.channel) ? { channel: value.channel } : {}),
      ...(cleanPublicPath(value.landingPath) ? { landingPath: value.landingPath } : {}),
      ...(cleanPublicPath(value.guidePath)?.startsWith('/roteiro-') ? { guidePath: value.guidePath } : {}) }
  } catch { return {} }
}

export function isQaSession(storage = session()) {
  try { return storage?.getItem(QA_SESSION_KEY) === '1' } catch { return false }
}

export function captureFunnelEntry(search = '', storage = session(), now = Date.now(), context = {}) {
  const params = new URLSearchParams(search)
  const values = Object.fromEntries(fields.map(field => [field, cleanCampaignValue(params.get('utm_' + field))]).filter(([, value]) => value))
  try {
    const previous = readFunnelEntry(storage, now)
    const path = cleanPublicPath(context.pathname)
    let external = false
    let host = ''
    try { const ref = new URL(context.referrer); host = ref.hostname.toLowerCase(); external = ref.origin !== context.origin } catch { /* Missing referrer is normal. */ }
    const hasCampaign = Object.keys(values).length > 0
    const campaignChanged = hasCampaign && fields.some(field => values[field] !== previous[field])
    const fresh = !Object.keys(previous).length || (external && context.pathname !== '/login' && context.pathname !== '/register') || campaignChanged
    let entry = previous
    if (fresh) {
      const source = (values.source || '').toLowerCase(), medium = (values.medium || '').toLowerCase()
      const social = /^(instagram|facebook|meta|tiktok|linkedin|pinterest|ig|fb)$/.test(source)
      const search = /^(google|bing|duckduckgo|yahoo)$/.test(source)
      const paid = /^(cpc|ppc|paid|paid_social|paid-social|paid_search|display)$/.test(medium)
      let channel = 'direct'
      if (hasCampaign) channel = paid && social ? 'paid_social' : paid && search ? 'paid_search' : medium === 'email' ? 'email' : medium === 'organic' && search ? 'organic_search' : social ? 'social' : 'campaign'
      else if (external) channel = /^(www\.)?google\.(com|com\.br|co\.uk|pt)$/.test(host) || /^(www\.)?(bing.com|duckduckgo.com|search.yahoo.com)$/.test(host) ? 'organic_search' : /(^|\.)(instagram.com|facebook.com|tiktok.com|linkedin.com|pinterest.com)$/.test(host) ? 'social' : 'referral'
      entry = { ...values, ...(context.origin ? { channel } : {}), ...(path ? { landingPath: path } : {}) }
    }
    if (path.startsWith('/roteiro-')) entry = { ...entry, guidePath: path }
    if (Object.keys(entry).length) storage?.setItem(FUNNEL_ENTRY_KEY, JSON.stringify({ savedAt: fresh ? now : JSON.parse(storage.getItem(FUNNEL_ENTRY_KEY)).savedAt, ...entry }))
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
    for (const [field, value] of Object.entries(values).filter(([field]) => fields.includes(field))) if (!target.searchParams.has('utm_' + field)) target.searchParams.set('utm_' + field, value)
    if (isQaSession()) target.searchParams.set('qa', '1')
    link.href = target.href
  })
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  captureFunnelEntry(window.location.search, session(), Date.now(), { pathname: location.pathname, referrer: document.referrer, origin: location.origin })
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => carryFunnelEntry(), { once: true })
  else carryFunnelEntry()
}
