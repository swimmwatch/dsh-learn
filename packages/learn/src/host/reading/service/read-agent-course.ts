import assert from 'node:assert/strict'

import { RECORD_READ_REASON } from '../../../shared/course-read-errors.ts'
import type { parseCourseRecord, projectCourseListItem } from '../../library/index.ts'
import type { CourseBuildSummary, MaterialSnapshot } from '../../materials/index.ts'
import {
  type ModuleOverviewFacts,
  type ProgramModuleFacts,
  projectModuleItem,
  type TextLessonFacts,
} from '../model/module-view.ts'
import { projectModule, type StepFact } from './program.ts'

const CONVERSATION_PAGE_SIZE = 10
const MATERIAL_SNAPSHOT_PROBLEM = {
  // An expected but missing snapshot proves neither an empty inventory nor a readable one.
  missing: 'damaged',
  [RECORD_READ_REASON.damaged]: 'damaged',
  [RECORD_READ_REASON.newer]: 'newer-version',
} as const

export interface AgentCourseRequest {
  courseId: string
  moduleId?: string | undefined
  conversationsOffset?: number | undefined
}

type CourseFacts = Pick<
  Exclude<NonNullable<ReturnType<typeof parseCourseRecord>>, { state: 'deleting' }>,
  | 'courseId'
  | 'title'
  | 'shortDescription'
  | 'description'
  | 'state'
  | 'origin'
  | 'preferences'
  | 'rules'
  | 'currentPlanVersion'
  | 'mainSessionId'
  | 'changeNumber'
>

export interface AgentCourseSnapshot {
  kind: 'snapshot'
  course: CourseFacts
  draftFacts: { hasGoalAndScope: boolean; hasExplanationLanguage: boolean } | null
  draftMaterials?: MaterialSnapshot | undefined
  draftDiagnostic:
    | { kind: 'missing' | 'open' | 'finished' }
    | { kind: 'unreadable'; record: AgentCourseSnapshot['unreadable'][number] }
    | null
  metrics: ReturnType<typeof projectCourseListItem>['metrics'] | null
  modules: readonly ModuleOverviewFacts[]
  selectedLessons: readonly StudiedLessonFacts[]
  links: readonly { sessionId: string; linkedAt: string; otherCourseTitles: readonly string[] }[]
  callingConversationMainElsewhere: boolean
  unreadable: readonly { table: string; key: string; problem: 'damaged' | 'newer-version' }[]
}

type StudiedLessonFacts = Omit<TextLessonFacts, 'steps'> & {
  steps: readonly (TextLessonFacts['steps'][number] & { completed?: boolean })[]
}

export type AgentCourseReadFailure =
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }
  | { kind: 'entity-not-found'; entity: 'module'; id: string }
  | {
      kind: 'content-unavailable'
      entity: 'course'
      id: string
      reason: 'record-damaged' | 'record-newer' | 'unreadable'
    }
  | { kind: 'storage-unavailable'; reason: 'not-open' | 'read-failed' }

interface ConversationContext {
  sessionId: string
  chatModelProvider: string | null
}

export interface ReadPorts {
  within?: <T>(work: (active: AbortSignal) => Promise<T>) => Promise<T | undefined>
  readKnowledgeBase?: (
    course: CourseFacts,
    signal?: AbortSignal,
  ) => Promise<
    | {
        operations: CourseBuildSummary[]
        waitsForBase: boolean
      }
    | 'unreadable'
    | undefined
  >
  readSnapshot(
    request: AgentCourseRequest,
    callingSessionId: string,
  ): AgentCourseSnapshot | AgentCourseReadFailure
  readConversations(
    sessionIds: readonly string[],
    signal?: AbortSignal,
  ): Promise<ReadonlyMap<string, { title: string | null; available: boolean }>>
}

/**
 * @param facts The current plan in program order and its confirmed readiness.
 * @param index The module's zero-based position in the plan.
 * @param lessons The current text-lesson metadata, empty when not expanded.
 * @returns The shared program projection, without reading any step body.
 */
export function projectModuleView(
  facts: ProgramModuleFacts,
  index: number,
  lessons: readonly StudiedLessonFacts[],
) {
  const { prepared, ...planned } = facts
  const published = prepared
    ? lessons.map(({ lessonId, title, steps }) => ({
        lessonId,
        title,
        steps: steps.map<StepFact>(({ stepId, completed = false }) => ({
          stepId,
          kind: 'text',
          exerciseType: null,
          completed,
          score: 0,
          maxPoints: 0,
        })),
      }))
    : null
  return projectModule({ ...planned, lessons: published }, index)
}

/**
 * Rank and slice from stored link facts before asking for native metadata, so unavailable chats
 * keep their slots and only the requested page triggers native reads.
 * @param snapshot Links and main role from one course read.
 * @param offset Start position in the ranked links, not in the live conversations.
 * @param read Native lookup for the selected conversation IDs only.
 * @param signal Calling tool lifetime for the lookup.
 * @returns The stored page with current metadata where available.
 */
async function conversationPage(
  snapshot: AgentCourseSnapshot,
  offset: number,
  read: ReadPorts['readConversations'],
  signal?: AbortSignal,
) {
  const {
    links,
    course: { mainSessionId },
  } = snapshot
  const ranked = links.map((link) => ({ ...link, isMain: link.sessionId === mainSessionId }))
  ranked.sort(
    (a, b) =>
      Number(b.isMain) - Number(a.isMain) ||
      b.linkedAt.localeCompare(a.linkedAt) ||
      a.sessionId.localeCompare(b.sessionId),
  )
  const page = ranked.slice(offset, offset + CONVERSATION_PAGE_SIZE)
  if (!page.length) return []
  const facts = await read(
    page.map(({ sessionId }) => sessionId),
    signal,
  )
  return page.map(({ sessionId, linkedAt, isMain, otherCourseTitles }) => ({
    sessionId,
    title: facts.get(sessionId)?.title ?? null,
    role: isMain ? ('main' as const) : ('additional' as const),
    available: facts.get(sessionId)?.available ?? false,
    linkedAt,
    otherCourseTitles: [...otherCourseTitles],
  }))
}

/**
 * @param snapshot Independently captured learner and material facts from the admitted course.
 * @returns Ordered draft needs and diagnostics without treating unproved facts as missing material.
 */
function projectDraftReadiness(snapshot: AgentCourseSnapshot) {
  const { course, draftFacts, draftMaterials, unreadable } = snapshot
  const missingForPlan: (
    'goal' | 'explanation-language' | 'materials' | 'gap-decision' | 'knowledge-base'
  )[] = []
  if (course.state !== 'draft') return { missingForPlan, unreadable }
  if (!draftFacts?.hasGoalAndScope) missingForPlan.push('goal')
  if (!draftFacts?.hasExplanationLanguage) missingForPlan.push('explanation-language')
  // Until composition supplies material facts, preserve the existing learner-only projection.
  if (draftMaterials === undefined) return { missingForPlan, unreadable }
  if (draftMaterials.kind === 'unreadable') {
    const problem = MATERIAL_SNAPSHOT_PROBLEM[draftMaterials.reason]
    const diagnostic = { table: 'materials', key: course.courseId, problem } as const
    return { missingForPlan, unreadable: [...unreadable, diagnostic] }
  }

  const candidates = draftMaterials.items.filter(({ state }) => state === 'candidate')
  const hasReadLearnerSource = candidates.some(({ addedBy, completeness, currentVersion }) => {
    if (addedBy !== 'learner') return false
    return completeness !== 'none' && currentVersion !== null
  })
  if (!hasReadLearnerSource) missingForPlan.push('materials')
  // The snapshot already resolves applicable choices; do not reinterpret individual gaps here.
  if (candidates.some(({ gapsDecided }) => !gapsDecided)) missingForPlan.push('gap-decision')
  return { missingForPlan, unreadable }
}

/**
 * Preserve the existing material diagnostic when it already explains why builds were withheld.
 * @param snapshot The admitted draft or active course snapshot.
 * @param readKnowledgeBase Independently acknowledges build facts from this opening.
 * @param signal The addressed call's lifetime, when there is a native caller.
 * @returns Build summaries and existing readiness reasons in their contract order.
 */
async function readCourseBuilds(
  snapshot: AgentCourseSnapshot,
  readKnowledgeBase: ReadPorts['readKnowledgeBase'],
  signal: AbortSignal | undefined,
) {
  const knowledge = await readKnowledgeBase?.(snapshot.course, signal)
  signal?.throwIfAborted()
  const readiness = projectDraftReadiness(snapshot)
  const materials = snapshot.draftMaterials?.kind
  if (knowledge === 'unreadable') {
    if (materials !== 'unreadable') {
      readiness.unreadable = [
        ...readiness.unreadable,
        { table: 'operations', key: '[knowledge-base-inventory]', problem: 'damaged' },
      ]
    }
    return { readiness, operations: [] }
  }
  if (!knowledge) return { readiness, operations: [] }
  if (materials === 'readable' && knowledge.waitsForBase)
    readiness.missingForPlan.push('knowledge-base')
  return { readiness, operations: knowledge.operations }
}

/**
 * @param request The validated address and conversation page.
 * @param context The trusted calling conversation facts.
 * @param ports The course snapshot and native metadata readers.
 * @param signal The calling tool's cancellation signal.
 * @returns The agent-facing detail without stored internal fields.
 */
export async function readAgentCourse(
  request: AgentCourseRequest,
  context: ConversationContext,
  ports: ReadPorts,
  signal?: AbortSignal,
) {
  // Capture course, draft facts, and builds in one slot; native chat metadata is not course data.
  const capture = async (active?: AbortSignal) => {
    const snapshot = ports.readSnapshot(request, context.sessionId)
    if (snapshot.kind !== 'snapshot') return snapshot
    const builds = await readCourseBuilds(snapshot, ports.readKnowledgeBase, active)
    return { kind: 'captured' as const, snapshot, ...builds }
  }
  const captured = ports.within ? await ports.within(capture) : await capture(signal)
  signal?.throwIfAborted()
  // The bound queue may omit its callback only when the combined invocation is cancelled.
  assert(captured, 'Ordered course read omitted its snapshot without cancellation')
  if (captured.kind !== 'captured') return captured
  const { snapshot, operations, readiness } = captured
  const { course, callingConversationMainElsewhere, metrics, links } = snapshot
  const { courseId, title, shortDescription, description, state, origin } = course
  const modules = snapshot.modules.map(projectModuleItem)
  const selected = snapshot.modules.findIndex(({ moduleId }) => moduleId === request.moduleId)
  const facts = snapshot.modules[selected]
  const module =
    facts === undefined ? null : projectModuleView(facts, selected, snapshot.selectedLessons)
  const conversations = await conversationPage(
    snapshot,
    request.conversationsOffset ?? 0,
    (sessionIds, signal) => ports.readConversations(sessionIds, signal),
    signal,
  )
  return {
    kind: 'course' as const,
    view: {
      courseId,
      texts: { title, shortDescription, description },
      state,
      origin,
      preferences: course.preferences,
      rules: course.rules,
      metrics,
      modules,
      module,
      ...appendDiagnosticReadiness(readiness, snapshot.draftDiagnostic),
      currentPlanVersion: course.currentPlanVersion,
      proposals: [],
      operations,
      queue: { items: [], removed: [] },
      moduleDrafts: [],
      conversations,
      totalConversations: links.length,
      needsOwnConversation: course.mainSessionId === null && callingConversationMainElsewhere,
      recipientOnboarding: null,
      recipientQuestions: [],
      chatModelProvider: context.chatModelProvider,
      changeNumber: course.changeNumber,
    },
  }
}

/**
 * @param readiness Previously established learner and material decisions, including read failures.
 * @param diagnostic The required diagnostic fact from the same opening, for drafts only.
 * @returns The independent diagnostic appended without changing any earlier reason or its order.
 */
function appendDiagnosticReadiness(
  readiness: ReturnType<typeof projectDraftReadiness>,
  diagnostic: AgentCourseSnapshot['draftDiagnostic'],
) {
  switch (diagnostic?.kind) {
    case 'missing':
    case 'open':
      return { ...readiness, missingForPlan: [...readiness.missingForPlan, 'diagnostic' as const] }
    case 'unreadable':
      return { ...readiness, unreadable: [...readiness.unreadable, diagnostic.record] }
    default:
      return readiness
  }
}
