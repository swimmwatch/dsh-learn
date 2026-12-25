import { z } from 'zod'

import type { OccupiedRecord } from './record-envelope.ts'
import { recordId, recordTimestamp } from './record-formats.ts'
import { dependentRecordError } from './record-read-errors.ts'
import { putConfirmed, readConfirmed } from './store-write-errors.ts'

const table = 'last_places'
const problem = 'damaged'

const preserved = z.strictObject({
  setAsideId: recordId,
  table: z.literal(table),
  key: recordId,
  raw: z.json(),
  problem: z.literal(problem),
  at: recordTimestamp,
})

export const preservation = {
  requiredTime(
    intent: { table: string; key: string; courseId: string },
    previous: OccupiedRecord<unknown> | undefined,
    at?: string,
  ) {
    if (previous?.kind !== 'unreadable') return
    const { table: target, key, courseId } = intent
    if (target === table && key === courseId && previous.problem === problem && at !== undefined)
      return at
    throw dependentRecordError('course', courseId, previous)
  },
  async write(
    rows: { get(key: string): unknown; put(key: string, value: unknown): Promise<void> },
    key: string,
    raw: unknown,
    at: string,
  ) {
    const setAsideId = globalThis.crypto.randomUUID()
    const data = { setAsideId, table, key, raw, problem, at }
    // Validate without taking Zod's parsed copy, which may omit fields in raw JSON.
    if (!preserved.safeParse(data).success) throw new TypeError('Invalid preserved record')
    if (readConfirmed(() => rows.get(setAsideId)) !== undefined)
      throw new TypeError('Cannot overwrite a preserved record')
    await putConfirmed(() => rows.put(setAsideId, { v: 1, owner: key, data }))
  },
}
