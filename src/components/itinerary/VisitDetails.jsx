import { useEffect, useState } from 'react'
import api from '../../services/api'

// Session-only, bounded cache. No tracking or persistent destination database.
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

function Facts({ label, values, empty }) {
  return <div>
    <h4 className="text-xs font-bold text-text-primary dark:text-white">{label}</h4>
    {values?.length ? <ul className="mt-1 space-y-1">{values.map((item, i) => <li key={`${item.sourceUrl}-${i}`} className="text-xs leading-relaxed text-text-secondary">
      {item.value} <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-2">Fonte</a>
    </li>)}</ul> : <p className="mt-1 text-xs leading-relaxed text-text-secondary">{empty}</p>}
  </div>
}

export default function VisitDetails({ tripId, activityId }) {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let current = true
    load(tripId, activityId).then(result => { if (current) setData(result) })
      .catch(() => { if (current) setFailed(true) })
    return () => { current = false }
  }, [tripId, activityId, attempt])
  return <section className="mt-4 rounded-xl border border-border-light dark:border-border-dark bg-black/[0.025] dark:bg-white/[0.035] p-3 space-y-3" aria-label="Informações de visita">
    <div><h3 className="text-sm font-bold dark:text-white">Planeje sua visita</h3>
      <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">Dados publicados pelas fontes consultadas. Confirme valores, regras e abertura para a data da sua viagem.</p>
    </div>
    {!data && !failed ? <p role="status" className="text-xs text-text-secondary">Consultando informações do local…</p> : null}
    {failed ? <div className="text-xs text-text-secondary"><p>Não foi possível consultar agora. Preços e funcionamento a confirmar.</p><button type="button" className="mt-2 font-semibold text-primary underline" onClick={() => { setFailed(false); setAttempt(v => v + 1) }}>Tentar novamente</button></div> : null}
    {data ? <>
      {data.status === 'located' ? <p className="text-xs text-text-secondary">Local encontrado em diretório público{data.address ? `: ${data.address}` : '.'} {data.mapUrl ? <a href={data.mapUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">Conferir endereço</a> : null}</p> : <p className="text-xs text-text-secondary">Não conseguimos confirmar este local. Confira o nome e o endereço antes de reservar.</p>}
      <Facts label="Preços publicados" values={data.prices} empty="Faixa de preço a confirmar com o estabelecimento. Não encontramos um valor verificável." />
      <Facts label="Dias e horários de funcionamento" values={data.hours} empty="Funcionamento a confirmar. Consulte o estabelecimento para a data da visita, inclusive feriados." />
      <Facts label="Cuidados e restrições nas fontes" values={data.precautions} empty="Não encontramos regras específicas verificáveis. Confirme restrições de idade, acessibilidade e condições da atividade com o responsável." />
      <p className="text-[11px] leading-relaxed text-text-secondary"><strong>Cuidados gerais:</strong> confirme o operador e a reserva; em atividades de aventura, pergunte sobre guia, equipamentos de proteção, seguro e condições do tempo. A existência do local não garante sua segurança.</p>
      <p className="text-[10px] text-text-secondary">Consulta: {new Date(data.checkedAt).toLocaleString('pt-BR')}. Os dados podem mudar.</p>
    </> : null}
  </section>
}
