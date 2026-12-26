import { admitCourseChange } from './course-admission.ts'
import type { CoursePublication, CourseScope, RenameCourse } from './course-publication-port.ts'

type Refusal =
  'cancelled' | 'invalid-title' | 'course-changed' | 'unavailable' | 'interrupted-number'
type Result = { kind: Refusal } | { kind: 'confirmed'; changeNumber: number }
type Announcement = (courseId: string, changeNumber: number) => void | Promise<void>

export class ChangeCourse {
  readonly rename: (input: RenameCourse, signal?: AbortSignal) => Promise<Result>

  constructor(repository: CoursePublication, queue: CourseScope, announce: Announcement) {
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
  const cancelled = () => signal.aborted
  if (cancelled() || !(await repository.writeChange(input, changeNumber, signal)))
    return { kind: 'cancelled' }
  if (cancelled() || !(await course.writeTitle(title, changeNumber, signal)))
    return { kind: 'cancelled' }
  return { kind: 'confirmed', changeNumber }
}
