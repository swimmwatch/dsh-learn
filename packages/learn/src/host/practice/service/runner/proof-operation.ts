import { boundaryFixture } from './boundary-fixture.ts'
import type { ContainerRunner } from './container-run.ts'
import type { DockerCheckDriver, DockerReportDriver } from './docker-engine.ts'
import { shellContainerArgs } from './docker-engine.ts'
import { confirmsSignalStop, matchesOwnership } from './owned-objects.ts'
import { boundaryVerdicts } from './proof-evidence.ts'
import { proofStart } from './proof-start.ts'
import { deadlineFixture, resourceFixture, resourceVerdicts, verdict } from './resource-fixture.ts'
import type { RunnerLanguage } from './runner-profiles.ts'

export type CheckOperation = Pick<DockerCheckDriver, 'create' | 'start'> &
  Partial<Pick<DockerCheckDriver, 'inspect'>>
type Run = ContainerRunner['run']
type Execute = (operation: CheckOperation, ...args: Parameters<Run>) => ReturnType<Run>
const fixtures = { resources: resourceFixture, deadline: deadlineFixture }
export const proofRunner =
  (driver: DockerReportDriver, execute: Execute) =>
  async (language: RunnerLanguage, runId: string, mode?: 'resources' | 'deadline') => {
    const { start, inspect, capture } = proofStart(driver, mode === 'resources')
    const fixture = mode ? fixtures[mode] : () => boundaryFixture()
    const operation: CheckOperation = {
      create: (args) =>
        driver.create(shellContainerArgs(args, [fixture(language), 'proof', runId])),
      start,
      inspect,
    }
    const result = await execute(operation, language, runId)
    const { outcome, failures } = result
    const { owner, inventory, completed, ipcReady } = capture
    const exact = !!owner && matchesOwnership(owner, inventory)
    const usable = exact && outcome.kind === 'completed' ? completed : undefined
    const timeStopped = () => {
      const receipt = 'deadlineStop' in result ? result.deadlineStop : undefined
      return exact && outcome.kind === 'limit' && confirmsSignalStop(owner, receipt)
    }
    const ipcVerified =
      ipcReady === true && inventory?.dockerExposure?.ipcNamespaceIsolated === true
    const finish = () => {
      const exposure = usable && inventory?.dockerExposure
      if (mode === 'resources') return resourceVerdicts(usable?.resources(runId), ipcVerified)
      if (mode !== 'deadline') return boundaryVerdicts(usable?.proof(runId), exposure)
      return [verdict('time', timeStopped() ? 'observed' : usable ? 'contrary' : 'unavailable')]
    }
    return { evidence: finish(), failures }
  }
