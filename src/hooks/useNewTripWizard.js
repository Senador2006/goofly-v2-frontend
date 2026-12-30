import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { accommodationHasContent } from '../utils/accommodationForm'
import { resolveAccommodationDayOverlaps } from '../utils/accommodationStayContract'
import { addCalendarDaysIso, todayIsoCalendarDate, tripSpanMaxDepartureIso } from '../utils/dateInput'
import {
  collectStepErrors,
  furthestUnlockedStep as computeFurthestUnlocked,
} from '../utils/newTripFormValidation'
import { stepErrorKey } from '../utils/newTripStep1Validation'
import { useNewTripForm } from './useNewTripForm'
import { readTripDraft, saveTripDraft, clearTripDraft } from '../utils/newTripDraft'
import { newCreateIdempotencyKey } from '../utils/newTripFormHelpers'

export function useNewTripWizard({ mapsReady, mapsUnavailable }, initialDestination) {
  const [draft] = useState(() => readTripDraft(initialDestination))
  const createKeyRef = useRef(draft?.createKey || newCreateIdempotencyKey())
  const draftCompletedRef = useRef(false)
  const [step, setStep] = useState(draft?.step || 1)
  const [maxReachedStep, setMaxReachedStep] = useState(draft?.maxReachedStep || 1)
  const [errors, setErrors] = useState([])
  const [apiError, setApiError] = useState(null)
  const [stayNotice, setStayNotice] = useState(null)
  const [pendingStayAdvance, setPendingStayAdvance] = useState(null)
  const errorBannerRef = useRef(null)
  const stepRef = useRef(step)
  stepRef.current = step

  const clearApiError = () => setApiError(null)
  const clearFormErrors = () => {
    setErrors([])
    setApiError(null)
  }
  const showStepErrors = (list) => {
    setApiError(null)
    setErrors(list)
    requestAnimationFrame(() => {
      errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    })
  }

  const form = useNewTripForm({ showStepErrors, clearFormErrors, clearApiError, initialDestination, draft })
  const { formData, formDataRef, setFormData } = form
  useEffect(() => {
    if (!draftCompletedRef.current) saveTripDraft({ formData, step, maxReachedStep, createKey: createKeyRef.current })
  }, [formData, step, maxReachedStep])
  const completeDraft = () => {
    draftCompletedRef.current = true
    clearTripDraft()
  }
  const step1Options = useMemo(() => ({
    requirePlaceSelection: !mapsUnavailable,
    requireAccommodationCoordinates: mapsReady,
    mapsUnavailable,
  }), [mapsUnavailable, mapsReady])
  const collectForStep = useCallback((value, data = formData) =>
    collectStepErrors(value, data, step1Options), [formData, step1Options])
  const furthestUnlockedStep = useCallback((visited, data = formData) =>
    computeFurthestUnlocked(visited, data, step1Options), [formData, step1Options])
  const goToStep = (next) => {
    setStep(next)
    setMaxReachedStep((prev) => Math.max(prev, next))
  }

  useEffect(() => {
    if (!mapsReady && !mapsUnavailable) return
    const nextMax = furthestUnlockedStep(maxReachedStep, formData)
    if (step > nextMax) setStep(nextMax)
  }, [formData, maxReachedStep, step, mapsReady, mapsUnavailable, furthestUnlockedStep])

  useEffect(() => {
    if (errors.length === 0) return
    const remaining = collectForStep(step, formData)
    const remainingKeys = new Set(remaining.map(stepErrorKey))
    const stillValid = errors.filter((e) => remainingKeys.has(stepErrorKey(e)))
    if (stillValid.length !== errors.length) setErrors(stillValid)
  }, [formData, step, errors, mapsReady, mapsUnavailable, collectForStep])

  const applyStayStepAndAdvance = (resolved, warnings) => {
    const empty = (formData.accommodations || []).filter((a) => !accommodationHasContent(a))
    setFormData((prev) => ({ ...prev, accommodations: [...empty, ...resolved] }))
    setStayNotice(warnings.length > 0 ? warnings.map((w) => w.message).join(' ') : null)
    setPendingStayAdvance(null)
    goToStep(3)
  }

  const advanceStepAfterValidation = (fromStep, data = formDataRef.current, nextStep = fromStep + 1) => {
    const list = collectForStep(fromStep, data)
    if (list.length > 0) {
      showStepErrors(list)
      return
    }
    clearFormErrors()
    if (fromStep === 2) {
      const filled = (data.accommodations || []).filter(accommodationHasContent)
      const { accommodations: resolved, warnings } = resolveAccommodationDayOverlaps(filled)
      if (warnings.length > 0) {
        setPendingStayAdvance({ resolved, warningMessages: warnings.map((w) => w.message) })
        return
      }
      applyStayStepAndAdvance(resolved, warnings)
      return
    }
    setStayNotice(null)
    if (fromStep < 4) goToStep(nextStep)
  }

  const hasStay = (data) => (data.accommodations || []).some(accommodationHasContent)
  const handleNextClick = () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const current = stepRef.current
        const data = formDataRef.current
        advanceStepAfterValidation(current, data, current === 1 && !hasStay(data) ? 3 : current + 1)
      })
    })
  }
  const handleBack = () => {
    clearFormErrors()
    setStayNotice(null)
    setPendingStayAdvance(null)
    if (step > 1) setStep(step === 3 && !hasStay(formDataRef.current) ? 1 : step - 1)
  }
  const tryGoToStep = (next) => {
    if (next === step) return
    const allowed = furthestUnlockedStep(maxReachedStep, formData)
    if (next > allowed) {
      const blocker = collectForStep(allowed, formData)
      if (blocker.length > 0) showStepErrors(blocker)
      return
    }
    for (let value = 1; value < next; value += 1) {
      const list = collectForStep(value, formData)
      if (list.length > 0) {
        showStepErrors(list)
        setMaxReachedStep((prev) => Math.max(prev, value))
        setStep(value)
        return
      }
    }
    clearFormErrors()
    setStayNotice(null)
    goToStep(next)
  }
  const handleFormSubmit = (event) => {
    event.preventDefault()
    if (step < 4) handleNextClick()
  }

  const skipStay = step === 2 && !(formData.accommodations || []).some(accommodationHasContent)
  const todayIso = todayIsoCalendarDate()
  const firstArrival = formData.destinations[0]?.arrivalDate || ''

  return {
    ...form,
    createKey: createKeyRef.current,
    completeDraft,
    step,
    setStep,
    maxReachedStep,
    errors,
    apiError,
    setApiError,
    stayNotice,
    setStayNotice,
    pendingStayAdvance,
    setPendingStayAdvance,
    errorBannerRef,
    collectForStep,
    clearFormErrors,
    showStepErrors,
    applyStayStepAndAdvance,
    advanceStepAfterValidation,
    handleNextClick,
    handleBack,
    tryGoToStep,
    handleFormSubmit,
    skipStay,
    hasAccommodation: hasStay(formData),
    unlockedStep: furthestUnlockedStep(maxReachedStep),
    bannerMessages: [...errors.map((e) => e.message), ...(apiError ? [apiError] : [])],
    todayIso,
    addCalendarDaysIso,
    tripMaxDeparture: firstArrival ? tripSpanMaxDepartureIso(firstArrival) : undefined,
  }
}
