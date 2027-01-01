import { bindCourseRecords, bindDiagnosticRecords } from '../../library/index.ts'
import { inspectKnowledgeBaseInventory, inspectSourceInventory } from '../../materials/index.ts'
import { bindLastPlaces, bindReadingCourseRecords } from '../../reading/index.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import { bindCourseAgentRecords } from './course-agent-records.ts'
import { bindCourseChanges, bindPlanVersions } from './course-inventory.ts'

const ignoreDiagnostic = () => {}

/**
 * @param store The open Learn domain.
 * @param report Metadata-only diagnostics for these records.
 * @returns Classified course records shared by publication, Reading writes and leftover recovery.
 */
export function bindPublicationCourseRecords(
  store: Parameters<typeof createRecordWriter>[0],
  report: RecordDiagnosticSink,
) {
  return [
    bindCourseRecords(store, report),
    bindCourseChanges(store, report),
    bindPlanVersions(store, report),
    ...bindReadingCourseRecords(store, report),
    bindDiagnosticRecords(store, report),
    ...Object.values(bindCourseAgentRecords(store, report)),
    ...inspectSourceInventory(store, report).readers,
    ...inspectKnowledgeBaseInventory(store, report),
  ] as const
}

/**
 * @param store The open Learn domain.
 * @returns One classified inventory for numbered recovery and guarded authoring.
 */
export function inspectPublicationInventory(store: Parameters<typeof createRecordWriter>[0]) {
  const [courses, changes, ...content] = bindPublicationCourseRecords(store, ignoreDiagnostic)
  const saved = preservation.inspect(store.table('set_aside_records'), ignoreDiagnostic)
  const places = bindLastPlaces(store, ignoreDiagnostic)
  const readers = [courses, ...content, changes, places, saved]
  return {
    courses,
    readers,
    courseIds: () => new Set(readers.flatMap((row) => [...row.courseIds()])),
    course(id: string) {
      const numbered = changes.course(id)
      const preserved = saved.course(id)
      const scope = [
        courses.course(id),
        ...content.map((rows) => rows.course(id)),
        numbered,
        places.course(id),
        preserved,
      ]
      return { numbered, preserved, scope }
    },
  }
}
