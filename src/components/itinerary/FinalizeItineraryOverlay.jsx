import { useEffect, useState } from 'react'
import { Icon } from '../common/Icon'
import { useT } from '../../i18n'

/** Legacy name: this is now a non-modal, translucent status notice. */
export function FinalizeItineraryOverlay({ open, title, description, visibleActivities = 0, blocking = false }) {
  const t = useT()
  const [takingLonger, setTakingLonger] = useState(false)
  useEffect(() => {
    if (!open) return undefined
    const timer = setTimeout(() => setTakingLonger(true), 30_000)
    return () => { clearTimeout(timer); setTakingLonger(false) }
  }, [open])
  useEffect(() => {
    if (!open || !blocking) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [open, blocking])
  if (!open) return null
  return (
    <aside role="status" aria-live="polite" aria-busy="true" aria-label="Geração do roteiro em andamento"
      className={blocking ? 'fixed inset-0 z-[1200] grid place-items-center bg-black/60 p-4' : 'pointer-events-none fixed inset-x-4 bottom-[calc(var(--goofly-mobile-nav-height,0px)+1rem)] z-[1150] mx-auto max-w-md rounded-2xl border border-primary/30 bg-white/90 p-4 text-foreground shadow-lg backdrop-blur-sm dark:bg-neutral-900/90 dark:text-white md:inset-x-auto md:right-6 md:bottom-6'}>
      <div className={`flex items-start gap-3 ${blocking ? 'max-w-md rounded-2xl bg-white p-5 text-foreground dark:bg-neutral-900 dark:text-white' : ''}`}>
        <Icon name="auto_awesome" className="shrink-0 text-xl text-primary animate-pulse motion-reduce:animate-none" />
        <div>
          <p className="text-sm font-bold">{title || t('tdv.finalize_preparing_title')}</p>
          <p className="mt-1 text-xs leading-relaxed text-text-secondary">{description || (visibleActivities > 0
            ? `${visibleActivities} ${visibleActivities === 1 ? 'parada disponível' : 'paradas disponíveis'}. Atualizando o roteiro com os dados recebidos.`
            : 'Você pode navegar. As paradas aparecem assim que o servidor concluir a geração.')}</p>
          {takingLonger && <p className="mt-2 text-xs text-text-secondary">Ainda em andamento. Suas escolhas estão salvas; esta tela será atualizada automaticamente.</p>}
        </div>
      </div>
    </aside>
  )
}
