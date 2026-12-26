import { coordinateChanges } from './change-coordinator.ts'
import { shippedProfileIds as ids } from './check-profile-scope.ts'
import { firstProofGate } from './first-proof-gate.ts'
import { qualifyProfile as qualify } from './profile-controls.ts'
import { prove } from './profile-proof.ts'
import { profileQualification } from './qualification-codec.ts'
import { isRemoval, type ownedCheckScope } from './remove-profile.ts'
import { shippedRunnerProfiles as pins } from './runner-profiles.ts'
import { profileVerification } from './verify-profile.ts'
type Runner = ReturnType<typeof ownedCheckScope>['runner']
type Pin = ReturnType<typeof pins>[number]
export type Pull = (pin: Pick<Pin, 'architecture' | 'image'>, signal: AbortSignal) => Promise<void>
type Options = Parameters<typeof profileVerification>[0] & { admitted: () => boolean }
export const profileInstallation = (options: Options, runner: Runner, pull: Pull) => {
  const { recovery } = options
  const { readEngine, proveFor, record, fence, status } = profileVerification(options)
  let engine: Awaited<ReturnType<typeof readEngine>>
  let selected: { pin: Pin; version: string; arch: unknown }
  const profiles = new Map(recovery?.evidence().profiles.map((p) => [p.languageProfileId, p]))
  const gate = firstProofGate(recovery)
  const admit: Parameters<typeof coordinateChanges>[1] = (req) => {
    if (!options.admitted()) return 'docker-unavailable'
    if (req.kind === 'verify' && ![...profiles.values()].some((p) => p.state === 'ready'))
      return 'profile-not-found'
    if (engine?.os !== 'linux' || !engine.version) return 'docker-unavailable'
    if (isRemoval(req)) return
    const { os, architecture: arch, version } = engine
    const pin = pins(os, arch, options.host).find(({ language }) =>
      req.kind === 'install-profile'
        ? ids[language] === req.languageProfileId
        : profiles.get(ids[language])?.state === 'ready',
    )
    if (!pin) return 'profile-not-found'
    selected = { pin, version, arch }
  }
  const apply: Parameters<typeof coordinateChanges>[2] = async (request, signal, report) => {
    if (isRemoval(request)) return runner.remove(request, report, profiles)
    const { pin, version, arch } = selected
    const assertCurrent = fence(version, arch, signal)
    const confirm = () => readEngine().then(assertCurrent)
    const renew = request.kind === 'verify'
    const blocked = gate.blocked(selected, renew)
    if (blocked) return blocked
    if (!renew) await pull(pin, signal).then(confirm)
    const { language } = pin
    const id = ids[language]
    runner.select(id)
    const proof = await proveFor(version, renew, confirm, () => {
      report('verifying-isolation', [])
      return prove(runner, language, signal)
    })
    if (typeof proof === 'string') return gate.reject(selected, renew, proof, confirm)
    const reason = await (renew
      ? undefined
      : qualify(runner, language, id, signal, report, confirm))
    assertCurrent(engine)
    gate.clear()
    if (!renew) profiles.set(id, profileQualification(pin, reason))
    record(proof)
    recovery?.stage({ profiles: [...profiles.values()], proof })
    return reason
  }
  const changes = coordinateChanges(Object.values(ids), admit, apply, recovery)
  const admitProfileChange = async <T>(route: () => T | Promise<T>) => {
    engine = await readEngine()
    return route()
  }
  return { changes, admitProfileChange, status: () => status(changes.activeChangeId, profiles) }
}
