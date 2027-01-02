import { createHash } from 'node:crypto'

import { z } from 'zod'

import {
  courseCleanupName,
  finalCourseFileName,
  temporaryCourseFileName,
} from './course-file-names.ts'
import { indexRetirementGeneration } from './generation-history.ts'
import { nativeDomain } from './native-domain.ts'
import * as formats from './record-formats.ts'

const rowEvidence = z
  .strictObject({ table: z.string(), key: z.string(), checksum: formats.recordChecksum })
  .refine(
    ({ table, key }) =>
      table !== 'courses' &&
      table !== 'store_state' &&
      formats.isNativeRowKey(nativeDomain.tables, table, key),
  )
const fileEvidence = z
  .strictObject({ fileId: formats.recordId, name: z.string(), checksum: formats.recordChecksum })
  .refine(({ fileId, name }) =>
    [temporaryCourseFileName, finalCourseFileName, courseCleanupName].some(
      (make) => make(fileId) === name,
    ),
  )
const inventoryEvidence = z.strictObject({
  rows: z
    .array(rowEvidence)
    .refine(
      (rows) => new Set(rows.map(({ table, key }) => `${table}/${key}`)).size === rows.length,
    ),
  files: z
    .array(fileEvidence)
    .refine((files) => new Set(files.map(({ name }) => name)).size === files.length),
})

export const deletionScopeEvidence = z.strictObject({
  courseId: formats.recordId,
  generation: formats.recordVersion,
  authorityChecksum: formats.recordChecksum,
  inventory: inventoryEvidence,
})
export type DeletionScopeEvidence = z.infer<typeof deletionScopeEvidence>

export const indexRetirementEvidence = z
  .array(
    z.strictObject({
      confirmationId: formats.recordId,
      key: z.string(),
      checksum: formats.recordChecksum,
      pointId: formats.recordId,
      pointChecksum: formats.recordChecksum,
      phase: z.enum(['attempted', 'absent']),
    }),
  )
  .min(1)
export type IndexRetirementEvidence = z.infer<typeof indexRetirementEvidence>[number]

/**
 * @param receipts Optional outcomes kept outside the immutable approved scope.
 * @param scope Original approval with exact collection record addresses and checksums.
 * @param confirmationId Identity of the actual deciding request, including damaged-course removal.
 * @returns Whether every receipt belongs to one distinct original approved collection.
 */
export function validIndexRetirement(
  receipts: readonly IndexRetirementEvidence[] | undefined,
  scope: DeletionScopeEvidence | undefined,
  confirmationId: string | undefined,
) {
  if (!receipts) return true
  if (!scope || scope.generation < indexRetirementGeneration) return false
  if (new Set(receipts.map(({ key }) => key)).size !== receipts.length) return false
  return receipts.every((receipt) => {
    if (receipt.confirmationId !== confirmationId) return false
    if (formats.courseAtNativeKey('knowledge_bases', receipt.key) !== scope.courseId) return false
    return scope.inventory.rows.some(
      ({ table, key, checksum }) =>
        table === 'knowledge_bases' && key === receipt.key && checksum === receipt.checksum,
    )
  })
}

export const deletionEvidenceChecksum = (value: unknown) =>
  formats.formatChecksum(createHash('sha256').update(JSON.stringify(value)).digest('hex'))
