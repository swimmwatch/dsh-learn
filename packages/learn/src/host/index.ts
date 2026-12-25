import {
  type TypertHostContextResolver,
  TypertRemoteService,
} from '@deepseek-ai/dsh-typert-protocol'

import { acquireProfileStore, PROFILE_GATE, STORE_OPEN } from './storage/profile-store-lock.ts'
import { STORE_READINESS, StoreReadiness } from './storage/store-readiness.ts'

type Context = NonNullable<Awaited<ReturnType<TypertHostContextResolver>>>

/** Host half of DSH Learn. The Web client half owns the panel. */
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
        const release = ctx.effect(() => unlock)
        const gateActive = (): boolean => !failed && ctx.get(PROFILE_GATE) === provider
        const provider = {
          databasePath,
          takeFreshness: () => gateActive() && takeFresh(),
          fail() {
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
  readiness.attempt = () => {
    startup = attempt()
  }
  readiness.attempt()
}
/** @param ctx - owning Host context; private storage is optional. */
export function apply(ctx: Context): void {
  ctx.plugin(DshLearnService)
  const readiness = new StoreReadiness()
  ctx.provide(STORE_READINESS, readiness)
  ctx.inject([PROFILE_GATE, 'storageDomain', STORE_OPEN], readiness.opened)
  prepareGate(ctx, readiness)
}
