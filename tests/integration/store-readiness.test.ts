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

// Failure changes host/storage/store-readiness.ts: keep the current readiness reason at dispatch.
test.each([
  ['owner closes', 'not-open'],
  ['gate revokes', 'not-open'],
  ['no gate', 'not-open'],
  ['route closes', 'route-missing'],
  ['binding removed', 'route-missing'],
] as const)(
  'ready dispatch refuses when %s before it reaches the store',
  async (change, reason) => {
    const readiness = new StoreReadiness()
    readiness.gateActive = () => true
    const removeRoute = readiness.opened()
    const store = { value: 'ready' }
    const request = readiness.useReady(
      () => (change === 'binding removed' ? undefined : store),
      () => Promise.reject(new Error('Dispatched to a stale binding')),
    )
    if (change === 'owner closes') readiness.close()
    if (change === 'gate revokes') readiness.gateActive = () => false
    if (change === 'no gate') readiness.gateActive = undefined
    if (change === 'route closes') removeRoute()
    await expect(request).resolves.toEqual({ kind: 'storage-unavailable', reason })
  },
)

test.each(['not-open', 'route-missing'] as const)(
  'dispatch keeps readiness outcome %s without looking up a store',
  async (reason) => {
    const readiness = new StoreReadiness()
    readiness.report(reason)
    const result = await readiness.useReady(
      () => {
        throw new Error('Looked up an unavailable store')
      },
      () => Promise.reject(new Error('Dispatched to an unavailable store')),
    )
    expect(result).toEqual({ kind: 'storage-unavailable', reason })
  },
)
