import type { DockerReportDriver } from './docker-engine.ts'
import type { ObjectInventory } from './owned-objects.ts'

// Preserve the existing attachment drain only for exit known before native stop dispatch.
export const reportStop = (driver: DockerReportDriver) => {
  let exited = false
  let natural = false
  let drained = Promise.resolve(undefined)
  const start: DockerReportDriver['startCheck'] = (container, started, io) => {
    const notify = () => {
      exited = true
      io.exited()
    }
    const attachment = driver.startCheck(container, started, { ...io, exited: notify })
    drained = attachment.then(
      () => undefined,
      () => undefined,
    )
    return attachment
  }
  const inventory: ObjectInventory = {
    inspect: driver.inspect.bind(driver),
    remove: driver.remove.bind(driver),
    stop: (owner) =>
      driver.stop(owner, (running) => {
        natural = !running || exited
        return natural ? drained : undefined
      }),
  }
  return { start, inventory, natural: () => natural }
}
