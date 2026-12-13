const symbols = { BRL: 'R$', USD: 'US$', EUR: '€', GBP: '£', KRW: '₩' }
function price(value) {
  const text = String(value || '')
  if (/\bsinal\b|dep[oó]sito|\bdeposit\b/i.test(text)) return null
  const m = text.match(/(?:\b(BRL|USD|EUR|GBP|KRW)\s*|(R\$|US\$|€|£|₩|\$)\s*)(\d[\d.,]*)(?:\s*[–—-]\s*(\d[\d.,]*))?|\b(\d[\d.,]*)\s*(€|£|₩)/)
  if (!m) return null
  const unit = /\b(?:por|per)\s+(quadriciclo|pessoa|person|ve[ií]culo|vehicle|noite|night|grupo|group)\b/i.exec(text)?.[1]?.toLowerCase()
  const symbol = symbols[m[1]] || m[2] || m[6]
  const remaining = text.slice(m.index + m[0].length)
  if (/^[ \u00a0\u202f]+\d/.test(remaining)) return null // Ambiguous separated amount: retain only in the original source.
  const second = remaining.match(/^\s*[–—-]\s*(BRL|USD|EUR|GBP|KRW|R\$|US\$|€|£|₩|\$)\s*(\d[\d.,]*)/)
  if (second && (symbols[second[1]] || second[1]) !== symbol) return null
  return { symbol, amount: m[3] || m[5], end: m[4] || (second && (symbols[second[1]] || second[1]) === symbol ? second[2] : null), kind: /combin(?:ed|ado|ados|ée?)/i.test(text) ? 'combinados' : unit || '' }
}
export function summarizeVisitPrices(items = []) {
  const all = items.map(item => price(item.value)).filter(Boolean)
  if (!all.length) return 'A confirmar'
  const first = all[0]
  let amount = first.amount; let end = first.end
  // A range is only meaningful when both currency and explicit product/unit agree.
  if (all.length > 1 && first.kind && all.every(p => p.symbol === first.symbol && p.kind === first.kind && !p.end)) {
    const values = all.map(p => Number(p.amount.replace(',', '.')))
    if (values.every(Number.isFinite)) {
      amount = all[values.indexOf(Math.min(...values))].amount
      end = all[values.indexOf(Math.max(...values))].amount
    }
  }
  const kind = ({ person: 'pessoa', vehicle: 'veículo', night: 'noite', group: 'grupo' })[first.kind] || first.kind
  return `${first.symbol}${amount}${end && end !== amount ? `–${first.symbol}${end}` : ''}${kind ? kind === 'combinados' ? ` · ${kind}` : `/${kind}` : all.length > 1 ? ' · opções' : ''}`
}
const days = { monday: 'Seg', tuesday: 'Ter', wednesday: 'Qua', thursday: 'Qui', friday: 'Sex', saturday: 'Sáb', sunday: 'Dom', segunda: 'Seg', terça: 'Ter', quarta: 'Qua', quinta: 'Qui', sexta: 'Sex', sábado: 'Sáb', domingo: 'Dom', lundi: 'Seg', mardi: 'Ter', mercredi: 'Qua', jeudi: 'Qui', vendredi: 'Sex', samedi: 'Sáb', dimanche: 'Dom' }
const dayRegex = new RegExp(`\\b(${Object.keys(days).join('|')})`, 'gi')
export const isAuxiliaryHours = value => /\b(shop|boutique|loja|restaurant|restaurante|cafeteria)\b/i.test(String(value || ''))
export function summarizeVisitHours(items = []) {
  const all = items.filter(item => !isAuxiliaryHours(item.value))
  if (!all.length) return 'A confirmar'
  if (all.length > 2) return 'Variam por dia · ver fontes'
  return all.map(({ value }) => {
    const text = String(value || '')
    const found = [...text.matchAll(dayRegex)]
    const times = [...text.matchAll(/\b(\d{1,2})(?::(\d{2})|h(\d{2})?)\s*(a\.?m\.?|p\.?m\.?)?/gi)].map(m => {
      let hour = Number(m[1]); const minutes = m[2] || m[3] || '00'
      if (hour > 23 || Number(minutes) > 59) return null
      if (m[4]) { hour %= 12; if (/^p/i.test(m[4])) hour += 12 }
      return `${String(hour).padStart(2, '0')}:${minutes}`
    })
    if (found.length && times.length === 2 && times.every(Boolean)) {
      const between = found.length === 2 ? text.slice(found[0].index + found[0][0].length, found[1].index).trim() : ''
      const labels = found.map(m => days[m[1].toLowerCase()])
      return `${labels.join(/^(to|through|a|à|até|–|-)$/i.test(between) ? '–' : ', ')} ${times.join('–')}`
    }
    return text.length > 55 ? 'Ver horários nas fontes' : text.replace(dayRegex, day => days[day.toLowerCase()])
  }).join(' · ')
}
