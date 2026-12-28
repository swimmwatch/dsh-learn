import { checkReport } from './check-report.ts'
import { ContainerRunner } from './container-run.ts'
import type { CheckLaunch, DockerReportDriver } from './docker-engine.ts'
const busy = () => ({ outcome: { kind: 'busy' } as const, failures: [] })
const notActive = () => Promise.reject(new Error('No active check'))
const IDLE: CheckLaunch = { create: notActive, start: notActive }
/**
 * Serialize attachment ownership and cleanup: a settled promise alone does not prove inactivity.
 * @param driver Creation, attachment and exact-object reconciliation ports.
 * @param installationId Ownership identity for the runner's only check slot.
 * @returns Check operations and an inactivity fence that prevents new admission during cleanup.
 */
export const checkRunner = (driver: DockerReportDriver, installationId: string) => {
  let active = IDLE
  let pending: ReturnType<ContainerRunner['run']> | undefined
  let fenced = false
  const lifecycle = new ContainerRunner(
    {
      create: (args) => active.create(args),
      start: (...args) => active.start(...args),
      inspect: driver.inspect.bind(driver),
      stop: driver.stop.bind(driver),
      remove: driver.remove.bind(driver),
    },
    installationId,
  )
  const unavailable = () => fenced || active !== IDLE || !lifecycle.isInactive()
  function execute(operation: CheckLaunch, ...args: Parameters<ContainerRunner['run']>) {
    active = operation
    pending = lifecycle.run(...args).finally(() => {
      active = IDLE
      pending = undefined
    })
    return pending
  }
  const report = checkReport(driver, execute)
  return {
    stop: lifecycle.stop.bind(lifecycle),
    run: (...args: Parameters<typeof report>) =>
      unavailable() ? Promise.resolve(busy()) : report(...args),
    async withInactive(action: () => Promise<void>): Promise<boolean> {
      if (fenced) return false
      fenced = true
      try {
        await pending
        if (!lifecycle.isInactive()) return false
        await action()
        return true
      } finally {
        fenced = false
      }
    },
  }
}
