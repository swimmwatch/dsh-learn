import type { bindAuthoredCourseDrafts } from '../../library/index.ts'
import type { bindAuthoredModuleReadback } from '../../reading/index.ts'
import { mismatchedRecord, requireDependentRecord } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { planContract } from './course-inventory.ts'

type ReadModule = ReturnType<typeof bindAuthoredModuleReadback>

/**
 * @param readCourse The Library's addressed authoritative course read.
 * @param read The acknowledged native record read.
 * @param readModule Reading's authored composition and full text readback.
 * @returns Only the identity and authoritative published view needed for authored use.
 */
export function bindAuthoredCourseReadback(
  readCourse: ReturnType<typeof bindAuthoredCourseDrafts>['read'],
  read: ReturnType<typeof createRecordWriter>['read'],
  readModule: ReadModule,
) {
  return async (courseId: string) => {
    const course = readCourse(courseId)
    if (!course) return { kind: 'missing' } as const
    const identity = {
      courseId: course.courseId,
      creationKey: course.creationKey,
      changeNumber: course.changeNumber,
    }
    if (course.state !== 'active') return { kind: course.state, ...identity }

    const planVersion = course.currentPlanVersion
    const key = `${courseId}/${String(planVersion)}`
    const plan = requireDependentRecord(
      'plan-version',
      key,
      read('plan_versions', key),
      planContract,
    )
    const moduleIds = plan.modules.map(({ moduleId }) => moduleId)
    const preparedModules: Awaited<ReturnType<ReadModule>>[] = []
    for (const pointer of course.currentCompositions) {
      if (!moduleIds.includes(pointer.moduleId)) throw mismatchedRecord('course', courseId)
      preparedModules.push(await readModule(courseId, planVersion, pointer))
    }
    return { kind: 'readable', ...identity, planVersion, moduleIds, preparedModules } as const
  }
}
