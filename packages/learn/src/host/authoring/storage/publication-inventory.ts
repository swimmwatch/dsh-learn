import { bindCourseRecords, bindDiagnosticRecords } from '../../library/index.ts'
import { inspectSourceInventory } from '../../materials/index.ts'
import { bindLastPlaces, bindReadingCourseRecords } from '../../reading/index.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import { bindCourseChanges, bindPlanVersions } from './course-inventory.ts'

const ignoreDiagnostic = () => {}

/**
 * @param store The open Learn domain.
 * @returns One classified inventory for numbered recovery and guarded authoring.
 */
export function inspectPublicationInventory(store: Parameters<typeof createRecordWriter>[0]) {
  const courses = bindCourseRecords(store, ignoreDiagnostic)
  const changes = bindCourseChanges(store, ignoreDiagnostic)
  const saved = preservation.inspect(store.table('set_aside_records'), ignoreDiagnostic)
  const content = [
    bindPlanVersions(store, ignoreDiagnostic),
    ...bindReadingCourseRecords(store, ignoreDiagnostic),
    bindDiagnosticRecords(store, ignoreDiagnostic),
  ]
  const places = bindLastPlaces(store, ignoreDiagnostic)
  const sources = inspectSourceInventory(store, ignoreDiagnostic)
  return {
    courses,
    courseIds: () =>
      new Set(
        [courses, ...content, changes, places, saved, sources].flatMap((row) => [
          ...row.courseIds(),
        ]),
      ),
    course(id: string) {
      const numbered = changes.course(id)
      const preserved = saved.course(id)
      const scope = [
        courses.course(id),
        ...content.map((rows) => rows.course(id)),
        ...sources.scope(id),
        numbered,
        places.course(id),
        preserved,
      ]
      return { numbered, preserved, scope }
    },
  }
}
