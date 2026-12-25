import { checkReport } from './check-report.ts'
import { ContainerRunner } from './container-run.ts'
import type { DockerReportDriver } from './docker-engine.ts'
import { type CheckOperation, proofRunner } from './proof-operation.ts'
const busy = () => ({ outcome: { kind: 'busy' } as const, failures: [] })
const notActive = () => Promise.reject(new Error('No active check'))
const IDLE: CheckOperation = { create: notActive, start: notActive }
export const checkRunner = (driver: DockerReportDriver, installationId: string) => {
  let active = IDLE
  let pending: ReturnType<ContainerRunner['run']> | undefined
  let fenced = false
  const lifecycle = new ContainerRunner(
    {
      create: (args) => active.create(args),
      start: (...args) => active.start(...args),
      inspect: (target) => active.inspect?.(target) ?? driver.inspect(target),
      stop: driver.stop.bind(driver),
      remove: driver.remove.bind(driver),
    },
    installationId,
  )
  const unavailable = () => fenced || active !== IDLE || !lifecycle.isInactive()
  function execute(operation: CheckOperation, ...args: Parameters<ContainerRunner['run']>) {
    if (unavailable()) return Promise.resolve(busy())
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
    runProof: proofRunner(driver, execute),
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
