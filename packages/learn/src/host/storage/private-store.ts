import type { apply as applyDomain } from '@deepseek-ai/dsh-storage-domain'

import manifest from '../../../package.json' with { type: 'json' }
import { openNativeDomain } from './native-domain.ts'
import { PROFILE_GATE, STORE_OPEN } from './profile-store-lock.ts'
import { profileKey } from './record-formats.ts'
import { preservation } from './set-aside-record.ts'
import type { StoreReadiness } from './store-readiness.ts'
import { initializeStoreState } from './store-state.ts'

type Context = Parameters<typeof applyDomain>[0]
type Gate = { takeFreshness(): boolean; fail(): void }
type Assemble = (
  store: Awaited<ReturnType<typeof openNativeDomain>>,
  generation: Awaited<ReturnType<typeof initializeStoreState>>,
  logger: ReturnType<Context['logger']>,
) => object

/**
 * @param ctx The isolated Host that owns the lock and native route.
 * @param readiness The private readiness observer for this Host mount.
 * @param assemble Composes the feature using the opened store and established generation.
 */
export function activatePrivateStore(
  ctx: Context,
  readiness: StoreReadiness,
  assemble: Assemble,
): void {
  ctx.inject([PROFILE_GATE, 'storageDomain', STORE_OPEN], readiness.opened)
  ctx.inject([PROFILE_GATE, 'storage.backend.sqlite', 'storageDomain'], (child) => {
    const gate = child.get(PROFILE_GATE) as Gate
    const logger = child.logger('dsh-learn')
    const fresh = gate.takeFreshness()
    const lifetime = new AbortController()
    const stopped = (): boolean => lifetime.signal.aborted
    const report = logger.warn.bind(logger, 'Private store %o')
    const opening = openNativeDomain(child.storageDomain, report)
    const startup = (async () => {
      const store = await opening
      try {
        if (stopped()) return
        preservation.inspect(store.table('set_aside_records'), report)
        const generation = await initializeStoreState(
          store.table('store_state'),
          { pluginVersion: manifest.version, updatedAt: new Date().toISOString() },
          fresh,
        )
        if (generation.kind === 'missing' || generation.kind === 'unreadable')
          report({ table: 'store_state', key: profileKey, problem: generation.kind })
        if (!stopped()) child.provide(STORE_OPEN, assemble(store, generation, logger))
      } catch (error) {
        await store.close()
        throw error
      }
    })()
    // The failed gate drains its dependents before releasing the profile lock.
    void startup.catch(() => {
      if (!stopped()) gate.fail()
    })
    child.effect(() => async () => {
      lifetime.abort()
      await startup.catch(() => {})
      await opening.then(
        (store) => store.close(),
        () => {},
      )
    })
  })
}
