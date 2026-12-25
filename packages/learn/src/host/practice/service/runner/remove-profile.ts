import { checkRunner } from './check-run.ts'
import type { runDockerCheckCommand } from './docker-check-adapter.ts'
import { dockerCheckCleanup } from './docker-check-cleanup.ts'
import { dockerCheckCreate } from './docker-check-create.ts'
import { discoverDockerChecks } from './docker-check-discovery.ts'
import { dockerCheckStart } from './docker-check-streams.ts'
import { recoverInterruptedCheck } from './owned-cleanup.ts'
import type { RunnerRecovery } from './restore-runner-state.ts'
export const ownedCheckScope = (
  installationId: string,
  command: typeof runDockerCheckCommand,
  launch: NonNullable<Parameters<typeof dockerCheckStart>[1]>,
  recovery: RunnerRecovery,
) => {
  const cleanup = dockerCheckCleanup(installationId, command)
  const rawCreate = dockerCheckCreate(installationId, command)
  const create: typeof rawCreate = recovery
    ? (args) => recovery.create(() => rawCreate(args))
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
    })
    return settled
  }
  return { runner, reconcile }
}
