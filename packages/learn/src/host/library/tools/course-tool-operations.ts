import { isDeepStrictEqual } from 'node:util'

import { isVolatile } from '@deepseek-ai/cosmokit'

import type {
  bindCourseDiscard,
  bindCourseLinkTool,
  bindCourseUpdateTool,
  CourseConversationFacts,
  createCourseDraft,
  createCourseLearnerProfile,
  ReadCourseOpeningMessage,
  startDiagnostic,
  updateDiagnostic,
} from '../../authoring/index.ts'
import type { bindReadBuildOperations, bindStopKnowledgeBase } from '../../materials/index.ts'
import type { createPracticeChoice } from '../../practice/index.ts'
import type { bindAgentCourseReader } from '../../reading/index.ts'
import { listAgentCourses } from '../service/list-agent-courses.ts'
import type { readDiagnosticHistory } from '../service/read-diagnostic-history.ts'
import { CourseToolError } from './course-tool-error.ts'
import type { CourseOperations, CourseToolCaller } from './register-course-tools.ts'

type Agent = CourseToolCaller['agent']
type Scope = Agent['ctx']
type LocaleEntry = { fiber?: Pick<Scope['fiber'], 'uid' | 'effectiveConfig'> }
type LocaleLoader = { store: { include?: { subtree?: { store: { locale?: LocaleEntry } } } } }
const FALLBACK_LOCALE = 'en'

function collatorLocale(preference: unknown) {
  if (typeof preference !== 'string') return FALLBACK_LOCALE
  try {
    return Intl.Collator.supportedLocalesOf(preference)[0] ?? FALLBACK_LOCALE
  } catch {
    // The DSH setting accepts BCP 47-style strings, some of which Intl rejects.
    return FALLBACK_LOCALE
  }
}

function localePreference(config: unknown): unknown {
  if (typeof config !== 'object' || config === null || !('preference' in config)) return undefined
  const preference = config.preference
  return isVolatile(preference) ? preference.get() : undefined
}

function listLocale(ctx: Scope) {
  // The Host has the locale Config row; the resolved browser locale is Client-only.
  const loader = ctx.get('loader') as LocaleLoader | undefined
  const entry = loader?.store.include?.subtree?.store.locale
  const fiber = entry?.fiber
  const config = fiber?.uid ? fiber.effectiveConfig : undefined
  return collatorLocale(localePreference(config))
}

interface ReadyCoursePorts {
  list: Parameters<typeof listAgentCourses>[0]
  detail: ReturnType<typeof bindAgentCourseReader>
  diagnostic(courseId: string): ReturnType<typeof readDiagnosticHistory>
  buildOperations: ReturnType<typeof bindReadBuildOperations>
  stopBuild: ReturnType<typeof bindStopKnowledgeBase>
  create: ReturnType<typeof createCourseDraft>
  readOpening: ReadCourseOpeningMessage
  readConversations: CourseConversationFacts
  update: ReturnType<typeof bindCourseUpdateTool>
  link: ReturnType<typeof bindCourseLinkTool>
  discard: ReturnType<typeof bindCourseDiscard>
  practice: ReturnType<typeof createPracticeChoice>
  learnerContext: Pick<ReturnType<typeof createCourseLearnerProfile>, 'read' | 'write'>
  startDiagnostic: ReturnType<typeof startDiagnostic>
  updateDiagnostic: ReturnType<typeof updateDiagnostic>
  hasCourseLink(id: string): boolean
  isLive(agent: Agent): boolean
  lifetime: AbortSignal
}

type ProfileOutcome = Awaited<ReturnType<ReadyCoursePorts['practice' | 'learnerContext']['write']>>
export type ProfileView = Extract<ProfileOutcome, { kind: 'view' }>['view']

function profileResult(
  outcome: ProfileOutcome,
  entity: 'practice-choice' | 'learner-context',
): ProfileView {
  if (outcome.kind === 'view') return outcome.view
  if (outcome.kind === 'unreadable' || outcome.kind === 'course-block-acknowledged')
    throw new CourseToolError({
      kind: 'content-unavailable',
      entity,
      id: '',
      reason: outcome.reason,
      courseBlockAcknowledged: outcome.kind === 'course-block-acknowledged',
    })
  throw new CourseToolError(outcome)
}

/**
 * @param ports The typed native course workflows, all bound to one ready store.
 * @returns Operations with one tool-facing refusal form.
 */
export function bindCourseToolOperations(ports: ReadyCoursePorts): CourseOperations {
  function live(caller: CourseToolCaller): CourseToolCaller {
    if (!ports.isLive(caller.agent))
      throw new CourseToolError({ kind: 'confirmation-unavailable', reason: 'no-live-agent' })
    const signal = AbortSignal.any([caller.signal, ports.lifetime])
    if (signal.aborted) throw new CourseToolError({ kind: 'ABORTED' })
    return { ...caller, signal }
  }
  const inProfile = async (caller: CourseToolCaller) => {
    const { agent, signal } = live(caller)
    const { id } = agent.session
    const conversations = await ports.readConversations([id], signal)
    // The ownership lookup can suspend while the Agent or its turn is withdrawn.
    const checked = live(caller)
    if (conversations.get(id)?.available !== true)
      throw new CourseToolError({ kind: 'entity-not-found', entity: 'conversation', id })
    return checked
  }
  const readDiagnosticPage: CourseOperations['readDiagnosticPage'] = async (caller, render) => {
    await inProfile(caller)
    // Admission can suspend: finish with the same live check just before exposing data.
    live(caller)
    return render()
  }
  const detail = async (
    request: Parameters<ReadyCoursePorts['detail']>[0],
    { agent, signal }: CourseToolCaller,
  ) => {
    const outcome = await ports.detail(request, agent, signal)
    if (outcome.kind !== 'course') throw new CourseToolError(outcome)
    return outcome.view
  }
  return {
    async list(request, caller) {
      const { agent, signal } = live(caller)
      const locale = request.sort === 'title' ? listLocale(agent.ctx) : FALLBACK_LOCALE
      const outcome = await listAgentCourses(ports.list, request, locale)
      signal.throwIfAborted()
      if (outcome.kind !== 'page') throw new CourseToolError(outcome)
      return outcome.page
    },
    course: (request, caller) => detail(request, live(caller)),
    checkCourse: (view, caller) => () => {
      live(caller)
      const { courseId, changeNumber, texts, state, currentPlanVersion } = view
      const authority = ports.detail.readAuthority(courseId)
      if (authority.kind !== 'admitted') throw new CourseToolError(authority)
      const { course } = authority
      const captured = { changeNumber, state, currentPlanVersion, title: texts.title }
      const current = {
        changeNumber: course.changeNumber,
        state: course.state,
        currentPlanVersion: course.currentPlanVersion,
        title: course.title,
      }
      if (!isDeepStrictEqual(captured, current))
        throw new CourseToolError({ kind: 'storage-unavailable', reason: 'read-failed' })
      if (view.operations.length > 0) ports.buildOperations.requireSettled(courseId)
    },
    diagnostic: ({ courseId }, caller) =>
      readDiagnosticPage(caller, () => {
        const outcome = ports.diagnostic(courseId)
        if (outcome.kind !== 'history') throw new CourseToolError(outcome)
        return outcome.history
      }),
    readDiagnosticPage,
    async readOperations(request, caller) {
      const checked = await inProfile(caller)
      // Capture after the async dispatch handoff, in the same turn that frames the result.
      return () => {
        const { agent } = live(checked)
        const outcome = ports.buildOperations.read(request, agent.session.id)
        if (outcome.kind !== 'page') throw new CourseToolError(outcome)
        return outcome.page
      }
    },
    async checkOperations(courseId, caller) {
      const checked = await inProfile(caller)
      return () => {
        live(checked)
        const authority = ports.buildOperations.checkRelease(courseId)
        if (authority.kind !== 'admitted') throw new CourseToolError(authority)
      }
    },
    async stopBuild(request, caller) {
      const { agent, signal } = live(caller)
      const result = await ports.stopBuild(request, {
        sessionId: agent.session.id,
        signal,
        admitProfile: async () => {
          await inProfile(caller)
        },
        requireLive: () => {
          live(caller)
        },
      })
      if (result.kind !== 'result') throw new CourseToolError(result)
      return result.answer
    },
    async create(request, caller) {
      const checked = await inProfile(caller)
      const { id: sessionId } = checked.agent.session
      const openingMessageId = await ports.readOpening(checked)
      const active = live(caller)
      const turn = openingMessageId ? { sessionId, openingMessageId } : undefined
      const outcome = await ports.create(request, turn, active.signal)
      if (outcome.kind !== 'confirmed') throw new CourseToolError(outcome)
      const { courseId, needsOwnConversation } = outcome
      // The persisted acknowledgement is independent of the later optional view.
      const view = await detail({ courseId }, active).catch(() => null)
      return { acknowledgement: { courseId, needsOwnConversation }, view }
    },
    async update(request, caller) {
      const outcome = await ports.update(request, live(caller))
      if (outcome.kind !== 'readback') throw new CourseToolError(outcome)
      return outcome.readback.kind === 'course' ? outcome.readback.view : null
    },
    async link(request, caller) {
      const outcome = await ports.link(request, live(caller))
      if (outcome.kind !== 'linked') throw new CourseToolError(outcome)
      return outcome.conversation
    },
    async discard({ courseId }, caller, retainIndexFrame, lease) {
      const outcome = await ports.discard(courseId, caller, retainIndexFrame, lease)
      if (outcome.kind !== 'answer') throw new CourseToolError(outcome)
      return outcome.answer
    },
    async profileRead(request, caller) {
      await inProfile(caller)
      // Preflight has its own continuation; recheck the caller at the synchronous read boundary.
      live(caller)
      return request.view === 'learner'
        ? profileResult(ports.learnerContext.read(request.courseId), 'learner-context')
        : profileResult(ports.practice.read(), 'practice-choice')
    },
    /**
     * Bind all learner writes to the admitting profile, before touching course-owned evidence.
     * @param request The decoded native learner write variant.
     * @param caller The live tool invocation, not supplied by the request.
     * @returns Only an acknowledged view or a classified refusal.
     */
    async learnerWrite(request, caller) {
      const { signal, agent } = await inProfile(caller)
      if (request.kind === 'practice')
        return profileResult(await ports.practice.write(request.choice, signal), 'practice-choice')
      if (request.kind === 'facts')
        return profileResult(
          await ports.learnerContext.write(request.actions, live(caller).signal, {
            checkAdmission: () => {
              live(caller)
            },
            sessionId: agent.session.id,
            edit: request.course,
            baseline: request.baseline,
          }),
          'learner-context',
        )
      // The queue checks cancellation, but the live registry can replace the Agent without it.
      const active = live(caller).signal
      const admission = { checkAdmission: () => live(caller) }
      const outcome = await (request.kind === 'diagnostic-start'
        ? ports.startDiagnostic(request, active, admission)
        : ports.updateDiagnostic(request, active, admission))
      if (outcome.kind !== 'acknowledged') throw new CourseToolError(outcome)
      return outcome.value
    },
    hasCourseLink(id, signal) {
      signal.throwIfAborted()
      ports.lifetime.throwIfAborted()
      return ports.hasCourseLink(id)
    },
  }
}
