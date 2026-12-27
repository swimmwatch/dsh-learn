import assert from 'node:assert/strict'

import type { apply as applySqlite } from '@deepseek-ai/dsh-storage-sqlite'
import type { PeerScope } from '@deepseek-ai/dsh-typert-protocol'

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
  bindSourceSnapshot,
  createSourceService,
  inspectSourceInventory,
} from './materials/index.ts'
import {
  bindCourseFileAccess,
  bindProgramSnapshot,
  bindReadingCourseRecords,
  bindStepSnapshot,
  COURSE_FILE_PREFIX,
  createCourseFileHandler,
  createProgramService,
  createReading,
  createStepService,
  type createStoredText,
  fileAccessFailure,
  publishedStepAddressIssues,
  readModuleComposition,
  stepRequestIssues,
} from './reading/index.ts'
import { bindCourseLeftovers } from './reading/storage/bind-course-leftovers.ts'
import { DshLearnService } from './rpc.ts'
import { type BundleInventory, readSidebarAvailability } from './sidebar-availability.ts'
import { activatePrivateStore, type Assemble } from './storage/private-store.ts'
import { STORE_OPEN } from './storage/profile-store-lock.ts'
import { attemptProfileStore } from './storage/profile-store-startup.ts'
import { storageUnavailable } from './storage/store-error.ts'
import { STORE_READINESS, StoreReadiness } from './storage/store-readiness.ts'
import { openCourseFile } from './storage/stream-course-file.ts'
import type { FileLink, GetSourceRequest, GetStepRequest, SourceChip } from './types.ts'

type Context = Parameters<typeof applySqlite>[0]
// The optional public rc.4 WebServer registration port; no runtime WebServer dependency.
type WebServer = {
  register(route: {
    kind: 'prefix'
    path: string
    auth: 'required'
    resource(request: Request, peer?: PeerScope): Promise<Response>
  }): () => void
}
type ReadyStore = AuthoredCoursePort &
  ReturnType<typeof bindPublishedReads> &
  ReturnType<typeof bindCourseSnapshots> & {
    readProgramSnapshot: ReturnType<typeof bindProgramSnapshot>
  }
export const name = 'dsh-learn'

// In-process Cordis observers only; this is not a Remote stream or a journal.
const coursePublicationConfirmed = Symbol.for('dsh-learn/course-publication-confirmed')

function bindFileOpener(
  directory: Parameters<Assemble>[3]['directory'],
  queue: Parameters<Assemble>[3]['queue'],
) {
  return (file: Parameters<typeof openCourseFile>[2], signal: AbortSignal) => {
    const active = AbortSignal.any([queue.signal, signal])
    const open = async () => {
      const body = await openCourseFile(directory, file.courseId, file, active)
      if (active.aborted) {
        await body.dispose()
        active.throwIfAborted()
      }
      void queue.trackRead(body.closed)
      return body
    }
    return queue.trackRead(open())
  }
}

function bindPublishedReads(
  store: Parameters<Assemble>[0],
  report: Parameters<typeof bindStepSnapshot>[1],
  readers: Parameters<typeof bindStepSnapshot>[2],
  readText: ReturnType<typeof createStoredText>['read'],
  { directory, queue }: Parameters<Assemble>[3],
) {
  const steps = bindStepSnapshot(store, report, readers, readText)
  const materials = bindSourceSnapshot(store, report, directory)
  const files = bindCourseFileAccess(
    store,
    report,
    directory,
    bindFileOpener(directory, queue),
    (file) =>
      file.role === 'step-media'
        ? steps.readStructuredImageUse(file.courseId, file.fileId)
        : materials.readMaterialFileUse(file),
  )
  const sources = createSourceService({
    ...materials,
    findPublishedSource: steps.findPublishedSource,
    readCopyFile: (basis, fileId, signal) => files.readCopy(basis.courseId, fileId, signal),
  })
  const reading = createStepService<SourceChip, FileLink>({
    read: steps.readStep,
    projectFile: (courseId, fileId) => files.projectImage(courseId, fileId),
    projectSource: (...args) => sources.projectSourceChip(...args),
  })
  async function within<T>(
    courseId: string,
    operation: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ) {
    try {
      const value = await queue.within(courseId, operation, signal)
      signal?.throwIfAborted()
      queue.signal.throwIfAborted()
      assert(value !== undefined, 'Active course read did not return an outcome')
      return value
    } catch (error) {
      signal?.throwIfAborted()
      if (queue.signal.aborted) return { kind: 'storage-unavailable', reason: 'not-open' } as const
      return fileAccessFailure(error)
    }
  }
  return {
    courseFiles: {
      kind: 'ready' as const,
      opening: queue.signal,
      readCourse(courseId: string) {
        if (queue.signal.aborted) throw storageUnavailable('not-open', 'Course opening closed')
        return files.readCourse(courseId)
      },
    },
    getStep: (request: GetStepRequest, signal?: AbortSignal) =>
      within(request.courseId, (active) => reading.getStep(request, active), signal),
    getSource: (request: GetSourceRequest, signal?: AbortSignal) =>
      within(request.courseId, (active) => sources.getSource(request, active), signal),
  }
}

const assembleStore =
  (ctx: Context, changes: LibraryChanges): Assemble =>
  (store, generation, logger, { directory, queue }) => {
    const snapshots: Parameters<typeof createReading>[3] = (diagnose) => [
      bindCourseRecords(store, diagnose),
      bindDiagnosticRecords(store, diagnose),
      bindPlanVersions(store, diagnose),
      ...bindReadingCourseRecords(store, diagnose),
      bindCourseChanges(store, diagnose),
      ...inspectSourceInventory(store, diagnose).readers,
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
        const { admission, commit, readAuthoredCourse, readStoredText } = authored.ready(
          eligibility,
          available,
        )
        const published = bindPublishedReads(store, report, readers, readStoredText, {
          directory,
          queue,
        })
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
          ...published,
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
  const courseFile = createCourseFileHandler(
    (signal) => readReady(signal, (store) => Promise.resolve(store.courseFiles)),
    fileAccessFailure,
  )
  ctx.inject(['webServer'], (scope) => {
    const web = scope.get('webServer') as WebServer
    const lifetime = new AbortController()
    const unregister = web.register({
      kind: 'prefix',
      path: COURSE_FILE_PREFIX,
      auth: 'required',
      resource(request, peer) {
        const signals = peer
          ? [request.signal, lifetime.signal, peer.signal]
          : [request.signal, lifetime.signal]
        return courseFile(new Request(request, { signal: AbortSignal.any(signals) }), peer)
      },
    })
    return () => {
      unregister()
      lifetime.abort()
    }
  })
  ctx.plugin(DshLearnService, {
    changes,
    library,
    program,
    reading: {
      async getStep(request, signal) {
        signal?.throwIfAborted()
        const issues = stepRequestIssues(request)
        if (issues.length) return { kind: 'invalid-input', issues }
        return readReady(signal, (store) => store.getStep(request, signal))
      },
      async getSource(request, signal) {
        signal?.throwIfAborted()
        const issues = publishedStepAddressIssues(request)
        if (issues.length) return { kind: 'invalid-input', issues }
        return readReady(signal, (store) => store.getSource(request, signal))
      },
    },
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
