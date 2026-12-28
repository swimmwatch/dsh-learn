import type { createGenerationFence } from '../../storage/generation-fence.ts'
import { bindProfileRecord, type ProfileRecordStore } from '../../storage/profile-record-write.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'

export { contextFactKey, parseLearnerContextRecord } from '../../storage/profile-record-shapes.ts'

/**
 * @param store The admitted native opening, not an independently supplied table.
 * @param fence The established generation of the same opening.
 * @param report Metadata-only storage diagnostics.
 * @returns The acknowledgement-aware reader and writer for this table's canonical record.
 */
export function bindLearnerContext(
  store: ProfileRecordStore,
  fence: ReturnType<typeof createGenerationFence>,
  report: RecordDiagnosticSink,
) {
  return bindProfileRecord(store, fence, 'learner_context', report)
}
