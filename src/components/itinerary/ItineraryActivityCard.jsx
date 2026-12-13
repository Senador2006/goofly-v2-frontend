import { lazy, Suspense, useCallback, useId, useState } from 'react'
import { Icon } from '../common/Icon'
import { ItineraryStopMarker } from './ItineraryStopMarker'
import { ItineraryActivityCardCompact } from './ItineraryActivityCardCompact'
import { PlaceCardGallery } from './PlaceCardGallery'
import { PlaceVideoLinks } from './PlaceVideoLinks'
import {
  resolveActivityCoordinates,
  resolveActivityGoogleMapsUrl,
} from '../../utils/activityCoordinates'
import { GooglePlaceAutocompleteField } from '../planning/GooglePlaceAutocompleteField'
import { hasGoogleMapsApiKey } from '../../services/googleMapsPlacesLoader'
import { TimeInput } from '../common/TimeInput'
import {
  defaultActivityTitle,
  resolveActivityTitle,
  resolveActivityTitleForEdit,
} from '../../utils/itineraryPrintFormat'
import { shouldShowRoteiroGallery } from '../../utils/placeImages'
import { formatActivityDuration } from '../../utils/formatActivityDuration'
const VisitDetails = lazy(() => import('./VisitDetails'))

/** @param {Record<string, unknown> | null | undefined} act */
function activityNeedsTicket(act) {
  return (
    act?.ticketRequired === true ||
    act?.requiresTicket === true ||
    act?.ticket_required === true ||
    act?.needs_ticket === true
  )
}

/** @param {{ source?: string }} act */
function sourceBadgeLabel(act) {
  const s = String(act.source || '').trim()
  if (s === 'tdv_like') return 'Tinder'
  if (s === 'ai_suggested') return 'IA'
  return null
}

/**
 * Resolve a descrição da atividade tolerando todas as variações que o agente n8n /
 * LLM pode emitir e que o backend pode espelhar (description, notes, reasoning,
 * summary, aiReasoning, ai_reasoning). Strings genéricas/placeholders são tratadas
 * como vazias para evitar ruído no card.
 *
 * @param {Record<string, any>} act
 * @returns {string | null}
 */
function resolveActivityDescription(act) {
  if (!act || typeof act !== 'object') return null
  const candidates = [
    act.description,
    act.notes,
    act.reasoning,
    act.summary,
    act.aiReasoning,
    act.ai_reasoning,
  ]
  for (const raw of candidates) {
    if (raw == null) continue
    const text = String(raw).trim()
    if (!text) continue
    const lower = text.toLowerCase()
    if (text.length < 5) continue
    if (['tbd', 'todo', 'placeholder', 'n/a', '-', '—', 'atividade sugerida'].includes(lower)) continue
    return text
  }
  return null
}

/** @param {string} raw */
function normalizeHttpUrl(raw) {
  if (raw == null) return ''
  let u = String(raw).trim()
  if (!u) return ''
  u = u.replace(/[.,;:!?)\]}>]+$/, '').replace(/^<+|>+$/g, '')
  return /^https?:\/\//i.test(u) ? u : ''
}

/** @param {string} text */
function extractHttpUrls(text) {
  if (!text || typeof text !== 'string') return []
  const re = /\bhttps?:\/\/\S+/gi
  const seen = new Set()
  const out = []
  for (const m of text.matchAll(re)) {
    const n = normalizeHttpUrl(m[0])
    if (n && !seen.has(n)) {
      seen.add(n)
      out.push(n)
    }
  }
  return out
}

/** @param {unknown} raw */
function collectUrlsFromStructuredField(raw, labelByUrl) {
  if (raw == null) return
  if (typeof raw === 'string') {
    const n = normalizeHttpUrl(raw)
    if (n) labelByUrl.set(n, labelByUrl.get(n) ?? null)
    return
  }
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string') {
        collectUrlsFromStructuredField(item, labelByUrl)
      } else if (item && typeof item === 'object') {
        const u =
          normalizeHttpUrl(item.url) ||
          normalizeHttpUrl(item.href) ||
          normalizeHttpUrl(item.link) ||
          normalizeHttpUrl(item.ticketUrl)
        if (u) {
          const lab =
            typeof item.label === 'string' && item.label.trim()
              ? item.label.trim()
              : typeof item.name === 'string' && item.name.trim()
                ? item.name.trim()
                : typeof item.title === 'string' && item.title.trim()
                  ? item.title.trim()
                  : null
          labelByUrl.set(u, labelByUrl.get(u) ?? lab ?? null)
        }
      }
    }
  }
}

/**
 * Ingressos/réservas: aceita vários nomes que o agente/backend podem usar.
 * @param {Record<string, any>} act
 * @returns {{ required: boolean, hint: string, links: Array<{ url: string, label: string | null }> }}
 */
function resolveTicketInfo(act) {
  if (!act || typeof act !== 'object')
    return { required: false, hint: '', links: [] }

  const required = activityNeedsTicket(act)

  const hint = String(act.ticketPurchaseHint || act.ticket_purchase_hint || '').trim()

  /** @type {Map<string, string | null>} */
  const byUrl = new Map()

  collectUrlsFromStructuredField(act.ticketUrl, byUrl)
  collectUrlsFromStructuredField(act.ticket_url, byUrl)
  collectUrlsFromStructuredField(act.bookingUrl, byUrl)
  collectUrlsFromStructuredField(act.booking_url, byUrl)
  collectUrlsFromStructuredField(act.booking_link, byUrl)
  collectUrlsFromStructuredField(act.bookingLink, byUrl)
  collectUrlsFromStructuredField(act.reservationUrl, byUrl)
  collectUrlsFromStructuredField(act.reservation_url, byUrl)
  collectUrlsFromStructuredField(act.officialTicketUrl, byUrl)
  collectUrlsFromStructuredField(act.official_ticket_url, byUrl)
  collectUrlsFromStructuredField(act.ticketUrls, byUrl)
  collectUrlsFromStructuredField(act.ticket_urls, byUrl)
  collectUrlsFromStructuredField(act.purchaseLinks, byUrl)
  collectUrlsFromStructuredField(act.purchase_links, byUrl)

  for (const u of extractHttpUrls(hint)) {
    collectUrlsFromStructuredField(u, byUrl)
  }

  if (required && byUrl.size === 0) {
    const desc = resolveActivityDescription(act)
    if (desc) {
      for (const u of extractHttpUrls(desc)) {
        collectUrlsFromStructuredField(u, byUrl)
      }
    }
  }

  const links = [...byUrl.entries()].map(([url, label]) => ({ url, label }))

  return { required, hint, links }
}

export function ItineraryActivityCard({
  act,
  tripId,
  index,
  isLast,
  displayIndex = null,
  displayIsLast = null,
  editing = false,
  draft,
  onDraftPatch,
  onRemove,
  onMoveUp,
  onMoveDown,
  disableMoveUp = false,
  disableMoveDown = false,
  dayPickerValue,
  dayPickerOptions = [],
  onDayChange,
  isTracked = false,
  cardRef,
  compactMode = false,
  isDragSource = false,
  isDragHidden = false,
  isExpandingCard = false,
  isDragPending = false,
  canDragReorder = false,
  onDragHandlePointerDown,
  hasFullAccess = false,
}) {
  const panelId = useId()
  const [open, setOpen] = useState(false)

  const markerIndex = displayIndex ?? index
  const showAsLast = displayIsLast ?? isLast

  const effective = editing ? draft : act

  const start = effective?.startTime || effective?.start_time || effective?.time || '09:00'
  const end = effective?.endTime || effective?.end_time
  const scheduleLabel =
    typeof end === 'string' && end.trim() ? `${start}–${String(end).trim()}` : start
  const title = resolveActivityTitle(effective, markerIndex)
  const description = resolveActivityDescription(effective)
  const badge = sourceBadgeLabel(effective)
  const ticket = resolveTicketInfo(effective || act)
  const sourceKey = String((effective || act)?.source || '').trim()
  const showTdvGallery = shouldShowRoteiroGallery(effective || act, hasFullAccess)
  // TDV / ai_suggested: só galeria compacta na versão completa (sem hero).
  const showTopHero =
    !compactMode &&
    !showTdvGallery &&
    sourceKey !== 'tdv_like' &&
    sourceKey !== 'ai_suggested' &&
    !!(effective?.image_url || act?.image_url)

  const toggle = useCallback(() => {
    setOpen((v) => !v)
  }, [])

  const durationLabel = formatActivityDuration(
    effective || act,
    start,
    typeof end === 'string' ? end.trim() : null,
  )

  const timelinePad = compactMode ? 'pb-3' : showAsLast ? '' : 'pb-8'

  return (
    <div
      className={`relative pl-10 ${timelinePad}${isTracked ? ' scroll-mt-4' : ''}${
        isDragPending ? ' roteiro-card-pending' : ''
      }`}
    >
      {!showAsLast && (
        <div className="absolute left-0 top-7 bottom-0 w-px border-l-2 border-dashed border-primary/70" aria-hidden />
      )}
      <ItineraryStopMarker
        order={markerIndex + 1}
        className={`left-[-12px] top-1 transition-transform duration-200${isTracked ? ' scale-110 z-10' : ''}`}
      />
      <article
        ref={cardRef}
        className={
          'roteiro-activity-card rounded-2xl border-2 bg-background-light dark:bg-[#23220f] overflow-hidden ' +
          (compactMode ? 'roteiro-activity-card--compact ' : '') +
          (isExpandingCard ? 'roteiro-activity-card--expanding ' : '') +
          (isDragSource
            ? 'roteiro-activity-card--placeholder border-dashed border-primary/45 bg-primary/5 dark:bg-primary/10 '
            : '') +
          (isDragHidden ? 'roteiro-activity-card--hidden-during-landing ' : '') +
          (isTracked
            ? 'border-primary shadow-[0_0_0_4px_rgba(254,198,65,0.45),0_12px_32px_-12px_rgba(254,198,65,0.55)] ring-2 ring-primary/80'
            : 'border-border-light dark:border-border-dark shadow-sm ring-inset ring-primary/25')
        }
      >
        {showTopHero ? (
          <div
            className="h-36 sm:h-40 w-full bg-cover bg-center"
            style={{ backgroundImage: `url(${effective?.image_url || act.image_url})` }}
            role="img"
            aria-label={title}
          />
        ) : null}
        <div key={editing ? 'edit' : 'view'} className="itinerary-card-mode-in">
          {editing ? (
            compactMode ? (
              isDragSource ? (
                <div
                  className="roteiro-card-compact h-[4.5rem] flex items-center justify-center"
                  aria-hidden
                >
                  <span className="text-[11px] font-semibold text-text-secondary/70">
                    Solte para reposicionar
                  </span>
                </div>
              ) : (
                <ItineraryActivityCardCompact
                  index={markerIndex}
                  scheduleLabel={scheduleLabel}
                  title={title}
                  durationLabel={durationLabel}
                  className={isDragHidden ? 'opacity-0' : ''}
                />
              )
            ) : (
              <CardEditFields
                index={markerIndex}
                title={title}
                scheduleLabelHint={scheduleLabel}
                ticket={ticket}
                badge={badge}
                draft={draft}
                onDraftPatch={onDraftPatch}
                onRemove={onRemove}
                onMoveUp={onMoveUp}
                onMoveDown={onMoveDown}
                disableMoveUp={disableMoveUp}
                disableMoveDown={disableMoveDown}
                dayPickerValue={dayPickerValue}
                dayPickerOptions={dayPickerOptions}
                onDayChange={onDayChange}
                canDragReorder={canDragReorder}
                onDragHandlePointerDown={onDragHandlePointerDown}
              />
            )
          ) : (
            <CardBody
              tripId={tripId}
              scheduleLabel={scheduleLabel}
              act={act}
              title={title}
              description={description}
              startResolved={start}
              endResolved={typeof end === 'string' ? end.trim() : null}
              badge={badge}
              ticket={ticket}
              open={open}
              onToggle={toggle}
              panelId={panelId}
              showTdvGallery={showTdvGallery}
            />
          )}
        </div>
      </article>
    </div>
  )
}

function CardEditFields({
  index,
  title: _title,
  scheduleLabelHint,
  ticket,
  badge,
  draft,
  onDraftPatch,
  onRemove,
  onMoveUp,
  onMoveDown,
  disableMoveUp,
  disableMoveDown,
  dayPickerValue,
  dayPickerOptions,
  onDayChange,
  canDragReorder = false,
  onDragHandlePointerDown,
}) {
  const rawDesc =
    draft.description ??
    draft.notes ??
    draft.summary ??
    draft.aiReasoning ??
    draft.ai_reasoning ??
    ''
  const descText = typeof rawDesc === 'string' ? rawDesc : ''

  const st = draft.startTime || draft.start_time || draft.time || '09:00'
  const et = draft.endTime || draft.end_time || ''
  const needsTicket = activityNeedsTicket(draft)
  const titleEditValue = resolveActivityTitleForEdit(draft)

  const handleTitleBlur = () => {
    if (resolveActivityTitleForEdit(draft).trim()) return
    const fallback = defaultActivityTitle(index)
    onDraftPatch({ title: fallback, name: fallback, placeName: fallback })
  }

  const handleTicketToggle = () => {
    if (needsTicket) {
      onDraftPatch({
        ticketRequired: false,
        ticket_required: false,
        requiresTicket: false,
        needs_ticket: false,
      })
    } else {
      onDraftPatch({ ticketRequired: true, ticket_required: true })
    }
  }

  return (
    <div className="p-4 space-y-3">
      {canDragReorder ? (
        <button
          type="button"
          className="roteiro-drag-handle -mx-1 -mt-1 mb-1 flex w-[calc(100%+0.5rem)] cursor-grab touch-none select-none items-center gap-2 rounded-xl border border-border-light/80 bg-background-light/90 px-3 py-2.5 text-left transition-[background-color,transform] duration-200 active:cursor-grabbing active:scale-[0.99] dark:border-border-dark dark:bg-white/[0.05]"
          onPointerDown={onDragHandlePointerDown}
          aria-label={`Segure para arrastar parada ${index + 1}`}
        >
          <Icon name="drag_indicator" className="text-xl text-text-secondary shrink-0" aria-hidden />
          <span className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">
            Parada {index + 1}
          </span>
          <span className="text-[10px] font-semibold text-text-secondary/80 truncate">
            {scheduleLabelHint}
          </span>
          <span className="ml-auto text-[10px] font-semibold text-primary/90 shrink-0">
            Arrastar
          </span>
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">
            Parada {index + 1}
          </span>
          {badge ? (
            <span className="text-[10px] font-bold tracking-normal text-text-secondary bg-border-light/80 dark:bg-border-dark px-2 py-0.5 rounded whitespace-nowrap">
              {badge}
            </span>
          ) : null}
          {ticket.required ? (
            <span className="text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded">
              Ingresso
            </span>
          ) : null}
        </div>
      )}

      {canDragReorder ? (
        <div className="flex flex-wrap items-center gap-2 -mt-1">
          {badge ? (
            <span className="text-[10px] font-bold tracking-normal text-text-secondary bg-border-light/80 dark:bg-border-dark px-2 py-0.5 rounded whitespace-nowrap">
              {badge}
            </span>
          ) : null}
          {ticket.required ? (
            <span className="text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded">
              Ingresso
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-text-secondary">
          Início
          <TimeInput
            className="rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-[#1a1910] px-2.5 py-2 text-sm font-semibold text-[#1c1c0d] dark:text-white"
            value={st}
            onChange={(next) =>
              onDraftPatch({ startTime: next, start_time: next, time: next })
            }
            placeholder="09:00"
            fallback="09:00"
          />
        </label>
        <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-text-secondary">
          Fim (opcional)
          <TimeInput
            className="rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-[#1a1910] px-2.5 py-2 text-sm font-semibold text-[#1c1c0d] dark:text-white"
            value={et}
            onChange={(next) => onDraftPatch({ endTime: next, end_time: next })}
            placeholder="—"
            allowEmpty
          />
        </label>
        {dayPickerOptions.length > 0 ? (
          <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-text-secondary col-span-2 sm:min-w-[7rem]">
            Dia
            <select
              className="rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-[#1a1910] px-2.5 py-2 text-sm font-semibold text-[#1c1c0d] dark:text-white"
              value={String(dayPickerValue)}
              onChange={(e) => onDayChange(Number(e.target.value))}
            >
              {dayPickerOptions.map((d) => (
                <option key={d} value={d}>
                  Dia {d}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <p className="text-[10px] text-text-secondary/80 -mt-1">
        Horários no formato 24h (ex.: {scheduleLabelHint}).
      </p>

      <label className="flex flex-col gap-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">Título</span>
        {hasGoogleMapsApiKey() ? (
          <>
            <GooglePlaceAutocompleteField
              id={`activity-title-ac-${draft.id ?? index}`}
              resultKind="place"
              value={titleEditValue}
              disabled={false}
              placeholder="Busque um lugar (ex.: Torre Eiffel)…"
              className="goofly-google-place-ac-frame goofly-google-place-ac-frame--compact relative z-[30] w-full overflow-visible rounded-xl border border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark"
              inputClassName="w-full rounded-xl border border-border-light dark:border-border-dark bg-background-light dark:bg-background-dark px-3 py-2.5 text-sm font-bold text-[#1c1c0d] dark:text-white"
              onDraftChange={(text) =>
                onDraftPatch({ title: text, name: text, placeName: text })
              }
              onBlur={handleTitleBlur}
              onResolved={(patch) => {
                const next = {}
                const resolvedName = patch.name || patch.city
                if (resolvedName) {
                  next.title = resolvedName
                  next.name = resolvedName
                  next.placeName = resolvedName
                }
                if (patch.coordinates) next.coordinates = patch.coordinates
                if (Object.keys(next).length > 0) onDraftPatch(next)
              }}
            />
            <span className="text-[10px] text-text-secondary/80">
              Escolha uma sugestão do Google para fixar o local exato no mapa.
            </span>
          </>
        ) : (
          <input
            type="text"
            className="w-full rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#1a1910] px-3 py-2.5 text-sm font-bold text-[#1c1c0d] dark:text-white"
            value={titleEditValue}
            onChange={(e) =>
              onDraftPatch({
                title: e.target.value,
                name: e.target.value,
                placeName: e.target.value,
              })
            }
            onBlur={handleTitleBlur}
          />
        )}
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">Descrição / notas</span>
        <textarea
          className="w-full min-h-[5.5rem] rounded-xl border border-border-light dark:border-border-dark bg-white dark:bg-[#1a1910] px-3 py-2.5 text-sm text-[#1c1c0d] dark:text-white leading-relaxed resize-y"
          value={descText}
          onChange={(e) => onDraftPatch({ description: e.target.value })}
          placeholder="O que você quer fazer nesta parada?"
        />
      </label>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border-light dark:border-border-dark bg-background-light/60 dark:bg-white/[0.04] px-3 py-2.5">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">
            Precisa de ingresso?
          </p>
          <p className="text-[10px] text-text-secondary/80 mt-0.5 leading-snug">
            Marque se esta parada exige bilhete ou reserva antecipada.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={needsTicket}
          aria-label="Esta parada precisa de ingresso"
          onClick={handleTicketToggle}
          className={`relative w-14 h-8 shrink-0 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
            needsTicket
              ? 'border-amber-500 bg-amber-500'
              : 'border-border-light bg-border-light dark:border-border-dark dark:bg-surface-dark'
          }`}
        >
          <span
            className={`absolute top-1/2 size-6 -translate-y-1/2 rounded-full bg-white shadow-md ring-1 transition-all duration-200 ${
              needsTicket ? 'right-1 ring-white/30' : 'left-1 ring-foreground/15'
            }`}
          />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          disabled={disableMoveUp}
          onClick={onMoveUp}
          className="inline-flex items-center justify-center rounded-xl border border-border-light dark:border-border-dark bg-background-light dark:bg-white/[0.06] px-2.5 py-2 text-sm font-bold text-[#1c1c0d] dark:text-white disabled:opacity-35 disabled:pointer-events-none min-h-[2.25rem]"
          title="Mover para cima"
        >
          <Icon name="arrow_upward" className="text-lg" aria-hidden />
        </button>
        <button
          type="button"
          disabled={disableMoveDown}
          onClick={onMoveDown}
          className="inline-flex items-center justify-center rounded-xl border border-border-light dark:border-border-dark bg-background-light dark:bg-white/[0.06] px-2.5 py-2 text-sm font-bold text-[#1c1c0d] dark:text-white disabled:opacity-35 disabled:pointer-events-none min-h-[2.25rem]"
          title="Mover para baixo"
        >
          <Icon name="arrow_downward" className="text-lg" aria-hidden />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onRemove?.()
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-700 dark:text-red-400 min-h-[2.25rem] ml-auto"
        >
          <Icon name="delete" className="text-sm" aria-hidden />
          Remover
        </button>
      </div>
    </div>
  )
}

function linkHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, '')
  } catch {
    return url.replace(/^https?:\/\//i, '').split(/[/?#]/)[0] ?? url
  }
}

function CardBody({
  tripId,
  scheduleLabel,
  act,
  title,
  description,
  startResolved,
  endResolved,
  badge,
  ticket,
  open,
  onToggle,
  panelId,
  showTdvGallery = false,
}) {
  const hasTicketBox = ticket.required || !!ticket.hint || ticket.links.length > 0
  const mapCoords = resolveActivityCoordinates(act)
  const mapsHref = resolveActivityGoogleMapsUrl(act)
  return (
    <>
      <button
        type="button"
        id={`${panelId}-trigger`}
        className="w-full text-left p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-primary bg-primary/15 px-2.5 py-1 rounded-full">
            <Icon name="schedule" className="text-sm" />
            {scheduleLabel}
          </span>
          <div className="flex items-center gap-2">
            {ticket.required ? (
              <span
                className="text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded"
                title="Costuma exigir ingresso ou bilhete"
              >
                Ingresso
              </span>
            ) : null}
            {badge ? (
              <span
                className="text-[10px] font-bold tracking-normal text-text-secondary bg-border-light/80 dark:bg-border-dark px-2 py-0.5 rounded whitespace-nowrap"
                title={act.source === 'tdv_like' ? 'Preferência do Tinder' : 'Sugerido pela IA'}
              >
                {badge}
              </span>
            ) : null}
            <span className="text-[11px] font-semibold text-text-secondary">
              {formatActivityDuration(act, startResolved, endResolved)}
            </span>
            <Icon
              name={open ? 'expand_less' : 'expand_more'}
              className="text-lg text-text-secondary shrink-0"
              aria-hidden
            />
          </div>
        </div>
        <h3 className="text-base font-bold text-[#1c1c0d] dark:text-white leading-snug pr-6">{title}</h3>
        {!open ? (
          <p className="text-[11px] text-text-secondary/80 mt-1.5 leading-snug">Toque para ver detalhes</p>
        ) : null}
      </button>
      <div
        id={panelId}
        role="region"
        aria-labelledby={`${panelId}-trigger`}
        hidden={!open}
        className={open ? 'border-t border-border-light dark:border-border-dark' : ''}
      >
        {open ? (
          <div className="px-4 pb-4 pt-3">
            {description ? (
              <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">{description}</p>
            ) : (
              <p className="text-xs italic text-text-secondary/70 leading-relaxed">
                {act.source === 'tdv_like'
                  ? 'Parada selecionada nas suas preferências (Tinder).'
                  : 'Sugestão da IA para este horário do roteiro.'}
              </p>
            )}
            <PlaceVideoLinks place={act} />
            {tripId && act?.id ? <Suspense fallback={<p role="status" className="mt-3 text-xs text-text-secondary">Carregando informações de visita…</p>}>
              <VisitDetails tripId={tripId} activityId={act.id} />
            </Suspense> : null}
            {showTdvGallery ? (
              <div
                className="relative mx-auto mt-3 w-full max-w-[17.5rem] sm:max-w-[19rem] aspect-square overflow-hidden rounded-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <PlaceCardGallery place={act} variant="compact" />
              </div>
            ) : null}
            {mapsHref ? (
              <div className="mt-4">
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline group"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Icon
                    name="map"
                    className="text-sm shrink-0 opacity-80 group-hover:opacity-100"
                    aria-hidden
                  />
                  Ver no Google Maps
                </a>
                {mapCoords ? (
                  <p className="mt-1 font-mono text-[10px] text-text-secondary/85">
                    {mapCoords.latitude.toFixed(6)}, {mapCoords.longitude.toFixed(6)}
                  </p>
                ) : null}
              </div>
            ) : null}
            {hasTicketBox ? (
              <div className="mt-4 rounded-xl bg-primary/8 dark:bg-primary/15 border border-primary/25 px-3 py-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-primary mb-1.5 flex items-center gap-1">
                  <Icon name="confirmation_number" className="text-sm" aria-hidden />
                  Ingressos e reservas — confirme com o local
                </p>
                {tripId ? (
                  <p className="text-xs text-text-secondary leading-relaxed">
                    Os links abaixo são sugestões de reserva. Confirme o site do estabelecimento, os valores e as condições antes de comprar.
                  </p>
                ) : ticket.hint ? (
                  <p className="text-xs text-text-secondary leading-relaxed">{ticket.hint}</p>
                ) : ticket.required && ticket.links.length === 0 ? (
                  <p className="text-xs text-text-secondary leading-relaxed">
                    Verifique no site oficial do local ou plataforma de bilhetes da cidade para compra antecipada.
                  </p>
                ) : null}
                {ticket.links.length > 0 ? (
                  <ul className="mt-2.5 flex flex-col gap-2">
                    {ticket.links.map(({ url: href, label }) => {
                      const line = label || `Ingresso ou reserva — ${linkHostname(href)}`
                      return (
                        <li key={href} className="min-w-0">
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-start gap-1.5 text-xs font-semibold text-primary hover:underline group"
                          >
                            <Icon
                              name="open_in_new"
                              className="text-sm shrink-0 mt-0.5 opacity-70 group-hover:opacity-100"
                              aria-hidden
                            />
                            <span className="break-all">{line}</span>
                          </a>
                          <p className="text-[10px] text-text-secondary/85 font-mono break-all mt-0.5 ml-7 opacity-90">
                            {href}
                          </p>
                        </li>
                      )
                    })}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  )
}
