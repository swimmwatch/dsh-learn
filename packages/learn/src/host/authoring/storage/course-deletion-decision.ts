import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

import { bindCourseRecords, courseRecordContract } from '../../library/index.ts'
import { deletionEvidenceChecksum } from '../../storage/deletion-scope-evidence.ts'
import type { openNativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord, type OccupiedRecord } from '../../storage/record-envelope.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { storageUnavailable, StoreError } from '../../storage/store-error.ts'
import {
  isUnknownWriteFailure,
  putConfirmed,
  readConfirmed,
} from '../../storage/store-write-errors.ts'
import { CourseOperationFailure } from '../model/course-operation-failure.ts'
import type { CourseDeletionRepository, DeletionIntent } from '../service/decide-course-deletion.ts'
import type { ProvenCourse } from '../service/preview-course-deletion.ts'
import { bindCourseAgentRecords, confirmationContract } from './course-agent-records.ts'
import { bindCourseDeletionInventory } from './course-deletion-inventory.ts'

type Store = Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>
type Writer = Pick<ReturnType<typeof createRecordWriter>, 'write'>
type Inventory = ReturnType<typeof bindCourseDeletionInventory>
type DecisionWrite = Awaited<ReturnType<CourseDeletionRepository['writeDecision']>>
type FinalGuard = Parameters<CourseDeletionRepository['writeDecision']>[2]
type OrdinaryIntent = DeletionIntent & {
  preview: Extract<DeletionIntent['preview'], { basis: 'readable' }>
}
type StoredConfirmation = NonNullable<ReturnType<typeof confirmationContract.parse>>
type Confirmation = Extract<StoredConfirmation, { courseId: string }>
type AnswerRecord = { v: number; owner: string; data: Confirmation }
type DamagedSubject = Extract<Confirmation['subject'], { kind: 'delete-damaged-course' }>
type DeletingCourse = Extract<
  NonNullable<ReturnType<typeof courseRecordContract.parse>>,
  { state: 'deleting' }
>
type OrdinaryProof = NonNullable<DeletingCourse['deletion']['proof']>

type PendingCourseDeletion = {
  courseId: string
  confirmedAt: string
  archiveSessionIds: readonly string[]
  lastFailure: string | null
} & (
  | { basis: 'readable'; proof: DeletingCourse['deletion']['proof'] }
  | {
      basis: 'damaged'
      confirmationId: string
      callingSessionId: string
      scope: DamagedSubject['basis']
    }
)

const aborted = { kind: 'ABORTED' } as const
const changed = { kind: 'consequences-changed' } as const
const ignoreDiagnostic = () => {}
const confirmationRecords = (store: Store) =>
  bindCourseAgentRecords(store, ignoreDiagnostic).confirmations

function decisionRefusal(preview: DeletionIntent['preview'], current: ProvenCourse) {
  if (current.kind === 'readable' && preview.basis === 'readable') {
    if (current.changeNumber !== preview.changeNumber) return { kind: 'course-changed' } as const
  }
  if (current.kind !== preview.basis || !isDeepStrictEqual(current.scope, preview.scope))
    return changed
}

const rawCourse = (store: Store, id: string) => readConfirmed(() => store.table('courses').get(id))

/**
 * Retain offered sessions separately from the learner's selection for later proof of consent.
 * @param intent Answer bound to the exact preview and caller.
 * @returns An answer record; a readable course still needs its own deciding write.
 */
function makeConfirmation(intent: DeletionIntent): Confirmation {
  const { preview, questionId, shown, callId, answeredAt, approved, archiveSessionIds } = intent
  const sessionIds =
    preview.conversationRemoval === 'archive'
      ? preview.conversations.map((entry) => entry.sessionId)
      : []
  const subject: Confirmation['subject'] =
    preview.basis === 'readable'
      ? { kind: 'delete-course', changeNumber: preview.changeNumber, sessionIds }
      : {
          kind: 'delete-damaged-course',
          basis: {
            ...preview.scope,
            inventory: {
              rows: [...preview.scope.inventory.rows],
              files: [...preview.scope.inventory.files],
            },
          },
          sessionIds,
        }
  const answers: Confirmation['answers'] = [{ kind: 'decision', part: 'main', approved }]
  if (archiveSessionIds.length)
    answers.push({ kind: 'sessions', sessionIds: [...archiveSessionIds] })
  return {
    confirmationId: questionId,
    courseId: preview.courseId,
    subject,
    shown,
    answers,
    sessionId: preview.callingSessionId,
    callId,
    answeredAt,
  }
}

function usedAnswer(store: Store, { confirmationId, courseId, callId, sessionId }: Confirmation) {
  const records = readConfirmed(() => confirmationRecords(store))
  if (records.read(confirmationId).kind !== 'missing') return true
  return records
    .course(courseId)
    .records.some(
      ([, row]) =>
        row.kind === 'readable' && row.data.callId === callId && row.data.sessionId === sessionId,
    )
}

function* damagedAnswers(records: Iterable<[string, OccupiedRecord<StoredConfirmation>]>) {
  for (const [, row] of records) {
    if (row.kind !== 'readable' || row.data.courseId === null) continue
    if (row.data.subject.kind === 'delete-damaged-course')
      yield { ...row.data, subject: row.data.subject }
  }
}

function* possibleDamagedDecisionIds(store: Store) {
  for (const [, row] of confirmationRecords(store).entries()) {
    if (row.kind === 'readable') {
      if (row.data.courseId === null) continue
      if (row.data.subject.kind === 'delete-damaged-course') yield row.data.courseId
    } else {
      // An unreadable subject cannot rule out a deciding record. Keep only classified ownership.
      yield row.problem === 'damaged' ? row.owner : null
    }
  }
}

/**
 * A confirmation cannot replace readable course authority; conflicting damaged answers prove nothing.
 * @param store Opening from which both possible authorities are read.
 * @param courseId Address used to constrain the authority lookup.
 * @returns A candidate for further inventory verification, not approval to clean up.
 */
function pendingCandidate(store: Store, courseId: string): PendingCourseDeletion | undefined {
  const course = classifyRecord(courseId, rawCourse(store, courseId), courseRecordContract)
  if (course.kind === 'readable') {
    if (course.data.state !== 'deleting') return
    const { confirmedAt, sessionIds, lastFailure, proof } = course.data.deletion
    return {
      basis: 'readable',
      courseId,
      confirmedAt,
      archiveSessionIds: sessionIds,
      lastFailure,
      proof,
    }
  }
  const records = readConfirmed(() => confirmationRecords(store))
  const candidates = [...damagedAnswers(records.course(courseId).records)]
  const [authority] = candidates
  if (!authority || candidates.length !== 1) return
  const selection = authority.answers.find((answer) => answer.kind === 'sessions')
  return {
    basis: 'damaged',
    courseId,
    confirmationId: authority.confirmationId,
    callingSessionId: authority.sessionId,
    scope: authority.subject.basis,
    confirmedAt: authority.answeredAt,
    archiveSessionIds: selection?.sessionIds ?? [],
    lastFailure: authority.subject.lastFailure ?? null,
  }
}

/**
 * @param course The classified ordinary course deletion.
 * @param proof The exact approved rows, bytes and caller associated with the decision.
 * @returns Exact authority evidence without its self-reference or mutable failure.
 */
export function readableDeletionChecksum(course: DeletingCourse, proof: OrdinaryProof) {
  const { confirmedAt, sessionIds } = course.deletion
  const { confirmationId, callingSessionId, scope } = proof
  return deletionEvidenceChecksum({
    v: courseRecordContract.version,
    owner: course.courseId,
    data: {
      ...course,
      deletion: {
        confirmedAt,
        sessionIds,
        confirmationId,
        callingSessionId,
        scope: {
          courseId: scope.courseId,
          generation: scope.generation,
          inventory: scope.inventory,
        },
      },
    },
  })
}

/**
 * Recompute the authority checksum for the new deciding row, not the pre-deletion preview row.
 * @param course Current readable authority after rechecking the answer.
 * @param intent Approved selection and answer identity.
 * @param observed Recaptured scope, including the acknowledged answer record.
 * @returns The deciding value whose proof will be verified during cleanup.
 */
function readableDecisionValue(
  course: NonNullable<ReturnType<typeof courseRecordContract.parse>>,
  intent: OrdinaryIntent,
  observed: Exclude<ReturnType<Inventory['capture']>, { kind: string }>,
) {
  const { questionId, answeredAt, archiveSessionIds, preview } = intent
  const parsed = courseRecordContract.parse(course.courseId, {
    ...course,
    state: 'deleting',
    deletion: {
      confirmedAt: answeredAt,
      sessionIds: [...archiveSessionIds],
      lastFailure: null,
      proof: {
        confirmationId: questionId,
        callingSessionId: preview.callingSessionId,
        scope: observed,
      },
    },
  })
  assert(parsed?.state === 'deleting', 'Verified deletion must produce a deciding record')
  const proof = parsed.deletion.proof
  assert(proof, 'Verified deletion must retain its scope')
  proof.scope.authorityChecksum = readableDeletionChecksum(parsed, proof)
  return parsed
}

/**
 * Recording an answer does not decide the deletion; the course write still needs an exact basis.
 * @param store Source of the current course row and acknowledged answer bytes.
 * @param inventory Recaptures the scope after the answer write.
 * @param writer Applies the deciding change through the guarded record path.
 * @param intent Selection tied to the earlier course revision and inventory.
 * @param answer The only new record that may be ignored when comparing the inventory.
 * @param signal The active course scope up to dispatch of the deciding write.
 * @returns A decision only after the course write is acknowledged.
 */
async function publishReadable(
  store: Store,
  inventory: Inventory,
  writer: Writer,
  intent: OrdinaryIntent,
  answer: AnswerRecord,
  signal: AbortSignal,
): Promise<DecisionWrite> {
  const { preview, questionId, archiveSessionIds } = intent
  const { courseId } = preview
  const current = inventory.capture(courseId)
  if ('kind' in current) return current
  const course = classifyRecord(courseId, rawCourse(store, courseId), courseRecordContract)
  // Only the exact acknowledged answer is exempt from the original proof.
  const observedAnswer = readConfirmed(() => store.table('confirmations').get(questionId))
  if (!isDeepStrictEqual(answer, observedAnswer)) return changed
  const rows = current.inventory.rows.filter(
    ({ table, key }) => table !== 'confirmations' || key !== questionId,
  )
  if (course.kind !== 'readable') return changed
  if (course.data.changeNumber !== preview.changeNumber) return { kind: 'course-changed' }
  const scope = { ...current, inventory: { ...current.inventory, rows } }
  if (!isDeepStrictEqual(scope, preview.scope)) return changed
  const next = readableDecisionValue(course.data, intent, current)
  const confirmed = await writer.write({
    table: 'courses',
    key: courseId,
    courseId,
    signal,
    contract: courseRecordContract,
    value: { v: courseRecordContract.version, owner: courseId, data: next },
  })
  return confirmed ? { kind: 'decided', confirmationId: questionId, archiveSessionIds } : aborted
}

/**
 * @param store The open native domain.
 * @param inventory The independent proof and generation reader.
 * @returns Pending authority facts accessible to both the writer and startup.
 */
export function bindPendingCourseDeletion(store: Store, inventory: Inventory) {
  function readPending(courseId: string): PendingCourseDeletion | undefined {
    const candidate = pendingCandidate(store, courseId)
    if (!candidate) return
    const pending = inventory.previewEvidence(courseId)
    if (pending.kind === 'storage-unavailable')
      throw storageUnavailable(pending.reason, 'Хранилище недоступно.')
    if (pending.kind === 'course-deleting')
      return { ...candidate, lastFailure: pending.lastFailure }
  }

  return {
    readPending,
    possibleDamagedDecisionIds: () => [...possibleDamagedDecisionIds(store)],
    pendingCourseIds() {
      return readConfirmed(() => {
        const candidates = new Set<string>()
        for (const [id, course] of bindCourseRecords(store, ignoreDiagnostic).entries()) {
          if (course.kind === 'readable' && course.data.state === 'deleting') candidates.add(id)
        }
        for (const answer of damagedAnswers(confirmationRecords(store).entries()))
          candidates.add(answer.courseId)
        return new Set([...candidates].filter((id) => readPending(id) !== undefined))
      })
    },
  }
}

/**
 * @param store The same locked native domain used by the inventory and writer.
 * @param captureFiles The read-only exact managed file proof from ticket 09.
 * @param queue The shared course ordering of this store lifetime.
 * @param writer The open store's guarded writer for ordinary course mutations.
 * @param noteUncertainty Fence this course if the deciding operation loses a native acknowledgement.
 * @returns One deciding write per proven answer, plus durable pending facts for readers and recovery.
 */
export function bindCourseDeletionDecision(
  store: Store,
  captureFiles: Parameters<typeof bindCourseDeletionInventory>[1],
  queue: Pick<CourseDeletionRepository, 'within' | 'signal'>,
  writer: Writer,
  noteUncertainty: (courseId: string) => void = () => {},
) {
  const inventory = bindCourseDeletionInventory(store, captureFiles)

  /**
   * Never rewrite damaged authority: the proved answer slot is itself the decision in that case.
   * @param intent The learner's answer and the evidence it was based on.
   * @param signal Bounds dispatch within the active store scope.
   * @param guard Rechecks native consequences before an ordinary decision.
   * @returns The exact outcome, with no deciding write for a reused answer.
   */
  async function writeDecision(
    intent: DeletionIntent,
    signal: AbortSignal,
    guard: FinalGuard,
  ): Promise<DecisionWrite> {
    const { preview, approved, questionId, archiveSessionIds } = intent
    const { courseId } = preview
    const current = inventory.previewEvidence(courseId)
    if (current.kind !== 'readable' && current.kind !== 'damaged') return current
    const blocked = decisionRefusal(preview, current)
    if (blocked) return blocked
    if (signal.aborted) return aborted
    const data = makeConfirmation(intent)
    if (usedAnswer(store, data)) return { kind: 'already-applied' }
    if (preview.basis === 'readable')
      return recordOrdinary({ ...intent, preview }, data, signal, () => guard(current))
    if (!approved) return { kind: 'declined', confirmationId: null }
    const contract = confirmationContract
    const value = { v: contract.version, owner: courseId, data }
    // A damaged course stays untouched. This one vacant, precisely proved confirmation slot
    // is the only exception; the shared writer's generation/ownership fence remains unchanged.
    if (classifyRecord(questionId, value, contract).kind !== 'readable') return changed
    await putConfirmed(() => store.table('confirmations').put(questionId, value))
    return { kind: 'decided', confirmationId: questionId, archiveSessionIds }
  }

  /**
   * Keep the recorded answer even if cancellation or changed consequences prevent deciding.
   * @param intent Approval or refusal associated with a readable course.
   * @param data Answer to record before any possible decision.
   * @param signal Bounds both writes, with a fresh check after the asynchronous guard.
   * @param recheck Verifies the consequences and live caller after the answer is acknowledged.
   * @returns The recorded refusal or the later course decision outcome.
   */
  async function recordOrdinary(
    intent: OrdinaryIntent,
    data: Confirmation,
    signal: AbortSignal,
    recheck: () => ReturnType<FinalGuard>,
  ): Promise<DecisionWrite> {
    const { courseId, confirmationId: key } = data
    const contract = confirmationContract
    const value = { v: contract.version, owner: courseId, data }
    const recorded = await writer.write({
      table: 'confirmations',
      key,
      courseId,
      value,
      contract,
      signal,
    })
    if (!recorded) return aborted
    if (!intent.approved) return { kind: 'declined', confirmationId: key }
    const cancelled = () => signal.aborted
    if (cancelled()) return aborted
    const stale = await recheck()
    // The guard can await native metadata, so recheck cancellation before local recapture.
    if (cancelled()) return aborted
    if (stale) return stale
    return publishReadable(store, inventory, writer, intent, value, signal)
  }

  const pending = bindPendingCourseDeletion(store, inventory)
  return {
    signal: queue.signal,
    within: queue.within.bind(queue),
    read: (courseId) => inventory.previewEvidence(courseId),
    async writeDecision(intent, signal, guard) {
      try {
        return await writeDecision(intent, signal, guard)
      } catch (error) {
        if (isUnknownWriteFailure(error)) noteUncertainty(intent.preview.courseId)
        if (error instanceof StoreError) throw new CourseOperationFailure(error.outcome)
        throw error
      }
    },
    readPending: pending.readPending,
    pendingCourseIds: () => pending.pendingCourseIds(),
  } satisfies CourseDeletionRepository & {
    readPending(courseId: string): PendingCourseDeletion | undefined
    pendingCourseIds(): ReadonlySet<string>
  }
}
