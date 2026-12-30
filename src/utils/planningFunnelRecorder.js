/** Ordered, bounded-retry delivery. QA is captured before an event waits in the queue. */
export function createPlanningFunnelRecorder({ send, isQaSession, trackEvent,
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms)) }) {
  let pending = Promise.resolve()
  return event => {
    const captured = { ...event, isTest: event.isTest === true || isQaSession() }
    pending = pending.catch(() => {}).then(async () => {
      for (let retry = 0; retry < 2; retry++) {
        try {
          const recorded = await send(captured)
          if (recorded && !captured.isTest && !isQaSession()) trackEvent(captured)
          return
        } catch (error) {
          const status = error.response?.status
          if (retry || (status && status < 500 && status !== 429)) return
          await sleep(350)
        }
      }
    })
    return pending
  }
}
