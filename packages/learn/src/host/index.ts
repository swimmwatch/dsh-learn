import type { apply as applySqlite } from '@deepseek-ai/dsh-storage-sqlite'
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

import { bindCourseChanges, bindPlanVersions } from './authoring/index.ts'
import { recoverCourseChanges } from './authoring/storage/recover-course-changes.ts'
import { bindCourseRecords } from './library/index.ts'
import { bindReadingCourseRecords, createReading } from './reading/index.ts'
import { activatePrivateStore } from './storage/private-store.ts'
import { attemptProfileStore } from './storage/profile-store-startup.ts'
import type { CourseChangeEligibility } from './storage/startup-recovery.ts'
import { STORE_READINESS, StoreReadiness } from './storage/store-readiness.ts'

type Context = Parameters<typeof applySqlite>[0]
export const name = 'dsh-learn'
class DshLearnService extends TypertRemoteService {
  constructor(ctx: Context) {
    super(ctx, 'dshLearn', { namespace: name })
  }
}

type ReadingInputs = Parameters<typeof createReading>

function assembleStore(
  store: Parameters<typeof recoverCourseChanges>[0],
  generation: ReadingInputs[1],
  logger: ReadingInputs[2],
) {
  return {
    steps: {
      2: {
        *courses() {
          for (const [id] of store.table('courses').entries()) yield id
        },
        recover: (id: string) => recoverCourseChanges(store, generation, id),
      },
    },
    service(eligibility: CourseChangeEligibility) {
      const reading = createReading(store, generation, logger, (diagnose) => [
        bindCourseRecords(store, diagnose),
        bindPlanVersions(store, diagnose),
        ...bindReadingCourseRecords(store, diagnose),
        bindCourseChanges(store, diagnose),
      ])
      return Object.assign(reading, eligibility)
    },
  }
}

/** @param ctx - owning Host context; private storage is optional. */
export async function apply(ctx: Context): Promise<void> {
  ctx.plugin(DshLearnService)
  const readiness = new StoreReadiness()
  ctx.provide(STORE_READINESS, readiness)
  activatePrivateStore(ctx, readiness, assembleStore)
  let startup: Promise<void> | undefined
  ctx.effect(() => async () => {
    readiness.close()
    await startup
  })
  readiness.attempt = () => void (startup = attemptProfileStore(ctx, readiness))
  readiness.attempt()
  // Let Loader settle after the lock attempt, not after the storage route opens.
  await startup
}
