import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

import { test } from 'vitest'

interface Registration {
  id: string
  factory: (require: (id: string) => unknown) => { inject: string[]; apply: unknown }
}

const bundle = readFileSync(new URL('../../packages/learn/lib/client.js', import.meta.url), 'utf8')

// scripts/build.ts: check the shipped factory and exact shell dependencies, not library behavior.
test('the built Client requests only the shared UI primitive, React and the generated codec runtime', () => {
  let registration: Registration | undefined
  runInNewContext(bundle, {
    window: {
      __ModuleLoader__: {
        load: (entry: Registration) => {
          registration = entry
        },
      },
    },
  })
  assert.ok(registration, 'the bundle registers a factory')
  assert.equal(registration.id, 'dsh-learn')
  const requested = new Set<string>()
  const plugin = registration.factory((name) => {
    requested.add(name)
    return {}
  })
  assert.deepEqual([...plugin.inject], ['betterSidebar', 'locale', 'remote'])
  assert.equal(typeof plugin.apply, 'function')
  assert.deepEqual(
    requested,
    new Set(['react', 'react/jsx-runtime', 'zod', '@deepseek-ai/dsh-client-ui-primitives/client']),
  )
})

test('the Host half exports a plugin entry', async () => {
  const url = new URL('../../packages/learn/lib/index.js', import.meta.url).href
  const host = (await import(url)) as { name: string; apply: unknown }
  assert.equal(host.name, 'dsh-learn')
  assert.equal(typeof host.apply, 'function')
})
