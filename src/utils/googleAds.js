import { isQaSession } from './funnelAttribution.js'
import { initGoogleAdsTag } from './googleAnalytics.js'

export function getGoogleAdsDestination() {
  return String(globalThis.window?.__GOOFLY_ADS_DESTINATION__ ||
    import.meta.env?.VITE_GOOGLE_ADS_DESTINATION || '').trim()
}

export function initGoogleAds(destination = getGoogleAdsDestination()) {
  const match = /^(AW-\d+)\/[A-Za-z0-9_-]+$/.exec(destination)
  try { return Boolean(match && initGoogleAdsTag(match[1])) } catch { return false }
}

// Chamado somente após o servidor concluir o desbloqueio. Não conta bypass admin.
export function trackGoogleAdsPurchase(payment, { value, role } = {}, destination = getGoogleAdsDestination()) {
  const win = globalThis.window
  if (isQaSession() || String(role).toLowerCase() === 'admin' ||
      !['approved', 'paid'].includes(String(payment?.status).toLowerCase()) ||
      !/^(AW-\d+)\/[A-Za-z0-9_-]+$/.test(destination)) return false
  const paymentId = payment?.paymentId ?? payment?.providerPaymentId
  const amount = Number(payment?.transaction_amount ?? value)
  if (!/^\d+$/.test(String(paymentId ?? '')) || !Number.isFinite(amount) || amount <= 0) return false
  if (!initGoogleAds(destination)) return false
  const transactionId = `mp_${paymentId}`
  const sent = win.__GOOFLY_ADS_PURCHASES__ ||= new Set()
  const key = `${destination}:${transactionId}`
  if (sent.has(key)) return false
  try {
    win.gtag('event', 'conversion', {
      send_to: destination, value: amount, currency: 'BRL', transaction_id: transactionId,
    })
    sent.add(key)
    return true
  } catch {
    // Medição nunca impede a entrega do roteiro.
    return false
  }
}
