import type { CoursePublication, CourseScope } from './course-publication-port.ts'

interface Request {
  courseId: string
  expectedBasis?: number
}

type Authority = Pick<NonNullable<ReturnType<CoursePublication['read']>>, 'state' | 'changeNumber'>
type Refusal = { kind: 'cancelled' | 'unavailable' | 'course-changed' | 'interrupted-number' }
type Result = Refusal | { kind: 'confirmed'; changeNumber: number }
type Admitted<Input, Course> = { input: Input; course: Course; changeNumber: number }
interface Admission<Input, Course, Prepared> extends Pick<
  CoursePublication,
  'available' | 'eligible' | 'freeNumber'
> {
  read(courseId: string): Course | undefined
  prepare(current: Admitted<Input, Course>, signal: AbortSignal): Promise<Prepared | undefined>
}

/**
 * @param admission Native admission checks and owned prerequisites.
 * @param queue The existing course scope; learner confirmation happens before this call.
 * @param commit The narrow authored write port, called only inside the active scope.
 * @param announce The confirmed-change observer, called after the scope is released.
 */
export function publishCourseContent<Input extends Request, Course extends Authority, Prepared>(
  admission: Admission<Input, Course, Prepared>,
  queue: CourseScope,
  commit: (
    verified: Admitted<Input, Course> & { prepared: Prepared },
    signal: AbortSignal,
  ) => Promise<boolean>,
  announce: (courseId: string, changeNumber: number) => void | Promise<void>,
) {
  return async (input: Input & Request, signal?: AbortSignal): Promise<Result> => {
    if (!admission.available()) return { kind: 'unavailable' }
    const request = structuredClone(input)
    const { courseId, expectedBasis } = request
    const result = await queue.within(
      courseId,
      async (active): Promise<Result> => {
        if (!admission.available()) return { kind: 'unavailable' }
        const course = admission.read(courseId)
        if (!course || course.state === 'deleting' || !admission.eligible(courseId))
          return { kind: 'unavailable' }
        if (expectedBasis !== undefined && expectedBasis !== course.changeNumber)
          return { kind: 'course-changed' }
        const changeNumber = course.changeNumber + 1
        if (!Number.isSafeInteger(changeNumber)) return { kind: 'unavailable' }
        if (!admission.freeNumber(courseId, changeNumber)) return { kind: 'interrupted-number' }
        const admitted = { input: request, course, changeNumber }
        const prepared = await admission.prepare(admitted, active)
        if (!prepared || active.aborted) return { kind: 'cancelled' }
        return commit({ ...admitted, prepared }, active).then((confirmed) =>
          confirmed ? { kind: 'confirmed', changeNumber } : { kind: 'cancelled' },
        )
      },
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
