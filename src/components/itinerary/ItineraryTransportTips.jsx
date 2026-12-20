import { useState } from 'react'
import { getTransportAdvice, transportDirectionsUrl } from '../../utils/itineraryTransport'

const modes = {
  transit: 'Transporte público',
  driving: 'Carro',
  walking: 'A pé',
}

export function ItineraryTransportTips({ destination, legs, totalSeconds, canCompare, compare }) {
  const [selectedId, setSelectedId] = useState('')
  const [comparison, setComparison] = useState(null)
  const [loading, setLoading] = useState(false)
  const advice = getTransportAdvice(destination?.city, destination?.country)
  const longest = legs.reduce((best, leg) => !best || leg.meters > best.meters ? leg : best, null)
  const selected = legs.find(leg => leg.id === selectedId) || longest
  const key = selected ? JSON.stringify([selected.id, selected.from, selected.to]) : ''
  const result = comparison?.key === key ? comparison.result : null
  const modeOrder = Object.keys(modes).sort((a, b) => Number(b === advice.mode) - Number(a === advice.mode))

  async function compareSelected() {
    if (!selected || !canCompare || loading) return
    setLoading(true)
    try {
      const response = await compare(selected)
      setComparison({ key, result: response || { status: 'unavailable' } })
    } catch {
      setComparison({ key, result: { status: 'unavailable' } })
    } finally {
      setLoading(false)
    }
  }
  return (
    <details className="pointer-events-auto w-64 max-w-full rounded-lg border border-border-light bg-white px-2.5 py-1.5 text-xs text-foreground shadow dark:border-border-dark dark:bg-card-dark dark:text-white">
      <summary className="cursor-pointer font-semibold">Como se locomover</summary>
      <div className="mt-2 max-h-48 space-y-2 overflow-auto">
        <p className="font-semibold">{advice.title}</p>
        <p>{advice.advice}</p>
        {totalSeconds >= 3600 ? (
          <p>O tempo a pé soma as caminhadas do dia. Compare os trechos mais longos antes de decidir.</p>
        ) : null}
        {selected ? (
          <>
            <label className="block">
              <span className="font-semibold">Comparar um trecho</span>
              <select
                className="mt-1 block w-full rounded border border-border-light bg-white p-1.5 dark:border-border-dark dark:bg-card-dark"
                value={selected.id}
                onChange={event => setSelectedId(event.target.value)}
              >
                {legs.map(leg => <option key={leg.id} value={leg.id}>{leg.label}</option>)}
              </select>
            </label>
            {canCompare ? (
              <button type="button" disabled={loading} onClick={compareSelected}
                className="rounded-md bg-primary px-2.5 py-2 font-semibold text-[#1c1c0d] disabled:opacity-60">
                {loading ? 'Comparando…' : 'Comparar tempos na Goofly'}
              </button>
            ) : <p>Estimativas por trecho no Planejamento Completo.</p>}
            {result ? (
              <div className="space-y-1" aria-live="polite">
                {result.options?.length ? (
                  <>
                    {result.recommended ? <p className="font-semibold">Sugestão: {modes[result.recommended]}</p>
                      : <p>Dados parciais para este trecho.</p>}
                    <ul className="space-y-1">
                      {result.options.map(option => (
                        <li key={option.mode}>{modes[option.mode]} · cerca de {Math.max(1, Math.round(option.seconds / 60))} min</li>
                      ))}
                    </ul>
                    <p>Estimativas do Geoapify. Confira horários e trânsito no Maps. A sugestão de carro considera 10 min extras para acesso e estacionamento.</p>
                  </>
                ) : (
                  <p>{result.status === 'limit'
                    ? 'Limite de consultas atingido. Compare este trecho no Maps.'
                    : 'Estimativas indisponíveis neste trecho. Compare no Maps.'}</p>
                )}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-x-3 gap-y-2">
              {modeOrder.map(mode => (
                <a
                  key={mode}
                  href={transportDirectionsUrl(selected.from, selected.to, mode)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-amber-800 underline dark:text-amber-300"
                  aria-label={`${modes[mode]} no Google Maps (abre em nova aba)`}
                >{modes[mode]}</a>
              ))}
            </div>
          </>
        ) : null}
        {advice.source ? (
          <a href={advice.source} target="_blank" rel="noopener noreferrer" className="inline-block underline">
            Guia oficial de transporte
          </a>
        ) : null}
      </div>
    </details>
  )
}
