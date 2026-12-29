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
type FileCandidate = {
  key: string
  fileId: string
  metadata: unknown
  unpublishedMaterialId?: string
}
type Candidate = { file?: FileCandidate; unpublishedMaterialId: string | undefined }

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
  namesUnpublishedMaterial(key, raw, candidate.unpublishedMaterialId) ||
  (candidate.file !== undefined && namesFile(raw, candidate.file.fileId))

/**
 * @param inventory The table registry used to open this native domain and its handles.
 * @param candidate The canonical file key, file identity and exact captured metadata, if any.
 * @param proof Current ownership, classified affected scope and independent leftover evidence.
 * @returns A typed refusal, or undefined when the native reference gate permits cleanup.
 */
export const courseFileCleanupBlock = <T extends string>(
  inventory: NativeFileInventory<T>,
  candidate: FileCandidate,
  proof: LeftoverProof,
) =>
  referenceCleanupBlock(
    inventory,
    { file: candidate, unpublishedMaterialId: candidate.unpublishedMaterialId },
    proof,
  )

/**
 * @param inventory The same inventory used for course file cleanup.
 * @param unpublishedMaterialId Exact source identity at startup; no file placement exists.
 * @param proof Current ownership and exact first-publication rows that may name this identity.
 * @returns A refusal if any record outside the proven remainder names that material.
 */
export const courseMaterialCleanupBlock = <T extends string>(
  inventory: NativeFileInventory<T>,
  unpublishedMaterialId: string,
  proof: LeftoverProof,
) => referenceCleanupBlock(inventory, { unpublishedMaterialId }, proof)

/**
 * Both recovery targets use the same current stamp, affected scope and native reference scan.
 * @param inventory All native tables, including ones without a feature-specific reference schema.
 * @param candidate An exact file slot, material identity, or both.
 * @param proof Revalidated ownership and the only rows that may be ignored as proven residue.
 * @returns A typed refusal, or undefined when the reference gate permits cleanup.
 */
function referenceCleanupBlock<T extends string>(
  inventory: NativeFileInventory<T>,
  candidate: Candidate,
  proof: LeftoverProof,
) {
  const { file } = candidate
  const fileKey = file?.key
  try {
    const rawStamp = inventory.table('store_state').get(profileKey)
    const fence = createGenerationFence(readStoreGeneration(rawStamp))
    const generationBlock = fence.cleanupBlock([])
    if (generationBlock) return generationBlock
    if (!proof.ownsCandidate()) return 'unknown-ownership'
    if (file) {
      const current = inventory.table('course_files').get(file.key)
      if (current !== file.metadata) return 'insufficient-inventory'
    }
    const snapshots = proof.scope()
    if (!snapshots) return 'insufficient-inventory'
    return fence.cleanupBlock(snapshots) ?? scan()
  } catch {
    return 'insufficient-inventory'
  }

  function scan() {
    for (const table in inventory.tables) {
      const { recordVersion } = inventory.tables[table]
      for (const [key, raw] of inventory.table(table).entries()) {
        const row = envelopeSchema.safeParse(raw)
        if (!row.success || !hasRequiredProfileOwner(table, key, raw)) return 'unknown-ownership'
        if (row.data.v > recordVersion) return 'insufficient-inventory'
        if (table === 'course_files' && key === fileKey) continue
        if (namesCandidate(candidate, key, raw) && !proof.isLeftover(table, key, raw))
          return 'referenced'
      }
    }
    return undefined
  }
}
