import type { KvTable } from '@deepseek-ai/dsh-storage-domain'

import { createGenerationFence } from './generation-fence.ts'
import { envelopeSchema } from './record-envelope.ts'
import { isProfileRecordTable, profileKey, profileRecordOwnership } from './record-formats.ts'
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
type Candidate = { key: string; fileId: string; metadata: unknown; unpublishedMaterialId?: string }

const hasRequiredProfileOwner = (table: string, key: string, raw: unknown) =>
  !isProfileRecordTable(table) || profileRecordOwnership.verifyOwner(key, raw)

function namesFile(value: unknown, id: string): boolean {
  if (value === id) return true
  if (!value || typeof value !== 'object') return false
  return Object.entries(value).some(([key, child]) => key === id || namesFile(child, id))
}

function namesUnpublishedMaterial(key: string, raw: unknown, id: string | undefined) {
  if (id === undefined) return false
  const identityInKey = key.split('/').includes(id)
  return identityInKey || namesFile(raw, id)
}

const namesCandidate = (candidate: Candidate, key: string, raw: unknown) =>
  namesFile(raw, candidate.fileId) ||
  namesUnpublishedMaterial(key, raw, candidate.unpublishedMaterialId)

/**
 * @param inventory The table registry used to open this native domain and its handles.
 * @param candidate The canonical file key, file identity and exact captured metadata, if any.
 * @param proof Current ownership, classified affected scope and independent leftover evidence.
 * @returns A typed refusal, or undefined when the native reference gate permits cleanup.
 */
export function courseFileCleanupBlock<T extends string>(
  inventory: NativeFileInventory<T>,
  candidate: Candidate,
  proof: LeftoverProof,
) {
  const { key: keyOfFile, metadata } = candidate
  try {
    const rawStamp = inventory.table('store_state').get(profileKey)
    const fence = createGenerationFence(readStoreGeneration(rawStamp))
    const generationBlock = fence.cleanupBlock([])
    if (generationBlock) return generationBlock
    if (!proof.ownsCandidate()) return 'unknown-ownership'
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
        if (!row.success || !hasRequiredProfileOwner(table, key, raw)) return 'unknown-ownership'
        if (row.data.v > recordVersion) return 'insufficient-inventory'
        if (table === 'course_files' && key === keyOfFile) continue
        if (namesCandidate(candidate, key, raw) && !proof.isLeftover(table, key, raw))
          return 'referenced'
      }
    }
    return undefined
  }
}
