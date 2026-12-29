import type { createGenerationFence } from '../../storage/generation-fence.ts'
import { bindProfileRecord, type ProfileRecordStore } from '../../storage/profile-record-write.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'

export { parseProcessingEnvironmentRecord } from '../../storage/profile-record-shapes.ts'

/**
 * @param store The admitted native opening under the existing profile lock.
 * @param fence The established generation of that opening.
 * @param report Metadata-only storage diagnostics.
 * @returns Classified reads and acknowledgement-aware writes of the deciding singleton.
 */
export function bindProcessingEnvironmentRecord(
  store: ProfileRecordStore<'processing_environment'>,
  fence: ReturnType<typeof createGenerationFence>,
  report: RecordDiagnosticSink,
) {
  return bindProfileRecord(store, fence, 'processing_environment', report)
}
