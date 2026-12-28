import type { createReading } from '../../reading/index.ts'
import type { CourseChangeEligibility } from '../../storage/startup-recovery.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import type { bindCourseDeletionCleanup } from './cleanup-course-deletion.ts'
import type { bindAuthoredCourseReadback } from './read-authored-course.ts'

const reread = { kind: 'storage-unavailable', reason: 'read-failed' } as const
type Cleanup = ReturnType<typeof bindCourseDeletionCleanup>
type ReplaceLastPlace = ReturnType<typeof createReading>['replace']

/**
 * @param cleanup Authoritative markers and cleanup uncertainty from the same store opening.
 * @returns Deletion status and guards fenced until this opening ends.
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
    hasDeletionWithoutCourse(hasReadableCourse: (id: string) => boolean) {
      // An unreadable or conflicting decision cannot grant cleanup or establish key absence.
      const candidates = [
        ...cleanup.possibleDamagedDecisionIds(),
        ...uncertain,
        ...cleanup.uncertainCourseIds(),
      ]
      return candidates.some((id) => !id || !hasReadableCourse(id))
    },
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
    bindRecoveryCourses: (courses: () => Iterable<string>) => () =>
      [...courses()].filter((id) => !readPending(id)),
    bindAuthoredReadback(readAuthoredCourse: ReturnType<typeof bindAuthoredCourseReadback>) {
      // Keep the lock through complete-text reads, including during shutdown.
      return (id: string) =>
        cleanup.within(id, () => {
          if (readPending(id)?.basis === 'damaged') return Promise.resolve(undefined)
          return readAuthoredCourse(id)
        })
    },
    bindLastPlaceReplacement(replace: ReplaceLastPlace): ReplaceLastPlace {
      return async (value, preserveAt, signal) => {
        const cancelled = { kind: 'cancelled' } as const
        const result = await cleanup.within(
          value.courseId,
          (active) => {
            if (readPending(value.courseId)) return Promise.resolve(cancelled)
            return replace(value, preserveAt, active)
          },
          signal,
        )
        return result ?? cancelled
      }
    },
  }
}
