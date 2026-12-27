import type { apply as applySqlite } from '@deepseek-ai/dsh-storage-sqlite'
import { z } from 'zod'

import {
  type AuthoredCoursePort,
  bindCourseChanges,
  bindPlanVersions,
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
import { bindCourseConversationLinks } from './authoring/storage/course-conversation-links.ts'
import { bindCourseDeletionDecision } from './authoring/storage/course-deletion-decision.ts'
import { bindCourseUpdate } from './authoring/storage/course-update.ts'
import { inspectPublicationInventory } from './authoring/storage/publication-inventory.ts'
import { bindArchiveCourseConversation } from './authoring/tools/archive-course-conversation.ts'
import { bindCourseConversationFacts } from './authoring/tools/course-conversation-facts.ts'
import { prepareCourseDeletionQuestion } from './authoring/tools/course-question.ts'
import { readCourseIcon } from './authoring/tools/read-course-icon.ts'
import { LIBRARY_CHANGES, LibraryChanges } from './library/events/index.ts'
import {
  bindAgentCourseListSnapshot,
  bindCourseListSnapshot,
  bindCourseRecords,
  bindDiagnosticRecords,
  createLibraryService,
  listAgentCourses,
} from './library/index.ts'
import { CourseToolError } from './library/tools/course-tool-error.ts'
import {
  type CourseOperations,
  type CourseToolCaller,
  registerCourseTools,
} from './library/tools/register-course-tools.ts'
import {
  bindAgentCourseSnapshot,
  bindProgramSnapshot,
  bindReadingCourseRecords,
  createProgramService,
  createReading,
  readAgentCourse,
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
import { storageUnavailable, StoreError } from './storage/store-error.ts'
import { STORE_READINESS, StoreReadiness } from './storage/store-readiness.ts'

type Context = Parameters<typeof applySqlite>[0]
type Agent = CourseToolCaller['agent']
type Session = Agent['session']
type NativeProfile = Parameters<typeof bindCourseConversationFacts<Session['header']>>[0]
type Workspace = NativeProfile['workspaceRegistry'] &
  Parameters<typeof bindArchiveCourseConversation>[0]
type Register = (caller: CourseToolCaller) => {
  afterReply(cleanup: Cleanup): void
  release(): void
}
type Cleanup = () => Promise<unknown>
type ReadyStore = AuthoredCoursePort & {
  readCourseListSnapshot: ReturnType<typeof bindCourseListSnapshot>
  readProgramSnapshot: ReturnType<typeof bindProgramSnapshot>
  replace: ReturnType<typeof createReading>['replace']
  agent: CourseOperations
}
export const name = 'dsh-learn'

// In-process Cordis observers only; this is not a Remote stream or a journal.
const coursePublicationConfirmed = Symbol.for('dsh-learn/course-publication-confirmed')

function registerReplyEffects(ctx: Context): Register {
  type Gate = { delivered(): void }
  const pending = new WeakMap<Session, Map<CourseToolCaller['rootCallId'], Set<Gate>>>()
  ctx.on('session/event', (session, event) => {
    if (event.type !== 'tool/result') return
    const calls = pending.get(session)
    const id = event.data.message.toolCallId
    const gates = calls?.get(id)
    if (!gates) return
    calls?.delete(id)
    for (const gate of gates) gate.delivered()
  })
  return ({ agent: { session }, rootCallId }) => {
    const calls = pending.get(session) ?? new Map<CourseToolCaller['rootCallId'], Set<Gate>>()
    pending.set(session, calls)
    const gates = calls.get(rootCallId) ?? new Set<Gate>()
    calls.set(rootCallId, gates)
    let replied = false
    let effect: Cleanup | undefined
    const run = (cleanup: Cleanup) =>
      void cleanup().catch(() => {
        ctx.logger('dsh-learn').warn('Confirmed course cleanup did not complete')
      })
    const gate = {
      delivered() {
        replied = true
        if (effect) run(effect)
      },
    }
    gates.add(gate)
    return {
      afterReply(cleanup) {
        // PTC emits the outer model call's tool/result. Cancellation can settle it early.
        if (replied) run(cleanup)
        else effect = cleanup
      },
      release() {
        if (effect) return
        gates.delete(gate)
        if (gates.size === 0 && calls.get(rootCallId) === gates) calls.delete(rootCallId)
      },
    }
  }
}

function profileConversations(ctx: Context) {
  const workspace = () => ctx.get('workspaceRegistry') as Workspace | undefined
  const read: ReturnType<typeof bindCourseConversationFacts> = (ids, signal) => {
    const sessionQuery = ctx.get('sessionQuery') as NativeProfile['sessionQuery'] | undefined
    const workspaceRegistry = workspace()
    if (!sessionQuery || !workspaceRegistry) return Promise.resolve(new Map())
    const sessionProjections = ctx.get('sessionProjections') as NativeProfile['sessionProjections']
    const facts = bindCourseConversationFacts<Session['header']>({
      sessionQuery,
      workspaceRegistry,
      ...(sessionProjections && { sessionProjections }),
    })
    return facts(ids, signal)
  }
  return { read, workspace }
}

function nativeIcon(agent: Agent, address: string, signal: AbortSignal) {
  type Services = Parameters<typeof readCourseIcon<Agent, { targetKey: string }>>[0]
  const fs = agent.ctx.get('fs') as Services['fs']
  const workingDirectory = agent.ctx.get('workingDirectory') as Services['workingDirectory']
  return readCourseIcon({ fs, workingDirectory }, agent, address, signal)
}

const localePreference = z.object({ preference: z.string() })

function listLocale(ctx: Context) {
  type Settings = { describe(options: { redactSecrets: true }): { ns: string; value: unknown }[] }
  const settings = ctx.get('settings') as Settings | undefined
  const locale = settings?.describe({ redactSecrets: true }).find(({ ns }) => ns === 'locale')
  return localePreference.safeParse(locale?.value).data?.preference ?? 'en'
}

function composeCourseAgent(
  ctx: Context,
  changes: LibraryChanges,
  register: Register,
  store: Parameters<Assemble>[0],
  generation: Parameters<Assemble>[1],
  report: Parameters<typeof bindCourseListSnapshot>[1],
  scope: Parameters<Assemble>[3],
) {
  const { directory, queue } = scope
  const { read, workspace } = profileConversations(ctx)
  const capture = bindCourseDeletionFiles(directory)
  const remove = bindCourseDeletionFileRemoval(directory)
  const cleanup = bindCourseDeletionCleanup(store, queue, capture, remove)
  const uncertain = new Set<string>()
  const readPending = (id: string) => {
    const pending = cleanup.readPending(id)
    if (!pending && uncertain.has(id))
      throw storageUnavailable('read-failed', 'Хранилище недоступно.')
    return pending
  }
  const writer = createRecordWriter(
    store,
    createGenerationFence(generation),
    (courseId) => inspectPublicationInventory(store).course(courseId).scope,
  )
  const readLinks = () => bindCourseAgentRecords(store, report).conversationLinks.entries()
  function* linkedCourses(sessionId: string) {
    const courses = bindCourseRecords(store, report)
    for (const [, record] of readLinks()) {
      if (record.kind !== 'readable' || record.data.sessionId !== sessionId) continue
      const { courseId } = record.data
      const course = courses.read(courseId)
      if (course.kind !== 'readable' || course.data.state === 'deleting') continue
      if (!readPending(courseId)) yield course.data
    }
  }
  const archiveAvailable = () => typeof workspace()?.archiveSession === 'function'
  const finish = finishCourseDeletion(cleanup, {
    // At this milestone the queue already drains all course writes; no background course
    // workers or persisted panel selection exist. The window consumes course-removed instead.
    stopCourseWork: () => Promise.resolve(),
    clearLastSelectionIf: () => Promise.resolve(),
    archiveConversation(id, signal) {
      const registry = workspace()
      if (registry) return bindArchiveCourseConversation(registry, read)(id, signal)
      return Promise.resolve({ kind: 'failed', title: null, reason: 'conversation-unavailable' })
    },
  })
  const deciding = bindCourseDeletionDecision(store, capture, queue, writer, (id) => {
    uncertain.add(id)
  })
  const decide = decideCourseDeletion(
    {
      ...deciding,
      read(id) {
        const current = cleanup.read(id)
        if (current.kind !== 'course-deleting' && uncertain.has(id))
          return { kind: 'storage-unavailable', reason: 'read-failed' }
        return current
      },
    },
    async (courseId, ids) => {
      const metadata = await read(ids, queue.signal)
      return {
        archiveSupported: archiveAvailable(),
        conversations: ids.map((sessionId) => {
          const fact = metadata.get(sessionId)
          return {
            sessionId,
            title: fact?.title ?? null,
            canArchive: fact?.available === true,
            otherCourseTitles: [...linkedCourses(sessionId)]
              .filter((course) => course.courseId !== courseId)
              .map((course) => course.title),
          }
        }),
        operations: [],
        sentExternally: false,
        charged: false,
      }
    },
  )
  const asking = new Set<string>()
  function unavailable(reason: 'subagent' | 'no-live-agent'): never {
    throw new CourseToolError({ kind: 'confirmation-unavailable', reason })
  }
  const live = (agent: Agent) => ctx.agents.get(agent.session.id) === agent
  const ordinary = (agent: Agent) => agent.session.header.origin !== 'subagent'
  const checkLive = (agent: Agent) => {
    if (!live(agent)) unavailable('no-live-agent')
  }
  const decideOnce = async (courseId: string, caller: CourseToolCaller) => {
    const { agent, callId, signal } = caller
    if (!ordinary(agent)) unavailable('subagent')
    if (asking.has(courseId)) return { kind: 'no-answer' } as const
    asking.add(courseId)
    try {
      return await decide(courseId, {
        caller: () => (live(agent) ? { sessionId: agent.session.id, callId } : undefined),
        prepare: (preview) =>
          prepareCourseDeletionQuestion({
            agent,
            preview,
            signal,
            userQuestions: agent.ctx.get('userQuestions') as Parameters<
              typeof prepareCourseDeletionQuestion<Agent>
            >[0]['userQuestions'],
          }),
        signal,
      })
    } finally {
      asking.delete(courseId)
    }
  }
  const discard: CourseOperations['discard'] = async ({ courseId }, caller) => {
    const reply = register(caller)
    try {
      const decision = await decideOnce(courseId, caller)
      switch (decision.kind) {
        case 'decided': {
          changes.publish({ topic: 'course-removed', courseId })
          changes.publish({ topic: 'library' })
          const result = await finish.live(decision.acknowledgement)
          if (result.kind === 'ready') reply.afterReply(() => result.cleanup())
          return { result: 'applied', failedSessions: result.failedSessions }
        }
        case 'declined':
        case 'no-answer':
          return { result: decision.kind, failedSessions: [] }
        case 'course-changed':
        case 'consequences-changed':
          return { result: 'course-changed', failedSessions: [] }
        case 'already-applied':
          throw new CourseToolError({ kind: 'TOOL_OUTCOME_UNKNOWN' })
        default:
          throw new CourseToolError(decision)
      }
    } finally {
      reply.release()
    }
  }
  return {
    cleanup,
    readPending,
    recover: finish.recover,
    operations: (eligibility: CourseChangeEligibility): CourseOperations => {
      const readList = bindAgentCourseListSnapshot(store, report, {
        plan: readPlanVersion,
        composition: readModuleComposition,
        agentRecords: bindCourseAgentRecords,
        pendingDeletionCourseIds: () => new Set(cleanup.pendingCourseIds()),
      })
      const readSnapshot = bindAgentCourseSnapshot(store, readLinks, readPending)
      const detail = (
        request: Parameters<typeof readAgentCourse>[0],
        agent: Agent,
        signal: AbortSignal,
      ) =>
        readAgentCourse(
          request,
          {
            sessionId: agent.session.id,
            chatModelProvider: agent.model.current()?.provider ?? null,
          },
          { readSnapshot, readConversations: read },
          signal,
        )
      const update = updateCourse(
        bindCourseUpdate(writer, directory, eligibility, queue, readPending),
        queue,
        // The shared profile preferences are introduced by onboarding (Task 14).
        () => null,
      )
      const links = bindCourseConversationLinks(store, writer, queue)
      const link = linkCourseConversation(
        {
          ...links,
          inspect(courseId, sessionId) {
            const pending = readPending(courseId)
            if (pending)
              return { kind: 'course-deleting', courseId, lastFailure: pending.lastFailure }
            if (!eligibility.canChangeCourse(courseId))
              throw new CourseToolError({ kind: 'storage-unavailable', reason: 'read-failed' })
            return links.inspect(courseId, sessionId)
          },
        },
        read,
      )
      return {
        async list(request, { agent }) {
          checkLive(agent)
          const outcome = await listAgentCourses(readList, request, listLocale(agent.ctx))
          if (outcome.kind !== 'page') throw new CourseToolError(outcome)
          return outcome.page
        },
        async course(request, { agent, signal }) {
          checkLive(agent)
          const outcome = await detail(request, agent, signal)
          if (outcome.kind !== 'course') throw new CourseToolError(outcome)
          return outcome.view
        },
        async update(request, { agent, signal }) {
          checkLive(agent)
          const result = await update(
            request,
            {
              sessionId: agent.session.id,
              loadIcon: (path, active) => nativeIcon(agent, path, active),
              readback: (courseId, active) => detail({ courseId }, agent, active),
            },
            signal,
          )
          if (result.kind !== 'readback') throw new CourseToolError(result)
          if (result.acknowledged) changes.publish({ topic: 'course', ...result.acknowledged })
          if (result.readback.kind !== 'course') throw new CourseToolError(result.readback)
          return result.readback.view
        },
        async link(request, { agent, signal }) {
          checkLive(agent)
          if (!ordinary(agent)) unavailable('subagent')
          const outcome = await link(request, agent.session.id, signal)
          if (outcome.kind !== 'linked') throw new CourseToolError(outcome)
          return outcome.conversation
        },
        discard,
        hasCourseLink(id, signal) {
          signal.throwIfAborted()
          return linkedCourses(id).next().done !== true
        },
      }
    },
  }
}

const assembleStore =
  (ctx: Context, changes: LibraryChanges, register: Register): Assemble =>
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
    const report: Parameters<typeof bindCourseListSnapshot>[1] = ({ table, problem }) => {
      logger.warn('Private store %o', { table, problem })
    }
    const { cleanup, readPending, recover, operations } = composeCourseAgent(
      ctx,
      changes,
      register,
      store,
      generation,
      report,
      scope,
    )
    const allowed = (eligibility: CourseChangeEligibility): CourseChangeEligibility => ({
      canChangeCourse: (id) => !readPending(id) && eligibility.canChangeCourse(id),
    })
    const publication = authored.steps[2]
    const leftover = bindCourseLeftovers(store, scope, snapshots)
    return {
      steps: {
        1: recover,
        2: {
          ...publication,
          courses: () => [...publication.courses()].filter((id) => !readPending(id)),
        },
        6: (eligibility, signal) => leftover(allowed(eligibility), signal),
      },
      service(eligibility) {
        const reading = createReading(store, generation, logger, snapshots)
        const readers = { plan: readPlanVersion, composition: readModuleComposition }
        const readCourseListSnapshot = bindCourseListSnapshot(store, report, readers)
        const readProgramSnapshot = bindProgramSnapshot(store, report, readers)
        const available = () => !queue.signal.aborted
        const guarded = allowed(eligibility)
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
          async readCourseListSnapshot() {
            const snapshot = await readCourseListSnapshot()
            if (snapshot.kind !== 'snapshot') return snapshot
            try {
              const pending = new Set(cleanup.pendingCourseIds())
              return {
                ...snapshot,
                courses: snapshot.courses.filter(({ courseId }) => !pending.has(courseId)),
                unreadable: snapshot.unreadable.filter(({ courseId }) => !pending.has(courseId)),
              }
            } catch {
              return { kind: 'storage-unavailable', reason: 'read-failed' }
            }
          },
          async readProgramSnapshot(courseId) {
            try {
              const pending = readPending(courseId)
              if (pending)
                return {
                  kind: 'course-deleting',
                  courseId,
                  cleanupFailed: pending.lastFailure !== null,
                }
            } catch {
              return { kind: 'storage-unavailable', reason: 'read-failed' }
            }
            return readProgramSnapshot(courseId)
          },
          agent: operations(guarded),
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
  const register = registerReplyEffects(ctx)
  const library = createLibraryService(async (signal) => {
    const snapshot = await useStore((store) => {
      signal?.throwIfAborted()
      return store.readCourseListSnapshot()
    })
    return snapshot.kind === 'ready' ? snapshot.value : snapshot
  })
  const program = createProgramService(async (courseId, signal) => {
    const snapshot = await useStore((store) => {
      signal?.throwIfAborted()
      return store.readProgramSnapshot(courseId)
    })
    return snapshot.kind === 'ready' ? snapshot.value : snapshot
  })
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
  activatePrivateStore(ctx, readiness, assembleStore(ctx, changes, register))
  async function agentCall<T>(use: (agent: CourseOperations) => T | Promise<T>): Promise<T> {
    try {
      const result = await useStore(async (store) => use(store.agent))
      if (result.kind === 'ready') return result.value
      throw new CourseToolError(result)
    } catch (error) {
      if (error instanceof StoreError) throw new CourseToolError(error.outcome)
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
