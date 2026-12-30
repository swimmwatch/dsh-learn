import { z } from 'zod'

import { recordId, recordVersion } from './record-formats.ts'

const ownerParts = z.array(recordId).min(1).max(2)
export const recordOwnerSchema = z.string().refine((owner) => {
  if (owner === '') return true
  const parsed = ownerParts.safeParse(owner.split('/'))
  return parsed.success
})
export const envelopeSchema = z.strictObject({
  v: recordVersion,
  owner: recordOwnerSchema,
  data: z.unknown().refine((value) => value !== undefined),
})

// Inspect ownership hints in damaged records without trusting inherited properties or getters.
export const ownRecordField = (raw: unknown, key: string): unknown =>
  Object.getOwnPropertyDescriptor(Object(raw), key)?.value

export interface RecordContract<T> {
  version: number
  parse: (key: string, data: unknown) => T | undefined
  ownerOf: (data: T) => string
  ownerFromKey?: (key: string) => string | undefined
  /** Opaque keys may carry a profile owner only where the table's contract permits it. */
  allowsProfileOwner?: true | 'supported-only'
  verifyOwner?: (
    key: string,
    raw: unknown,
    envelope: z.output<typeof envelopeSchema> | undefined,
  ) => boolean
  translations?: ReadonlyMap<number, (data: unknown) => unknown>
}

export type UnreadableRecord = { kind: 'unreadable'; owner: string | null } & (
  { problem: 'damaged' } | { problem: 'newer-version'; version: number }
)

export type OccupiedRecord<T> = UnreadableRecord | { kind: 'readable'; owner: string; data: T }

function translate<T>(envelope: { v: number; data: unknown }, contract: RecordContract<T>) {
  let { data } = envelope
  for (let version = envelope.v; version < contract.version; version += 1) {
    const step = contract.translations?.get(version)
    if (!step) return
    try {
      data = step(data)
    } catch {
      return
    }
    if (data === undefined) return
  }
  return data
}

function classifyEnvelope<T>(
  key: string,
  envelope: z.output<typeof envelopeSchema>,
  contract: RecordContract<T>,
  keyOwner: string | undefined,
): OccupiedRecord<T> {
  const { v } = envelope
  const newer = v > contract.version
  const acceptsProfileOwner =
    contract.allowsProfileOwner === true ||
    (contract.allowsProfileOwner === 'supported-only' && !newer)
  const owner =
    envelope.owner === '' && keyOwner !== '' && !acceptsProfileOwner ? null : envelope.owner
  if (newer) return { kind: 'unreadable', owner, problem: 'newer-version', version: v }
  const data = contract.parse(key, translate(envelope, contract))
  if (data === undefined) return { kind: 'unreadable', owner, problem: 'damaged' }
  if (contract.ownerOf(data) !== owner) {
    return { kind: 'unreadable', owner: keyOwner ?? null, problem: 'damaged' }
  }
  return { kind: 'readable', owner, data }
}

/**
 * Classify one occupied key without rewriting the native row.
 * @param key The occupied key.
 * @param raw The original JSON value.
 * @param contract The injected table-specific record contract.
 * @returns The decoded record or its preservation outcome.
 */
export function classifyRecord<T>(
  key: string,
  raw: unknown,
  contract: RecordContract<T>,
): OccupiedRecord<T> {
  const parsed = envelopeSchema.safeParse(raw)
  if (contract.verifyOwner?.(key, raw, parsed.data) === false) {
    return { kind: 'unreadable', owner: null, problem: 'damaged' }
  }
  const keyOwner = contract.ownerFromKey?.(key)
  if (!parsed.success || (contract.ownerFromKey && keyOwner !== parsed.data.owner)) {
    return { kind: 'unreadable', owner: keyOwner ?? null, problem: 'damaged' }
  }
  return classifyEnvelope(key, parsed.data, contract, keyOwner)
}
