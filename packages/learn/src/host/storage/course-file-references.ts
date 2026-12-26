import type { KvTable } from '@deepseek-ai/dsh-storage-domain'

import { createGenerationFence } from './generation-fence.ts'
import { envelopeSchema } from './record-envelope.ts'
import { profileKey } from './record-formats.ts'
import { readStoreGeneration } from './store-state.ts'

export type NativeFileInventory<T extends string> = {
  tables: Readonly<Record<T, { recordVersion: number }>>
  table(name: T | 'store_state' | 'course_files'): KvTable<string, unknown>
}
type Snapshots = Parameters<ReturnType<typeof createGenerationFence>['cleanupBlock']>[0]
export type LeftoverProof = {
  ownsCandidate(): boolean
  scope(): Snapshots | undefined
  isLeftover(table: string, key: string, raw: unknown): boolean
}
type Candidate = { courseId: string; fileId: string; metadata: unknown }

function namesFile(value: unknown, id: string): boolean {
  if (value === id) return true
  if (!value || typeof value !== 'object') return false
  return Object.entries(value).some(([key, child]) => key === id || namesFile(child, id))
}

/**
 * @param inventory The table registry used to open this native domain and its handles.
 * @param candidate The file identity and exact captured metadata, if there was a row.
 * @param proof Current ownership, classified affected scope and independent leftover evidence.
 * @returns A typed refusal, or undefined when the native reference gate permits cleanup.
 */
export function courseFileCleanupBlock<T extends string>(
  inventory: NativeFileInventory<T>,
  candidate: Candidate,
  proof: LeftoverProof,
) {
  const { courseId, fileId, metadata } = candidate
  try {
    const rawStamp = inventory.table('store_state').get(profileKey)
    const fence = createGenerationFence(readStoreGeneration(rawStamp))
    const generationBlock = fence.cleanupBlock([])
    if (generationBlock) return generationBlock
    if (!proof.ownsCandidate()) return 'unknown-ownership'
    const keyOfFile = `${courseId}/${fileId}`
    if (inventory.table('course_files').get(keyOfFile) !== metadata) return 'insufficient-inventory'
    const snapshots = proof.scope()
    if (!snapshots) return 'insufficient-inventory'
    return fence.cleanupBlock(snapshots) ?? scan(keyOfFile)
  } catch {
    return 'insufficient-inventory'
  }

  function scan(keyOfFile: string) {
    for (const table in inventory.tables) {
      const { recordVersion } = inventory.tables[table]
      for (const [key, raw] of inventory.table(table).entries()) {
        const row = envelopeSchema.safeParse(raw)
        if (!row.success) return 'unknown-ownership'
        if (row.data.v > recordVersion) return 'insufficient-inventory'
        if (table === 'course_files' && key === keyOfFile) continue
        if (namesFile(raw, fileId) && !proof.isLeftover(table, key, raw)) return 'referenced'
      }
    }
    return undefined
  }
}
