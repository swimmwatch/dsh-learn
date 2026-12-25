import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import {
  nativeDomain,
  openNativeDomain,
} from '../../packages/learn/src/host/storage/native-domain.ts'
import { withNativeStore } from './fixtures/native-store.ts'

async function diagnosticsAfterFailedOpen(path: string) {
  const diagnostics: unknown[] = []
  await withNativeStore(path, async (facility) => {
    const opening = openNativeDomain(facility, (diagnostic) => diagnostics.push(diagnostic))
    await expect(opening).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
      details: { reason: 'not-open' },
      message: 'Хранилище не открыто.',
    })
    await expect(opening).rejects.not.toHaveProperty('cause')
  })
  return diagnostics
}

test('reports an unreadable SQLite medium as not-open rather than an absent record', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-medium-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const path = join(root, 'fixture.sqlite')
  await withNativeStore(path, async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.close()
  })
  const bytes = await readFile(path)
  expect(bytes.subarray(0, 16).toString()).toBe('SQLite format 3\0')
  bytes[0] = 0x21
  await writeFile(path, bytes)

  expect(await diagnosticsAfterFailedOpen(path)).toStrictEqual([{ problem: 'not-open' }])
})

test('reports an incompatible version stamped by SQLite as not-open', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-medium-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const path = join(root, 'fixture.sqlite')
  await withNativeStore(path, async (facility) => {
    const store = await facility.open({ ...nativeDomain, version: 2 })
    await store.close()
  })

  expect(await diagnosticsAfterFailedOpen(path)).toStrictEqual([{ problem: 'version-mismatch' }])
})

test('reports an occupied non-JSON SQLite row as not-open without its payload', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-medium-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const path = join(root, 'fixture.sqlite')
  const key = 'broken-fixture-row'
  const marker = 'private-fixture-payload'
  await withNativeStore(path, async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put(key, marker)
    await store.close()
  })

  // Change only the opening quote of the unique key/value pair, not SQLite's record layout.
  const bytes = await readFile(path)
  const slot = `${key}"${marker}"`
  const offset = bytes.indexOf(slot)
  expect(offset).toBeGreaterThanOrEqual(0)
  expect(bytes.lastIndexOf(slot)).toBe(offset)
  bytes[offset + key.length] = 0x21
  await writeFile(path, bytes)

  await withNativeStore(path, async (facility) => {
    await expect(facility.open(nativeDomain)).rejects.toMatchObject({
      code: 'malformed-medium',
      message: `kv unit 'dsh_learn' holds unparsable JSON at table 'courses' key '${key}'`,
    })
  })
  expect(await diagnosticsAfterFailedOpen(path)).toStrictEqual([
    { problem: 'malformed-medium', table: 'courses', key: 'broken-fixture-row' },
  ])
})

test('omits unsafe or unmatched row locations from opening diagnostics', async () => {
  const messages = [
    "kv unit 'dsh_learn' holds unparsable JSON at table 'courses' key '/private/fixture'",
    "kv unit 'dsh_learn' holds unparsable JSON at table 'constructor' key 'fixture'",
    "kv unit 'other' holds unparsable JSON at table 'courses' key 'fixture'",
    "kv unit 'dsh_learn' holds unparsable JSON at table 'courses' key 'fixture'\n",
    null,
  ]
  for (const message of messages) {
    const diagnostics: unknown[] = []
    const error = Object.assign(new Error(), { code: 'malformed-medium', message })
    const opening = openNativeDomain({ open: () => Promise.reject(error) }, (diagnostic) =>
      diagnostics.push(diagnostic),
    )
    await expect(opening).rejects.toHaveProperty('details', { reason: 'not-open' })
    expect(diagnostics).toStrictEqual([{ problem: 'malformed-medium' }])
  }
})
