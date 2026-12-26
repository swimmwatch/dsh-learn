import { z } from 'zod'

import { recordId, recordVersion } from './record-formats.ts'

const ownerParts = z.array(recordId).min(1).max(2)
export const envelopeSchema = z.strictObject({
  v: recordVersion,
  owner: z.string().refine((owner) => {
    if (owner === '') return true
    const parts = owner.split('/')
    const parsed = ownerParts.safeParse(parts)
    return parsed.success
  }),
  data: z.unknown().refine((value) => value !== undefined),
})

export interface RecordContract<T> {
  version: number
  parse: (key: string, data: unknown) => T | undefined
  ownerOf: (data: T) => string
  ownerFromKey?: (key: string) => string | undefined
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
  const keyOwner = contract.ownerFromKey?.(key)
  if (!parsed.success || (contract.ownerFromKey && keyOwner !== parsed.data.owner)) {
    return { kind: 'unreadable', owner: keyOwner ?? null, problem: 'damaged' }
  }
  const { owner, v } = parsed.data
  if (v > contract.version)
    return { kind: 'unreadable', owner, problem: 'newer-version', version: v }
  const data = contract.parse(key, translate(parsed.data, contract))
  if (data === undefined) return { kind: 'unreadable', owner, problem: 'damaged' }
  if (contract.ownerOf(data) !== owner) {
    return { kind: 'unreadable', owner: keyOwner ?? null, problem: 'damaged' }
  }
  return { kind: 'readable', owner, data }
}
