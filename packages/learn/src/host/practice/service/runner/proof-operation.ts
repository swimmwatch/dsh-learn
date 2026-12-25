import { boundaryFixture } from './boundary-fixture.ts'
import { checkOutput } from './check-output.ts'
import type { ContainerRunner } from './container-run.ts'
import {
  type DockerCheckDriver,
  type DockerReportDriver,
  shellContainerArgs,
} from './docker-engine.ts'
import type { InventoryObject, OwnedObject } from './owned-objects.ts'
import { boundaryVerdicts } from './proof-evidence.ts'
import { deadlineFixture, resourceFixture, resourceVerdicts, verdict } from './resource-fixture.ts'
import type { RunnerLanguage } from './runner-profiles.ts'

export type CheckOperation = Pick<DockerCheckDriver, 'create' | 'start'> &
  Partial<Pick<DockerCheckDriver, 'inspect'>>
type Run = ContainerRunner['run']
type Execute = (operation: CheckOperation, ...args: Parameters<Run>) => ReturnType<Run>
const OWNERSHIP = ['kind', 'id', 'installationId', 'runId'] as const
const fixtures = {
  boundary: () => boundaryFixture(),
  resources: resourceFixture,
  deadline: deadlineFixture,
}
export const proofRunner =
  (driver: DockerReportDriver, execute: Execute) =>
  async (language: RunnerLanguage, runId: string, mode?: 'resources' | 'deadline') => {
    const observed: { owner?: OwnedObject; inventory: InventoryObject | undefined } = {
      inventory: undefined,
    }
    let completed: ReturnType<typeof checkOutput> | undefined
    const fixture = fixtures[mode ?? 'boundary']
    const operation: CheckOperation = {
      create: (args) =>
        driver.create(shellContainerArgs(args, [fixture(language), 'proof', runId])),
      start: async (container, bounds, started, exited) => {
        const output = checkOutput(bounds)
        const notifications = { exited: false }
        const notify = () => {
          observed.owner = container
          started()
        }
        const state = await driver.startCheck(container, notify, {
          stdin: [],
          stdout: output.stdout,
          stderr: output.stderr,
          exited: () => {
            notifications.exited = !!observed.owner
            exited()
          },
        })
        if (notifications.exited && !state.oomKilled && state.exitCode === 0) completed = output
      },
      inspect: async (target) => (observed.inventory = await driver.inspect(target)),
    }
    const { outcome, failures } = await execute(operation, language, runId)
    const { owner, inventory } = observed
    const exact = owner && inventory && OWNERSHIP.every((key) => owner[key] === inventory[key])
    const usable = exact && outcome.kind === 'completed' ? completed : undefined
    const stopped = failures.every(({ operation }) => operation !== 'stop')
    const time = exact && outcome.kind === 'limit' && stopped
    const finish = () => {
      if (mode === 'resources') return resourceVerdicts(usable?.resources(runId))
      if (mode !== 'deadline')
        return boundaryVerdicts(usable?.proof(runId), usable && inventory?.dockerExposure)
      return [verdict('time', time ? 'observed' : usable ? 'contrary' : 'unavailable')]
    }
    return { evidence: finish(), failures }
  }
