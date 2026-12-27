import { z } from 'zod'

import { nativeDomain, rawSchema } from './native-domain.ts'
import type { OccupiedRecord, RecordContract, UnreadableRecord } from './record-envelope.ts'
import { isNativeRowKey, recordId, recordTimestamp } from './record-formats.ts'
import { dependentRecordError } from './record-read-errors.ts'
import { createRecordReader } from './record-reader.ts'
import { putConfirmed, readConfirmed } from './store-write-errors.ts'

export const setAsideV2 = z.strictObject({
  setAsideId: recordId,
  table: z.enum(['last_places', 'course_changes']),
  key: z.string().min(1),
  raw: rawSchema,
  problem: z.literal('damaged'),
  at: recordTimestamp,
})
const isSetAsideId = (key: string) => recordId.safeParse(key).success
const fromV1 = (data: unknown) =>
  setAsideV2.safeParse(data).data?.table === 'last_places' ? data : undefined
const contract: RecordContract<z.infer<typeof setAsideV2>> = {
  version: nativeDomain.tables.set_aside_records.recordVersion,
  translations: new Map([[1, fromV1]]),
  parse(id, data) {
    const source = setAsideV2.safeParse(data).data
    if (source?.setAsideId !== id) return
    const { table, key } = source
    if (table === 'last_places' || isNativeRowKey(nativeDomain.tables, table, key)) return source
  },
  ownerOf: ({ key, table }) => (table === 'last_places' ? key : key.slice(0, key.indexOf('/'))),
}

export type PreservationTimeProvider = (previous: UnreadableRecord) => string | undefined

export const preservation = {
  inspect: (rows: { entries(): Iterable<[string, unknown]> }, report: (metadata: object) => void) =>
    createRecordReader(
      'set_aside_records',
      rows,
      contract,
      ({ key, ...detail }) => {
        report(isSetAsideId(key) ? { ...detail, key } : detail)
      },
      isSetAsideId,
    ),
  requiredTime(
    { table, key, courseId }: { table: string; key: string; courseId: string },
    previous: OccupiedRecord<unknown> | undefined,
    replacement?: PreservationTimeProvider,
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
    const parsed = contract.parse(setAsideId, data)
    if (!parsed || contract.ownerOf(parsed) !== owner)
      throw new TypeError('Invalid preserved record')
    if (readConfirmed(() => rows.get(setAsideId)) !== undefined)
      throw new TypeError('Cannot overwrite a preserved record')
    const v = source.table === 'last_places' ? 1 : contract.version
    await putConfirmed(() => rows.put(setAsideId, { v, owner, data }))
  },
}
