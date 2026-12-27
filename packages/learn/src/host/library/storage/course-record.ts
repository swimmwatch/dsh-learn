import { z } from 'zod'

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

/**
 * Validate authoritative course data without looking up other records.
 * @param key The record's course key.
 * @param value The untrusted record data.
 * @returns The course record, or undefined if its data or key is invalid.
 */
export function parseCourseRecord(key: string, value: unknown) {
  const parsed = courseRecord.safeParse(value)
  return parsed.success && parsed.data.courseId === key ? parsed.data : undefined
}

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
} satisfies RecordContract<z.infer<typeof courseRecord>>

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
