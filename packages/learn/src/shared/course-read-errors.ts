export const COURSE_READ_ERROR = {
  missing: 'dsh-learn/course-not-found',
  deleting: 'dsh-learn/course-deleting',
  unreadable: 'dsh-learn/content-unavailable',
  storageUnavailable: 'dsh-learn/storage-unavailable',
  diagnosticRequired: 'dsh-learn/diagnostic-required',
  entityNotFound: 'dsh-learn/entity-not-found',
} as const

export const RECORD_READ_REASON = {
  damaged: 'record-damaged',
  newer: 'record-newer',
} as const

export type RecordReadReason = (typeof RECORD_READ_REASON)[keyof typeof RECORD_READ_REASON]

/**
 * @param details - Untrusted details of a content-unavailable reply.
 * @returns The recognized record reason, or null for any other details.
 */
export function readRecordReason(details: unknown): RecordReadReason | null {
  if (typeof details !== 'object' || details === null || !('reason' in details)) return null
  const { reason } = details
  return reason === RECORD_READ_REASON.damaged || reason === RECORD_READ_REASON.newer
    ? reason
    : null
}
