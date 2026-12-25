import { checkOutput } from './check-output.ts'
import type { DockerCheckDriver, DockerReportDriver } from './docker-engine.ts'
import { IPC_FIXTURE_AUTHORIZATION } from './ipc-fixture.ts'
import { type InventoryObject, matchesOwnership, type OwnedObject } from './owned-objects.ts'

export const proofStart = (driver: DockerReportDriver, resources: boolean) => {
  const capture: {
    owner?: OwnedObject
    inventory?: InventoryObject | undefined
    completed?: ReturnType<typeof checkOutput>
    ipcReady?: boolean
  } = {}
  const start: DockerCheckDriver['start'] = async (container, bounds, started, exited) => {
    if (resources) {
      const preflight = await driver.inspect(container)
      if (!matchesOwnership(container, preflight)) return
      capture.ipcReady = preflight.dockerExposure?.ipcNamespaceIsolated === true
    }
    const output = checkOutput(bounds)
    const notifications = { exited: false }
    const notify = () => {
      capture.owner = container
      started()
    }
    const state = await driver.startCheck(container, notify, {
      stdin: capture.ipcReady ? [Buffer.from(`${IPC_FIXTURE_AUTHORIZATION}\n`)] : [],
      stdout: output.stdout,
      stderr: output.stderr,
      exited: () => {
        notifications.exited = !!capture.owner
        exited()
      },
    })
    if (notifications.exited && !state.oomKilled && state.exitCode === 0) capture.completed = output
  }
  const inspect: DockerCheckDriver['inspect'] = async (target) =>
    (capture.inventory = await driver.inspect(target))
  return { start, inspect, capture }
}
