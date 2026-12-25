import { type CheckCeilings, containerSettings } from './container-settings.ts'
import { ContainerStop, type Interruption } from './container-stop.ts'
import type { DockerCheckDriver } from './docker-engine.ts'
import { cleanupOwnedObjects } from './owned-cleanup.ts'
import type { ObjectRef } from './owned-objects.ts'
import type { RunnerLanguage } from './runner-profiles.ts'

const FAILED = { kind: 'failed', reason: 'interrupted' } as const
const COMPLETED = { kind: 'completed' } as const

/** Owns the check slot for one runner installation. */
export class ContainerRunner {
  private active: { runId: string; stop: ContainerStop } | undefined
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
    let inactive = true
    let outcome: typeof FAILED | typeof COMPLETED | Interruption
    try {
      const id = await this.driver.create(settings.args)
      inactive = false
      if (!id) throw new Error('Missing container ID')
      const container = { kind: 'container', id, runId } as const
      targets.push(container)
      const owned = { ...container, installationId: this.installationId }
      const start = (onStarted: () => void, onExited: () => void) =>
        this.driver.start(owned, settings.streams, onStarted, onExited)
      outcome = (await stop.within(start, settings.timeMs)) ?? COMPLETED
    } catch {
      outcome = FAILED
    }
    outcome = stop.finish(outcome)
    const confirmInactive = () => {
      inactive = true
    }
    const result = await cleanupOwnedObjects(
      this.driver,
      this.installationId,
      targets,
      outcome,
      confirmInactive,
    )
    // Admission depends on termination, not removal.
    if (inactive) this.active = undefined
    return result
  }
}
