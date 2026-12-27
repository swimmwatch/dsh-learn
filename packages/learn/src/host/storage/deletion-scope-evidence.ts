import { createHash } from 'node:crypto'

import { z } from 'zod'

import {
  courseCleanupName,
  finalCourseFileName,
  temporaryCourseFileName,
} from './course-file-names.ts'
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

export const deletionEvidenceChecksum = (value: unknown) =>
  formats.formatChecksum(createHash('sha256').update(JSON.stringify(value)).digest('hex'))
