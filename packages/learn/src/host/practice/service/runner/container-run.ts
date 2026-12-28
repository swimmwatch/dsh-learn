import { type CheckCeilings, containerSettings } from './container-settings.ts'
import { ContainerStop, type Interruption } from './container-stop.ts'
import type { DockerCheckDriver } from './docker-engine.ts'
import { cleanupOwnedObjects } from './owned-cleanup.ts'
import type { ObjectInventory, ObjectRef, OwnedObject } from './owned-objects.ts'
import { deadlineEvidence } from './owned-objects.ts'
import type { RunnerLanguage } from './runner-profiles.ts'

const FAILED = { kind: 'failed', reason: 'interrupted' } as const
const COMPLETED = { kind: 'completed' } as const
type RunOptions = CheckCeilings & { deadlineInventory?: ObjectInventory }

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

  /**
   * Once the container ID is known, confirmed inactivity releases the slot even if removal fails.
   * A rejected create can release it without that proof; the Docker creator fences an uncertain
   * dispatch separately.
   * @param language Selects the shipped image and resource bounds.
   * @param runId Ownership identity shared by creation, stop and cleanup.
   * @param options Tighter caller ceilings and optional deadline-specific evidence reader.
   * @returns A run outcome with independent cleanup failures and available stop evidence.
   */
  async run(language: RunnerLanguage, runId: string, options: RunOptions = {}) {
    if (this.active) return { outcome: { kind: 'busy' } as const, failures: [] }
    const { deadlineInventory, ...ceilings } = options
    const settings = containerSettings(language, this.installationId, runId, ceilings)
    if (!settings) return { outcome: FAILED, failures: [] }
    const stop = new ContainerStop()
    this.active = { runId, stop }
    const targets: ObjectRef[] = []
    let inactive = true
    let deadline: ReturnType<typeof deadlineEvidence> = {}
    let outcome: typeof FAILED | typeof COMPLETED | Interruption
    let owner: OwnedObject | undefined
    try {
      const id = await this.driver.create(settings.args)
      inactive = false
      if (!id) throw new Error('Missing container ID')
      const container = { kind: 'container', id, runId } as const
      targets.push(container)
      const owned = { ...container, installationId: this.installationId }
      owner = owned
      const start = this.driver.start.bind(this.driver, owned, settings.streams)
      outcome = (await stop.within(start, settings.timeMs)) ?? COMPLETED
    } catch {
      outcome = FAILED
    }
    outcome = stop.finish(outcome)
    const inventory = outcome.kind === 'limit' ? (deadlineInventory ?? this.driver) : this.driver
    const result = await cleanupOwnedObjects(inventory, this.installationId, targets, outcome, {
      deadlinePending: stop.deadlinePending.bind(stop),
      onInactive(evidence, eligible) {
        inactive = true
        if (eligible && evidence && owner) deadline = deadlineEvidence(owner, evidence)
      },
    })
    // Admission depends on termination, not removal.
    if (inactive) this.active = undefined
    return { ...result, ...deadline }
  }
}
