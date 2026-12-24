import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

import type { TypertClientContextAdapter } from '@deepseek-ai/dsh-typert-protocol'
import { expect, test } from 'vitest'

type Context = Parameters<TypertClientContextAdapter['identity']>[0]

test('the built Host starts and removes the named service without a store', async () => {
  // Use the Cordis peer of the same installed protocol that the built Host uses.
  const requireProtocolPeer = createRequire(import.meta.resolve('@deepseek-ai/dsh-typert-protocol'))
  const cordis = pathToFileURL(requireProtocolPeer.resolve('@deepseek-ai/cordis')).href
  const { Context } = (await import(cordis)) as { Context: new () => Context }
  const entry = new URL('../../packages/learn/lib/index.js', import.meta.url).href
  const host = (await import(entry)) as typeof import('../../packages/learn/src/host/index.ts')
  const ctx = new Context()
  const readService = (): unknown => ctx.get('dshLearn')
  const plugin = ctx.plugin(host)
  try {
    await plugin
    expect(readService()).toMatchObject({
      typertRemote: { serviceKey: 'dshLearn', namespace: 'dsh-learn' },
    })
  } finally {
    await plugin.dispose()
  }
  expect(readService()).toBeUndefined()
})
