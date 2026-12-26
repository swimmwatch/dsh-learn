import type { CoursePublication } from './course-publication-port.ts'

export type CourseAuthority = Pick<
  NonNullable<ReturnType<CoursePublication['read']>>,
  'state' | 'changeNumber'
>

export interface CourseAdmissionPort<Course> extends Pick<
  CoursePublication,
  'available' | 'eligible' | 'freeNumber'
> {
  read(courseId: string): Course | undefined
}

type Decision<Course> =
  | { kind: 'admitted'; course: Course; changeNumber: number }
  | { kind: 'unavailable' | 'course-changed' | 'interrupted-number' }

/**
 * @param repository Readiness and current authority inside the active course scope.
 * @param courseId The course being changed.
 * @param expectedBasis The caller's prior change number, or undefined if omitted.
 * @returns The next free number or a refusal before any write.
 */
export function admitCourseChange<Course extends CourseAuthority>(
  repository: CourseAdmissionPort<Course>,
  courseId: string,
  expectedBasis: number | undefined,
): Decision<Course> {
  if (!repository.available()) return { kind: 'unavailable' }
  const course = repository.read(courseId)
  if (!course || course.state === 'deleting' || !repository.eligible(courseId))
    return { kind: 'unavailable' }
  if (expectedBasis !== undefined && expectedBasis !== course.changeNumber)
    return { kind: 'course-changed' }
  const changeNumber = course.changeNumber + 1
  if (!Number.isSafeInteger(changeNumber)) return { kind: 'unavailable' }
  if (!repository.freeNumber(courseId, changeNumber)) return { kind: 'interrupted-number' }
  return { kind: 'admitted', course, changeNumber }
}
