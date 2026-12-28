import { z } from 'zod'

import type { createGenerationFence } from '../../storage/generation-fence.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import { bindProfileRecord, type ProfileRecordStore } from '../../storage/profile-record-write.ts'
import type { RecordContract } from '../../storage/record-envelope.ts'
import {
  profileKey,
  profileRecordOwnership,
  recordTimestamp,
} from '../../storage/record-formats.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'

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
  table,
  version: nativeDomain.tables[table].recordVersion,
  parse: parsePracticeChoiceRecord,
  ...profileRecordOwnership,
} as const satisfies RecordContract<z.infer<typeof schema>> & { table: typeof table }

/**
 * @param store The admitted native opening, not an independently supplied table.
 * @param fence The established generation of the same opening.
 * @param report Metadata-only storage diagnostics.
 * @returns The acknowledgement-aware reader and writer for this table's canonical record.
 */
export function bindPracticeChoice(
  store: ProfileRecordStore,
  fence: ReturnType<typeof createGenerationFence>,
  report: RecordDiagnosticSink,
) {
  return bindProfileRecord(store, fence, contract, report)
}
