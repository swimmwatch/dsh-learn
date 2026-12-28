import { z } from 'zod'

import { nativeDomain } from '../../storage/native-domain.ts'
import type { RecordContract } from '../../storage/record-envelope.ts'
import {
  profileKey,
  profileRecordOwnership,
  recordTimestamp,
} from '../../storage/record-formats.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'

const table = 'practice_choice'
const schema = z.strictObject({
  choice: z.enum(['unanswered', 'enabled', 'disabled']),
  updatedAt: recordTimestamp,
})

/**
 * @param key The stored singleton address.
 * @param value Untrusted persisted data.
 * @returns A dated practice choice, not execution readiness.
 */
export function parsePracticeChoiceRecord(key: string, value: unknown) {
  const row = schema.safeParse(value).data
  if (key === profileKey) return row
}

parsePracticeChoiceRecord.recordSchema = schema

const contract = {
  version: nativeDomain.tables[table].recordVersion,
  parse: parsePracticeChoiceRecord,
  ...profileRecordOwnership,
} satisfies RecordContract<z.infer<typeof schema>>

/**
 * @param rows The profile's `practice_choice` table.
 * @param rows.entries Reads its occupied native slots.
 * @param report Metadata-only storage diagnostics.
 * @returns A classified snapshot of the stored choice.
 */
export function bindPracticeChoice(
  rows: { entries(): Iterable<[string, unknown]> },
  report: RecordDiagnosticSink,
) {
  return createRecordReader(table, rows, contract, report, (key) => key === profileKey)
}
