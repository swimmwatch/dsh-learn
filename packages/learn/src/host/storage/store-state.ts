import type { KvTable } from '@deepseek-ai/dsh-storage-domain'
import { z } from 'zod'

import { storeGeneration } from './generation-history.ts'
import { classifyRecord, type RecordContract } from './record-envelope.ts'
import { recordTimestamp, recordVersion } from './record-formats.ts'

export const storeStateVersion = 1
const profileKey = 'profile'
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
  const raw = rows.get(profileKey)
  if (raw === undefined) {
    if (!confirmedFresh) return { kind: 'missing' }
  } else {
    const previous = classifyRecord(profileKey, raw, contract)
    if (previous.kind === 'unreadable') return { kind: 'unreadable' }
    if (previous.data.generation > stamp.generation)
      return { kind: 'newer', pluginVersion: previous.data.pluginVersion }
    if (previous.data.generation === stamp.generation) return { kind: 'current' }
  }
  await rows.put(profileKey, { v: storeStateVersion, owner: '', data: stamp })
  return { kind: 'current' }
}
