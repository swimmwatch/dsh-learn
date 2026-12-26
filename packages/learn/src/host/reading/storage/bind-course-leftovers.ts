import { hasStoredCourse } from '../../library/index.ts'
import { courseFileCleanupBlock } from '../../storage/course-file-references.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import type { Assemble } from '../../storage/private-store.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import { courseFileKey } from './course-file-record.ts'
import { bindLastPlaces } from './course-inventory.ts'
import { captureCourseLeftoverFiles } from './course-leftover-inventory.ts'
import type { createReadingWriter } from './course-writer.ts'
import { removeCourseLeftover } from './remove-course-leftover.ts'

export const bindCourseLeftovers =
  (
    store: Parameters<Assemble>[0],
    { directory, queue }: Parameters<Assemble>[3],
    snapshots: Parameters<typeof createReadingWriter>[3],
  ): NonNullable<ReturnType<Assemble>['steps'][6]> =>
  (eligibility) => {
    const inventory = { tables: nativeDomain.tables, table: store.table.bind(store) }
    const known = (id: string) => hasStoredCourse(store, id)
    const jobs: (() => Promise<unknown>)[] = []
    for (const candidate of captureCourseLeftoverFiles(directory, known)) {
      const { courseId, fileId } = candidate.file
      const proof = {
        ownsCandidate: () => known(courseId) && eligibility.canChangeCourse(courseId),
        scope: () =>
          [
            ...snapshots(() => {}),
            bindLastPlaces(store, () => {}),
            preservation.inspect(store.table('set_aside_records'), () => {}),
          ].map((reader) => reader.course(courseId)),
        isLeftover: () => false,
        provenance: candidate.provenance,
      }
      const entry = { fileId, key: courseFileKey(courseId, fileId), metadata: undefined }
      let blocked: ReturnType<typeof courseFileCleanupBlock>
      try {
        blocked = courseFileCleanupBlock(inventory, entry, proof)
      } catch {
        // An unavailable candidate has no proof for removal.
        continue
      }
      if (!blocked)
        jobs.push(async () =>
          queue.within(courseId, () =>
            removeCourseLeftover(inventory, directory, candidate, proof),
          ),
        )
    }
    return Promise.resolve(async () => {
      for (const remove of jobs) await remove().catch(() => undefined)
    })
  }
