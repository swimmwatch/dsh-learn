const correct = `export function describe(number: number): string {
  if (number === 0) return 'zero'
  return number < 0 ? 'negative' : 'positive'
}
`
const testSource = `import { describe as suite, it, expect } from '@jest/globals'
import { describe } from './probe.ts'

suite('Probe', () => {
  it('open zero', () => {
    expect(describe(0)).toEqual('zero')
  })

  it('hidden negative', () => {
    expect(describe(-7)).toEqual('negative')
  })

  it('hidden large', async () => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(describe(1000001)).toEqual('positive')
  })

  it('open positive', async () => {
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(describe(5)).toEqual('positive')
  })
})
`
export const typescriptControls = {
  solutionPath: 'probe.ts',
  files: { 'probe.test.ts': testSource },
  timeFiles: {
    'probe.test.ts': testSource
      .replace(
        "hidden negative', () => {\n",
        "hidden negative', async () => {\n    await new Promise((resolve) => setTimeout(resolve, 41000))\n",
      )
      .replace("toEqual('negative')\n  })", "toEqual('negative')\n  }, 50000)"),
  },
  solutions: {
    correct,
    wrong: correct.replace("'negative'", "'minus'"),
    'compile-error': "export function describe(number: number): string {\n  return 'zero'\n",
    'runtime-error': correct.replace(
      '  if (number === 0)',
      "  if (number < 0) throw new TypeError('not ready')\n  if (number === 0)",
    ),
    'time-limit': correct,
    // A filled Buffer uses backing memory rather than relying on V8 heap exhaustion.
    'memory-limit': correct.replace(
      '  if (number === 0)',
      "  if (number < 0) return Buffer.alloc(1088 * 1024 * 1024, 1)[0] ? 'negative' : 'zero'\n  if (number === 0)",
    ),
  },
}
