import { RECORD_READ_REASON } from '../../../shared/course-read-errors.ts'
import type { PublishedCourseStore } from '../../library/index.ts'
import { classifyRecord, ownRecordField } from '../../storage/record-envelope.ts'
import { recordVersion } from '../../storage/record-formats.ts'
import { recordReadReason } from '../../storage/record-read-errors.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { isRecordPutSettled } from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { NativeDraftSlot } from '../../types.ts'
import { courseContract } from './course-inventory.ts'
import { draftKey, exerciseCheckKey } from './fixture-exercise-records.ts'
import { stepContentKey } from './step-content-record.ts'

type Store = Pick<PublishedCourseStore, 'table'>
type Edition = {
  stepId: string
  stepVersion: number
  presentationRevision: number
}
const contents = courseContract('step_contents')
const checks = courseContract('exercise_checks')
const drafts = courseContract('drafts')

/**
 * Read the exact content edition from a proved composition pointer.
 * @param store Confirmed reads in one profile opening.
 * @param courseId Course that published this edition.
 * @param edition Address from the published composition, never inferred from occupied slots.
 * @param report Metadata-only diagnostics for affected records.
 * @returns Classified material and check version, or a scoped refusal reason.
 */
export function readStepEdition(
  store: Store,
  courseId: string,
  edition: Edition,
  report: RecordDiagnosticSink,
) {
  const { stepId, stepVersion, presentationRevision } = edition
  const key = stepContentKey(courseId, stepId, stepVersion, presentationRevision)
  const record = classifyRecord(key, store.table('step_contents').get(key), contents)
  if (record.kind === 'unreadable') {
    report({ table: 'step_contents', key, problem: record.problem })
    return recordReadReason(record.problem)
  }
  return record.data
}

/**
 * @param store Confirmed reads in one profile opening.
 * @param courseId Course that published this edition.
 * @param edition Address and check pointer proved by the composition.
 * @param edition.stepId Stable step identifier.
 * @param edition.stepVersion Exact semantic edition.
 * @param edition.checkVersion Exact published check version.
 * @param report Metadata-only diagnostics for affected records.
 * @returns A refusal if the exact exercise check metadata cannot be proved.
 */
export function readExerciseCheck(
  store: Store,
  courseId: string,
  {
    stepId,
    stepVersion,
    checkVersion,
  }: Pick<Edition, 'stepId' | 'stepVersion'> & { checkVersion: number },
  report: RecordDiagnosticSink,
) {
  const table = 'exercise_checks'
  const checkKey = exerciseCheckKey(courseId, stepId, stepVersion, checkVersion)
  const check = classifyRecord(checkKey, store.table(table).get(checkKey), checks)
  if (check.kind === 'readable') return check.data.content
  report({ table, key: checkKey, problem: check.problem })
  return recordReadReason(check.problem)
}

/**
 * @param store Confirmed reads in the same opening as the proved current edition.
 * @param address Course, step and semantic version of its one possible draft.
 * @param address.courseId Course holding the draft.
 * @param address.stepId Exercise the draft belongs to.
 * @param address.stepVersion Exact semantic version for the draft.
 * @param report Metadata-only diagnostics, without the answer.
 * @returns A draft, true absence, local damage, or a refusal for newer or disputed data.
 */
export function readFixtureDraft(
  store: Store,
  { courseId, stepId, stepVersion }: { courseId: string; stepId: string; stepVersion: number },
  report: RecordDiagnosticSink,
) {
  const table = 'drafts'
  const key = draftKey(courseId, stepId, stepVersion)
  if (!isRecordPutSettled(store, table, key))
    throw storageUnavailable('read-failed', 'Хранилище недоступно.')
  const raw = readConfirmed(() => store.table(table).get(key))
  if (raw === undefined) return { state: 'none' } as const
  const record = classifyRecord(key, raw, drafts)
  if (record.kind === 'readable') {
    const { answer, variantId, revision, updatedAt, resetFromRevision } = record.data
    return {
      state: 'loaded',
      draft: { stepVersion, answer, variantId, revision, updatedAt },
      resetFromRevision,
    } satisfies NativeDraftSlot & { resetFromRevision: number | null }
  }
  report({ table, key, problem: record.problem })
  const version = recordVersion.safeParse(ownRecordField(raw, 'v')).data
  if (version !== undefined && version > drafts.version) return RECORD_READ_REASON.newer
  return record.owner === null ? RECORD_READ_REASON.damaged : ({ state: 'failed' } as const)
}
