import { expect, test } from 'vitest'

import { StoreReadiness } from '../../packages/learn/src/host/storage/store-readiness.ts'

test('a known opening failure settles concurrent callers without a route timeout', async () => {
  const readiness = new StoreReadiness()
  readiness.report('opening')
  const calls = Promise.all([readiness.wait(), readiness.wait()])
  readiness.report('not-open')
  await expect(calls).resolves.toEqual(['not-open', 'not-open'])
})

test('a late route teardown does not override owner shutdown', async () => {
  const readiness = new StoreReadiness()
  const removeRoute = readiness.opened()
  readiness.close()
  removeRoute()
  await expect(readiness.wait()).resolves.toBe('not-open')
})

test.each(['owner closes', 'gate revokes', 'no gate', 'binding removed'] as const)(
  'ready dispatch refuses when %s before it reaches the store',
  async (change) => {
    const readiness = new StoreReadiness()
    readiness.gateActive = () => true
    readiness.opened()
    const store = { value: 'ready' }
    const request = readiness.useReady(
      () => (change === 'binding removed' ? undefined : store),
      () => Promise.reject(new Error('Dispatched to a stale binding')),
    )
    if (change === 'owner closes') readiness.close()
    if (change === 'gate revokes') readiness.gateActive = () => false
    if (change === 'no gate') readiness.gateActive = undefined
    await expect(request).resolves.toBeUndefined()
  },
)
