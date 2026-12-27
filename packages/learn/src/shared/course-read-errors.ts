export const COURSE_READ_ERROR = {
  missing: 'dsh-learn/course-not-found',
  deleting: 'dsh-learn/course-deleting',
  unreadable: 'dsh-learn/content-unavailable',
  storageUnavailable: 'dsh-learn/storage-unavailable',
} as const

export const RECORD_READ_REASON = {
  damaged: 'record-damaged',
  newer: 'record-newer',
} as const

export type RecordReadReason = (typeof RECORD_READ_REASON)[keyof typeof RECORD_READ_REASON]
