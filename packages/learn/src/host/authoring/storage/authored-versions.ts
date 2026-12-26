import assert from 'node:assert/strict'

import type { createRecordWriter } from '../../storage/record-writer.ts'

type Writer = ReturnType<typeof createRecordWriter>
type Scope = NonNullable<ReturnType<Writer['requireCourseMutation']>>

/**
 * @param scope The current guarded course inventory.
 * @param table The versioned table.
 * @param owner The owner prefix in that table.
 * @returns The next version, including reservations from unreadable rows.
 */
export function nextVersion(scope: Scope, table: string, owner: string) {
  const inventory = scope.find((entry) => entry.table === table)
  assert(inventory, 'Missing authored version inventory')
  const highest = inventory.records
    .filter(([key]) => key.startsWith(`${owner}/`))
    .reduce((max, [key]) => Math.max(max, Number(key.split('/').at(-1))), 0)
  const next = highest + 1
  assert(Number.isSafeInteger(next), 'Authored version exhausted')
  return next
}
