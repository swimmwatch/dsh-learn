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
  const course = readEligibleCourse(repository, courseId)
  if (!course) return { kind: 'unavailable' }
  if (expectedBasis !== undefined && expectedBasis !== course.changeNumber)
    return { kind: 'course-changed' }
  const changeNumber = course.changeNumber + 1
  if (!Number.isSafeInteger(changeNumber)) return { kind: 'unavailable' }
  if (!repository.freeNumber(courseId, changeNumber)) return { kind: 'interrupted-number' }
  const cancelled = () => signal.aborted
  if (cancelled() || !(await repository.writeChange(input, changeNumber, signal)))
    return { kind: 'cancelled' }
  if (cancelled() || !(await course.writeTitle(title, changeNumber, signal)))
    return { kind: 'cancelled' }
  return { kind: 'confirmed', changeNumber }
}

function readEligibleCourse(repository: CoursePublication, courseId: string) {
  if (!repository.available()) return
  const course = repository.read(courseId)
  if (course && course.state !== 'deleting' && repository.eligible(courseId)) return course
}
