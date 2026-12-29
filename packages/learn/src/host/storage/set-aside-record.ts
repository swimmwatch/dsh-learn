import { z } from 'zod'

import { nativeDomain, rawSchema } from './native-domain.ts'
import {
  classifyRecord,
  envelopeSchema,
  type OccupiedRecord,
  type RecordContract,
  type UnreadableRecord,
} from './record-envelope.ts'
import {
  isNativeRowKey,
  isReplaceableProfileTable,
  profileKey,
  recordId,
  recordTimestamp,
  replaceableProfileTables,
} from './record-formats.ts'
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
const fromV2 = (data: unknown) => (setAsideV2.safeParse(data).success ? data : undefined)
const setAsideV3 = z.union([
  setAsideV2,
  z.strictObject({
    ...setAsideV2.shape,
    table: z.enum(replaceableProfileTables),
    key: z.literal(profileKey),
  }),
])

type Preserved = z.infer<typeof setAsideV3>

/**
 * @param id The preserved record's native key.
 * @param data Untrusted persisted data after any legacy translation.
 * @returns The preservation metadata and unchanged opaque original.
 */
export function parseSetAsideRecord(id: string, data: unknown) {
  const source = setAsideV3.safeParse(data).data
  if (source?.setAsideId !== id) return
  const { table, key } = source
  if (table === 'last_places' || isNativeRowKey(nativeDomain.tables, table, key)) return source
}

parseSetAsideRecord.recordSchema = setAsideV3

function profileOwner(id: string, envelope: z.infer<typeof envelopeSchema>) {
  if (envelope.v !== 3 || envelope.owner !== '') return
  const source = parseSetAsideRecord(id, envelope.data)
  if (source && isReplaceableProfileTable(source.table)) return envelope.owner
}

const contract: RecordContract<Preserved> = {
  version: nativeDomain.tables.set_aside_records.recordVersion,
  translations: new Map([
    [1, fromV1],
    [2, fromV2],
  ]),
  parse: parseSetAsideRecord,
  ownerOf({ key, table }) {
    if (isReplaceableProfileTable(table)) return ''
    return table === 'last_places' ? key : key.slice(0, key.indexOf('/'))
  },
  allowsProfileOwner: 'supported-only',
  verifyOwner(id, _raw, envelope) {
    if (!envelope || envelope.v > contract.version) return true
    if (envelope.v !== 3 && envelope.owner !== '') return true
    return profileOwner(id, envelope) !== undefined
  },
}

export type PreservationTimeProvider = (previous: UnreadableRecord) => string | undefined
type PreservationRows = {
  get(key: string): unknown
  put(key: string, value: unknown): Promise<void>
}
type PreservationSource = { table: string; key: string; raw: unknown; at: string }

/**
 * Persist the original JSON, not the parser's view of it, under a new preservation key.
 * @param rows The native preservation table.
 * @param owner The already-established owner of the source.
 * @param source The exact occupied native slot and preservation time.
 * @param v The stored representation for this preservation family.
 * @param signal The profile request and opening's combined cancellation, when applicable.
 */
async function putOriginal(
  rows: PreservationRows,
  owner: string,
  source: PreservationSource,
  v: number,
  signal?: AbortSignal,
) {
  const setAsideId = globalThis.crypto.randomUUID()
  const data = { setAsideId, ...source, problem: 'damaged' }
  const envelope = { v, owner, data }
  // Validate the actual stored version: v1/v2 cannot carry a profile original.
  if (classifyRecord(setAsideId, envelope, contract).kind !== 'readable')
    throw new TypeError('Invalid preserved record')
  if (readConfirmed(() => rows.get(setAsideId)) !== undefined)
    throw new TypeError('Cannot overwrite a preserved record')
  if (signal?.aborted) return
  await putConfirmed(() => rows.put(setAsideId, envelope))
}

export const preservation = {
  profileOwner(key: string, raw: unknown) {
    const envelope = envelopeSchema.safeParse(raw).data
    if (envelope) return profileOwner(key, envelope)
  },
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
  async write(rows: PreservationRows, owner: string, source: PreservationSource) {
    const v = source.table === 'last_places' ? 1 : 2
    await putOriginal(rows, owner, source, v)
  },
  /**
   * Store only the profile writer's already-proved damaged source under the v3 layout.
   * @param rows The native preservation table, separate from the replacement table.
   * @param source The exact opaque original and the approved preservation time.
   * @param source.table The singleton table already proved to belong to the profile.
   * @param source.raw The original native JSON, including its envelope.
   * @param source.at When the learner-approved preservation was prepared.
   * @param signal Combined request and store-opening cancellation until dispatch.
   */
  async writeProfile(
    rows: PreservationRows,
    source: { table: (typeof replaceableProfileTables)[number]; raw: unknown; at: string },
    signal: AbortSignal,
  ) {
    await putOriginal(rows, '', { ...source, key: profileKey }, contract.version, signal)
  },
}
