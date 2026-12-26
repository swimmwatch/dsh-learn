import type { KvTable } from '@deepseek-ai/dsh-storage-domain'
import { z } from 'zod'

import { storeGeneration } from './generation-history.ts'
import { classifyRecord, type RecordContract } from './record-envelope.ts'
import { profileKey, recordTimestamp, recordVersion } from './record-formats.ts'

export const storeStateVersion = 1
const schema = z.strictObject({
  generation: recordVersion,
  pluginVersion: z.string().min(1),
  updatedAt: recordTimestamp,
})
type Stamp = z.infer<typeof schema>
const contract: RecordContract<Stamp> = {
  version: storeStateVersion,
  parse: (_key, data) => {
    const parsed = schema.safeParse(data)
    return parsed.success ? parsed.data : undefined
  },
  ownerOf: () => '',
  ownerFromKey: () => '',
}

export type StoreGeneration =
  | { kind: 'current' }
  | { kind: 'newer'; pluginVersion: string }
  | { kind: 'missing' | 'unreadable' }

function classifyGeneration(raw: unknown, supported: number): StoreGeneration | { kind: 'older' } {
  if (raw === undefined) return { kind: 'missing' }
  const row = classifyRecord(profileKey, raw, contract)
  if (row.kind === 'unreadable') return { kind: 'unreadable' }
  const { generation, pluginVersion } = row.data
  if (generation > supported) return { kind: 'newer', pluginVersion }
  return { kind: generation === supported ? 'current' : 'older' }
}

/**
 * @param raw The current native profile row.
 * @returns The generation without writing a stamp.
 */
export function readStoreGeneration(raw: unknown): StoreGeneration {
  const status = classifyGeneration(raw, storeGeneration)
  return status.kind === 'older' ? { kind: 'unreadable' } : status
}

/**
 * Establish the fence after native open and before enabling product writes.
 * @param rows The native store_state table.
 * @param metadata The version and timestamp used if a stamp is written.
 * @param confirmedFresh The profile gate's locked pre-open observation.
 * @param generation The supported generation; defaults to the live inventory generation.
 * @returns The generation status after any acknowledged stamp write.
 */
export async function initializeStoreState(
  rows: Pick<KvTable<string, unknown>, 'get' | 'put'>,
  metadata: Omit<Stamp, 'generation'>,
  confirmedFresh: boolean,
  generation: number = storeGeneration,
): Promise<StoreGeneration> {
  const stamp = schema.parse({ ...metadata, generation })
  const status = classifyGeneration(rows.get(profileKey), stamp.generation)
  if (status.kind !== 'older' && !(status.kind === 'missing' && confirmedFresh)) return status
  await rows.put(profileKey, { v: storeStateVersion, owner: '', data: stamp })
  return { kind: 'current' }
}
