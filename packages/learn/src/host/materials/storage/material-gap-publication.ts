import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

import { confirmationContract } from '../../authoring/index.ts'
import { courseRecordContract, type PublishedCourseStore } from '../../library/index.ts'
import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import {
  type createRecordWriter,
  requireSettledMaterialPublication,
} from '../../storage/record-writer.ts'
import { StoreError } from '../../storage/store-error.ts'
import { isUnknownWriteFailure, readConfirmed } from '../../storage/store-write-errors.ts'
import { applicableGapChoice } from '../model/material-gap-decisions.ts'
import type { GapDecisionPorts } from '../service/decide-material-gaps.ts'
import { gapDecisionContract } from './gap-decision-record.ts'
import {
  bindStoredGapPlaces,
  gapStorageUnavailable,
  readConfirmedMaterialGapDecisions,
} from './material-gap-snapshot.ts'

type Writer = ReturnType<typeof createRecordWriter>
type Decisions = ReturnType<typeof readConfirmedMaterialGapDecisions>
type Scope = Parameters<Parameters<GapDecisionPorts['withWrite']>[2]>[0]
type Intent = Parameters<Scope['publish']>[0]
const aborted = { kind: 'ABORTED' } as const
const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' } as const
const acknowledged = (confirmationId: string) =>
  ({ kind: 'acknowledged', value: { confirmationId } }) as const
const cancelled = (signal: AbortSignal) => signal.aborted

function failure(error: unknown, active: AbortSignal) {
  if (isUnknownWriteFailure(error)) return { kind: 'TOOL_OUTCOME_UNKNOWN' } as const
  if (error instanceof StoreError && error.outcome.kind !== 'content-unavailable')
    return error.outcome
  return active.aborted ? aborted : unavailable
}

function identical({ shown, choice }: Intent, previous: Decisions) {
  if (!shown.gaps.every((gap) => applicableGapChoice(gap, previous) === choice)) return
  // Retain the latest applicable receipt without mutating the snapshot or relying on findLast.
  const newestFirst = [...previous].reverse()
  return newestFirst.find((decision) =>
    shown.gaps.some((gap) => applicableGapChoice(gap, [decision]) === choice),
  )
}

function decidedAt(previous: Decisions) {
  const latest = previous.at(-1)
  const now = Date.now()
  // Keep the durable ordering of two acknowledged decisions even if the clock stalls or moves back.
  const millis = latest ? Math.max(now, Date.parse(latest.decidedAt) + 1) : now
  return new Date(millis).toISOString()
}

function shownReferences(store: PublishedCourseStore, courseId: string, shown: Intent['shown']) {
  const place = bindStoredGapPlaces(store, courseId)
  return shown.gaps.map(({ ref, locator, reason, remedy }) => {
    const stored = place(ref)
    const sameLocator = isDeepStrictEqual(stored.locator, locator)
    if (!sameLocator || stored.reason !== reason || stored.remedy !== remedy)
      throw gapStorageUnavailable()
    return ref
  })
}

function alreadyAnswered(
  store: PublishedCourseStore,
  courseId: string,
  sessionId: string,
  callId: string,
) {
  return readConfirmed(() => {
    for (const [key, raw] of store.table('confirmations').entries()) {
      const row = classifyRecord(key, raw, confirmationContract)
      if (row.kind !== 'readable' || row.owner !== courseId) continue
      if (row.data.sessionId === sessionId && row.data.callId === callId) return true
    }
    return false
  })
}

/**
 * A question's exact slot and the tool call binding must be new before any effect is attempted.
 * @param store The selected ready native opening.
 * @param writer The writer that also detects a still-uncertain answer slot.
 * @param courseId The owning course of this bound invocation.
 * @param callId The actual tool call which asked the question.
 * @param intent Its bound native answer.
 * @param intent.questionId The exact slot derived from the native question.
 * @param intent.sessionId The native conversation in which the tool asked the question.
 */
function requireFreshAnswer(
  store: PublishedCourseStore,
  writer: Writer,
  courseId: string,
  callId: string,
  { questionId, sessionId }: Intent,
) {
  const table = 'confirmations'
  if (!isNativeRowKey(nativeDomain.tables, table, questionId)) throw gapStorageUnavailable()
  if (writer.read(table, questionId) !== undefined) throw gapStorageUnavailable()
  if (alreadyAnswered(store, courseId, sessionId, callId)) throw gapStorageUnavailable()
}

/**
 * Store the exact native receipt without authorizing any choice on its own.
 * @param writer The writer fenced for the same opening as the course scope.
 * @param courseId The owning course of both records.
 * @param intent The selected answer bound to its previously shown consequences.
 * @param receipt The resolved references, invocation identity and time of the answer.
 * @param receipt.gaps The exact shown references in order.
 * @param receipt.callId The actual tool call which asked the question.
 * @param receipt.answeredAt The time the tool brought the answer to the queue.
 * @param signal The lifetime governing this non-deciding put.
 * @returns Whether the confirmation write was dispatched and acknowledged.
 */
function confirmAnswer(
  writer: Writer,
  courseId: string,
  intent: Intent,
  receipt: { gaps: ReturnType<typeof shownReferences>; callId: string; answeredAt: string },
  signal: AbortSignal,
) {
  const { questionId, sessionId, shownText, choice } = intent
  const { gaps, callId, answeredAt } = receipt
  const data = {
    confirmationId: questionId,
    courseId,
    subject: { kind: 'gap-decision', courseId, gaps },
    shown: shownText,
    answers: [{ kind: 'gap-choice', choice }],
    sessionId,
    callId,
    answeredAt,
  }
  return writer.write({
    table: 'confirmations',
    key: questionId,
    courseId,
    contract: confirmationContract,
    materialPublication: true,
    signal,
    value: { v: confirmationContract.version, owner: courseId, data },
  })
}

/**
 * Bind the trusted tool invocation to the existing store and course queue without registering a tool.
 * @param store The selected ready native opening.
 * @param writer The writer fenced for that exact opening.
 * @param queue The existing course queue shared with other writes.
 * @param options The invocation and the existing course/metadata gates supplied by composition.
 * @param options.callId The actual tool call ID, distinct from the question ID.
 * @param options.canChangeCourse The existing course mutation eligibility check.
 * @param options.requireTranscriptSettled The same opening's transcript fence, checked while holding the course queue.
 * @param options.read The metadata projection used by the semantic owner before and after the question.
 * @returns Ticket 07's typed ports; only its selected and rechecked answer reaches publication.
 */
export function bindMaterialGapPublication(
  store: PublishedCourseStore,
  writer: Writer,
  queue: Pick<CourseWriteQueue, 'within'>,
  options: {
    callId: string
    canChangeCourse: (courseId: string) => boolean
    requireTranscriptSettled: (courseId: string) => void
    read: GapDecisionPorts['read']
  },
): GapDecisionPorts {
  const { callId, canChangeCourse, read, requireTranscriptSettled } = options

  /**
   * Confirm the captured answer first, without making it an independent deciding channel.
   * @param courseId The owner admitted to the write queue.
   * @param intent The bound answer whose consequences the service just rechecked.
   * @param active The shared queue lifetime combined with the calling tool's cancellation.
   * @param answeredAt The time the semantic owner brought the captured answer to the queue.
   * @returns The original receipt for unchanged choices or the new acknowledged receipt.
   */
  async function publish(
    courseId: string,
    intent: Intent,
    active: AbortSignal,
    answeredAt: string,
  ) {
    if (cancelled(active)) return aborted
    const { questionId, choice } = intent
    requireFreshAnswer(store, writer, courseId, callId, intent)
    const previous = readConfirmedMaterialGapDecisions(store, courseId)
    const gaps = shownReferences(store, courseId, intent.shown)
    const original = identical(intent, previous)
    const gapDecisionId = randomUUID()
    if (!original && writer.read('gap_decisions', gapDecisionId) !== undefined) return unavailable
    const recorded = await confirmAnswer(
      writer,
      courseId,
      intent,
      { gaps, callId, answeredAt },
      active,
    )
    if (!recorded || cancelled(active)) return aborted
    if (original) return acknowledged(original.confirmationId)
    const decision = {
      gapDecisionId,
      courseId,
      gaps,
      choice,
      confirmationId: questionId,
      decidedAt: decidedAt(previous),
    }
    const committed = await writer.write({
      table: 'gap_decisions',
      key: gapDecisionId,
      courseId,
      contract: gapDecisionContract,
      signal: active,
      value: { v: gapDecisionContract.version, owner: courseId, data: decision },
    })
    // Cancellation after dispatch does not change an acknowledged deciding write.
    return committed ? acknowledged(questionId) : aborted
  }

  /**
   * Retain the queue until any dispatched publish settles; the write capability cannot escape it.
   * @param courseId Exact course mutation owner.
   * @param signal The invoking tool's signal.
   * @param run The workflow's post-answer recheck and optional publication.
   * @returns The workflow result or a sanitized scope failure.
   */
  const withWrite: GapDecisionPorts['withWrite'] = async (courseId, signal, run) => {
    const answeredAt = new Date().toISOString()
    return (
      (await queue.within(
        courseId,
        async (active) => {
          let open = true
          let pending: ReturnType<typeof publish> | undefined
          try {
            requireSettledMaterialPublication(store, courseId)
            const authority = classifyRecord(
              courseId,
              writer.read('courses', courseId),
              courseRecordContract,
            )
            if (authority.kind !== 'readable' || authority.data.state === 'deleting')
              return unavailable
            if (!canChangeCourse(courseId)) return unavailable
            writer.requireCourseMutation(courseId)
            requireTranscriptSettled(courseId)
            try {
              return await run({
                read: (versions) => read(courseId, versions),
                publish(intent) {
                  if (!open || pending) return Promise.resolve(unavailable)
                  pending = publish(courseId, intent, active, answeredAt)
                  return pending
                },
              })
            } finally {
              open = false
              await pending
            }
          } catch (error) {
            return failure(error, active)
          }
        },
        signal,
      )) ?? aborted
    )
  }

  return { read, withWrite }
}
