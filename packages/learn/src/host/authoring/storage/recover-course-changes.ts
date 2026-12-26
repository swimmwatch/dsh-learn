import { bindCourseRecords } from '../../library/index.ts'
import { bindLastPlaces, bindReadingCourseRecords } from '../../reading/index.ts'
import { createGenerationFence } from '../../storage/generation-fence.ts'
import type { openNativeDomain } from '../../storage/native-domain.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import type { StoreGeneration } from '../../storage/store-state.ts'
import { readConfirmed, writeConfirmed } from '../../storage/store-write-errors.ts'
import { bindCourseChanges, bindPlanVersions } from './course-inventory.ts'

const ignoreDiagnostic = () => {}

/**
 * Run before accepting writes, or inside the owning course's write queue.
 * @param store The open Learn domain.
 * @param generation The established profile generation.
 * @param courseId The course being recovered.
 * @returns Whether numbered recovery permits another change, after native acknowledgements.
 */
export async function recoverCourseChanges(
  store: Awaited<ReturnType<typeof openNativeDomain>>,
  generation: StoreGeneration,
  courseId: string,
): Promise<boolean> {
  const fence = createGenerationFence(generation)
  const { course, changes, scope } = readConfirmed(() => {
    const courses = bindCourseRecords(store, ignoreDiagnostic)
    const changes = bindCourseChanges(store, ignoreDiagnostic).course(courseId)
    const scope = [
      courses.course(courseId),
      changes,
      ...[
        bindPlanVersions(store, ignoreDiagnostic),
        ...bindReadingCourseRecords(store, ignoreDiagnostic),
        bindLastPlaces(store, ignoreDiagnostic),
        preservation.inspect(store.table('set_aside_records'), ignoreDiagnostic),
      ].map((reader) => reader.course(courseId)),
    ]
    return { course: courses.read(courseId), changes, scope }
  })
  if (course.kind !== 'readable' || !fence.canMutate(true, course.owner, scope)) return false

  const rows = store.table('course_changes')
  let clear = true
  for (const [key, record] of changes.records) {
    // The change inventory establishes ownership of damaged records only from valid keys.
    if (Number(key.split('/')[1]) <= course.data.changeNumber) continue
    if (record.kind === 'unreadable') clear = false
    else if (!(await writeConfirmed(() => rows.delete(key)))) return false
  }
  return clear
}
