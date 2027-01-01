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
  courseAtNativeKey,
  draftPreservationVersion,
  isNativeRowKey,
  isProfileRecordTable,
  legacyProfileRecordTables,
  panelPreferencesPreservationVersion,
  panelPreferencesTable,
  profileKey,
  profileRecordTables,
  recordId,
  recordTimestamp,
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
    table: z.enum(legacyProfileRecordTables),
    key: z.literal(profileKey),
  }),
])
const setAsideV4 = z.strictObject({ ...setAsideV2.shape, table: z.literal('studied_marks') })
const setAsideV5 = z.strictObject({
  ...setAsideV2.shape,
  table: z.literal(panelPreferencesTable),
  key: z.literal(profileKey),
})
export const setAsideV6 = z.strictObject({ ...setAsideV2.shape, table: z.literal('drafts') })
const setAside = z.union([setAsideV3, setAsideV4, setAsideV5, setAsideV6])
const PROFILE_PRESERVATION_VERSION = 3
const MARK_PRESERVATION_VERSION = 4

type Preserved = z.infer<typeof setAside>

/**
 * @param id The preserved record's native key.
 * @param data Untrusted persisted data after any legacy translation.
 * @returns The preservation metadata and unchanged opaque original.
 */
export function parseSetAsideRecord(id: string, data: unknown) {
  const source = setAside.safeParse(data).data
  if (source?.setAsideId !== id) return
  const { table, key } = source
  if (table === 'last_places' || isNativeRowKey(nativeDomain.tables, table, key)) return source
}

parseSetAsideRecord.recordSchema = setAside

function profileOwner(id: string, envelope: z.infer<typeof envelopeSchema>) {
  if (envelope.owner !== '') return
  const source = parseSetAsideRecord(id, envelope.data)
  if (source?.table === panelPreferencesTable && envelope.v === panelPreferencesPreservationVersion)
    return envelope.owner
  if (
    envelope.v === PROFILE_PRESERVATION_VERSION &&
    source &&
    legacyProfileRecordTables.some((table) => table === source.table)
  )
    return envelope.owner
}

function studiedMarkOwner(id: string, envelope: z.infer<typeof envelopeSchema>) {
  if (envelope.v !== MARK_PRESERVATION_VERSION) return
  const source = parseSetAsideRecord(id, envelope.data)
  if (source?.table !== 'studied_marks') return
  // The raw original may be opaque; the exact validated source slot corroborates its owner.
  const owner = courseAtNativeKey(source.table, source.key)
  return owner === envelope.owner ? owner : undefined
}

function draftOwner(id: string, envelope: z.infer<typeof envelopeSchema>) {
  if (envelope.v !== draftPreservationVersion) return
  const source = parseSetAsideRecord(id, envelope.data)
  if (source?.table !== 'drafts') return
  const owner = courseAtNativeKey(source.table, source.key)
  return owner === envelope.owner ? owner : undefined
}

const contract: RecordContract<Preserved> = {
  version: nativeDomain.tables.set_aside_records.recordVersion,
  translations: new Map([
    [1, fromV1],
    [2, fromV2],
    // Earlier translations check course forms; verifyOwner proves native v3 profile slots.
    // Both forms and v4's mark fit the current envelope unchanged.
    [PROFILE_PRESERVATION_VERSION, (data) => data],
    [MARK_PRESERVATION_VERSION, (data) => data],
    [panelPreferencesPreservationVersion, (data) => data],
  ]),
  parse: parseSetAsideRecord,
  ownerOf({ key, table }) {
    if (isProfileRecordTable(table)) return ''
    return table === 'last_places' ? key : key.slice(0, key.indexOf('/'))
  },
  allowsProfileOwner: 'supported-only',
  verifyOwner(id, _raw, envelope) {
    if (!envelope || envelope.v > contract.version) return true
    if (envelope.v === draftPreservationVersion) return draftOwner(id, envelope) !== undefined
    if (envelope.v === MARK_PRESERVATION_VERSION)
      return studiedMarkOwner(id, envelope) !== undefined
    if (envelope.v < PROFILE_PRESERVATION_VERSION && envelope.owner !== '') return true
    return profileOwner(id, envelope) !== undefined
  },
}

export type ReplacementPermission =
  ((previous: UnreadableRecord) => string | undefined) | { draftDamagedAt: string }
type PreservationRows = {
  get(key: string): unknown
  put(key: string, value: unknown): Promise<void>
}
type PreservationSource = { table: string; key: string; raw: unknown; at: string }
type PreservationAddress = Pick<PreservationSource, 'table' | 'key'> & { courseId: string }

function replaceableSource({ table, key, courseId }: PreservationAddress, owner: string | null) {
  switch (table) {
    case 'last_places':
      return key === courseId
    case 'studied_marks':
      return owner === courseId
    case 'drafts': {
      const sourceOwner = key.slice(0, key.lastIndexOf('/'))
      return owner === sourceOwner && courseAtNativeKey(table, key) === courseId
    }
    default:
      return false
  }
}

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
  studiedMarkOwner(key: string, raw: unknown) {
    const envelope = envelopeSchema.safeParse(raw).data
    if (envelope) return studiedMarkOwner(key, envelope)
  },
  draftOwner(key: string, raw: unknown) {
    const envelope = envelopeSchema.safeParse(raw).data
    if (envelope) return draftOwner(key, envelope)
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
    address: PreservationAddress,
    previous: OccupiedRecord<unknown> | undefined,
    replacement?: ReplacementPermission,
  ) {
    if (previous === undefined) return
    const { courseId } = address
    // Reading can prove a decoded draft unusable for its published form. It still
    // needs an owned source and the same preservation ACK as structurally damaged data.
    const owned = replaceableSource(address, previous.owner)
    const draftAt =
      address.table === 'drafts' && typeof replacement === 'object'
        ? replacement.draftDamagedAt
        : undefined
    if (previous.kind === 'readable') return owned ? draftAt : undefined
    if (!owned || previous.problem === 'newer-version')
      throw dependentRecordError('course', courseId, previous)
    const at = typeof replacement === 'function' ? replacement(previous) : draftAt
    if (at === undefined) throw dependentRecordError('course', courseId, previous)
    return at
  },
  async write(rows: PreservationRows, owner: string, source: PreservationSource) {
    if (source.table === 'studied_marks')
      return putOriginal(rows, owner, source, MARK_PRESERVATION_VERSION)
    if (source.table === 'drafts') return putOriginal(rows, owner, source, draftPreservationVersion)
    const v = source.table === 'last_places' ? 1 : 2
    await putOriginal(rows, owner, source, v)
  },
  /**
   * Store only the profile writer's already-proved damaged source under its published layout.
   * @param rows The native preservation table, separate from the replacement table.
   * @param source The exact opaque original and the approved preservation time.
   * @param source.table The singleton table already proved to belong to the profile.
   * @param source.raw The original native JSON, including its envelope.
   * @param source.at When the learner-approved preservation was prepared.
   * @param signal Combined request and store-opening cancellation until dispatch.
   */
  async writeProfile(
    rows: PreservationRows,
    source: { table: (typeof profileRecordTables)[number]; raw: unknown; at: string },
    signal: AbortSignal,
  ) {
    await putOriginal(
      rows,
      '',
      { ...source, key: profileKey },
      source.table === panelPreferencesTable
        ? panelPreferencesPreservationVersion
        : PROFILE_PRESERVATION_VERSION,
      signal,
    )
  },
}
