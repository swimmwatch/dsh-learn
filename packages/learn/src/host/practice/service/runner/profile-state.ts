import { coordinateChanges } from './change-coordinator.ts'
import { shippedProfileIds as ids } from './check-profile-scope.ts'
import { readDockerEngine } from './docker-engine.ts'
import { readEngineStatus } from './engine-status.ts'
import { qualifyProfile as qualify } from './profile-controls.ts'
import { profileQualification } from './qualification-codec.ts'
import { isRemoval, type ownedCheckScope } from './remove-profile.ts'
import type { RunnerRecovery } from './restore-runner-state.ts'
import { shippedRunnerProfiles as pins } from './runner-profiles.ts'
type Runner = ReturnType<typeof ownedCheckScope>['runner']
type Pin = ReturnType<typeof pins>[number]
export type Pull = (pin: Pick<Pin, 'architecture' | 'image'>, signal: AbortSignal) => Promise<void>
type Options = Pick<
  Parameters<typeof readEngineStatus>[0],
  'serverVersion' | 'callDocker' | 'host'
> & {
  admitted: () => boolean
  recovery: RunnerRecovery
}
/**
 * Keep admission tied to the freshly observed engine and expose confirmed profiles when journaled.
 * @param options Admission, engine observation and optional restart state for this installation.
 * @param runner Scoped check operations used for qualification and removal.
 * @param pull Acquires only the pin selected during admission.
 * @returns Change admission and status backed by the same installation state.
 */
export const profileInstallation = (options: Options, runner: Runner, pull: Pull) => {
  const { recovery, callDocker } = options
  const readEngine = () => readDockerEngine(callDocker)
  let engine: Awaited<ReturnType<typeof readEngine>>
  let selected: { pin: Pin; arch: unknown }
  const profiles = new Map(recovery?.profiles().map((p) => [p.languageProfileId, p]))
  const admit: Parameters<typeof coordinateChanges>[1] = (req) => {
    if (!options.admitted()) return 'docker-unavailable'
    if (engine?.os !== 'linux' || !engine.version) return 'docker-unavailable'
    if (isRemoval(req)) return
    const { os, architecture: arch } = engine
    const pin = pins(os, arch, options.host).find(
      ({ language }) => ids[language] === req.languageProfileId,
    )
    if (!pin) return 'profile-not-found'
    selected = { pin, arch }
  }
  /**
   * Do not stage a qualification against a different engine platform than the one that admitted it.
   * @param request Newly admitted change; removals do not need a selected pin.
   * @param signal Bounds download, engine rechecks and qualification.
   * @param report Observer for this admitted change only.
   * @returns The qualification refusal, if any, or the removal result.
   */
  const apply: Parameters<typeof coordinateChanges>[2] = async (request, signal, report) => {
    if (isRemoval(request)) return runner.remove(request, report, profiles)
    const { pin, arch } = selected
    const confirmEngine = async () => {
      const current = await readEngine()
      signal.throwIfAborted()
      if (current?.os !== 'linux' || !current.version || current.architecture !== arch)
        throw new Error('Engine became unavailable or changed platform during qualification')
    }
    await pull(pin, signal)
    await confirmEngine()
    const { language } = pin
    const languageProfileId = ids[language]
    runner.select(languageProfileId)
    const reason = await qualify({
      runner,
      profile: { language, languageProfileId },
      signal,
      report,
      confirmEngine,
    })
    signal.throwIfAborted()
    profiles.set(languageProfileId, profileQualification(pin, reason))
    recovery?.stage([...profiles.values()])
    return reason
  }
  const changes = coordinateChanges(Object.values(ids), admit, apply, recovery)
  const admitProfileChange = async <T>(route: () => T | Promise<T>) => {
    engine = await readEngine()
    return route()
  }
  const status = () =>
    readEngineStatus({
      ...options,
      readActiveChangeId: changes.activeChangeId,
      readProfiles: recovery?.profiles ?? (() => [...profiles.values()]),
    })
  return { changes, admitProfileChange, status }
}
