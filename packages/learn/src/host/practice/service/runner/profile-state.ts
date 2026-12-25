import { coordinateChanges } from './change-coordinator.ts'
import type { checkRunner } from './check-run.ts'
import { readDockerEngine } from './docker-engine.ts'
import { readEngineStatus } from './engine-status.ts'
import { qualifyProfile } from './profile-controls.ts'
import { prove, trackProof } from './profile-proof.ts'
import { shippedRunnerProfiles as pins } from './runner-profiles.ts'
import type { RunnerProfile } from './status-contract.ts'
const ids = { python: 'python-3.13-r1', go: 'go-1.27-r1', typescript: 'typescript-r1' } as const
type Runner = ReturnType<typeof checkRunner>
type Options = Parameters<typeof readEngineStatus>[0]
type Pin = ReturnType<typeof pins>[number]
export type Pull = (pin: Pick<Pin, 'architecture' | 'image'>, signal: AbortSignal) => Promise<void>
export const profileInstallation = (options: Options, runner: Runner, pull: Pull) => {
  let engine: Awaited<ReturnType<typeof readDockerEngine>>
  let selected: { pin: Pin; version: string; arch: unknown; admitted: number }
  const profiles = new Map<string, RunnerProfile>()
  const { observe: readProof, current, record, generation } = trackProof(() => profiles.clear())
  const readEngine = async () => {
    const observed = await readDockerEngine(options.callDocker)
    readProof(observed?.version ?? null, observed?.os === 'linux')
    return observed
  }
  const admit: Parameters<typeof coordinateChanges>[1] = (req) => {
    if (req.kind !== 'install-profile') return 'profile-not-found'
    if (engine?.os !== 'linux' || !engine.version) return 'docker-unavailable'
    const { os, architecture: arch, version } = engine
    const pin = pins(os, arch, options.host).find((p) => ids[p.language] === req.languageProfileId)
    if (!pin) return 'profile-not-found'
    selected = { pin, version, arch, admitted: generation() }
  }
  const apply: Parameters<typeof coordinateChanges>[2] = async (_, signal, report) => {
    const { pin, version, arch, admitted } = selected
    const assertCurrent = (now: typeof engine) => {
      signal.throwIfAborted()
      if (now?.version !== version || now.architecture !== arch || generation() !== admitted)
        throw new Error('Engine changed during profile proof')
    }
    const confirm = () => readEngine().then(assertCurrent)
    await pull(pin, signal).then(confirm)
    const { language, imageDigest, architecture, emulated, limits } = pin
    if (!current()) {
      report('verifying-isolation', [])
      const checks = await prove(runner, language, signal)
      if (typeof checks === 'string') return checks
      assertCurrent(await readEngine())
      const verifiedAt = new Date().toISOString()
      record({ engineVersion: version, serverVersion: options.serverVersion, verifiedAt, checks })
    }
    const id = ids[language]
    const reason = await qualifyProfile(runner, language, id, signal, report, confirm)
    assertCurrent(engine)
    const result = { reason: reason ?? null, verifiedAt: reason ? null : new Date().toISOString() }
    const meta = { languageProfileId: id, imageDigest, architecture, emulated, limits }
    profiles.set(id, { ...meta, ...result, state: reason ? 'error' : 'ready' })
    return reason
  }
  const changes = coordinateChanges(Object.values(ids), admit, apply)
  const admitInstall = async <T>(route: () => T | Promise<T>) => {
    engine = await readEngine()
    return route()
  }
  const status = async () => {
    const readActiveChangeId = changes.activeChangeId
    const snapshot = await readEngineStatus({ ...options, readProof, readActiveChangeId })
    return { ...snapshot, profiles: snapshot.isolationVerifiedAt ? [...profiles.values()] : [] }
  }
  return { changes, admitInstall, status }
}
