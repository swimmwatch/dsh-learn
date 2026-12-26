import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import { bindCourseRecords } from '../../library/index.ts'
import { bindLastPlaces, bindReadingCourseRecords } from '../../reading/index.ts'
import { createGenerationFence } from '../../storage/generation-fence.ts'
import { nativeDomain, type openNativeDomain } from '../../storage/native-domain.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import type { StoreGeneration } from '../../storage/store-state.ts'
import { readConfirmed, writeConfirmed } from '../../storage/store-write-errors.ts'
import { courseChangeKey, courseChangesTable as table } from './course-change-key.ts'
import { bindCourseChanges, bindPlanVersions } from './course-inventory.ts'

const ignoreDiagnostic = () => {}
const header = z.object({ owner: z.unknown().optional(), v: z.unknown().optional() })

/**
 * @param store The open Learn domain, before accepting writes or inside the course's write queue.
 * @param generation The established profile generation.
 * @param courseId The course being recovered.
 * @returns Whether numbered recovery permits another change, after native acknowledgements.
 */
export async function recoverCourseChanges(
  store: Awaited<ReturnType<typeof openNativeDomain>>,
  generation: StoreGeneration,
  courseId: string,
): Promise<boolean> {
  const snapshot = readConfirmed(() => {
    const courses = bindCourseRecords(store, ignoreDiagnostic)
    const course = courses.read(courseId)
    if (course.kind !== 'readable') return
    const rows = store.table(table)
    const savedRows = store.table('set_aside_records')
    const changes = bindCourseChanges(store, ignoreDiagnostic).course(courseId)
    const saved = preservation.inspect(savedRows, ignoreDiagnostic).course(courseId)
    const readers = [
      courses,
      bindPlanVersions(store, ignoreDiagnostic),
      ...bindReadingCourseRecords(store, ignoreDiagnostic),
      bindLastPlaces(store, ignoreDiagnostic),
    ]
    const scope = [changes, saved, ...readers.map((reader) => reader.course(courseId))]
    if (!createGenerationFence(generation).canMutate(true, course.owner, scope)) return
    const records = changes.records.map(([key, record]) => ({ key, record, raw: rows.get(key) }))
    const unsafe = records.some(({ raw }) => {
      const { owner, v } = header.safeParse(raw).data ?? {}
      const newer = typeof v === 'number' && v > nativeDomain.tables[table].recordVersion
      return raw === undefined || newer || (owner !== undefined && owner !== courseId)
    })
    if (!unsafe) return { rows, savedRows, records, saved, changeNumber: course.data.changeNumber }
  })
  if (!snapshot) return false
  for (const { key, record, raw } of snapshot.records) {
    if (courseChangeKey.number(key) <= snapshot.changeNumber) continue
    if (record.kind === 'unreadable') {
      // Scope and the preserved source-key parser establish the course owner.
      const sameSource = snapshot.saved.records.some(([, row]) => {
        if (row.kind !== 'readable') return false
        const { table: from, key: sourceKey, raw: savedRaw } = row.data
        return from === table && sourceKey === key && isDeepStrictEqual(savedRaw, raw)
      })
      const source = { table, key, raw, at: new Date().toISOString() }
      if (!sameSource) await preservation.write(snapshot.savedRows, courseId, source)
    }
    if (!(await writeConfirmed(() => snapshot.rows.delete(key)))) return false
  }
  return true
}
