import { admitCourseChange } from './course-admission.ts'
import type { CoursePublication, CourseScope, RenameCourse } from './course-publication-port.ts'

type Refusal =
  'cancelled' | 'invalid-title' | 'course-changed' | 'unavailable' | 'interrupted-number'
type Result = { kind: Refusal } | { kind: 'confirmed'; changeNumber: number }
type Announcement = (courseId: string, changeNumber: number) => void | Promise<void>

export class ChangeCourse {
  readonly rename: (input: RenameCourse, signal?: AbortSignal) => Promise<Result>

  /**
   * Bind the write queue and observer together so the observer runs outside the course scope.
   * @param repository Authority for allocating and publishing a course revision.
   * @param queue Serializes competing writes to the same course.
   * @param announce Invalidation sink; its failure cannot revoke a confirmed revision.
   */
  constructor(repository: CoursePublication, queue: CourseScope, announce: Announcement) {
    /**
     * A cancellation before the queue admits the write has no revision to announce.
     * @param input Exact requested title and the caller's optional observed revision.
     * @param signal Bounds admission and dispatch, not delivery of a confirmed invalidation.
     * @returns The write outcome, unaffected by observer failure after scope release.
     */
    this.rename = async (input, signal) => {
      const { courseId, title, createdAt, sessionId, expectedBasis } = input
      if (!title.trim()) return { kind: 'invalid-title' }
      if (!repository.available()) return { kind: 'unavailable' }
      const admitted = {
        courseId,
        title,
        createdAt,
        sessionId,
        ...(expectedBasis === undefined ? {} : { expectedBasis }),
      }
      const result = await queue.within(
        courseId,
        (active) => publish(repository, admitted, active),
        signal,
      )
      if (result?.kind === 'confirmed') {
        try {
          await announce(courseId, result.changeNumber)
        } catch {
          // The deciding write is already durable.
        }
      }
      return result ?? { kind: 'cancelled' }
    }
  }
}

// Any wait for a learner's answer belongs before the service call.
async function publish(
  repository: CoursePublication,
  input: RenameCourse,
  signal: AbortSignal,
): Promise<Result> {
  const { courseId, expectedBasis, title } = input
  const admission = admitCourseChange(repository, courseId, expectedBasis)
  if (admission.kind !== 'admitted') return admission
  const { course, changeNumber } = admission
  const writes = {
    writeChange: () => repository.writeChange(input, changeNumber, signal),
    writeCourse: () => course.writeTitle(title, changeNumber, signal),
  }
  if (!(await publishCourseMetadata(writes, signal))) return { kind: 'cancelled' }
  return { kind: 'confirmed', changeNumber }
}

export interface CourseMetadataWrites {
  writeChange(): Promise<boolean>
  writeCourse(): Promise<boolean>
}

/**
 * @param writes Hidden change record and the authority that makes it visible.
 * @param signal The current course scope, checked before each dispatch, never after the final ACK.
 * @param beforeDecision Optional recheck of the original caller after the history acknowledgement.
 * @returns Whether the authoritative course write was acknowledged.
 */
export async function publishCourseMetadata(
  writes: CourseMetadataWrites,
  signal: AbortSignal,
  beforeDecision?: () => void,
) {
  const cancelled = () => signal.aborted
  if (cancelled()) return false
  const changeAcknowledged = await writes.writeChange()
  if (!changeAcknowledged || cancelled()) return false
  beforeDecision?.()
  return writes.writeCourse()
}
