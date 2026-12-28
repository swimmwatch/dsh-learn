import { z } from 'zod'

import type { PublishedCourseStore } from '../../library/index.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import type { RecordContract } from '../../storage/record-envelope.ts'
import {
  gapChoice,
  gapRefs,
  isNativeRowKey,
  recordId,
  recordTimestamp,
} from '../../storage/record-formats.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'

const table = 'gap_decisions'
const identity = z.object({ gapDecisionId: recordId, courseId: recordId })
const decision = z.strictObject({
  ...identity.shape,
  gaps: gapRefs,
  choice: gapChoice,
  confirmationId: recordId,
  decidedAt: recordTimestamp,
})

/**
 * @param key The opaque ID of the deciding row.
 * @param data Untrusted persisted data for the exact shown gap references.
 * @returns The stored decision, independent of publication and current gap applicability.
 */
export function parseGapDecisionRecord(key: string, data: unknown) {
  const row = decision.safeParse(data).data
  return row?.gapDecisionId === key ? row : undefined
}

parseGapDecisionRecord.recordSchema = decision

export const gapDecisionContract = {
  version: nativeDomain.tables[table].recordVersion,
  parse: parseGapDecisionRecord,
  ownerOf: ({ courseId }) => courseId,
  verifyOwner(key, _raw, envelope) {
    // An opaque slot alone does not corroborate a course or permit cleanup.
    if (!envelope || !isNativeRowKey(nativeDomain.tables, table, key)) return false
    if (envelope.v > nativeDomain.tables[table].recordVersion)
      return recordId.safeParse(envelope.owner).success
    const row = identity.safeParse(envelope.data).data
    return row?.gapDecisionId === key && row.courseId === envelope.owner
  },
} satisfies RecordContract<z.infer<typeof decision>>

/**
 * @param store The selected native opening.
 * @param report Metadata-only diagnostics for its occupied gap decision rows.
 * @returns The classified reader shared by inventory and gap storage.
 */
export function bindGapDecisionRecords(store: PublishedCourseStore, report: RecordDiagnosticSink) {
  return createRecordReader(table, store.table(table), gapDecisionContract, report, (key) =>
    isNativeRowKey(nativeDomain.tables, table, key),
  )
}
