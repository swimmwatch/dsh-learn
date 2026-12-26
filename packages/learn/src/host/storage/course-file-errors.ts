import { type CourseFileFailureReason, StoreError } from './store-error.ts'

export const courseFileError = (id: string, reason: CourseFileFailureReason) =>
  new StoreError(
    { kind: 'content-unavailable', entity: 'file', id, reason },
    'Course file unavailable',
  )

export const fileAccessError = (id: string, error: unknown) => {
  if (error instanceof StoreError) return error
  const missing = error instanceof Error && 'code' in error && error.code === 'ENOENT'
  return courseFileError(id, missing ? 'missing' : 'unreadable')
}
