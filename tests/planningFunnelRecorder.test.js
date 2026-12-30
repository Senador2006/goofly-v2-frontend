import test from 'node:test'
import assert from 'node:assert/strict'
import { createPlanningFunnelRecorder } from '../src/utils/planningFunnelRecorder.js'

test('queued QA remains a test even if the flag changes before delivery', async () => {
  let qa = true, release
  const sent = [], ga = []
  const gate = new Promise(resolve => { release = resolve })
  const record = createPlanningFunnelRecorder({ isQaSession: () => qa,
    send: async event => { sent.push(event); if (event.stage === 'started') await gate; return true },
    trackEvent: event => ga.push(event) })
  const first = record({ stage: 'started' })
  const second = record({ stage: 'submitted' })
  qa = false
  release()
  await Promise.all([first, second])
  assert.deepEqual(sent.map(e => e.isTest), [true, true])
  assert.equal(ga.length, 0)
})

test('retry preserves stage order and does not increase retries beyond two attempts', async () => {
  const sent = [], delays = [], ga = []
  const record = createPlanningFunnelRecorder({ isQaSession: () => false,
    send: async event => { sent.push(event.stage); if (sent.length === 1) throw { response: { status: 503 } }; return true },
    sleep: async ms => delays.push(ms), trackEvent: event => ga.push(event.stage) })
  await Promise.all([record({ stage: 'preview' }), record({ stage: 'checkout' })])
  assert.deepEqual(sent, ['preview', 'preview', 'checkout'])
  assert.deepEqual(ga, ['preview', 'checkout'])
  assert.deepEqual(delays, [350])
})

test('server excludes admin/duplicates from analytics; client errors do not stop the queue', async () => {
  const ga = [], sent = []
  const record = createPlanningFunnelRecorder({ isQaSession: () => false,
    send: async event => { sent.push(event.stage); if (event.stage === 'invalid') throw { response: { status: 400 } }; return event.stage === 'preview' },
    trackEvent: event => ga.push(event.stage) })
  await Promise.all(['admin', 'duplicate', 'invalid', 'preview'].map(stage => record({ stage })))
  assert.deepEqual(sent, ['admin', 'duplicate', 'invalid', 'preview'])
  assert.deepEqual(ga, ['preview'])
})
