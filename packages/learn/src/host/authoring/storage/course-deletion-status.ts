import type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import type { bindCourseDeletionCleanup } from './cleanup-course-deletion.ts'

const reread = { kind: 'storage-unavailable', reason: 'read-failed' } as const
type Cleanup = ReturnType<typeof bindCourseDeletionCleanup>

/**
 * @param cleanup Authoritative markers and cleanup uncertainty from the same store opening.
 * @returns Addressed and list status, fenced until this opening ends.
 */
export function bindCourseDeletionStatus(cleanup: Cleanup) {
  const uncertain = new Set<string>()
  const readPending = (id: string) => {
    const pending = cleanup.readPending(id)
    if (!pending && uncertain.has(id))
      throw storageUnavailable(reread.reason, 'Хранилище недоступно.')
    return pending
  }
  const read: Cleanup['read'] = (id) => {
    const current = cleanup.read(id)
    return current.kind !== 'course-deleting' && uncertain.has(id) ? reread : current
  }
  return {
    noteUnknownDecision: (id: string) => {
      uncertain.add(id)
    },
    readPending,
    read,
    capturePendingIds: () => {
      const ids = new Set(cleanup.pendingCourseIds())
      for (const id of [...uncertain, ...cleanup.uncertainCourseIds()]) {
        readPending(id)
        ids.add(id)
      }
      return ids
    },
    allowChanges: (eligibility: CourseChangeEligibility): CourseChangeEligibility => ({
      canChangeCourse: (id) => !readPending(id) && eligibility.canChangeCourse(id),
    }),
  }
}
