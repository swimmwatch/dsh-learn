import { type CheckCeilings, containerSettings } from './container-settings.ts'
import { ContainerStop, type Interruption } from './container-stop.ts'
import type { DockerCheckDriver } from './docker-engine.ts'
import { cleanupOwnedObjects } from './owned-cleanup.ts'
import {
  confirmsSignalStop,
  type ObjectRef,
  type OwnedObject,
  type StopReceipt,
} from './owned-objects.ts'
import type { RunnerLanguage } from './runner-profiles.ts'

const FAILED = { kind: 'failed', reason: 'interrupted' } as const
const COMPLETED = { kind: 'completed' } as const

/** Owns the check slot for one runner installation. */
export class ContainerRunner {
  private active: { runId: string; stop: ContainerStop } | undefined
  readonly isInactive = () => this.active === undefined
  private readonly driver: DockerCheckDriver
  private readonly installationId: string

  constructor(driver: DockerCheckDriver, installationId: string) {
    this.driver = driver
    this.installationId = installationId
  }

  stop(runId: string): boolean {
    return this.active?.runId === runId && this.active.stop.request()
  }

  async run(language: RunnerLanguage, runId: string, ceilings: CheckCeilings = {}) {
    if (this.active) return { outcome: { kind: 'busy' } as const, failures: [] }
    const settings = containerSettings(language, this.installationId, runId, ceilings)
    if (!settings) return { outcome: FAILED, failures: [] }
    const stop = new ContainerStop()
    this.active = { runId, stop }
    const targets: ObjectRef[] = []
    const cleanup: { inactive: boolean; deadlineStop?: StopReceipt } = { inactive: true }
    let outcome: typeof FAILED | typeof COMPLETED | Interruption
    let owner: OwnedObject | undefined
    try {
      const id = await this.driver.create(settings.args)
      cleanup.inactive = false
      if (!id) throw new Error('Missing container ID')
      const container = { kind: 'container', id, runId } as const
      targets.push(container)
      const owned = { ...container, installationId: this.installationId }
      owner = owned
      const start = (onStarted: () => void, onExited: () => void) =>
        this.driver.start(owned, settings.streams, onStarted, onExited)
      outcome = (await stop.within(start, settings.timeMs)) ?? COMPLETED
    } catch {
      outcome = FAILED
    }
    outcome = stop.finish(outcome)
    const result = await cleanupOwnedObjects(this.driver, this.installationId, targets, outcome, {
      deadlinePending: stop.deadlinePending.bind(stop),
      onInactive(receipt, eligible) {
        cleanup.inactive = true
        if (eligible && receipt && owner && confirmsSignalStop(owner, receipt))
          cleanup.deadlineStop = receipt
      },
    })
    // Admission depends on termination, not removal.
    if (cleanup.inactive) this.active = undefined
    return cleanup.deadlineStop ? { ...result, deadlineStop: cleanup.deadlineStop } : result
  }
}
