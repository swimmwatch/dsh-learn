import { randomUUID } from 'node:crypto'

import type { checkRunner } from './check-run.ts'
import type { IsolationProof } from './engine-status.ts'
import type { RunnerLanguage } from './runner-profiles.ts'
import { ISOLATION_LIMITS } from './status-contract.ts'

type Runner = Pick<ReturnType<typeof checkRunner>, 'runProof' | 'stop'>
type Mode = Parameters<Runner['runProof']>[2]
type Limit = (typeof ISOLATION_LIMITS)[number]

const time = ISOLATION_LIMITS.indexOf('time')
const phases: readonly { mode?: Mode; limits: readonly Limit[] }[] = [
  { limits: ISOLATION_LIMITS.slice(0, time) },
  { mode: 'resources', limits: ISOLATION_LIMITS.slice(time + 1) },
  { mode: 'deadline', limits: ['time'] },
]

export const prove = async (runner: Runner, language: RunnerLanguage, signal: AbortSignal) => {
  const checks: IsolationProof['checks'][number][] = []
  for (const { mode, limits } of phases) {
    signal.throwIfAborted()
    const id = randomUUID()
    const stop = () => runner.stop(id)
    signal.addEventListener('abort', stop, { once: true })
    const { evidence, failures } = await runner.runProof(language, id, mode).finally(() => {
      signal.removeEventListener('abort', stop)
    })
    signal.throwIfAborted()
    // Resources do not measure time. Accept only the existing unavailable placeholder there.
    const applicable = evidence.filter(
      ({ limit, state, passed }) =>
        !(mode === 'resources' && limit === 'time' && state === 'unavailable' && !passed),
    )
    const gaps = limits.filter((limit) => {
      const [check, duplicate] = applicable.filter((entry) => entry.limit === limit)
      return !check?.passed || check.state !== 'observed' || duplicate !== undefined
    })
    const extras = applicable.map(({ limit }) => limit).filter((limit) => !limits.includes(limit))
    const [failure] = [...gaps, ...extras, ...limits.filter(() => failures.length > 0)]
    if (failure) return `isolation:${failure}` as const
    checks.push(...applicable.map(({ limit, passed }) => ({ limit, passed })))
  }
  return checks
}

export const trackProof = (proof: IsolationProof | null, discard?: () => void) => {
  let version: string | null = proof?.engineVersion ?? null
  let generation = 0
  const current = () => (proof?.engineVersion === version ? proof : null)
  return {
    observe: (engineVersion: string | null, available: boolean) => {
      const next = available ? engineVersion : null
      if (next !== version) generation++
      version = next
      // No reply hides proof; a known incompatible Engine invalidates it.
      if (proof && (engineVersion !== null || !discard) && next !== proof.engineVersion) {
        proof = null
        discard?.()
      }
      return current()
    },
    generation: () => generation,
    current,
    record: (next: IsolationProof | null) => {
      proof = next
    },
  }
}
