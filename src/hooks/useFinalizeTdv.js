import { useCallback, useEffect, useRef, useState } from 'react'
import { tripService } from '../services/tripService'
import { clearItineraryRouteCache } from '../components/itinerary/ItineraryDayMap'
import { clearFinalizeTdvSession, finalizeTdvSessionDeadline, isFinalizeRequestAbort, markFinalizeTdvSession, readFinalizeTdvSession } from '../utils/finalizeTdvSession'
import { isOptimizerPending, pollItineraryUntilOptimizerReady } from '../utils/optimizerPollHelpers'
import { trackGaEvent } from '../utils/googleAnalytics'

function finishFinalizeMeasurement(tripId, result, startedAt = readFinalizeTdvSession(tripId)?.startedAt) {
  clearFinalizeTdvSession(tripId)
  if (startedAt) trackGaEvent('itinerary_generation_duration', { duration_ms: Math.max(0, Date.now() - startedAt), result })
}

/** One POST per explicit confirmation. Resume/poll only reads the existing job. */
export function useFinalizeTdv({ tripId, trip, loading, itinerary, hasFullAccess, setTrip, setItinerary, setSelectedDay, onSuccess, lockWarnBody, onBeforeFinalize }) {
  const [finalizingTdv, setFinalizingTdv] = useState(() => Boolean(readFinalizeTdvSession(tripId)))
  const [finalizeError, setFinalizeError] = useState(null)
  const [finalizeResumeKey, setFinalizeResumeKey] = useState(0)
  const finalizeInFlightRef = useRef(false)
  const pollControllerRef = useRef(null)

  useEffect(() => () => { pollControllerRef.current?.abort(); finalizeInFlightRef.current = false }, [tripId])

  const applyFinalizeSuccess = useCallback((tripData, itineraryData) => {
    finishFinalizeMeasurement(tripId, itineraryData?.activities?.length ? 'ready' : 'empty')
    if (tripData) setTrip(tripData)
    if (itineraryData) {
      clearItineraryRouteCache(tripId)
      setItinerary(itineraryData)
      const firstDay = Number(itineraryData.activities?.[0]?.day)
      if (Number.isFinite(firstDay) && firstDay >= 1) setSelectedDay(firstDay)
    }
    setFinalizeError(null)
    setFinalizingTdv(false)
    onSuccess?.({ tripData, itineraryData })
  }, [tripId, setTrip, setItinerary, setSelectedDay, onSuccess])

  const watchItinerary = useCallback(async (tripData, initial, controller) => {
    let result = initial
    if (result) setItinerary(result)
    if (isOptimizerPending(result) || !result?.optimizer_meta && !result?.activities?.length) {
      const session = readFinalizeTdvSession(tripId)
      const remaining = session ? finalizeTdvSessionDeadline(session) - Date.now() : 600_000
      if (remaining <= 0) { const error = new Error('A geração está demorando mais do que o esperado.'); error.code = 'OPTIMIZER_ASYNC_TIMEOUT'; throw error }
      result = await pollItineraryUntilOptimizerReady(tripId, (id, opts) => tripService.getItinerary(id, opts), {
        signal: controller.signal,
        maxWaitMs: remaining,
        intervalMs: 2000,
        expectOptimization: true,
        onProgress: data => { if (data && !controller.signal.aborted) setItinerary(data) },
      })
    }
    controller.signal.throwIfAborted()
    if (result?.optimizer_meta?.status === 'failed') {
      const error = new Error('Não foi possível concluir o roteiro. Suas escolhas estão salvas.'); error.code = 'OPTIMIZER_FAILED'; throw error
    }
    applyFinalizeSuccess(tripData, result)
  }, [tripId, setItinerary, applyFinalizeSuccess])

  const handleFailure = useCallback(error => {
    if (isFinalizeRequestAbort(error)) return
    if (error.isAxiosError && !error.response) {
      // A timed-out connection does not mean the server stopped generating.
      setFinalizeResumeKey(value => value + 1)
      return
    }
    finishFinalizeMeasurement(tripId, error.code === 'OPTIMIZER_ASYNC_TIMEOUT' ? 'timed_out' : 'failed')
    setFinalizeError(error.response?.data?.error?.message || error.message || 'Não foi possível concluir o roteiro.')
    setFinalizingTdv(false)
  }, [tripId])

  const handleFinalizeTdv = useCallback(async () => {
    if (!tripId || finalizeInFlightRef.current) return
    finalizeInFlightRef.current = true
    const controller = new AbortController()
    pollControllerRef.current = controller
    markFinalizeTdvSession(tripId)
    onBeforeFinalize?.()
    setFinalizingTdv(true)
    setFinalizeError(null)
    try {
      const result = await tripService.finalizeTdvPlanning(tripId)
      controller.signal.throwIfAborted()
      if (result?.trip) setTrip(result.trip)
      const initial = result?.itinerary || await tripService.getItinerary(tripId, { signal: controller.signal })
      await watchItinerary(result?.trip, initial, controller)
    } catch (error) { if (!controller.signal.aborted) handleFailure(error) }
    finally { if (pollControllerRef.current === controller) finalizeInFlightRef.current = false }
  }, [tripId, onBeforeFinalize, setTrip, watchItinerary, handleFailure])

  const requestFinalizeTdv = useCallback(() => {
    if (!hasFullAccess && !globalThis.confirm?.(lockWarnBody)) return
    void handleFinalizeTdv()
  }, [hasFullAccess, handleFinalizeTdv, lockWarnBody])

  useEffect(() => {
    if (!tripId || loading || !trip || finalizeInFlightRef.current) return undefined
    const session = readFinalizeTdvSession(tripId)
    if (!session) return undefined
    const controller = new AbortController()
    pollControllerRef.current = controller
    finalizeInFlightRef.current = true
    setFinalizingTdv(true)
    ;(async () => {
      try {
        let currentTrip = trip
        while (currentTrip.status !== 'ativa') {
          if (Date.now() >= finalizeTdvSessionDeadline(session)) { const error = new Error('A geração está demorando mais do que o esperado.'); error.code = 'OPTIMIZER_ASYNC_TIMEOUT'; throw error }
          await new Promise(resolve => setTimeout(resolve, 2500))
          controller.signal.throwIfAborted()
          currentTrip = await tripService.getTrip(tripId, { signal: controller.signal })
        }
        const current = currentTrip === trip && itinerary || await tripService.getItinerary(tripId, { refresh: true, signal: controller.signal })
        await watchItinerary(currentTrip, current, controller)
      } catch (error) { if (!controller.signal.aborted) handleFailure(error) }
      finally { if (pollControllerRef.current === controller) finalizeInFlightRef.current = false }
    })()
    return () => { controller.abort(); if (pollControllerRef.current === controller) finalizeInFlightRef.current = false }
    // Itinerary updates are live results, not a reason to start another poll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, trip, loading, finalizeResumeKey, watchItinerary, handleFailure])

  return { finalizingTdv, finalizeError, setFinalizeError, handleFinalizeTdv, requestFinalizeTdv }
}
