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
 * @param problem - The established unreadable record classification.
 * @returns The wire reason, without choosing which record or error to report.
 */
export function recordReadReason(problem: 'damaged' | 'newer-version'): RecordReadReason {
  return problem === 'damaged' ? RECORD_READ_REASON.damaged : RECORD_READ_REASON.newer
}

export const COURSE_CLEANUP_FAILURE = {
  scope: 'scope-unverified',
  storage: 'storage-outcome-unknown',
  stop: 'activity-stop-failed',
  selection: 'selection-clear-failed',
  file: 'file-cleanup-failed',
  record: 'record-cleanup-failed',
  authority: 'authority-cleanup-failed',
} as const

export type CourseCleanupFailure =
  (typeof COURSE_CLEANUP_FAILURE)[keyof typeof COURSE_CLEANUP_FAILURE]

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
