import test from 'node:test'
import assert from 'node:assert/strict'
import { pollItineraryUntilOptimizerReady } from '../src/utils/optimizerPollHelpers.js'

test('publishes actual partial results and finishes only when the same job completes', async () => {
  const partial = { optimizer_meta: { status: 'running' }, activities: [{ id: 'verified-1' }] }
  const complete = { optimizer_meta: { status: 'completed' }, activities: [{ id: 'verified-1' }, { id: 'verified-2' }] }
  const replies = [null, partial, complete], progress = []
  let requests = 0
  const result = await pollItineraryUntilOptimizerReady('trip', async (_, options) => {
    assert.equal(options.refresh, true)
    return replies[requests++]
  }, { intervalMs: 1, maxWaitMs: 100, expectOptimization: true, onProgress: item => progress.push(item) })
  assert.equal(result, complete)
  assert.deepEqual(progress, replies)
  assert.equal(requests, 3)
})

test('aborting a generation view cancels its polling without requesting another generation', async () => {
  const controller = new AbortController()
  let requests = 0
  const promise = pollItineraryUntilOptimizerReady('trip', async () => {
    requests++
    return { optimizer_meta: { status: 'running' } }
  }, { signal: controller.signal, intervalMs: 1000, maxWaitMs: 5000, onProgress: () => controller.abort() })
  await assert.rejects(promise, { name: 'AbortError' })
  assert.equal(requests, 1)
})

test('a completed failed job stops reads; timeout does not submit a new job', async () => {
  const failed = { optimizer_meta: { status: 'failed' } }
  assert.equal(await pollItineraryUntilOptimizerReady('trip', async () => failed, { intervalMs: 1 }), failed)
  await assert.rejects(pollItineraryUntilOptimizerReady('trip', async () => ({ optimizer_meta: { status: 'running' } }),
    { maxWaitMs: 8, intervalMs: 2 }), { code: 'OPTIMIZER_ASYNC_TIMEOUT' })
})
