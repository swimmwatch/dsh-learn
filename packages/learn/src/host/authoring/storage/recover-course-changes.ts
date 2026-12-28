import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import { createGenerationFence } from '../../storage/generation-fence.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import { profileRecordProblem, profileRecordTables } from '../../storage/record-formats.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import type { StoreGeneration } from '../../storage/store-state.ts'
import { readConfirmed, writeConfirmed } from '../../storage/store-write-errors.ts'
import { courseChangeKey, courseChangesTable as table } from './course-change-key.ts'
import { inspectPublicationInventory } from './publication-inventory.ts'

const header = z.object({ owner: z.unknown().optional(), v: z.unknown().optional() })
type Store = Parameters<typeof inspectPublicationInventory>[0]

function profileLayoutKnown(store: Store) {
  for (const table of profileRecordTables) {
    const { recordVersion } = nativeDomain.tables[table]
    for (const [key, raw] of store.table(table).entries()) {
      if (profileRecordProblem(key, raw, recordVersion)) return false
    }
  }
  return true
}

/**
 * @param store The open Learn domain, before accepting writes or inside the course's write queue.
 * @param generation The established profile generation.
 * @param courseId The course being recovered.
 * @returns Whether numbered recovery permits another change, after native acknowledgements.
 */
export async function recoverCourseChanges(
  store: Store,
  generation: StoreGeneration,
  courseId: string,
): Promise<boolean> {
  const snapshot = readConfirmed(() => {
    const inventory = inspectPublicationInventory(store)
    const course = inventory.courses.read(courseId)
    if (course.kind !== 'readable') return
    const rows = store.table(table)
    const savedRows = store.table('set_aside_records')
    const { numbered, preserved, scope } = inventory.course(courseId)
    const fence = createGenerationFence(generation)
    if (!fence.canMutate(profileLayoutKnown(store), course.owner, scope)) return
    const records = numbered.records.map(([key, record]) => ({ key, record, raw: rows.get(key) }))
    const unsafe = records.some(({ raw }) => {
      const { owner, v } = header.safeParse(raw).data ?? {}
      let newer = false
      if (typeof v === 'number') {
        const currentVersion = nativeDomain.tables[table].recordVersion
        newer = v > currentVersion
      }
      return raw === undefined || newer || (owner !== undefined && owner !== courseId)
    })
    if (!unsafe)
      return { rows, savedRows, records, preserved, changeNumber: course.data.changeNumber }
  })
  if (!snapshot) return false
  for (const { key, record, raw } of snapshot.records) {
    if (courseChangeKey.number(key) <= snapshot.changeNumber) continue
    if (record.kind === 'unreadable') {
      // Scope and the preserved source-key parser establish the course owner.
      const sameSource = snapshot.preserved.records.some(([, row]) => {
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
