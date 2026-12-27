import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { parseLastPlaceRecord } from '../../packages/learn/src/host/reading/storage/last-place-record.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordReader } from '../../packages/learn/src/host/storage/record-reader.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { StoreError } from '../../packages/learn/src/host/storage/store-error.ts'
import { isUnknownWriteFailure } from '../../packages/learn/src/host/storage/store-write-errors.ts'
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
      outcome: { kind: 'content-unavailable', reason: 'record-damaged' },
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
      outcome: { kind: 'content-unavailable', reason: 'record-newer' },
    })
    const unestablished = createRecordWriter(
      store,
      createGenerationFence({ kind: 'missing' }),
      () => [],
    )
    await expect(unestablished.write(intent)).rejects.toMatchObject({
      outcome: { kind: 'storage-unavailable', reason: 'not-open' },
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

test('maps raw table errors without retrying an unknown write', async ({ onTestFinished }) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-write-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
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
    const attempt = { ...write, value: { ...previous, data: 'proposed' } }
    const rows = store.table('courses')
    const put = vi.spyOn(rows, 'put')
    const get = vi.spyOn(rows, 'get')
    const privateText = 'private fixture metadata: /fixture/local/raw'
    try {
      const unreadableCode = Object.defineProperty(new Error(privateText), 'code', {
        get: () => {
          throw new Error(privateText)
        },
      })
      const failures = [
        [
          Object.assign(new Error(privateText), { code: 'ERR_SQLITE_ERROR', errcode: 13 }),
          'disk-full',
          'sqlite-full',
        ],
        [
          Object.assign(new Error(privateText), { code: 'ERR_SQLITE_ERROR', errcode: 8 }),
          'backend-error',
          'sqlite-error',
        ],
        [
          Object.assign(new Error(privateText), { code: privateText, errcode: 13 }),
          'backend-error',
          'unclassified',
        ],
        [unreadableCode, 'backend-error', 'unclassified'],
      ] as const
      for (const [error, reason, nativeCause] of failures) {
        put.mockClear()
        put.mockRejectedValueOnce(error)
        const writing = writer.write(attempt)
        const refusal: unknown = await writing.catch((error: unknown) => error)
        assert(refusal instanceof StoreError, 'Expected a sanitized store refusal')
        expect(refusal.nativeCause).toBe(nativeCause)
        expect(refusal.outcome).toStrictEqual({ kind: 'write-failed', reason })
        expect(refusal.message).toBe('Запись не сохранена.')
        expect(refusal).not.toHaveProperty('cause')
        expect(refusal).not.toHaveProperty('code')
        expect(refusal).not.toHaveProperty('errcode')
        expect(Object.keys(refusal).sort()).toStrictEqual(['name', 'outcome'])
        expect(isUnknownWriteFailure(refusal)).toBe(false)
        expect(put).toHaveBeenCalledTimes(1)
        expect(put).toHaveBeenCalledWith(courseId, attempt.value)
        expect(writer.read('courses', courseId)).toStrictEqual(previous)
      }

      put.mockClear()
      const unknownState = Object.assign(new Error(privateText), { code: 'unknown-state' })
      put.mockRejectedValueOnce(unknownState)
      const unavailable = {
        outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
        message: 'Хранилище недоступно.',
      }
      const writing = writer.write(attempt)
      await expect(writing).rejects.toHaveProperty('outcome', unavailable.outcome)
      await expect(writing).rejects.toHaveProperty('message', unavailable.message)
      await expect(writing).rejects.not.toHaveProperty('cause')
      await expect(writing).rejects.not.toHaveProperty('code')
      expect(isUnknownWriteFailure(await writing.catch((error: unknown) => error))).toBe(true)
      expect(put).toHaveBeenCalledTimes(1)
      expect(put).toHaveBeenCalledWith(courseId, attempt.value)

      // Subsequent unavailability is a table condition, not a claim about a poisoned unit.
      get.mockImplementation(() => {
        throw unknownState
      })
      expect(() => writer.read('courses', courseId)).toThrow(expect.objectContaining(unavailable))
      const retry = writer.write(attempt)
      await expect(retry).rejects.toMatchObject(unavailable)
      await expect(retry).rejects.toHaveProperty('nativeCause', 'native-unknown-state')
      expect(isUnknownWriteFailure(await retry.catch((error: unknown) => error))).toBe(false)
      expect(put).toHaveBeenCalledTimes(1)
    } finally {
      get.mockRestore()
      put.mockRestore()
    }
    await store.close()
    const reopened = await facility.open(nativeDomain)
    expect(createRecordWriter(reopened, fence, () => []).read('courses', courseId)).toStrictEqual(
      previous,
    )
    await reopened.close()
  })
})
