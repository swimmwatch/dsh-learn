import { coordinateChanges } from './change-coordinator.ts'
import type { checkRunner } from './check-run.ts'
import { readDockerEngine } from './docker-engine.ts'
import { readEngineStatus } from './engine-status.ts'
import { qualifyProfile } from './profile-controls.ts'
import { prove, trackProof } from './profile-proof.ts'
import { shippedRunnerProfiles } from './runner-profiles.ts'

const ids = { python: 'python-3.13-r1', go: 'go-1.27-r1', typescript: 'typescript-r1' } as const
type Runner = ReturnType<typeof checkRunner>
type Engine = Awaited<ReturnType<typeof readDockerEngine>>
type Pin = ReturnType<typeof shippedRunnerProfiles>[number]
export type Pull = (pin: Pick<Pin, 'architecture' | 'image'>, signal: AbortSignal) => Promise<void>
export const profileInstallation = (
  options: Parameters<typeof readEngineStatus>[0],
  runner: Runner,
  pull: Pull,
) => {
  let engine: Engine = null
  let selected: { pin: Pin; version: string; architecture: unknown }
  const { observe: readProof, record, generation } = trackProof()
  const { serverVersion } = options
  const readEngine = async () => {
    const observed = await readDockerEngine(options.callDocker)
    readProof(observed?.version ?? null, observed?.os === 'linux')
    return observed
  }
  const changes = coordinateChanges(
    Object.values(ids),
    (request) => {
      if (request.kind !== 'install-profile') return 'profile-not-found'
      if (engine?.os !== 'linux' || !engine.version) return 'docker-unavailable'
      const { os, architecture, version } = engine
      const pin = shippedRunnerProfiles(os, architecture, options.host).find(
        (pin) => ids[pin.language] === request.languageProfileId,
      )
      if (!pin) return 'profile-not-found'
      selected = { pin, version, architecture }
    },
    async (_, signal, report) => {
      const { pin, version, architecture: arch } = selected
      const admitted = generation()
      record(null)
      const confirmEngine = async () => {
        const now = await readEngine()
        signal.throwIfAborted()
        if (now?.version !== version || now.architecture !== arch || generation() !== admitted)
          throw new Error('Engine changed during profile proof')
      }
      await pull(pin, signal)
      signal.throwIfAborted()
      report('verifying-isolation', [])
      await confirmEngine()
      const checks = await prove(runner, pin.language, signal)
      if (typeof checks === 'string') return checks
      await confirmEngine()
      const verifiedAt = new Date().toISOString()
      record({ engineVersion: version, serverVersion, verifiedAt, checks })
      return qualifyProfile(runner, pin.language, ids[pin.language], signal, report, confirmEngine)
    },
  )
  const admitInstall = async <T>(route: () => T | Promise<T>) => {
    engine = await readEngine()
    return route()
  }
  const status = () =>
    readEngineStatus({ ...options, readProof, readActiveChangeId: changes.activeChangeId })
  return { changes, admitInstall, status }
}
