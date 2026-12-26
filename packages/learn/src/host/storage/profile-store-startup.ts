import type { apply as applySqlite, Config as SqliteConfig } from '@deepseek-ai/dsh-storage-sqlite'

import { acquireProfileStore, PROFILE_GATE } from './profile-store-lock.ts'
import type { StoreReadiness } from './store-readiness.ts'

/**
 * @param ctx The owning Host that holds the profile lock.
 * @param readiness The private store readiness observer for this mount.
 */
export async function attemptProfileStore(
  ctx: Parameters<typeof applySqlite>[0],
  readiness: StoreReadiness,
): Promise<void> {
  const attemptedAt = performance.now()
  readiness.report('opening')
  try {
    const profile: unknown = ctx.get('profileContext')
    const contended = await acquireProfileStore(profile, (path, takeFresh, unlock, directory) => {
      let failed = false
      let fresh: boolean | undefined
      const release = ctx.effect(() => unlock)
      const gateActive = (): boolean => !failed && ctx.get(PROFILE_GATE) === provider
      const provider = {
        databasePath: path,
        directory,
        sqliteConfig(): SqliteConfig {
          if (!gateActive()) throw new Error('Private store gate is closed')
          fresh = false
          fresh = takeFresh(provider.fail)
          return { path }
        },
        takeFreshness() {
          const observed = gateActive() && (fresh ?? takeFresh())
          fresh = undefined
          return observed
        },
        fail: () => {
          failed = true
          readiness.report('not-open')
          const closing = gate().finally(release)
          void closing.catch(() => {})
        },
      }
      readiness.gateActive = gateActive
      const gate = ctx.reflect.provide(PROFILE_GATE, provider)
    })
    if (contended) readiness.contended(attemptedAt)
  } catch {
    readiness.report('not-open')
  }
}
