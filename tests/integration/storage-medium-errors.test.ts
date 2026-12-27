import { expect, test, vi } from 'vitest'

import {
  nativeDomain,
  openNativeDomain,
} from '../../packages/learn/src/host/storage/native-domain.ts'
import { StoreError } from '../../packages/learn/src/host/storage/store-error.ts'

async function diagnosticsAfterFailedOpen(error: Error) {
  const open = vi.fn<() => Promise<never>>().mockRejectedValue(error)
  const report = vi.fn<Parameters<typeof openNativeDomain>[1]>()
  const opening = openNativeDomain({ open }, report)
  await expect(opening).rejects.toBeInstanceOf(StoreError)
  await expect(opening).rejects.toHaveProperty('outcome', {
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
  await expect(opening).rejects.toHaveProperty('message', 'Хранилище не открыто.')
  await expect(opening).rejects.not.toHaveProperty('cause')
  await expect(opening).rejects.not.toHaveProperty('code')
  expect(open).toHaveBeenCalledTimes(1)
  expect(open).toHaveBeenCalledWith(nativeDomain)
  expect(open).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'dsh_learn', version: 1, compatibleVersions: [] }),
  )
  return report.mock.calls
}

test('reports an unclassified native opening failure as not-open', async () => {
  const error = new Error('private fixture path: /fixture/local/raw')
  expect(await diagnosticsAfterFailedOpen(error)).toStrictEqual([[{ problem: 'not-open' }]])
})

test('reports a native version mismatch as not-open', async () => {
  const error = Object.assign(new Error('private fixture version metadata'), {
    code: 'version-mismatch',
  })
  expect(await diagnosticsAfterFailedOpen(error)).toStrictEqual([[{ problem: 'version-mismatch' }]])
})

const courseId = '12345678-1234-4234-8234-123456789abc'
const malformedMedium = { problem: 'malformed-medium' }
for (const [description, message, location] of [
  ['invalid course key', "table 'courses' key 'broken-fixture-row'", {}],
  [
    'course key',
    "table 'courses' key '12345678-1234-4234-8234-123456789abc'",
    {
      table: 'courses',
      key: courseId,
    },
  ],
  ['missing plan version', "table 'plan_versions' key '12345678-1234-4234-8234-123456789abc'", {}],
  [
    'plan version key',
    "table 'plan_versions' key '12345678-1234-4234-8234-123456789abc/1'",
    {
      table: 'plan_versions',
      key: `${courseId}/1`,
    },
  ],
  [
    'step key with revision zero',
    "table 'step_contents' key '12345678-1234-4234-8234-123456789abc/12345678-1234-4234-8234-123456789abd/1/0'",
    {
      table: 'step_contents',
      key: `${courseId}/12345678-1234-4234-8234-123456789abd/1/0`,
    },
  ],
  [
    'last-place key',
    "table 'last_places' key '12345678-1234-4234-8234-123456789abc'",
    {
      table: 'last_places',
      key: courseId,
    },
  ],
  [
    'preservation key',
    "table 'set_aside_records' key '12345678-1234-4234-8234-123456789abc'",
    {
      table: 'set_aside_records',
      key: courseId,
    },
  ],
  ['profile slot', "table 'store_state' key 'profile'", { table: 'store_state', key: 'profile' }],
  ['invalid profile slot', "table 'store_state' key '12345678-1234-4234-8234-123456789abc'", {}],
] as const) {
  test(`validates the ${description} in a malformed-medium opening diagnostic`, async () => {
    const error = Object.assign(
      new Error(`kv unit 'dsh_learn' holds unparsable JSON at ${message}`),
      {
        code: 'malformed-medium',
      },
    )
    expect(await diagnosticsAfterFailedOpen(error)).toStrictEqual([
      [{ ...malformedMedium, ...location }],
    ])
  })
}

test('omits unsafe or unmatched row locations from opening diagnostics', async () => {
  const messages = [
    "kv unit 'dsh_learn' holds unparsable JSON at table 'courses' key '/private/fixture'",
    "kv unit 'dsh_learn' holds unparsable JSON at table 'plan_versions' key 'private/1'",
    "kv unit 'dsh_learn' holds unparsable JSON at table 'plan_versions' key '12345678-1234-4234-8234-123456789abc/0'",
    "kv unit 'dsh_learn' holds unparsable JSON at table 'plan_versions' key '12345678-1234-4234-8234-123456789abc/01'",
    "kv unit 'dsh_learn' holds unparsable JSON at table 'plan_versions' key '12345678-1234-4234-8234-123456789abc/1/2'",
    "kv unit 'dsh_learn' holds unparsable JSON at table 'constructor' key 'fixture'",
    `kv unit 'other' holds unparsable JSON at table 'courses' key '${courseId}'`,
    `kv unit 'dsh_learn' holds unparsable JSON at table 'courses' key '${courseId}'\n`,
    null,
  ]
  for (const message of messages) {
    const error = Object.assign(new Error(), { code: 'malformed-medium', message })
    expect(await diagnosticsAfterFailedOpen(error)).toStrictEqual([[malformedMedium]])
  }
})
