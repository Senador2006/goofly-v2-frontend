import { useEffect, useState } from 'react'
import api from '../../services/api'
import { summarizeVisitPrices, summarizeVisitHours } from '../../utils/visitDetailsSummary'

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
  return <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2 text-xs leading-5"><dt className="text-text-secondary">{label}</dt><dd className="m-0 font-medium text-[#1c1c0d] dark:text-white">{children}</dd></div>
}
export default function VisitDetails({ tripId, activityId }) {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let current = true
    load(tripId, activityId).then(result => { if (current) setData(result) }).catch(() => { if (current) setFailed(true) })
    return () => { current = false }
  }, [tripId, activityId, attempt])
  const facts = data ? [...(data.prices || []).map(item => ({ ...item, label: 'Preço' })), ...(data.hours || []).map(item => ({ ...item, label: 'Funcionamento' })), ...(data.precautions || []).map(item => ({ ...item, label: 'Cuidados' }))] : []
  return <section className="mt-3 border-t border-border-light dark:border-border-dark pt-3" aria-label="Informações de visita">
    {!data && !failed ? <p role="status" className="text-xs text-text-secondary">Consultando…</p> : null}
    {failed ? <p className="text-xs text-text-secondary">Consulta indisponível. <button type="button" className="font-semibold text-primary underline" onClick={() => { setFailed(false); setAttempt(v => v + 1) }}>Tentar novamente</button></p> : null}
    {data ? <>
      <dl className="space-y-1">
        <Row label="Preço">{summarizeVisitPrices(data.prices)}</Row>
        <Row label="Horários">{summarizeVisitHours(data.hours)}</Row>
        {data.precautions?.length ? <Row label="Cuidados"><span className="line-clamp-2">{data.precautions[0].value}</span></Row> : null}
      </dl>
      {data.status !== 'located' ? <p className="mt-1 text-[11px] text-text-secondary">Local a confirmar.</p> : null}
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
