import type { decideCourseDeletion } from '../service/decide-course-deletion.ts'
import type { finishCourseDeletion } from '../service/finish-course-deletion.ts'
import type { CourseDeletionReplies, CourseToolInvocation } from './course-deletion-reply.ts'
import { prepareCourseDeletionQuestion } from './course-question.ts'

type Agent = CourseToolInvocation['agent']
type Finish = ReturnType<typeof finishCourseDeletion>['live']
type FailedSessions = Awaited<ReturnType<Finish>>['failedSessions']

export type CourseDiscardAnswer = ReturnType<typeof answer>

function answer(
  result: 'applied' | 'declined' | 'no-answer' | 'course-changed',
  confirmationId: string | null = null,
  learnerText: string | null = null,
  failedSessions: FailedSessions = [],
) {
  return {
    result,
    confirmationId,
    changeNumber: null,
    approvedParts: result === 'applied' ? (['main'] as const) : ([] as const),
    proposal: null,
    operation: null,
    queue: null,
    practice: null,
    processingEnvironment: null,
    gapChoice: null,
    learnerText,
    failedSessions,
  }
}

interface DeletionToolPorts {
  decide: ReturnType<typeof decideCourseDeletion>
  finish: Finish
  afterReply: CourseDeletionReplies
  checkLive: (agent: Agent) => boolean
  confirmed: (courseId: string) => void
  signal: AbortSignal
}

/**
 * @param ports The open store's deletion workflow and mounted native reply boundary.
 * @returns The interactive tool's typed response or refusal.
 */
export function bindCourseDiscard(ports: DeletionToolPorts) {
  const { decide, finish, afterReply, checkLive, confirmed, signal: lifetime } = ports
  async function applied(
    decision: Extract<Awaited<ReturnType<typeof decide>>, { kind: 'decided' }>,
    reply: ReturnType<CourseDeletionReplies>,
    courseId: string,
  ) {
    confirmed(courseId)
    const result = await finish(decision.acknowledgement)
    if (result.kind === 'ready') reply?.afterReply(() => result.cleanup())
    return {
      kind: 'answer',
      answer: answer('applied', decision.confirmationId, null, result.failedSessions),
    } as const
  }
  return async (courseId: string, caller: CourseToolInvocation) => {
    const { agent, callId } = caller
    if (agent.session.header.origin === 'subagent')
      return { kind: 'confirmation-unavailable', reason: 'subagent' } as const
    const reply = afterReply(caller)
    const signal = AbortSignal.any([caller.signal, lifetime])
    try {
      const decision = await decide(courseId, {
        caller: () => (checkLive(agent) ? { sessionId: agent.session.id, callId } : undefined),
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
      }).catch((error: unknown) => {
        if (!signal.aborted) throw error
        return { kind: 'ABORTED' } as const
      })
      switch (decision.kind) {
        case 'decided':
          return await applied(decision, reply, courseId)
        case 'declined':
          return { kind: 'answer', answer: answer('declined', decision.confirmationId) } as const
        case 'no-answer':
          return {
            kind: 'answer',
            answer: answer('no-answer', null, decision.learnerText),
          } as const
        case 'course-changed':
        case 'consequences-changed':
          return { kind: 'answer', answer: answer('course-changed') } as const
        case 'already-applied':
          return { kind: 'TOOL_OUTCOME_UNKNOWN' } as const
        default:
          return decision
      }
    } finally {
      reply?.release()
    }
  }
}
