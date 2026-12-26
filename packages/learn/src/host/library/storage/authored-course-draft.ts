import { classifyRecord } from '../../storage/record-envelope.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { courseRecordContract } from './course-record.ts'

type Course = NonNullable<ReturnType<typeof courseRecordContract.parse>>

/**
 * @param writer Guarded native access for this profile opening.
 * @returns Authority lookup and a draft write to use only after admission in the same scope.
 */
export function bindAuthoredCourseDrafts(
  writer: Pick<ReturnType<typeof createRecordWriter>, 'read' | 'write'>,
) {
  return {
    read(courseId: string) {
      if (!courseRecordContract.ownerFromKey(courseId)) return
      const raw = writer.read('courses', courseId)
      if (raw === undefined) return
      const row = classifyRecord(courseId, raw, courseRecordContract)
      if (row.kind !== 'readable') throw dependentRecordError('course', courseId, row)
      return row.data
    },
    draft(
      { courseId, createdAt }: { courseId: string; createdAt: string },
      { creationKey, title }: { creationKey: string; title: string },
      current: Course | undefined,
    ) {
      if (!creationKey.trim()) return { course: undefined }
      if (current) return { course: current.creationKey === creationKey ? current : undefined }
      const course = courseRecordContract.parse(courseId, {
        courseId,
        title,
        shortDescription: null,
        description: null,
        iconFileId: null,
        origin: { kind: 'created' },
        state: 'draft',
        currentPlanVersion: null,
        currentCompositions: [],
        preferences: null,
        mainSessionId: null,
        lastPackageVersion: 0,
        rules: null,
        changeNumber: 0,
        createdAt,
        creationKey,
        deletion: null,
      })
      if (!course) return { course: undefined }
      return {
        course,
        establish: (signal: AbortSignal) =>
          writer.write({
            table: 'courses',
            key: courseId,
            courseId,
            value: { v: courseRecordContract.version, owner: courseId, data: course },
            contract: courseRecordContract,
            signal,
          }),
      }
    },
  }
}
