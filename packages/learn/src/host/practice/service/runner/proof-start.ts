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
    if (resources && !matchesOwnership(container, await driver.inspect(container))) return
    const output = checkOutput(bounds)
    const notifications = { exited: false }
    let authorize!: (allowed: boolean) => void
    const authorization = new Promise<boolean>((resolve) => {
      authorize = resolve
    })
    async function* fixtureInput() {
      if ((await authorization) && !notifications.exited) {
        capture.ipcReady = true
        yield Buffer.from(`${IPC_FIXTURE_AUTHORIZATION}\n`)
      }
    }
    const notify = (runningWithPrivateIpc?: boolean) => {
      capture.owner = container
      started()
      authorize(runningWithPrivateIpc === true)
    }
    try {
      const state = await driver.startCheck(container, notify, {
        stdin: [],
        ...(resources && { deferredStdin: fixtureInput() }),
        stdout: output.stdout,
        stderr: output.stderr,
        exited: () => {
          notifications.exited = !!capture.owner
          authorize(false)
          exited()
        },
      })
      if (notifications.exited && !state.oomKilled && state.exitCode === 0)
        capture.completed = output
    } finally {
      notifications.exited = true
      authorize(false)
    }
  }
  const inspect: DockerCheckDriver['inspect'] = async (target) =>
    (capture.inventory = await driver.inspect(target))
  return { start, inspect, capture }
}
