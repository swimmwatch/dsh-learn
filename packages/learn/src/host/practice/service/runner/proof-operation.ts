import { BOUNDARY_FIXTURE } from './boundary-fixture.ts'
import { checkOutput } from './check-output.ts'
import type { ContainerRunner } from './container-run.ts'
import {
  type DockerCheckDriver,
  type DockerReportDriver,
  shellContainerArgs,
} from './docker-engine.ts'
import type { InventoryObject, OwnedObject } from './owned-objects.ts'
import { boundaryVerdicts } from './proof-evidence.ts'
import type { RunnerLanguage } from './runner-profiles.ts'

export type CheckOperation = Pick<DockerCheckDriver, 'create' | 'start'> &
  Partial<Pick<DockerCheckDriver, 'inspect'>>
type Execute = (
  operation: CheckOperation,
  ...args: Parameters<ContainerRunner['run']>
) => ReturnType<ContainerRunner['run']>

const OWNERSHIP = ['kind', 'id', 'installationId', 'runId'] as const

export const proofRunner =
  (driver: DockerReportDriver, execute: Execute) =>
  async (language: RunnerLanguage, runId: string) => {
    let completed:
      { container: OwnedObject; read: ReturnType<typeof checkOutput>['proof'] } | undefined
    let inspected: InventoryObject | undefined
    const operation: CheckOperation = {
      create: (args) => driver.create(shellContainerArgs(args, [BOUNDARY_FIXTURE, 'proof', runId])),
      start: async (container, bounds, started, exited) => {
        const output = checkOutput(bounds)
        const confirmed = { started: false, exited: false }
        const onStarted = () => {
          confirmed.started = true
          started()
        }
        const state = await driver.startCheck(container, onStarted, {
          stdin: [],
          stdout: output.stdout,
          stderr: output.stderr,
          exited: () => {
            confirmed.exited = confirmed.started
            exited()
          },
        })
        if (confirmed.exited && !state.oomKilled && state.exitCode === 0)
          completed = { container, read: output.proof }
      },
      // Capture the existing scoped cleanup inspection, not requested settings.
      inspect: async (target) => {
        inspected = await driver.inspect(target)
        return inspected
      },
    }
    const { outcome, failures } = await execute(operation, language, runId)
    const owner = completed?.container
    const observed = inspected
    const exact = owner && observed && OWNERSHIP.every((key) => owner[key] === observed[key])
    if (outcome.kind !== 'completed' || !exact) {
      return { evidence: boundaryVerdicts(undefined, undefined), failures }
    }
    const evidence = boundaryVerdicts(completed?.read(runId), observed.dockerExposure)
    return { evidence, failures }
  }
