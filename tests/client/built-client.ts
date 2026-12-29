/// <reference types="node" />
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { URL as FileUrl } from 'node:url'
import { runInNewContext } from 'node:vm'

import * as react from 'react'
import * as jsxRuntime from 'react/jsx-runtime'

import type { apply } from '../../packages/learn/src/client/index.ts'

interface Registration {
  id: string
  factory: (require: (name: string) => unknown) => { inject: string[]; apply: typeof apply }
}

const productBundle = new FileUrl('../../packages/learn/lib/client.js', import.meta.url)

/**
 * Run the installed-format Client against the same React renderer as the jsdom test.
 * @param primitives - Real native exports from the primitive bundle loader.
 * @returns The Client registration, resolved plugin and requested module names.
 */
export function loadBuiltClient(primitives: object) {
  let registration: Registration | undefined
  runInNewContext(readFileSync(productBundle, 'utf8'), {
    AbortController,
    TextEncoder,
    clearTimeout,
    document,
    setTimeout,
    window: {
      __ModuleLoader__: {
        load: (entry: Registration) => {
          registration = entry
        },
      },
    },
  })
  assert.ok(registration, 'the bundle registers a factory')
  const requireDependency = createRequire(productBundle)
  const zod: unknown = requireDependency('zod')
  const modules = new Map<string, unknown>([
    ['react', react],
    ['react/jsx-runtime', jsxRuntime],
    ['zod', zod],
    ['@deepseek-ai/dsh-client-ui-primitives/client', primitives],
  ])
  const requested = new Set<string>()
  const plugin = registration.factory((name) => {
    assert.ok(modules.has(name), `unexpected Client external ${name}`)
    requested.add(name)
    return modules.get(name)
  })
  return { id: registration.id, plugin, requested }
}
