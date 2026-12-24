export function CheckoutPriceSummary({ amount, loading, unlocked }) {
  const formatted = Number.isFinite(amount)
    ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount) : null
  return (
    <div className="mb-3 flex items-center justify-between gap-3" aria-live="polite">
      <span className="text-sm text-text-secondary">{unlocked ? 'Esta viagem' : 'Pagamento único por viagem'}</span>
      <strong className="shrink-0 text-lg font-black text-foreground dark:text-white">
        {unlocked ? 'Desbloqueada' : loading ? 'Calculando…' : formatted || 'Selecione a viagem'}
      </strong>
    </div>
  )
}
