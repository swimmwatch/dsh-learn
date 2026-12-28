import { z } from 'zod'

import { recordId, recordTimestamp } from '../../storage/record-formats.ts'

const lastPlaceRecord = z.strictObject({
  courseId: recordId,
  stepId: recordId,
  openedAt: recordTimestamp,
})

/**
 * Validate last-place data without coercion.
 * @param key The record's course key.
 * @param value The untrusted record data.
 * @returns The last place, or undefined if the data or key is invalid.
 */
export function parseLastPlaceRecord(key: string, value: unknown) {
  const parsed = lastPlaceRecord.safeParse(value)
  return parsed.success && parsed.data.courseId === key ? parsed.data : undefined
}
parseLastPlaceRecord.recordSchema = lastPlaceRecord
