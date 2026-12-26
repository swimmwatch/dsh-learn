import * as react from 'react'
import * as jsxRuntime from 'react/jsx-runtime'
import * as reactDom from 'react-dom'

interface Registration {
  chunk?: string
  factory: (require: (name: string) => unknown) => unknown
}

/**
 * Load the published UI bundle using the same real React as the component test.
 * @param importActual - Vitest's unmocked import for the published browser bundle.
 * @returns The exports of its entry factory.
 */
export async function loadNativePrimitives(importActual: () => Promise<unknown>): Promise<object> {
  const entries = new Map<string, Registration>()
  const shared: Readonly<Record<string, unknown>> = {
    react,
    'react-dom': reactDom,
    'react/jsx-runtime': jsxRuntime,
    // Not used by StateDot; the shell supplies this peer for other primitives.
    '@deepseek-ai/dsh-client-store': {},
  }
  function require(name: string): unknown {
    if (name in shared) return shared[name]
    const chunk = entries.get(name)
    if (chunk) return chunk.factory(require)
    throw new Error(`Unknown UI bundle module ${name}`)
  }
  const target = Object.assign(window, {
    __ModuleLoader__: {
      load: (entry: Registration) => entries.set(entry.chunk ? `./${entry.chunk}` : '', entry),
    },
  })
  try {
    await importActual()
    const exports = entries.get('')?.factory(require)
    if (typeof exports !== 'object' || exports === null)
      throw new Error('Missing UI primitives entry')
    return exports
  } finally {
    Reflect.deleteProperty(target, '__ModuleLoader__')
  }
}
