import type { apply as applySqlite } from '@deepseek-ai/dsh-storage-sqlite'

import {
  type AuthoredCoursePort,
  bindCourseChanges,
  bindPlanVersions,
  readPlanVersion,
} from './authoring/index.ts'
import { publishCourseContent } from './authoring/service/publish-course-content.ts'
import { bindAuthoredPublication } from './authoring/storage/bind-authored-publication.ts'
import { LIBRARY_CHANGES, LibraryChanges } from './library/events/index.ts'
import {
  bindCourseRecords,
  bindCourseSnapshots,
  bindDiagnosticRecords,
  createLibraryService,
} from './library/index.ts'
import {
  bindProgramSnapshot,
  bindReadingCourseRecords,
  createProgramService,
  createReading,
  readModuleComposition,
} from './reading/index.ts'
import { bindCourseLeftovers } from './reading/storage/bind-course-leftovers.ts'
import { DshLearnService } from './rpc.ts'
import { type BundleInventory, readSidebarAvailability } from './sidebar-availability.ts'
import { activatePrivateStore, type Assemble } from './storage/private-store.ts'
import { STORE_OPEN } from './storage/profile-store-lock.ts'
import { attemptProfileStore } from './storage/profile-store-startup.ts'
import { STORE_READINESS, StoreReadiness } from './storage/store-readiness.ts'

type Context = Parameters<typeof applySqlite>[0]
type ReadyStore = AuthoredCoursePort &
  ReturnType<typeof bindCourseSnapshots> & {
    readProgramSnapshot: ReturnType<typeof bindProgramSnapshot>
  }
export const name = 'dsh-learn'

// In-process Cordis observers only; this is not a Remote stream or a journal.
const coursePublicationConfirmed = Symbol.for('dsh-learn/course-publication-confirmed')

const assembleStore =
  (ctx: Context, changes: LibraryChanges): Assemble =>
  (store, generation, logger, { directory, queue }) => {
    const snapshots: Parameters<typeof createReading>[3] = (diagnose) => [
      bindCourseRecords(store, diagnose),
      bindDiagnosticRecords(store, diagnose),
      bindPlanVersions(store, diagnose),
      ...bindReadingCourseRecords(store, diagnose),
      bindCourseChanges(store, diagnose),
    ]
    const authored = bindAuthoredPublication(store, generation, directory)
    return {
      steps: { ...authored.steps, 6: bindCourseLeftovers(store, { directory, queue }, snapshots) },
      service(eligibility) {
        const reading = createReading(store, generation, logger, snapshots)
        const report: Parameters<typeof bindCourseSnapshots>[1] = ({ table, problem }) => {
          logger.warn('Private store %o', { table, problem })
        }
        const readers = { plan: readPlanVersion, composition: readModuleComposition }
        const courses = bindCourseSnapshots(store, report, readers)
        const readProgramSnapshot = bindProgramSnapshot(store, report, readers)
        const available = () => !queue.signal.aborted
        const { admission, commit, readAuthoredCourse } = authored.ready(eligibility, available)
        const publish = publishCourseContent(
          admission,
          queue,
          commit,
          (courseId, changeNumber, invalidation) => {
            changes.publish(invalidation)
            return ctx.parallel(
              coursePublicationConfirmed,
              Object.freeze({ courseId, changeNumber }),
            )
          },
        )
        return Object.assign(reading, eligibility, {
          publishCourseContent: publish,
          // Keep the lock through complete-text reads, including during shutdown.
          readAuthoredCourse: (id) => queue.within(id, () => readAuthoredCourse(id)),
          ...courses,
          readProgramSnapshot,
        } satisfies ReadyStore)
      },
    }
  }

/** @param ctx - owning Host context; private storage is optional. */
export async function apply(ctx: Context): Promise<void> {
  const readiness = new StoreReadiness()
  const changes = new LibraryChanges()
  const useStore = <T>(use: (store: ReadyStore) => Promise<T>) =>
    readiness.useReady(() => ctx.get(STORE_OPEN) as ReadyStore | undefined, use)
  const readReady = async <T>(
    signal: AbortSignal | undefined,
    read: (store: ReadyStore) => Promise<T>,
  ) => {
    const snapshot = await useStore((store) => {
      signal?.throwIfAborted()
      return read(store)
    })
    return snapshot.kind === 'ready' ? snapshot.value : snapshot
  }
  const library = createLibraryService(
    (signal) => readReady(signal, (store) => store.readCourseListSnapshot()),
    (courseId, signal) => readReady(signal, (store) => store.readCourseSnapshot(courseId)),
  )
  const program = createProgramService((courseId, signal) =>
    readReady(signal, (store) => store.readProgramSnapshot(courseId)),
  )
  ctx.plugin(DshLearnService, {
    changes,
    library,
    program,
    readSidebarAvailability: () =>
      readSidebarAvailability(ctx.get('pluginManager') as BundleInventory | undefined),
    useStore: async (use) => {
      const result = await useStore(use)
      return result.kind === 'ready' ? result.value : undefined
    },
  })
  ctx.provide(LIBRARY_CHANGES, changes)
  ctx.provide(STORE_READINESS, readiness)
  activatePrivateStore(ctx, readiness, assembleStore(ctx, changes))
  let startup: Promise<void> | undefined
  ctx.effect(() => async () => {
    changes.dispose()
    readiness.close()
    await startup
  })
  readiness.attempt = () => void (startup = attemptProfileStore(ctx, readiness))
  readiness.attempt()
  // Let Loader settle after the lock attempt, not after the storage route opens.
  await startup
}
