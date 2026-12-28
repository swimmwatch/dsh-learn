import { isDeepStrictEqual } from 'node:util'

import type { CourseScope } from './course-publication-port.ts'
import {
  type DeletionRefusal,
  previewCourseDeletion,
  type ProvenCourse,
} from './preview-course-deletion.ts'

type Source = Parameters<typeof previewCourseDeletion>[0]
type Preview = Extract<Awaited<ReturnType<typeof previewCourseDeletion>>, { kind: 'preview' }>

type Caller = { readonly sessionId: string; readonly callId: string }
interface QuestionBinding {
  readonly questionId: string
  readonly sessionId: string
  readonly courseId: string
}

type QuestionUnavailable = {
  kind: 'confirmation-unavailable'
  reason: 'no-answerer' | 'no-live-agent' | 'subagent'
}
export type CourseDeletionAnswer =
  | { kind: 'approved'; binding: QuestionBinding; archiveSessionIds: readonly string[] }
  | { kind: 'declined'; binding: QuestionBinding }
  | { kind: 'no-answer'; learnerText?: string }
  | { kind: 'aborted' }
  | QuestionUnavailable

export type PreparedDeletionQuestion =
  | {
      kind: 'prepared'
      binding: QuestionBinding
      shown: string
      ask(): Promise<CourseDeletionAnswer>
    }
  | { kind: 'aborted' }
  | QuestionUnavailable

interface Invocation {
  caller(): Caller | undefined
  prepare(preview: Preview): PreparedDeletionQuestion
  signal: AbortSignal
}

export interface DeletionIntent {
  preview: Preview
  questionId: string
  shown: string
  callId: string
  answeredAt: string
  approved: boolean
  archiveSessionIds: readonly string[]
}

type DecisionRefusal =
  | DeletionRefusal
  | { kind: 'course-changed' }
  | { kind: 'consequences-changed' }
  | { kind: 'already-applied' }
  | { kind: 'ABORTED' }
  | { kind: 'storage-unavailable'; reason: 'not-open' }
  | { kind: 'write-failed'; reason: 'backend-error' | 'disk-full' }

type DecisionWrite =
  | DecisionRefusal
  | QuestionUnavailable
  | { kind: 'decided'; confirmationId: string; archiveSessionIds: readonly string[] }
  | { kind: 'declined'; confirmationId: string | null }

type AcknowledgedDecision = Extract<DecisionWrite, { kind: 'decided' }>
type UnacknowledgedDecision =
  Exclude<DecisionWrite, AcknowledgedDecision> | { kind: 'no-answer'; learnerText?: string }
type DecisionOutcome =
  UnacknowledgedDecision | (AcknowledgedDecision & { acknowledgement: LiveDeletionAcknowledgement })

type LiveApproval = Readonly<{
  courseId: string
  confirmationId: string
  callingSessionId: string
  archiveSessionIds: readonly string[]
  invocation: AbortSignal
}>

class LiveDeletionAcknowledgement {
  #approval: LiveApproval | undefined
  readonly #store: AbortSignal

  constructor(store: AbortSignal, approval: LiveApproval) {
    this.#store = store
    this.#approval = Object.freeze({
      ...approval,
      archiveSessionIds: Object.freeze([...approval.archiveSessionIds]),
    })
  }

  static take(ack: LiveDeletionAcknowledgement, store: AbortSignal) {
    if (!(#approval in ack) || ack.#store !== store) return
    const approval = ack.#approval
    ack.#approval = undefined
    return approval
  }
}

export type { LiveDeletionAcknowledgement }
export const takeDeletionAcknowledgement = (ack: LiveDeletionAcknowledgement, store: AbortSignal) =>
  LiveDeletionAcknowledgement.take(ack, store)

type FinalDecisionGuard = (
  beforeAcknowledgement: ProvenCourse,
) => Promise<DecisionRefusal | QuestionUnavailable | undefined>

export interface CourseDeletionRepository extends CourseScope {
  readonly signal: AbortSignal
  read: Source['read']
  writeDecision(
    intent: DeletionIntent,
    signal: AbortSignal,
    guard: FinalDecisionGuard,
  ): Promise<DecisionWrite>
}

const aborted = { kind: 'ABORTED' } as const
const noAnswer = { kind: 'no-answer' } as const
const unavailable = { kind: 'confirmation-unavailable', reason: 'no-live-agent' } as const
const changed = { kind: 'consequences-changed' } as const
const cancelled = (signal: AbortSignal) => signal.aborted

type Answered = { kind: 'answered'; answer: Omit<DeletionIntent, 'preview'> }

async function verifiedPreview(
  source: Source,
  courseId: string,
  sessionId: string,
  signal: AbortSignal,
) {
  const preview = await previewCourseDeletion(source, courseId, sessionId, signal)
  if (preview.kind !== 'preview') return preview
  // Native metadata may have awaited I/O. Read the authority again before using that showing.
  const current = source.read(courseId)
  if (current.kind !== 'readable' && current.kind !== 'damaged') return current
  if (current.kind === 'readable' && preview.basis === 'readable') {
    if (current.changeNumber !== preview.changeNumber) return { kind: 'course-changed' } as const
  }
  return isDeepStrictEqual(current.scope, preview.scope) ? preview : changed
}

function sameConsequences(expected: Preview, current: Preview) {
  return (
    isDeepStrictEqual(expected.scope, current.scope) &&
    isDeepStrictEqual(expected.conversations, current.conversations) &&
    isDeepStrictEqual(expected.operations, current.operations) &&
    expected.shown === current.shown &&
    expected.conversationRemoval === current.conversationRemoval
  )
}

function validSelection(ids: readonly string[], preview: Preview) {
  if (ids.length === 0) return true
  if (preview.conversationRemoval !== 'archive') return false
  const uniqueIds = new Set(ids)
  if (uniqueIds.size !== ids.length) return false
  const offered = new Set(preview.conversations.map(({ sessionId }) => sessionId))
  return ids.every((id) => id !== preview.callingSessionId && offered.has(id))
}

function questionIsBound(binding: QuestionBinding, courseId: string, sessionId: string) {
  return (
    binding.courseId === courseId && binding.sessionId === sessionId && binding.questionId !== ''
  )
}

function answerSelection(
  answer: Extract<CourseDeletionAnswer, { kind: 'approved' | 'declined' }>,
  preview: Preview,
) {
  const ids = answer.kind === 'approved' ? [...answer.archiveSessionIds] : []
  if (validSelection(ids, preview)) return ids
}

/**
 * Copy the question binding before awaiting the answer, so a response cannot redefine what was shown.
 * @param context Live question provider and invocation lifetime.
 * @param preview The only set of conversations this answer may authorize.
 * @param caller Identity of the invocation that presented the preview.
 * @param caller.sessionId Conversation to which the question must be bound.
 * @param caller.callId Invocation identity retained with the accepted answer.
 * @param now Clock read only after accepting the bound answer.
 * @returns A bound decision intent or a refusal; nothing here grants cleanup authority.
 */
async function answerFor(
  context: Invocation,
  preview: Preview,
  { sessionId, callId }: Caller,
  now: () => string,
): Promise<Answered | UnacknowledgedDecision> {
  const question = context.prepare(preview)
  if (question.kind !== 'prepared') return question.kind === 'aborted' ? aborted : question
  const binding = { ...question.binding }
  const { shown } = question
  if (!questionIsBound(binding, preview.courseId, sessionId)) return noAnswer
  const answer = await question.ask()
  if (context.signal.aborted || answer.kind === 'aborted') return aborted
  if (answer.kind !== 'approved' && answer.kind !== 'declined') return answer
  if (!isDeepStrictEqual(binding, answer.binding)) return noAnswer
  const archiveSessionIds = answerSelection(answer, preview)
  if (!archiveSessionIds) return noAnswer
  return {
    kind: 'answered',
    answer: {
      questionId: binding.questionId,
      shown,
      callId,
      answeredAt: now(),
      approved: answer.kind === 'approved',
      archiveSessionIds,
    },
  }
}

function checkRevisedPreview(preview: Preview, current: Preview) {
  if (current.basis === 'readable' && preview.basis === 'readable') {
    if (current.changeNumber !== preview.changeNumber) return { kind: 'course-changed' } as const
  }
  if (current.basis !== preview.basis || !sameConsequences(preview, current)) return changed
}

/**
 * @param repository The guarded native decision and shared course ordering.
 * @param describe Current trusted consequences and same-profile conversation facts.
 * @param now The clock for the answer record.
 * @returns One deletion decision; never archives a conversation or removes any data.
 */
export function decideCourseDeletion(
  repository: CourseDeletionRepository,
  describe: Source['describe'],
  now = () => new Date().toISOString(),
) {
  const source = { read: repository.read, describe }
  return async (courseId: string, context: Invocation): Promise<DecisionOutcome> => {
    const { signal } = context
    if (cancelled(signal)) return aborted
    const caller = context.caller()
    if (!caller) return unavailable
    const { sessionId, callId } = caller
    const stillCalling = () => {
      const current = context.caller()
      return current?.sessionId === sessionId && current.callId === callId
    }
    const preview = await verifiedPreview(source, courseId, sessionId, signal)
    if (cancelled(signal)) return aborted
    if (preview.kind !== 'preview') return preview
    if (!stillCalling()) return unavailable
    const response = await answerFor(context, preview, caller, now)
    if (response.kind !== 'answered') return response
    const { answer } = response
    const result = await repository.within(
      courseId,
      async (active): Promise<DecisionWrite> => {
        const current = await verifiedPreview(source, courseId, sessionId, active)
        if (active.aborted) return aborted
        if (!stillCalling()) return unavailable
        if (current.kind !== 'preview') return current
        const stale = checkRevisedPreview(preview, current)
        if (stale) return stale
        const guard: FinalDecisionGuard = async (beforeAcknowledgement) => {
          if (!stillCalling()) return unavailable
          // Use the proved local links; storage rechecks them and the ACK after this native read.
          const refreshed = await previewCourseDeletion(
            { read: () => beforeAcknowledgement, describe },
            courseId,
            sessionId,
            active,
          )
          if (!stillCalling()) return unavailable
          // The approved subset stays eligible only if the full set of offered choices still matches.
          return isDeepStrictEqual(refreshed, current) ? undefined : changed
        }
        return repository.writeDecision({ ...answer, preview: current }, active, guard)
      },
      signal,
    )
    if (result?.kind !== 'decided') return result ?? aborted
    return {
      ...result,
      acknowledgement: new LiveDeletionAcknowledgement(repository.signal, {
        courseId,
        confirmationId: answer.questionId,
        callingSessionId: sessionId,
        archiveSessionIds: answer.archiveSessionIds,
        invocation: signal,
      }),
    }
  }
}
