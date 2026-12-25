import { expect, test } from 'vitest'

import { StoreReadiness } from '../../packages/learn/src/host/storage/store-readiness.ts'

test('a known opening failure settles concurrent callers without a route timeout', async () => {
  const readiness = new StoreReadiness()
  readiness.report('opening')
  const calls = Promise.all([readiness.wait(), readiness.wait()])
  readiness.report('not-open')
  await expect(calls).resolves.toEqual(['not-open', 'not-open'])
})
