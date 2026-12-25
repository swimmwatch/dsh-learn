import { createHash } from 'node:crypto'

import { expect, test } from 'vitest'

import { cleanupReasons } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  generationHistory,
  managedFilePlacements,
  storeGeneration,
} from '../../packages/learn/src/host/storage/generation-history.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'

test('requires a new generation for a change to the live storage inventory', () => {
  const entries = Object.entries(nativeDomain.tables)
  const tables = entries.map(([name, spec]) => [name, spec.recordVersion] as const)
  expect(generationHistory.at(-1)).toStrictEqual({
    generation: storeGeneration,
    tables: Object.fromEntries(tables),
    filePlacements: managedFilePlacements,
    retentionReasons: Object.values(cleanupReasons),
  })
})

test('keeps published generation entries append-only', () => {
  expect(
    generationHistory.every(
      ({ generation }, i) => generation > (generationHistory[i - 1]?.generation ?? 0),
    ),
  ).toBe(true)
  const digests = generationHistory.map((entry) =>
    createHash('sha256').update(JSON.stringify(entry)).digest('hex'),
  )
  expect(digests).toStrictEqual([
    '2844d65a9d2e8b91f2483771a48023ecb63cf0bd1b342ee2853ec2d590c95d14',
  ])
})
