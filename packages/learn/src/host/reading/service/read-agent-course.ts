import type { parseCourseRecord, projectCourseListItem } from '../../library/index.ts'
import {
  type ProgramModuleFacts,
  projectModuleItem,
  type TextLessonFacts,
} from '../model/module-view.ts'
import { projectModule, type StepFact } from './program.ts'

const CONVERSATION_PAGE_SIZE = 10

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
  metrics: ReturnType<typeof projectCourseListItem>['metrics'] | null
  modules: readonly ProgramModuleFacts[]
  selectedLessons: readonly TextLessonFacts[]
  links: readonly { sessionId: string; linkedAt: string; otherCourseTitles: readonly string[] }[]
  callingConversationMainElsewhere: boolean
  unreadable: readonly { table: string; key: string; problem: 'damaged' | 'newer-version' }[]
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
  lessons: readonly TextLessonFacts[],
) {
  const { prepared, ...planned } = facts
  const published = prepared
    ? lessons.map(({ lessonId, title, steps }) => ({
        lessonId,
        title,
        steps: steps.map<StepFact>(({ stepId }) => ({
          stepId,
          kind: 'text',
          exerciseType: null,
          completed: false,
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

function missingForPlan({ course, draftFacts }: AgentCourseSnapshot) {
  const needs: ('goal' | 'explanation-language')[] = []
  if (course.state !== 'draft') return needs
  if (!draftFacts?.hasGoalAndScope) needs.push('goal')
  if (!draftFacts?.hasExplanationLanguage) needs.push('explanation-language')
  return needs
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
  const snapshot = ports.readSnapshot(request, context.sessionId)
  if (snapshot.kind !== 'snapshot') return snapshot
  const { course, callingConversationMainElsewhere, unreadable, metrics, links } = snapshot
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
      missingForPlan: missingForPlan(snapshot),
      currentPlanVersion: course.currentPlanVersion,
      proposals: [],
      operations: [],
      queue: { items: [], removed: [] },
      moduleDrafts: [],
      conversations,
      totalConversations: links.length,
      needsOwnConversation: course.mainSessionId === null && callingConversationMainElsewhere,
      recipientOnboarding: null,
      recipientQuestions: [],
      unreadable,
      chatModelProvider: context.chatModelProvider,
      changeNumber: course.changeNumber,
    },
  }
}
