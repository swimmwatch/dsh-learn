import { z } from 'zod'

import {
  deletionScopeEvidence,
  indexRetirementEvidence,
  validIndexRetirement,
} from '../../storage/deletion-scope-evidence.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import type { RecordContract } from '../../storage/record-envelope.ts'
import * as formats from '../../storage/record-formats.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { activeFields, courseDescription, draftFields } from './course-fields.ts'
import { courseOrigin } from './course-origin.ts'

const commonFields = {
  courseId: formats.recordId,
  title: z.string(),
  shortDescription: z.string().nullable(),
  description: courseDescription.nullable(),
  iconFileId: formats.recordId.nullable(),
  origin: courseOrigin,
  mainSessionId: formats.recordSessionId.nullable(),
  lastPackageVersion: formats.recordCounter,
  changeNumber: formats.recordCounter,
  createdAt: formats.recordTimestamp,
  creationKey: z.string(),
}

const deletion = z.strictObject({
  confirmedAt: formats.recordTimestamp,
  sessionIds: z.array(formats.recordSessionId),
  lastFailure: z.string().nullable(),
  indexRetirement: indexRetirementEvidence.optional(),
  proof: z
    .strictObject({
      confirmationId: formats.recordId,
      callingSessionId: formats.recordSessionId,
      scope: deletionScopeEvidence,
    })
    .optional(),
})

const deletingFields = { state: z.literal('deleting'), deletion }
const draftState = { state: z.literal('draft'), deletion: z.null() }
const activeState = { state: z.literal('active'), deletion: z.null() }

const courseRecord = z.union([
  z.strictObject({ ...commonFields, ...draftFields, ...draftState }),
  z.strictObject({ ...commonFields, ...activeFields, ...activeState }),
  z.strictObject({ ...commonFields, ...draftFields, ...deletingFields }),
  z.strictObject({ ...commonFields, ...activeFields, ...deletingFields }),
])

function validDeletionProof({ deletion, courseId }: z.infer<typeof courseRecord>) {
  const proof = deletion?.proof
  if (!validIndexRetirement(deletion?.indexRetirement, proof?.scope, proof?.confirmationId))
    return false
  if (!proof) return true // A legacy deciding marker stays visible but cannot authorize cleanup.
  const distinct = new Set(deletion.sessionIds).size === deletion.sessionIds.length
  const authorizedAnswer = proof.scope.inventory.rows.some(
    ({ table, key }) => table === 'confirmations' && key === proof.confirmationId,
  )
  return (
    proof.scope.courseId === courseId &&
    authorizedAnswer &&
    !deletion.sessionIds.includes(proof.callingSessionId) &&
    distinct
  )
}

/**
 * Validate authoritative course data without looking up other records.
 * @param key The record's course key.
 * @param value The untrusted record data.
 * @returns The course record, or undefined if its data or key is invalid.
 */
export function parseCourseRecord(key: string, value: unknown) {
  const parsed = courseRecord.safeParse(value)
  if (parsed.success && parsed.data.courseId === key && validDeletionProof(parsed.data))
    return parsed.data
}

parseCourseRecord.recordSchema = courseRecord

/**
 * @param id A course identity supplied at a Learn boundary.
 * @returns Whether it has the canonical lowercase UUID format.
 */
export const isCourseId = (id: string) => formats.recordId.safeParse(id).success

export const courseRecordContract = {
  version: nativeDomain.tables.courses.recordVersion,
  parse: parseCourseRecord,
  ownerOf: ({ courseId }) => courseId,
  ownerFromKey: (key) => (isCourseId(key) ? key : undefined),
  mainReservation: ({ state, mainSessionId }) => (state === 'deleting' ? null : mainSessionId),
} satisfies RecordContract<z.infer<typeof courseRecord>> & {
  mainReservation(data: z.infer<typeof courseRecord>): string | null
}

/**
 * @param store The open Learn domain.
 * @param store.table Provides the current courses table.
 * @param report The sink for classified courses.
 * @returns The courses reader for this snapshot.
 */
export function bindCourseRecords(
  store: { table(name: 'courses'): { entries(): Iterable<[string, unknown]> } },
  report: RecordDiagnosticSink,
) {
  return createRecordReader('courses', store.table('courses'), courseRecordContract, report)
}
