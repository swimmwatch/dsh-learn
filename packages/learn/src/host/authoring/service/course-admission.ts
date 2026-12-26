import type { CoursePublication } from './course-publication-port.ts'

export type CourseAuthority = Pick<
  NonNullable<ReturnType<CoursePublication['read']>>,
  'state' | 'changeNumber'
>

interface CourseAdmissionPort<Course> extends Pick<
  CoursePublication,
  'available' | 'eligible' | 'freeNumber'
> {
  read(courseId: string): Course | undefined
}

type DraftIntent = { creationKey: string; title: string }
export interface PublicationRequest {
  courseId: string
  expectedBasis?: number
  draft?: DraftIntent
}

export type Admitted<Input, Course> = { input: Input; course: Course; changeNumber: number }
export interface PublicationAdmission<Input, Course, Prepared> extends CourseAdmissionPort<Course> {
  draft(
    input: NoInfer<Input>,
    intent: DraftIntent,
    current: Course | undefined,
  ): CourseCandidate<Course>
  prepare(current: Admitted<Input, Course>, signal: AbortSignal): Promise<Prepared | undefined>
}

interface CourseCandidate<Course> {
  course: Course | undefined
  establish?: (signal: AbortSignal) => Promise<boolean>
}

type Decision<Course> =
  | {
      kind: 'admitted'
      course: Course
      changeNumber: number
      establish?: CourseCandidate<Course>['establish']
    }
  | { kind: 'unavailable' | 'course-changed' | 'interrupted-number' }

/**
 * @param repository Readiness and current authority inside the active course scope.
 * @param courseId The course being changed.
 * @param expectedBasis The caller's prior change number, or undefined if omitted.
 * @param selectDraft Optional selection of a matching course or an unwritten draft.
 * @returns The next free number or a refusal before any write.
 */
export function admitCourseChange<Course extends CourseAuthority>(
  repository: CourseAdmissionPort<Course>,
  courseId: string,
  expectedBasis: number | undefined,
  selectDraft = (course: Course | undefined): CourseCandidate<Course> => ({ course }),
): Decision<Course> {
  if (!repository.available()) return { kind: 'unavailable' }
  const { course, establish } = selectDraft(repository.read(courseId))
  if (!course || course.state === 'deleting' || !repository.eligible(courseId))
    return { kind: 'unavailable' }
  if (expectedBasis !== undefined && expectedBasis !== course.changeNumber)
    return { kind: 'course-changed' }
  const changeNumber = course.changeNumber + 1
  if (!Number.isSafeInteger(changeNumber)) return { kind: 'unavailable' }
  if (!repository.freeNumber(courseId, changeNumber)) return { kind: 'interrupted-number' }
  return { kind: 'admitted', course, changeNumber, establish }
}
