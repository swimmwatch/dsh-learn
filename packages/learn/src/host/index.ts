import type { apply as applySqlite, Config as SqliteConfig } from '@deepseek-ai/dsh-storage-sqlite'
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

import { activatePrivateStore } from './storage/private-store.ts'
import { acquireProfileStore, PROFILE_GATE } from './storage/profile-store-lock.ts'
import { STORE_READINESS, StoreReadiness } from './storage/store-readiness.ts'

type Context = Parameters<typeof applySqlite>[0]
export const name = 'dsh-learn'
class DshLearnService extends TypertRemoteService {
  constructor(ctx: Context) {
    super(ctx, 'dshLearn', { namespace: name })
  }
}
function prepareGate(ctx: Context, readiness: StoreReadiness): void {
  let startup: Promise<void> | undefined
  ctx.effect(() => async () => {
    readiness.close()
    await startup
  })
  async function attempt(): Promise<void> {
    const attemptedAt = performance.now()
    readiness.report('opening')
    try {
      const profile: unknown = ctx.get('profileContext')
      const contended = await acquireProfileStore(profile, (databasePath, takeFresh, unlock) => {
        let failed = false
        let fresh: boolean | undefined
        const release = ctx.effect(() => unlock)
        const gateActive = (): boolean => !failed && ctx.get(PROFILE_GATE) === provider
        const provider = {
          databasePath,
          sqliteConfig(): SqliteConfig {
            if (!gateActive()) throw new Error('Private store gate is closed')
            fresh = false
            fresh = takeFresh(provider.fail)
            return { path: databasePath }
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
  readiness.attempt = () => void (startup = attempt())
  readiness.attempt()
}
/** @param ctx - owning Host context; private storage is optional. */
export function apply(ctx: Context): void {
  ctx.plugin(DshLearnService)
  const readiness = new StoreReadiness()
  ctx.provide(STORE_READINESS, readiness)
  activatePrivateStore(ctx, readiness)
  prepareGate(ctx, readiness)
}
