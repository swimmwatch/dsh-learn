import { z } from 'zod'

import { draftChoiceAnswer, exerciseAddress } from '../../storage/choice-record-fields.ts'
import {
  classifyRecord,
  type OccupiedRecord,
  type RecordContract,
} from '../../storage/record-envelope.ts'
import * as formats from '../../storage/record-formats.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'
import {
  type createRecordWriter,
  isRecordPutSettled,
  priorConfirmedSubmission,
  requireSettledCourseSubmissions,
  requireSettledStepSubmissions,
} from '../../storage/record-writer.ts'
import { storageUnavailable, StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { ResolveSubmissionRequest } from '../../types.ts'
import { isPendingChoice } from '../model/choice-study.ts'
import type {
  ChoiceSubmission,
  ClosedChoiceSubmission,
  DifferentSubmission,
} from '../model/choice-submission-record.ts'

const result = z.strictObject({
  points: formats.recordCounter,
  success: z.boolean(),
  checkVersion: formats.recordVersion,
  message: z.string(),
  comment: z.string().nullable(),
  assessedBy: z.literal('formal'),
  correctParts: z
    .strictObject({ correct: formats.recordCounter, total: formats.recordVersion })
    .refine(({ correct, total }) => correct <= total)
    .nullable(),
  wrongGapIds: z.null(),
  criteria: z.tuple([]),
  code: z.null(),
})

const submissionFields = {
  ...exerciseAddress,
  submissionId: formats.recordId,
  presentationRevision: formats.recordCounter,
  acceptedCheckVersion: formats.recordVersion,
  variantId: formats.recordId.nullable(),
  answer: draftChoiceAnswer.refine(({ kind, optionIds }) =>
    kind === 'single-choice' ? optionIds.length === 1 : optionIds.length > 0,
  ),
  acceptedOrder: formats.recordVersion,
  acceptedAt: formats.recordTimestamp,
  runLanguageProfileId: z.null(),
  runnerCheckId: z.null(),
  checkRound: z.literal(1),
  reviewedBy: z.null(),
  regrades: z.tuple([]),
}
const pending = {
  ...submissionFields,
  failureReason: z.null(),
  attemptNumber: z.null(),
  result: z.null(),
  gradedAt: z.null(),
}
const submission = z
  .discriminatedUnion('state', [
    z.strictObject({ ...pending, state: z.enum(['accepted', 'checking']) }),
    z.strictObject({
      ...pending,
      state: z.literal('failed'),
      failureReason: z.enum([
        'checker-error',
        'result-out-of-range',
        'host-restarted',
        'interrupted',
      ]),
    }),
    z.strictObject({
      ...pending,
      state: z.literal('graded'),
      attemptNumber: formats.recordVersion,
      result,
      gradedAt: formats.recordTimestamp,
    }),
  ])
  .refine(
    (data) => data.state !== 'graded' || data.result.checkVersion === data.acceptedCheckVersion,
  )

const issue = z.strictObject({
  path: z.string().min(1),
  reason: z.enum([
    'required',
    'empty',
    'too-long',
    'too-small',
    'too-large',
    'not-integer',
    'format',
    'unknown-value',
    'duplicate',
    'not-allowed-together',
  ]),
  limit: formats.recordCounter.nullable(),
})
const rejectionFields = {
  issues: z.tuple([]),
  currentStepVersion: z.null(),
  activeSubmissionId: z.null(),
  practiceReason: z.null(),
}
const closed = z.strictObject({
  courseId: formats.recordId,
  stepId: formats.recordId,
  submissionId: formats.recordId,
  closedAt: formats.recordTimestamp,
  rejection: z.discriminatedUnion('reason', [
    z.strictObject({ ...rejectionFields, reason: z.enum(['not-found', 'variant-unknown']) }),
    z.strictObject({
      ...rejectionFields,
      reason: z.literal('step-version-outdated'),
      currentStepVersion: formats.recordVersion,
    }),
    z.strictObject({
      ...rejectionFields,
      reason: z.enum(['answer-empty', 'answer-format']),
      issues: z.array(issue).min(1),
    }),
    z.strictObject({
      ...rejectionFields,
      reason: z.literal('already-checking'),
      activeSubmissionId: formats.recordId,
    }),
  ]),
})

type OwnedSubmission = { courseId: string; stepId: string; submissionId: string }
function parseSlot<T extends OwnedSubmission>(schema: z.ZodType<T>, key: string, value: unknown) {
  const { data } = schema.safeParse(value)
  if (data?.submissionId === key) return data
}

export const parseSubmissionRecord = Object.assign(
  (key: string, value: unknown) => parseSlot(submission, key, value),
  { recordSchema: submission },
)
export const parseClosedSubmissionRecord = Object.assign(
  (key: string, value: unknown) => parseSlot(closed, key, value),
  { recordSchema: closed },
)

function submissionContract<T extends OwnedSubmission>(
  parse: RecordContract<T>['parse'],
): RecordContract<T> {
  return {
    version: 1,
    ownerOf: ({ courseId, stepId }) => `${courseId}/${stepId}`,
    parse,
  }
}
const submissions = submissionContract(parseSubmissionRecord)
const closedSubmissions = submissionContract(parseClosedSubmissionRecord)
type SubmissionTable = 'submissions' | 'closed_submissions'
type Store = {
  table(name: SubmissionTable): {
    entries(): Iterable<[string, unknown]>
    get(key: string): unknown
  }
}
const validKey = (key: string) => formats.recordId.safeParse(key).success

/**
 * @param store The original native course inventory opening.
 * @param report Metadata-only diagnostics for affected rows.
 * @returns The opaque-key inventories used by the existing course-preservation/deletion owner.
 */
export function bindChoiceSubmissionRecords(store: Store, report: RecordDiagnosticSink) {
  return [
    createRecordReader('submissions', store.table('submissions'), submissions, report, validKey),
    createRecordReader(
      'closed_submissions',
      store.table('closed_submissions'),
      closedSubmissions,
      report,
      validKey,
    ),
  ]
}

/**
 * Existing records can block reset; this is a read, not submission admission or recovery.
 * @param store The original opening in the held course scope.
 * @param address The proved current exercise edition.
 * @param address.courseId Owner of the step.
 * @param address.stepId Exact step identity.
 * @param address.stepVersion Semantic version eligible for reset.
 * @returns The current active identity, when proved.
 */
export function readCheckingChoice(
  store: Store,
  address: { courseId: string; stepId: string; stepVersion: number },
) {
  requireSettledCourseSubmissions(store, address.courseId)
  const owner = `${address.courseId}/${address.stepId}`
  let active: string | undefined
  for (const record of readChoiceSubmissions(store)) {
    if (record.owner !== owner) continue
    if (record.kind !== 'readable') {
      if (record.problem === 'newer-version')
        throw new StoreError(
          {
            kind: 'content-unavailable',
            entity: 'course',
            id: address.courseId,
            reason: 'record-newer',
          },
          'Обновите плагин.',
        )
      continue
    }
    if (record.data.stepVersion !== address.stepVersion || !isPendingChoice(record.data)) continue
    if (active) throw storageUnavailable('read-failed', 'Хранилище недоступно.')
    active = record.data.submissionId
  }
  return active
}

const submissionTable = 'submissions'
const closedTable = 'closed_submissions'

function classifySubmission(
  key: string,
  raw: unknown,
  hasClosure: boolean,
): OccupiedRecord<ChoiceSubmission> {
  const active = classifyRecord(key, raw, submissions)
  // Both rows are preserved. Only the active row's owner may attribute an unreadable attempt.
  if (hasClosure) return { kind: 'unreadable', owner: active.owner, problem: 'damaged' }
  return active
}

/**
 * @param store The original native opening, not an adapter that loses acknowledgement identity.
 * @returns Strict rows from the effective opening; provisional bytes never become study facts.
 */
export function readChoiceSubmissions(store: Store) {
  return readConfirmed(() => {
    const closures = store.table(closedTable)
    return [...store.table(submissionTable).entries()].flatMap(([key, raw]) => {
      const confirmed = isRecordPutSettled(store, submissionTable, key)
        ? raw
        : priorConfirmedSubmission(store, key)
      if (confirmed === undefined) return []
      // Admission cannot dispatch a closure for an occupied UUID. Any coexisting closure
      // is contradictory evidence, regardless of its contents.
      const hasClosure = closures.get(key) !== undefined
      return [classifySubmission(key, confirmed, hasClosure)]
    })
  })
}

/**
 * @param store The locked opening with both opaque key tables.
 * @param writer The opening's observed native writer and generation fence.
 * @param canChangeCourse Recovery and deletion admission, rechecked inside the course scope.
 * @returns The single deciding slot repository, including unconfirmed and unreadable distinctions.
 */
export function bindChoiceSubmissionAccess(
  store: Store,
  writer: Pick<ReturnType<typeof createRecordWriter>, 'requireCourseMutation' | 'read' | 'write'>,
  canChangeCourse: (id: string) => boolean,
) {
  function read({
    courseId,
    stepId,
    submissionId: key,
  }: ResolveSubmissionRequest):
    ChoiceSubmission | ClosedChoiceSubmission | DifferentSubmission | undefined {
    const active = priorConfirmedSubmission(store, key) ?? writer.read(submissionTable, key)
    const closed = writer.read(closedTable, key)
    if (active === undefined && closed === undefined) return
    const row =
      active === undefined
        ? classifyRecord(key, closed, closedSubmissions)
        : classifySubmission(key, active, closed !== undefined)
    if (row.owner && row.owner !== `${courseId}/${stepId}`)
      return { kind: 'entity-not-found', entity: 'submission', id: key }
    if (row.kind === 'unreadable')
      throw new StoreError(
        { kind: 'content-unavailable', entity: 'submission', id: key, reason: 'record-damaged' },
        'Отправка не читается.',
      )
    return row.data
  }

  function requireCourseWrite(courseId: string) {
    writer.requireCourseMutation(courseId)
    if (!canChangeCourse(courseId)) throw storageUnavailable('not-open', 'Запись недоступна.')
  }

  async function put<T>(
    table: SubmissionTable,
    contract: RecordContract<T>,
    data: OwnedSubmission,
    signal: AbortSignal,
  ) {
    const { courseId, stepId, submissionId: key } = data
    const value = { v: contract.version, owner: `${courseId}/${stepId}`, data }
    if (await writer.write({ table, key, courseId, contract, value, signal })) return
    signal.throwIfAborted()
    throw storageUnavailable('not-open', 'Запись недоступна.')
  }

  return {
    read,
    admit(courseId: string) {
      requireSettledCourseSubmissions(store, courseId)
      requireCourseWrite(courseId)
    },
    continueCheck({ courseId, stepId }: ResolveSubmissionRequest) {
      requireSettledStepSubmissions(store, `${courseId}/${stepId}`)
      requireCourseWrite(courseId)
    },
    rows: () => readChoiceSubmissions(store),
    put: (data: ChoiceSubmission, signal: AbortSignal) =>
      put(submissionTable, submissions, data, signal),
    close: (data: ClosedChoiceSubmission, signal: AbortSignal) =>
      put(closedTable, closedSubmissions, data, signal),
  }
}
