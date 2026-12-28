import type { apply as applyDomain } from '@deepseek-ai/dsh-storage-domain'

import manifest from '../../../package.json' with { type: 'json' }
import { CourseWriteQueue } from './course-write-queue.ts'
import { openNativeDomain } from './native-domain.ts'
import type { OwnedDirectory } from './owned-directory-chain.ts'
import { PROFILE_GATE, STORE_OPEN } from './profile-store-lock.ts'
import { profileKey } from './record-formats.ts'
import { preservation } from './set-aside-record.ts'
import { prepareStartupRecovery, type StartupRecoveryPlan } from './startup-recovery.ts'
import type { StoreReadiness } from './store-readiness.ts'
import { initializeStoreState, type StoreGeneration, type StoreInventory } from './store-state.ts'

type Context = Parameters<typeof applyDomain>[0]
type Gate = { directory: OwnedDirectory; takeFreshness(): boolean; fail(): void }
type OpenStore = Awaited<ReturnType<typeof openNativeDomain>>
type Scope = { directory: OwnedDirectory; queue: CourseWriteQueue }
export type StoreAssembly = {
  store: OpenStore
  generation: StoreGeneration
  logger: ReturnType<Context['logger']>
  scope: Scope
}
export type Assemble = (
  store: StoreAssembly['store'],
  generation: StoreAssembly['generation'],
  logger: StoreAssembly['logger'],
  scope: StoreAssembly['scope'],
) => StartupRecoveryPlan

/**
 * @param ctx The isolated Host that owns the lock and native route.
 * @param readiness The private readiness observer for this Host mount.
 * @param assemble Composes the startup slots and the ready service.
 * @param finishPriorDeletions Continues acknowledged deletions under the locked old inventory.
 */
export function activatePrivateStore(
  ctx: Context,
  readiness: StoreReadiness,
  assemble: Assemble,
  finishPriorDeletions: (store: OpenStore, scope: Scope, prior: StoreInventory) => Promise<void>,
): void {
  ctx.inject([PROFILE_GATE, 'storageDomain', STORE_OPEN], readiness.opened)
  ctx.inject([PROFILE_GATE, 'storage.backend.sqlite', 'storageDomain'], (child) => {
    const gate = child.get(PROFILE_GATE) as Gate
    const logger = child.logger('dsh-learn')
    const fresh = gate.takeFreshness()
    const queue = new CourseWriteQueue()
    const scope = { directory: gate.directory, queue }
    const report = logger.warn.bind(logger, 'Private store %o')
    let store: OpenStore | undefined
    const startup = (async () => {
      const opened = await openNativeDomain(child.storageDomain, report)
      store = opened
      queue.signal.throwIfAborted()
      preservation.inspect(opened.table('set_aside_records'), report)
      const generation = await initializeStoreState(
        opened.table('store_state'),
        { pluginVersion: manifest.version, updatedAt: new Date().toISOString() },
        fresh,
        undefined,
        { signal: queue.signal, recover: (prior) => finishPriorDeletions(opened, scope, prior) },
      )
      if (generation.kind === 'missing' || generation.kind === 'unreadable')
        report({ table: 'store_state', key: profileKey, problem: generation.kind })
      const plan = assemble(opened, generation, logger, scope)
      const recovered = await prepareStartupRecovery(plan.steps, generation.kind, queue.signal)
      queue.signal.throwIfAborted()
      child.provide(STORE_OPEN, plan.service(recovered.eligibility))
      await recovered.removeLeftovers?.().catch(() => {
        report({ problem: 'leftover-removal-failed' })
      })
    })()
    // The failed gate drains its dependents before releasing the profile lock.
    void startup.catch(() => {
      if (!queue.signal.aborted) gate.fail()
    })
    child.effect(() => async () => {
      await Promise.all([startup.catch(() => {}), queue.dispose()])
      await store?.close()
    })
  })
}
