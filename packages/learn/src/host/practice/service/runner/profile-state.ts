import { randomUUID } from 'node:crypto'

import { safeChangeFailureReason } from './change-contract.ts'
import { coordinateChanges } from './change-coordinator.ts'
import type { checkRunner } from './check-run.ts'
import { readDockerEngine } from './docker-engine.ts'
import { readEngineStatus } from './engine-status.ts'
import { type RunnerLanguage, shippedRunnerProfiles } from './runner-profiles.ts'

const ids = { python: 'python-3.13-r1', go: 'go-1.27-r1', typescript: 'typescript-r1' } as const
type Runner = ReturnType<typeof checkRunner>
export type Pull = (
  pin: { architecture: string; image: string },
  signal: AbortSignal,
) => Promise<void>
const boundaryFailure = async (runner: Runner, language: RunnerLanguage, signal: AbortSignal) => {
  const id = randomUUID()
  const stop = () => runner.stop(id)
  signal.addEventListener('abort', stop, { once: true })
  const { evidence } = await runner.runProof(language, id).finally(() => {
    signal.removeEventListener('abort', stop)
  })
  return evidence.filter(({ passed }) => !passed).map(({ limit }) => `isolation:${limit}`)[0]
}

export const profileInstallation = (
  options: Parameters<typeof readEngineStatus>[0],
  runner: Runner,
  pull: Pull,
) => {
  let engine: Awaited<ReturnType<typeof readDockerEngine>> = null
  let selected: ReadonlyArray<ReturnType<typeof shippedRunnerProfiles>[number]> = []
  const changes = coordinateChanges(
    Object.values(ids),
    (request) => {
      if (request.kind !== 'install-profile') return 'profile-not-found'
      if (engine?.os !== 'linux' || !engine.version) return 'docker-unavailable'
      selected = shippedRunnerProfiles(engine.os, engine.architecture, options.host).filter(
        (pin) => ids[pin.language] === request.languageProfileId,
      )
      if (!selected.length) return 'profile-not-found'
    },
    async (_, signal, report) => {
      const [failure] = await Promise.all(
        selected.map(async (pin) => {
          await pull(pin, signal)
          signal.throwIfAborted()
          report('verifying-isolation', [])
          return boundaryFailure(runner, pin.language, signal)
        }),
      )
      // Resource evidence and profile controls have not been qualified; never report readiness.
      return safeChangeFailureReason(failure)
    },
  )
  const admitInstall = async <T>(route: () => T | Promise<T>) => {
    engine = await readDockerEngine(options.callDocker)
    return route()
  }
  const status = () => readEngineStatus({ ...options, readActiveChangeId: changes.activeChangeId })
  return { changes, admitInstall, status }
}
