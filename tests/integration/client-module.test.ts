import assert from 'node:assert/strict'

import { test } from 'vitest'

test('the Host half exports a plugin entry', async () => {
  const url = new URL('../../packages/learn/lib/index.js', import.meta.url).href
  const host = (await import(url)) as { name: string; apply: unknown }
  assert.equal(host.name, 'dsh-learn')
  assert.equal(typeof host.apply, 'function')
})
