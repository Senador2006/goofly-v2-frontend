import { useEffect, useState } from 'react'
import api from '../../services/api'
import { summarizeVisitPrices, summarizeVisitHours } from '../../utils/visitDetailsSummary'
import { Icon } from '../common/Icon'

const requests = new Map()
function load(tripId, activityId) {
  const key = `${tripId}:${activityId}`
  const hit = requests.get(key)
  if (hit && hit.until > Date.now()) return hit.promise
  const promise = api.get(`/trips/${encodeURIComponent(tripId)}/itinerary/visit-details`, {
    params: { activityId }, timeout: 25000,
  }).then(res => res.body.data).catch(error => { requests.delete(key); throw error })
  if (requests.size >= 40) requests.delete(requests.keys().next().value)
  requests.set(key, { promise, until: Date.now() + 30 * 60000 })
  return promise
}
function Row({ label, children }) {
  return <div className="min-w-0"><dt className="mb-1 text-[11px] text-text-secondary">{label}</dt><dd className="m-0 text-xs font-semibold leading-5 text-[#1c1c0d] dark:text-white">{children}</dd></div>
}
export default function VisitDetails({ tripId, activityId, mapsHref, ticket = { links: [] }, visitDate }) {
  const [data, setData] = useState(null)
  const [google, setGoogle] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let current = true
    if (!tripId || !activityId) return () => { current = false }
    setData(null); setGoogle(null)
    load(tripId, activityId).then(async result => {
      if (!current) return
      setData(result)
      if (result.googleHoursLookup) {
        const { loadGoogleVisitHours } = await import('../../services/googleVisitHours')
        if (!current) return
        const hours = await loadGoogleVisitHours(tripId, activityId, result.googleHoursLookup)
        if (current) setGoogle(hours)
      }
    }).catch(() => { if (current) setFailed(true) })
    return () => { current = false }
  }, [tripId, activityId, attempt])
  const hours = google ? google.hours.map(value => ({ value, sourceUrl: google.url })) : data?.hours || []
  const weekday = visitDate && /^\d{4}-\d{2}-\d{2}/.test(visitDate) ? new Date(`${visitDate.slice(0, 10)}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' }) : null
  // Google localizes the week order; match the day label instead of array position.
  const selectedDay = google && weekday ? hours.find(item => item.value.toLowerCase().startsWith(weekday)) : null
  const conciseHours = selectedDay ? [selectedDay] : hours
  const facts = data ? [...(data.prices || []).map(item => ({ ...item, label: 'Preço' })), ...hours.map(item => ({ ...item, label: 'Funcionamento' })), ...(data.precautions || []).map(item => ({ ...item, label: 'Cuidados' }))] : []
  const actionClass = 'flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-3 py-2.5 text-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
  return <section className="mt-3 border-t border-border-light dark:border-border-dark pt-3" aria-label="Informações de visita">
    {!data && !failed && tripId && activityId ? <p role="status" className="text-xs text-text-secondary">Consultando…</p> : null}
    {failed ? <p className="text-xs text-text-secondary">Consulta indisponível. <button type="button" className="font-semibold text-primary underline" onClick={() => { setFailed(false); setAttempt(v => v + 1) }}>Tentar novamente</button></p> : null}
    {data ? <>
      <dl className="grid grid-cols-2 gap-4 rounded-[10px] bg-black/[0.035] p-3 dark:bg-white/[0.035]">
        <Row label="Preço">{summarizeVisitPrices(data.prices)}</Row>
        <Row label="Horários">{summarizeVisitHours(conciseHours)}{google ? <a href={google.url} target="_blank" rel="noopener noreferrer" translate="no" className="mt-1 block text-xs font-normal text-gray-600 dark:text-gray-300">Google Maps</a> : null}</Row>
      </dl>
      {google?.attributions.map((item, index) => <p key={index} className="mt-1 text-xs text-text-secondary">{item.providerURI ? <a href={item.providerURI} target="_blank" rel="noopener noreferrer">{item.provider}</a> : item.provider}</p>)}
      {data.precautions?.length ? <p className="mt-2 line-clamp-2 text-xs text-text-secondary">{data.precautions[0].value}</p> : null}
      {data.status !== 'located' ? <p className="mt-1 text-[11px] text-text-secondary">Local a confirmar.</p> : null}
    </> : null}
    {(mapsHref || data?.mapUrl || ticket.links.length) ? <div className="mt-3 grid grid-cols-2 gap-2">
      {mapsHref || data?.mapUrl ? <a href={mapsHref || data.mapUrl} target="_blank" rel="noopener noreferrer" className={`${actionClass} border border-border-light text-[#1c1c0d] dark:border-white/20 dark:text-white`}><Icon name="map" className="text-base" aria-hidden />Ver mapa</a> : null}
      {ticket.links.map(({ url }, index) => <a key={url} href={url} target="_blank" rel="noopener noreferrer" className={`${actionClass} bg-primary text-[#1c1c0d]`}><Icon name="confirmation_number" className="text-base" aria-hidden />{index === 0 ? 'Ver ingressos' : `Outra opção ${index + 1}`}</a>)}
    </div> : null}
    {ticket.required && !ticket.links.length ? <p className="mt-2 text-[11px] text-text-secondary">Ingresso: consulte o site do local.</p> : null}
    {data ? <>
      <details className="mt-2 text-[11px] text-text-secondary">
        <summary className="w-fit cursor-pointer font-semibold text-primary">Fontes e detalhes</summary>
        <div className="mt-2 space-y-2">
          {facts.length ? facts.map((item, index) => <p key={`${item.sourceUrl}-${index}`} className="leading-relaxed"><strong>{item.label}:</strong> {item.value} <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">Fonte ↗</a></p>) : <p>Sem dados confirmados. Consulte o estabelecimento.</p>}
          {data.mapUrl ? <a href={data.mapUrl} target="_blank" rel="noopener noreferrer" className="block text-primary underline">{data.address || 'Conferir local'} ↗</a> : null}
          <p>Consulta: {new Date(data.checkedAt).toLocaleDateString('pt-BR')}. Confirme antes de reservar.</p>
        </div>
      </details>
    </> : null}
  </section>
}
