import { coordinateChanges } from './change-coordinator.ts'
import type { checkRunner } from './check-run.ts'
import { qualifyProfile } from './profile-controls.ts'
import { prove } from './profile-proof.ts'
import type { RunnerRecovery } from './restore-runner-state.ts'
import { shippedRunnerProfiles as pins } from './runner-profiles.ts'
import type { RunnerProfile } from './status-contract.ts'
import { profileVerification } from './verify-profile.ts'
const ids = { python: 'python-3.13-r1', go: 'go-1.27-r1', typescript: 'typescript-r1' } as const
type Runner = ReturnType<typeof checkRunner>
type Options = Parameters<typeof profileVerification>[0] & { recovery?: RunnerRecovery }
type Pin = ReturnType<typeof pins>[number]
export type Pull = (pin: Pick<Pin, 'architecture' | 'image'>, signal: AbortSignal) => Promise<void>
export const profileInstallation = (options: Options, runner: Runner, pull: Pull) => {
  const { readEngine, current, record, fence, status: readStatus } = profileVerification(options)
  let engine: Awaited<ReturnType<typeof readEngine>>
  let selected: { pin: Pin; version: string; arch: unknown }
  const profiles = new Map<string, RunnerProfile>()
  const admit: Parameters<typeof coordinateChanges>[1] = (req) => {
    const canVerify = req.kind === 'verify' && profiles.size > 0
    if (req.kind !== 'install-profile' && !canVerify) return 'profile-not-found'
    if (engine?.os !== 'linux' || !engine.version) return 'docker-unavailable'
    const { os, architecture: arch, version } = engine
    const pin = pins(os, arch, options.host).find(({ language }) =>
      req.kind === 'install-profile'
        ? ids[language] === req.languageProfileId
        : profiles.has(ids[language]),
    )
    if (!pin) return 'profile-not-found'
    selected = { pin, version, arch }
  }
  const apply: Parameters<typeof coordinateChanges>[2] = async (request, signal, report) => {
    const { pin, version, arch } = selected
    const assertCurrent = fence(version, arch, signal)
    const confirm = () => readEngine().then(assertCurrent)
    if (request.kind === 'verify') record(null)
    else await pull(pin, signal).then(confirm)
    const { language, imageDigest, architecture, emulated, limits } = pin
    if (!current()) {
      if (request.kind === 'install-profile') report('verifying-isolation', [])
      const checks = await prove(runner, language, signal)
      if (typeof checks === 'string') return checks
      assertCurrent(await readEngine())
      const verifiedAt = new Date().toISOString()
      record({ engineVersion: version, serverVersion: options.serverVersion, verifiedAt, checks })
    }
    if (request.kind === 'verify') return
    const id = ids[language]
    const reason = await qualifyProfile(runner, language, id, signal, report, confirm)
    assertCurrent(engine)
    const result = { reason: reason ?? null, verifiedAt: reason ? null : new Date().toISOString() }
    const meta = { languageProfileId: id, imageDigest, architecture, emulated, limits }
    profiles.set(id, { ...meta, ...result, state: reason ? 'error' : 'ready' })
    return reason
  }
  const changes = coordinateChanges(Object.values(ids), admit, apply, options.recovery)
  const admitProfileChange = async <T>(route: () => T | Promise<T>) => {
    engine = await readEngine()
    return route()
  }
  const status = async () => {
    const snapshot = await readStatus(changes.activeChangeId)
    return { ...snapshot, profiles: snapshot.isolationVerifiedAt ? [...profiles.values()] : [] }
  }
  return { changes, admitProfileChange, status }
}
