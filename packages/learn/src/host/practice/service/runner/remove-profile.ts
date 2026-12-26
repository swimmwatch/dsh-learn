import type { RunnerChangeRequest } from './change-contract.ts'
import type { reportRemoval } from './change-observation.ts'
import { trackCheckProfiles } from './check-profile-scope.ts'
import { checkRunner } from './check-run.ts'
import type { runDockerCheckCommand } from './docker-check-adapter.ts'
import { dockerCheckCleanup } from './docker-check-cleanup.ts'
import { dockerCheckCreate } from './docker-check-create.ts'
import { discoverDockerChecks } from './docker-check-discovery.ts'
import { dockerCheckStart } from './docker-check-streams.ts'
import { recoverInterruptedCheck } from './owned-cleanup.ts'
import type { RunnerRecovery } from './restore-runner-state.ts'
import type { RunnerProfile } from './status-contract.ts'

type Removal = RunnerChangeRequest & { kind: 'remove-all' | 'remove-profile' }
export const isRemoval = (request: RunnerChangeRequest): request is Removal =>
  request.kind === 'remove-all' || request.kind === 'remove-profile'
export const ownedCheckScope = (
  installationId: string,
  command: typeof runDockerCheckCommand,
  launch: NonNullable<Parameters<typeof dockerCheckStart>[1]>,
  recovery: RunnerRecovery,
) => {
  const scope = trackCheckProfiles(dockerCheckCleanup(installationId, command), recovery?.create)
  const cleanup = scope.inventory
  const create = dockerCheckCreate(installationId, command, scope.invoke)
  const startCheck = dockerCheckStart(command, launch)
  const runner = checkRunner({ ...cleanup, create, startCheck }, installationId)
  const reconcile = async () => {
    let settled = false
    await runner.withInactive(async () => {
      const observed = await discoverDockerChecks(installationId, command)
      if (observed.kind !== 'known') return
      const result = await recoverInterruptedCheck(cleanup, installationId, observed.containers)
      settled = result.failures.length === 0
      if (settled) await recovery?.settle(observed.containers.map(({ runId }) => runId))
    })
    return settled
  }
  const remove = async (
    request: Removal,
    report: ReturnType<typeof reportRemoval>,
    profiles: Map<string, RunnerProfile>,
  ): Promise<undefined> => {
    const keep = [...profiles.values()].filter(
      (p) => request.kind === 'remove-profile' && p.languageProfileId !== request.languageProfileId,
    )
    const inactive = await runner.withInactive(async () => {
      report('removing', [])
      if (create.blocked()) throw new Error('Unresolved Docker create')
      const observed = await discoverDockerChecks(installationId, command)
      if (observed.kind !== 'known') throw new Error('Unconfirmed Docker check inventory')
      const owned =
        request.kind === 'remove-all'
          ? observed.containers
          : scope.forProfile(observed.containers, request.languageProfileId)
      const result = await recoverInterruptedCheck(cleanup, installationId, owned)
      if (result.failures.length) throw new Error('Unconfirmed Docker check cleanup')
      await report.confirmRemoval(keep)
      profiles.clear()
      for (const profile of keep) profiles.set(profile.languageProfileId, profile)
    })
    if (!inactive) throw new Error('Unconfirmed check inactivity')
  }
  return { runner: Object.assign(runner, { remove, select: scope.select }), reconcile }
}
