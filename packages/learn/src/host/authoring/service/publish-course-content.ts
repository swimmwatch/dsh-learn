import type { CoursePublication, CourseScope } from './course-publication-port.ts'

interface Request {
  courseId: string
  expectedBasis?: number
}

type Authority = Pick<NonNullable<ReturnType<CoursePublication['read']>>, 'state' | 'changeNumber'>
type Refusal = { kind: 'cancelled' | 'unavailable' | 'course-changed' | 'interrupted-number' }
type Result = Refusal | { kind: 'confirmed'; changeNumber: number }
interface Admission<Input, Course, Prepared> extends Pick<
  CoursePublication,
  'available' | 'eligible' | 'freeNumber'
> {
  read(courseId: string): Course | undefined
  prepare(input: Input, signal: AbortSignal): Promise<Prepared | undefined>
}

const staleBasis = (basis: number | undefined, now: number) => (basis ?? now) !== now

/**
 * @param admission Native admission checks and owned prerequisites.
 * @param queue The existing course scope; learner confirmation happens before this call.
 * @param commit The narrow authored write port, called only inside the active scope.
 * @param announce The confirmed-change observer, called after the scope is released.
 * @returns The scoped operation, not a separately callable preparation phase.
 */
export function publishCourseContent<Input extends Request, Course extends Authority, Prepared>(
  admission: Admission<Input, Course, Prepared>,
  queue: CourseScope,
  commit: (
    verified: { input: Input; course: Course; prepared: Prepared; changeNumber: number },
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
        if (staleBasis(expectedBasis, course.changeNumber)) return { kind: 'course-changed' }
        const changeNumber = course.changeNumber + 1
        if (!Number.isSafeInteger(changeNumber)) return { kind: 'unavailable' }
        if (!admission.freeNumber(courseId, changeNumber)) return { kind: 'interrupted-number' }
        const prepared = await admission.prepare(request, active)
        if (!prepared || active.aborted) return { kind: 'cancelled' }
        return commit({ input: request, course, prepared, changeNumber }, active).then(
          (confirmed) => (confirmed ? { kind: 'confirmed', changeNumber } : { kind: 'cancelled' }),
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
