import { z } from 'zod'

import {
  classifyRecord,
  type OccupiedRecord,
  type RecordContract,
  type UnreadableRecord,
} from './record-envelope.ts'
import { recordId, recordTimestamp } from './record-formats.ts'
import { dependentRecordError } from './record-read-errors.ts'
import { putConfirmed, readConfirmed } from './store-write-errors.ts'

const preserved = z.strictObject({
  setAsideId: recordId,
  table: z.string().min(1),
  key: z.string().min(1),
  raw: z.json(),
  problem: z.literal('damaged'),
  at: recordTimestamp,
})
const contract: RecordContract<z.infer<typeof preserved>> = {
  version: 1,
  parse(key, data) {
    const parsed = preserved.safeParse(data)
    if (parsed.success && parsed.data.setAsideId === key && parsed.data.table === 'last_places')
      return parsed.data
  },
  ownerOf: ({ key }) => key,
}

export const preservation = {
  inspect(rows: { entries(): Iterable<[string, unknown]> }, report: (metadata: object) => void) {
    const table = 'set_aside_records'
    for (const [key, raw] of rows.entries()) {
      if (!recordId.safeParse(key).success) report({ table, problem: 'damaged' })
      else {
        const record = classifyRecord(key, raw, contract)
        if (record.kind === 'unreadable') report({ table, key, problem: record.problem })
      }
    }
  },
  requiredTime(
    { table, key, courseId }: { table: string; key: string; courseId: string },
    previous: OccupiedRecord<unknown> | undefined,
    replacement?: (previous: UnreadableRecord) => string | undefined,
  ) {
    if (previous?.kind !== 'unreadable') return
    const newer = previous.problem === 'newer-version'
    const at = table === 'last_places' && key === courseId ? replacement?.(previous) : undefined
    if (newer || at === undefined) throw dependentRecordError('course', courseId, previous)
    return at
  },
  async write(
    rows: { get(key: string): unknown; put(key: string, value: unknown): Promise<void> },
    owner: string,
    source: { table: string; key: string; raw: unknown; at: string },
  ) {
    const setAsideId = globalThis.crypto.randomUUID()
    const data = { setAsideId, ...source, problem: 'damaged' }
    // Validate without taking Zod's parsed copy, which may omit fields in raw JSON.
    if (!preserved.safeParse(data).success) throw new TypeError('Invalid preserved record')
    if (readConfirmed(() => rows.get(setAsideId)) !== undefined)
      throw new TypeError('Cannot overwrite a preserved record')
    await putConfirmed(() => rows.put(setAsideId, { v: contract.version, owner, data }))
  },
}
