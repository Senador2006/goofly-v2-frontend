import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Button } from '../common/Button'
import { tripService } from '../../services/tripService'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function ItineraryPremiumBanner({ tripId, restriction, onAdminUnlock, showAdminUnlock }) {
  const previewOnly = restriction?.previewOnlyGenerated && restriction?.totalDays > restriction?.previewDays
  const eligible = Boolean(tripId && (previewOnly || restriction?.total > restriction?.visible))
  const [quote, setQuote] = useState(null)
  useEffect(() => {
    if (!eligible) return
    let current = true
    tripService.getPlanningPrice(tripId).then(price => {
      const amount = Number(price?.amountBrl)
      if (current) setQuote({ tripId, amount: Number.isFinite(amount) && amount > 0 ? amount : null })
    }).catch(() => {
      if (current) setQuote({ tripId, amount: null })
    })
    return () => { current = false }
  }, [eligible, tripId])
  if (!eligible) return null

  const price = quote?.tripId === tripId ? quote.amount : null

  return (
    <section className="mb-6 rounded-2xl border border-amber-500/40 bg-primary/10 p-4 sm:p-5" aria-label="Prévia e planejamento completo">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border-light bg-white/65 p-3 dark:border-border-dark dark:bg-card-dark">
          <h2 className="text-sm font-bold text-foreground dark:text-white">Sua prévia gratuita</h2>
          <p className="mt-1 text-xs text-text-secondary">
            {previewOnly
              ? `Primeiro dia da sua viagem, com ${restriction.visible} atividades, horários e mapa.`
              : `${restriction.visible} de ${restriction.total} atividades visíveis, com horários e mapa das paradas disponíveis.`}
          </p>
        </div>
        <div className="rounded-xl border border-amber-500/40 bg-primary/10 p-3">
          <h2 className="text-sm font-bold text-foreground dark:text-white">Planejamento Completo</h2>
          <ul className="mt-1 space-y-1 text-xs text-text-secondary">
            <li>{previewOnly ? `Roteiro completo para os ${restriction.totalDays} dias da viagem` : `Todos os dias e as ${restriction.total} atividades`}</li>
            <li>Comparação de transporte por trecho</li>
            <li>Assistente de documentos e checklist por IA</li>
          </ul>
        </div>
      </div>
      <p className="mb-2 mt-3 text-sm text-foreground dark:text-white" aria-live="polite">
        {price ? <><strong>{brl.format(price)}</strong> · pagamento único por viagem</>
          : quote?.tripId === tripId ? 'Consulte o preço na próxima tela.' : 'Consultando o preço desta viagem…'}
      </p>
      <Link to={`/pagamento?tripId=${encodeURIComponent(tripId)}`}
        className="flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-center text-sm font-bold text-[#1c1c0d] hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700">
        Desbloquear roteiro completo
      </Link>
      {showAdminUnlock ? (
        <Button variant="secondary" className="w-full mt-2 rounded-full text-xs" size="sm" onClick={onAdminUnlock}>
          Liberar planejamento completo
        </Button>
      ) : null}
    </section>
  )
}
