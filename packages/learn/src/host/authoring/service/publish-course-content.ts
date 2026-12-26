import {
  admitCourseChange,
  type Admitted,
  type CourseAuthority,
  type PublicationAdmission,
  type PublicationRequest,
} from './course-admission.ts'
import type { CourseScope } from './course-publication-port.ts'

type Refusal = { kind: 'cancelled' | 'unavailable' | 'course-changed' | 'interrupted-number' }
type Result = Refusal | { kind: 'confirmed'; changeNumber: number }

/**
 * @param admission Native admission checks and owned prerequisites.
 * @param queue The existing course scope; learner confirmation happens before this call.
 * @param commit The narrow authored write port, called only inside the active scope.
 * @param announce The confirmed-change observer, called after the scope is released.
 * @returns The publication operation that reports a confirmed change or a refusal.
 */
export function publishCourseContent<
  Input extends PublicationRequest,
  Course extends CourseAuthority,
  Prepared,
>(
  admission: PublicationAdmission<Input, Course, Prepared>,
  queue: CourseScope,
  commit: (
    verified: Admitted<Input, Course> & { prepared: Prepared },
    signal: AbortSignal,
  ) => Promise<boolean>,
  announce: (courseId: string, changeNumber: number) => void | Promise<void>,
) {
  return async (input: Input & PublicationRequest, signal?: AbortSignal): Promise<Result> => {
    if (!admission.available()) return { kind: 'unavailable' }
    const request = structuredClone(input)
    const { courseId, expectedBasis, draft } = request
    const result = await queue.within(
      courseId,
      async (active): Promise<Result> => {
        const selectDraft =
          draft === undefined
            ? undefined
            : (current: Course | undefined) => admission.draft(request, draft, current)
        const fresh = admitCourseChange(admission, courseId, expectedBasis, selectDraft)
        if (fresh.kind !== 'admitted') return fresh
        if (fresh.establish && !(await fresh.establish(active))) return { kind: 'cancelled' }
        const { course, changeNumber } = fresh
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
