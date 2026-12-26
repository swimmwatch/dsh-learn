import type { RunnerChangeRequest } from './change-contract.ts'
import { checkRunner } from './check-run.ts'
import type { runDockerCheckCommand } from './docker-check-adapter.ts'
import { dockerCheckCleanup } from './docker-check-cleanup.ts'
import { dockerCheckCreate } from './docker-check-create.ts'
import { discoverDockerChecks } from './docker-check-discovery.ts'
import { dockerCheckStart } from './docker-check-streams.ts'
import { recoverInterruptedCheck } from './owned-cleanup.ts'
import { OWNERSHIP_LABELS } from './owned-objects.ts'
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
  const cleanup = dockerCheckCleanup(installationId, command)
  const rawCreate = dockerCheckCreate(installationId, command)
  const mark = `--label=${OWNERSHIP_LABELS.run}=`
  const create: typeof rawCreate = recovery
    ? (args) =>
        recovery.create(args.find((arg) => arg.startsWith(mark))?.slice(mark.length), () =>
          rawCreate(args),
        )
    : rawCreate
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
    report: (step: 'removing', runs: []) => void,
    profiles: Map<string, RunnerProfile>,
  ): Promise<undefined> => {
    const keep = [...profiles.values()].filter(
      (p) => request.kind === 'remove-profile' && p.languageProfileId !== request.languageProfileId,
    )
    const inactive = await runner.withInactive(async () => {
      report('removing', [])
      if (request.kind === 'remove-all') {
        const observed = await discoverDockerChecks(installationId, command)
        if (observed.kind !== 'known') throw new Error('Unconfirmed Docker check inventory')
        const result = await recoverInterruptedCheck(cleanup, installationId, observed.containers)
        if (result.failures.length) throw new Error('Unconfirmed Docker check cleanup')
      }
      // Pulled images are not owned. An installation mark alone does not link a check to a profile.
      recovery?.stage({ profiles: keep })
      await recovery?.save()
      profiles.clear()
      for (const profile of keep) profiles.set(profile.languageProfileId, profile)
    })
    if (!inactive) throw new Error('Unconfirmed check inactivity')
  }
  return { runner: Object.assign(runner, { remove }), reconcile }
}
