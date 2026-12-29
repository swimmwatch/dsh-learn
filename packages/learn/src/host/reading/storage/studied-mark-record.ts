import { z } from 'zod'

import { nativeDomain, type openNativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord, type RecordContract } from '../../storage/record-envelope.ts'
import {
  courseAtNativeKey,
  isNativeRowKey,
  recordId,
  recordTimestamp,
  recordVersion,
} from '../../storage/record-formats.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { type createRecordWriter, isRecordPutSettled } from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'

const table = 'studied_marks'
const schema = z.strictObject({
  courseId: recordId,
  stepId: recordId,
  stepVersion: recordVersion,
  studiedAt: recordTimestamp,
})
type StudiedMarkRecord = z.infer<typeof schema>
const markKey = (courseId: string, stepId: string) => `${courseId}/${stepId}`
const validKey = (key: string) => isNativeRowKey(nativeDomain.tables, table, key)
const ownField = (raw: unknown, key: string): unknown =>
  Object.getOwnPropertyDescriptor(Object(raw), key)?.value

/**
 * @param key The exact course/step slot, independent of the version the learner saw.
 * @param value Untrusted persisted data.
 * @returns The original mark only when its data matches the addressed subject.
 */
export function parseStudiedMarkRecord(key: string, value: unknown) {
  const { data } = schema.safeParse(value)
  return data && key === markKey(data.courseId, data.stepId) ? data : undefined
}
parseStudiedMarkRecord.recordSchema = schema

const contract: RecordContract<StudiedMarkRecord> = {
  version: nativeDomain.tables[table].recordVersion,
  parse: parseStudiedMarkRecord,
  ownerOf: ({ courseId }) => courseId,
  ownerFromKey: (key) => (validKey(key) ? courseAtNativeKey(table, key) : undefined),
  verifyOwner(key, raw) {
    // A canonical address can establish the owner of opaque damage, but not contradict a claim.
    const [courseId, stepId] = key.split('/')
    const owner = ownField(raw, 'owner')
    if (owner !== undefined && owner !== courseId) return false
    const data = ownField(raw, 'data')
    const statedCourse = ownField(data, 'courseId')
    const statedStep = ownField(data, 'stepId')
    return (
      (statedCourse === undefined || statedCourse === courseId) &&
      (statedStep === undefined || statedStep === stepId)
    )
  },
}

type Store = Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>

/**
 * @param store The selected native opening.
 * @param report Metadata-only diagnostics for its occupied mark slots.
 * @returns The classified reader for course ownership and unreadable inventory.
 */
export function bindStudiedMarkRecords(store: Store, report: RecordDiagnosticSink) {
  return createRecordReader(table, store.table(table), contract, report, validKey)
}

/**
 * @param store The selected native opening, shared with the writer.
 * @param courseId The owning course.
 * @param stepId The stable step address.
 * @returns The classified mark, or known absence only when no write is unsettled.
 */
export function readStudiedMark(store: Store, courseId: string, stepId: string) {
  const key = markKey(courseId, stepId)
  if (!isRecordPutSettled(store, table, key))
    throw storageUnavailable('read-failed', 'Хранилище недоступно.')
  const raw = readConfirmed(() => store.table(table).get(key))
  if (raw === undefined) return { kind: 'missing' as const }
  return classifyRecord(key, raw, contract)
}

/**
 * Store an explicit mark under the owning course queue. A repeat leaves its first version intact.
 * @param writer The opening's fenced writer and native acknowledgement.
 * @param mark The complete replacement supplied by the explicit action.
 * @param signal Combined cancellation before native dispatch.
 * @returns Whether this action wrote and acknowledged the mark.
 */
export function putStudiedMark(
  writer: Pick<ReturnType<typeof createRecordWriter>, 'write'>,
  mark: StudiedMarkRecord,
  signal?: AbortSignal,
) {
  const { courseId, stepId } = mark
  const key = markKey(courseId, stepId)
  const value = { v: contract.version, owner: courseId, data: mark }
  return writer.write({ table, key, courseId, value, contract, signal }, () => mark.studiedAt)
}
