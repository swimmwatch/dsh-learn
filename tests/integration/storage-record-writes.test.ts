import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { parseLastPlaceRecord } from '../../packages/learn/src/host/reading/storage/last-place-record.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordReader } from '../../packages/learn/src/host/storage/record-reader.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const otherId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const damagedId = '3043967c-6282-4e16-a52d-bf04cc036bcc'
const data = { courseId, stepId: otherId, openedAt: '2026-01-02T03:04:05.000Z' }
const value = { v: 1, owner: courseId, data }
const contract = {
  version: 1,
  parse: parseLastPlaceRecord,
  ownerOf: (place: typeof data) => place.courseId,
}
const intent = { table: 'last_places', key: courseId, courseId, value, contract } as const
const fence = createGenerationFence({ kind: 'current' })

interface FixtureUnit {
  db: { exec(sql: string): void }
  putRecord(table: string, key: string, raw: unknown): Promise<void>
}

test('guards strict course writes while leaving unrelated courses writable', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-write-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const newer = { v: 2, owner: otherId, data: false }
    await store.table('courses').put(otherId, newer)
    const damaged = { v: 1, owner: damagedId, data: null }
    await store.table('courses').put(damagedId, damaged)
    const reader = createRecordReader('courses', store.table('courses'), contract, () => {})
    const put = vi.spyOn(store.table('last_places'), 'put')
    const writer = createRecordWriter(store, fence, (id) => [reader.course(id)])
    const foreign = { ...intent, courseId: otherId }
    const invalid = { ...intent, value: { ...value, data: { ...data, extra: true } } }
    await expect(
      writer.write({
        ...intent,
        table: 'courses',
        key: damagedId,
        courseId: damagedId,
        value: { ...value, owner: damagedId, data: { ...data, courseId: damagedId } },
      }),
    ).rejects.toMatchObject({
      code: 'dsh-learn/content-unavailable',
      details: { reason: 'record-damaged' },
    })
    await expect(writer.write(foreign)).rejects.toThrow(TypeError)
    await expect(writer.write(invalid)).rejects.toThrow(TypeError)
    await expect(
      writer.write({
        ...intent,
        key: otherId,
        courseId: otherId,
        value: {
          ...value,
          owner: otherId,
          data: { ...data, courseId: otherId },
        },
      }),
    ).rejects.toMatchObject({
      code: 'dsh-learn/content-unavailable',
      details: { reason: 'record-newer' },
    })
    const unestablished = createRecordWriter(
      store,
      createGenerationFence({ kind: 'missing' }),
      () => [],
    )
    await expect(unestablished.write(intent)).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
    })
    expect(put).not.toHaveBeenCalled()
    const writing = writer.write(intent)
    expect(writer.read('last_places', courseId)).toBeUndefined()
    await writing
    expect(writer.read('last_places', courseId)).toStrictEqual(value)
    const ownerOf = (place: typeof data) =>
      place.stepId === otherId ? courseId : `${courseId}/${place.stepId}`
    const moved = { ...data, stepId: damagedId }
    await expect(
      writer.write({
        ...intent,
        contract: { ...contract, ownerOf },
        value: { ...value, owner: ownerOf(moved), data: moved },
      }),
    ).rejects.toThrow('Cannot change record ownership')
    await store.close()
    const reopened = await facility.open(nativeDomain)
    expect(reopened.table('last_places').get(courseId)).toStrictEqual(value)
    expect(reopened.table('courses').get(otherId)).toStrictEqual(newer)
    expect(reopened.table('courses').get(damagedId)).toStrictEqual(damaged)
    await reopened.close()
  })
})

test('maps native SQLite errors and quarantines an unknown outcome without retry', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-write-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    // The pinned native unit owns this fixture-only connection and put seam.
    assert('unit' in store)
    const unit = store.unit as FixtureUnit
    const connection = unit.db
    const writer = createRecordWriter(store, fence, () => [])
    const previous = { v: 1, owner: courseId, data: 'confirmed' }
    const write = {
      ...intent,
      table: 'courses',
      value: previous,
      contract: {
        version: 1,
        parse: (_key: string, raw: unknown) => (typeof raw === 'string' ? raw : undefined),
        ownerOf: () => courseId,
      },
    } as const
    await writer.write(write)
    const attempt = { ...write, value: { ...previous, data: 'x'.repeat(100_000) } }
    connection.exec('PRAGMA max_page_count = 1')
    await expect(writer.write(attempt)).rejects.toMatchObject({
      code: 'dsh-learn/write-failed',
      details: { reason: 'disk-full' },
    })
    expect(writer.read('courses', courseId)).toStrictEqual(previous)
    connection.exec('PRAGMA query_only = ON')
    await expect(writer.write(attempt)).rejects.toMatchObject({
      code: 'dsh-learn/write-failed',
      details: { reason: 'backend-error' },
    })
    expect(writer.read('courses', courseId)).toStrictEqual(previous)
    connection.exec('PRAGMA query_only = OFF')
    const peers = createRequire(import.meta.resolve('@deepseek-ai/dsh-storage-domain'))
    const { StorageError } = peers('@deepseek-ai/dsh-storage') as {
      StorageError: new (code: 'unknown-state', message: string) => Error
    }
    const run = vi.spyOn(unit, 'putRecord').mockImplementationOnce(() => {
      throw new StorageError('unknown-state', 'Fixture rollback fault')
    })
    try {
      const unavailable = {
        code: 'dsh-learn/storage-unavailable',
        details: { reason: 'read-failed' },
      }
      await expect(writer.write(attempt)).rejects.toMatchObject(unavailable)
      expect(() => writer.read('courses', courseId)).toThrow(expect.objectContaining(unavailable))
      await expect(writer.write(attempt)).rejects.toMatchObject(unavailable)
      expect(run).toHaveBeenCalledTimes(1)
    } finally {
      run.mockRestore()
    }
    await store.close()
    const reopened = await facility.open(nativeDomain)
    expect(createRecordWriter(reopened, fence, () => []).read('courses', courseId)).toStrictEqual(
      previous,
    )
    await reopened.close()
  })
})
