import { hasStoredCourse } from '../../library/index.ts'
import { courseFileCleanupBlock } from '../../storage/course-file-references.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import type { StoreAssembly } from '../../storage/private-store.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import type { CaptureLeftovers } from '../../storage/startup-recovery.ts'
import { writeConfirmed } from '../../storage/store-write-errors.ts'
import { courseFileKey } from './course-file-record.ts'
import { bindLastPlaces } from './course-inventory.ts'
import { captureCourseLeftoverFiles } from './course-leftover-inventory.ts'
import type { createReadingWriter } from './course-writer.ts'
import { removeCourseLeftover } from './remove-course-leftover.ts'
import { continueCourseFileCleanup } from './resume-course-file-cleanup.ts'

export type ReadingStorage = {
  store: Pick<StoreAssembly['store'], 'table'>
  bindCourseInventory: Parameters<typeof createReadingWriter>[3]
}

export type ReadingOpening = ReadingStorage & {
  generation: StoreAssembly['generation']
  logger: Pick<StoreAssembly['logger'], 'info' | 'warn'>
}

export const bindCourseLeftovers =
  ({
    store,
    scope: { directory, queue },
    bindCourseInventory,
  }: ReadingStorage & { scope: StoreAssembly['scope'] }): CaptureLeftovers =>
  (eligibility) => {
    const inventory = { tables: nativeDomain.tables, table: store.table.bind(store) }
    const known = (id: string) => hasStoredCourse(store, id)
    const jobs: (() => Promise<unknown>)[] = []
    for (const candidate of captureCourseLeftoverFiles(directory, known)) {
      const { courseId, fileId } = candidate.file
      if (!eligibility.canChangeCourse(courseId)) continue
      const proof = {
        ownsCandidate: () => known(courseId) && eligibility.canChangeCourse(courseId),
        scope: () =>
          [
            ...bindCourseInventory(() => {}),
            bindLastPlaces(store, () => {}),
            preservation.inspect(store.table('set_aside_records'), () => {}),
          ].map((reader) => reader.course(courseId)),
        isLeftover: () => false,
      }
      const key = courseFileKey(courseId, fileId)
      try {
        const metadata = inventory.table('course_files').get(key)
        const check = () => courseFileCleanupBlock(inventory, { fileId, key, metadata }, proof)
        if (check()) continue
        const remove = () => {
          if (metadata === undefined && 'provenance' in candidate)
            return removeCourseLeftover(
              inventory,
              directory,
              { ...candidate, metadata },
              {
                ...proof,
                provenance: candidate.provenance,
              },
            )
          const approval = candidate.receipt
            ? { receipt: candidate.receipt }
            : { authorize: () => candidate.authorize(metadata) }
          return continueCourseFileCleanup(directory, candidate.file, metadata, {
            ...approval,
            check,
            deleteMetadata: () => writeConfirmed(() => inventory.table('course_files').delete(key)),
          })
        }
        jobs.push(async () => queue.within(courseId, remove))
      } catch {
        // An unavailable candidate has no proof for removal.
      }
    }
    return Promise.resolve(async () => {
      for (const remove of jobs) await remove().catch(() => undefined)
    })
  }
