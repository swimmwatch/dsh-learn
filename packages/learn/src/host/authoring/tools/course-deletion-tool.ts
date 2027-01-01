import type { decideCourseDeletion } from '../service/decide-course-deletion.ts'
import type { finishCourseDeletion } from '../service/finish-course-deletion.ts'
import type { CourseDeletionReplies, CourseToolInvocation } from './course-deletion-reply.ts'
import type { bindCourseIndexCleanup, QualifiedDeletionStore } from './course-index-cleanup.ts'
import { prepareCourseDeletionQuestion } from './course-question.ts'

type Agent = CourseToolInvocation['agent']
type Finish = ReturnType<typeof finishCourseDeletion>['live']
type FailedSessions = Awaited<ReturnType<Finish>>['failedSessions']

type IndexPreparation = ReturnType<typeof bindCourseIndexCleanup>['prepare']
export type CourseDiscardResult = ReturnType<typeof answer>
type PreparedIndex = NonNullable<Awaited<ReturnType<IndexPreparation>>>
export type RetainIndexFrame = (frame: {
  outcome: 'applied' | 'course-deleting'
  work: PreparedIndex['work']
  current(): boolean
  projected(): void
}) => void

function indexAfterProjection(
  index: PreparedIndex,
  outcome: Parameters<RetainIndexFrame>[0]['outcome'],
  retain: RetainIndexFrame,
) {
  let projected = false
  retain({
    outcome,
    work: index.work,
    current: index.current,
    projected: () => {
      projected = true
    },
  })
  // The actual native reply, not the preparation or content projection, releases authority.
  return () => {
    if (projected) index.release()
  }
}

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
  prepareIndex?: IndexPreparation
}

/**
 * @param ports The open store's deletion workflow and mounted native reply boundary.
 * @returns The interactive tool's typed response or refusal.
 */
export function bindCourseDiscard(ports: DeletionToolPorts) {
  const { decide, finish, afterReply, checkLive, confirmed, signal: lifetime } = ports
  /**
   * Confirm removal and retain the existing cleanup order, even when no work frame can be sent.
   * @param decision The acknowledged deletion.
   * @param reply Exact committed native reply gate.
   * @param courseId Course whose deletion was confirmed.
   * @param caller Original invocation for the bounded source read.
   * @param retain Model-only staging of this one invocation.
   * @param lease Current local observation, if already available.
   * @returns The original canonical confirmation answer.
   */
  async function applied(
    decision: Extract<Awaited<ReturnType<typeof decide>>, { kind: 'decided' }>,
    reply: ReturnType<CourseDeletionReplies>,
    courseId: string,
    caller: CourseToolInvocation,
    retain: RetainIndexFrame | undefined,
    lease: QualifiedDeletionStore | undefined,
  ) {
    confirmed(courseId)
    const result = await finish(decision.acknowledgement)
    const index =
      result.kind === 'ready' && reply && retain && lease
        ? await prepareIndex(courseId, caller, lease)
        : undefined
    if (result.kind === 'ready') {
      const releaseIndex =
        index && retain ? indexAfterProjection(index, 'applied', retain) : undefined
      reply?.afterReply(() => {
        releaseIndex?.()
        return result.cleanup()
      })
    }
    return {
      kind: 'answer',
      answer: answer('applied', decision.confirmationId, null, result.failedSessions),
    } as const
  }
  const prepareIndex = (id: string, caller: CourseToolInvocation, lease: QualifiedDeletionStore) =>
    ports.prepareIndex?.(id, caller.agent.session, caller.signal, lease).catch(() => undefined)

  async function rearmIndex(
    id: string,
    caller: CourseToolInvocation,
    reply: ReturnType<CourseDeletionReplies>,
    retain: RetainIndexFrame | undefined,
    lease: QualifiedDeletionStore | undefined,
  ) {
    if (!reply || !retain || !lease) return
    const index = await prepareIndex(id, caller, lease)
    if (index) {
      const release = indexAfterProjection(index, 'course-deleting', retain)
      reply.afterReply(() => {
        release()
        return Promise.resolve()
      })
    }
  }
  return async (
    courseId: string,
    caller: CourseToolInvocation,
    retain?: RetainIndexFrame,
    lease?: QualifiedDeletionStore,
  ) => {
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
          return await applied(decision, reply, courseId, caller, retain, lease)
        case 'course-deleting':
          await rearmIndex(courseId, caller, reply, retain, lease)
          return decision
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
