import type { apply as applySqlite } from '@deepseek-ai/dsh-storage-sqlite'

import {
  type AuthoredCoursePort,
  bindCourseChanges,
  bindPlanVersions,
  CourseOperationFailure,
  readPlanVersion,
} from './authoring/index.ts'
import { decideCourseDeletion } from './authoring/service/decide-course-deletion.ts'
import { finishCourseDeletion } from './authoring/service/finish-course-deletion.ts'
import { linkCourseConversation } from './authoring/service/link-course-conversation.ts'
import { publishCourseContent } from './authoring/service/publish-course-content.ts'
import { updateCourse } from './authoring/service/update-course.ts'
import { bindAuthoredPublication } from './authoring/storage/bind-authored-publication.ts'
import { bindCourseDeletionCleanup } from './authoring/storage/cleanup-course-deletion.ts'
import { bindCourseAgentRecords } from './authoring/storage/course-agent-records.ts'
import {
  bindCourseConversationLinks,
  bindCourseLinkFacts,
} from './authoring/storage/course-conversation-links.ts'
import { bindCourseDeletionDecision } from './authoring/storage/course-deletion-decision.ts'
import { bindCourseDeletionStatus } from './authoring/storage/course-deletion-status.ts'
import { bindCourseUpdate } from './authoring/storage/course-update.ts'
import { inspectPublicationInventory } from './authoring/storage/publication-inventory.ts'
import {
  bindNativeCourseConversations,
  describeCourseDeletion,
} from './authoring/tools/course-conversation-facts.ts'
import {
  type CourseDeletionReplies,
  registerCourseDeletionReplies,
} from './authoring/tools/course-deletion-reply.ts'
import { bindCourseDiscard } from './authoring/tools/course-deletion-tool.ts'
import { bindCourseLinkTool, bindCourseUpdateTool } from './authoring/tools/course-write-tools.ts'
import { LIBRARY_CHANGES, LibraryChanges } from './library/events/index.ts'
import {
  bindAgentCourseListSnapshot,
  bindCourseRecords,
  bindCourseSnapshots,
  bindDiagnosticRecords,
  createLibraryService,
} from './library/index.ts'
import { CourseToolError } from './library/tools/course-tool-error.ts'
import { bindCourseToolOperations } from './library/tools/course-tool-operations.ts'
import {
  type CourseOperations,
  type CourseToolCaller,
  registerCourseTools,
} from './library/tools/register-course-tools.ts'
import {
  bindAgentCourseReader,
  bindAgentCourseSnapshot,
  bindProgramSnapshot,
  bindReadingCourseRecords,
  createProgramService,
  createReading,
  readModuleComposition,
} from './reading/index.ts'
import { bindCourseLeftovers } from './reading/storage/bind-course-leftovers.ts'
import {
  bindCourseDeletionFileRemoval,
  bindCourseDeletionFiles,
} from './reading/storage/course-deletion-files.ts'
import { DshLearnService } from './rpc.ts'
import { type BundleInventory, readSidebarAvailability } from './sidebar-availability.ts'
import { createGenerationFence } from './storage/generation-fence.ts'
import { activatePrivateStore, type Assemble } from './storage/private-store.ts'
import { STORE_OPEN } from './storage/profile-store-lock.ts'
import { attemptProfileStore } from './storage/profile-store-startup.ts'
import { createRecordWriter } from './storage/record-writer.ts'
import type { CourseChangeEligibility } from './storage/startup-recovery.ts'
import { StoreError } from './storage/store-error.ts'
import { STORE_READINESS, StoreReadiness } from './storage/store-readiness.ts'

type Context = Parameters<typeof applySqlite>[0]
type ReadyStore = AuthoredCoursePort &
  ReturnType<typeof bindCourseSnapshots> & {
    readProgramSnapshot: ReturnType<typeof bindProgramSnapshot>
    replace: ReturnType<typeof createReading>['replace']
    agent: CourseOperations
  }
export const name = 'dsh-learn'

// In-process Cordis observers only; this is not a Remote stream or a journal.
const coursePublicationConfirmed = Symbol.for('dsh-learn/course-publication-confirmed')

function composeCourseAgent(
  ctx: Context,
  changes: LibraryChanges,
  afterReply: CourseDeletionReplies,
  store: Parameters<Assemble>[0],
  generation: Parameters<Assemble>[1],
  report: Parameters<typeof bindCourseSnapshots>[1],
  { directory, queue }: Parameters<Assemble>[3],
) {
  const native = bindNativeCourseConversations(ctx)
  const capture = bindCourseDeletionFiles(directory)
  const remove = bindCourseDeletionFileRemoval(directory)
  const cleanup = bindCourseDeletionCleanup(store, queue, capture, remove)
  const status = bindCourseDeletionStatus(cleanup)
  const writer = createRecordWriter(
    store,
    createGenerationFence(generation),
    (courseId) => inspectPublicationInventory(store).course(courseId).scope,
  )
  const { readLinks, hasCourseLink, otherCourseTitles } = bindCourseLinkFacts(
    store,
    report,
    status.readPending,
  )
  const finish = finishCourseDeletion(cleanup, {
    // There are no background course workers or persisted panel selection at this milestone.
    stopCourseWork: () => Promise.resolve(),
    clearLastSelectionIf: () => Promise.resolve(),
    archiveConversation: native.archive,
  })
  const deciding = bindCourseDeletionDecision(
    store,
    capture,
    queue,
    writer,
    status.noteUnknownDecision,
  )
  const decide = decideCourseDeletion(
    { ...deciding, read: status.read },
    describeCourseDeletion(native, otherCourseTitles),
  )
  const isLive = (agent: CourseToolCaller['agent']) => ctx.agents.get(agent.session.id) === agent
  const discard = bindCourseDiscard({
    decide,
    finish: (ack) => finish.live(ack),
    afterReply,
    checkLive: isLive,
    confirmed: changes.courseRemoved,
    signal: queue.signal,
  })
  const list = bindAgentCourseListSnapshot(store, report, {
    plan: readPlanVersion,
    composition: readModuleComposition,
    agentRecords: bindCourseAgentRecords,
    pendingDeletionCourseIds: status.capturePendingIds,
  })
  const detail = bindAgentCourseReader({
    readSnapshot: bindAgentCourseSnapshot(store, readLinks, status.readPending),
    readConversations: native.read,
  })
  return {
    status,
    recover: finish.recover,
    operations: (eligibility: CourseChangeEligibility) => {
      const update = updateCourse(
        bindCourseUpdate(writer, directory, eligibility, queue, status.readPending),
        queue,
        // Shared profile preferences are introduced by onboarding (Task 14).
        () => null,
      )
      const links = bindCourseConversationLinks(store, writer, queue, {
        readPending: status.readPending,
        canChangeCourse: (id) => eligibility.canChangeCourse(id),
      })
      const link = linkCourseConversation(links, native.read)
      return bindCourseToolOperations({
        list,
        detail,
        update: bindCourseUpdateTool(update, detail, changes.courseUpdated),
        link: bindCourseLinkTool(link),
        discard,
        hasCourseLink,
        isLive,
        lifetime: queue.signal,
      })
    },
  }
}

const assembleStore =
  (ctx: Context, changes: LibraryChanges, afterReply: CourseDeletionReplies): Assemble =>
  (store, generation, logger, scope) => {
    const { directory, queue } = scope
    const snapshots: Parameters<typeof createReading>[3] = (diagnose) => [
      bindCourseRecords(store, diagnose),
      bindDiagnosticRecords(store, diagnose),
      bindPlanVersions(store, diagnose),
      ...bindReadingCourseRecords(store, diagnose),
      bindCourseChanges(store, diagnose),
    ]
    const authored = bindAuthoredPublication(store, generation, directory)
    const report: Parameters<typeof bindCourseSnapshots>[1] = ({ table, problem }) => {
      logger.warn('Private store %o', { table, problem })
    }
    const { status, recover, operations } = composeCourseAgent(
      ctx,
      changes,
      afterReply,
      store,
      generation,
      report,
      scope,
    )
    const { readPending, allowChanges } = status
    const publication = authored.steps[2]
    const leftover = bindCourseLeftovers(store, scope, snapshots)
    return {
      steps: {
        1: recover,
        2: {
          ...publication,
          courses: () => [...publication.courses()].filter((id) => !readPending(id)),
        },
        6: (eligibility, signal) => leftover(allowChanges(eligibility), signal),
      },
      service(eligibility) {
        const reading = createReading(store, generation, logger, snapshots)
        const readers = { plan: readPlanVersion, composition: readModuleComposition }
        const courses = bindCourseSnapshots(
          store,
          report,
          readers,
          status.capturePendingIds,
          readPending,
        )
        const readProgramSnapshot = bindProgramSnapshot(store, report, readers, readPending)
        const available = () => !queue.signal.aborted
        const guarded = allowChanges(eligibility)
        const { admission, commit, readAuthoredCourse } = authored.ready(guarded, available)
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
        const replace = reading.replace
        return Object.assign(reading, guarded, {
          publishCourseContent: publish,
          // Keep the lock through complete-text reads, including during shutdown.
          readAuthoredCourse: (id) =>
            queue.within(id, () =>
              readPending(id)?.basis === 'damaged'
                ? Promise.resolve(undefined)
                : readAuthoredCourse(id),
            ),
          async replace(
            value: Parameters<typeof replace>[0],
            preserveAt?: string,
            signal?: AbortSignal,
          ) {
            const cancelled = { kind: 'cancelled' } as const
            const result = await queue.within(
              value.courseId,
              (active) =>
                readPending(value.courseId)
                  ? Promise.resolve(cancelled)
                  : replace(value, preserveAt, active),
              signal,
            )
            return result ?? cancelled
          },
          ...courses,
          readProgramSnapshot,
          agent: operations(eligibility),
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
  const replies = registerCourseDeletionReplies(ctx)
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
  activatePrivateStore(ctx, readiness, assembleStore(ctx, changes, replies.reserve))
  async function agentCall<T>(use: (agent: CourseOperations) => T | Promise<T>): Promise<T> {
    try {
      const result = await useStore(async (store) => use(store.agent))
      if (result.kind === 'ready') return result.value
      throw new CourseToolError(result)
    } catch (error) {
      if (error instanceof StoreError || error instanceof CourseOperationFailure)
        throw new CourseToolError(error.outcome)
      throw error
    }
  }
  ctx.inject(['tools', 'skills', 'systemPrompt', 'agents'], (scope) =>
    registerCourseTools(scope, {
      list: (...args) => agentCall((agent) => agent.list(...args)),
      course: (...args) => agentCall((agent) => agent.course(...args)),
      update: (...args) => agentCall((agent) => agent.update(...args)),
      link: (...args) => agentCall((agent) => agent.link(...args)),
      discard: (...args) => agentCall((agent) => agent.discard(...args)),
      hasCourseLink: (...args) => agentCall((agent) => agent.hasCourseLink(...args)),
      onStoreReady: readiness.onReady,
      prepareReplyStep: replies.prepareStep,
    }),
  )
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
