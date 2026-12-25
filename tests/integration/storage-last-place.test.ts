import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { createLastPlaceRepository } from '../../packages/learn/src/host/reading/storage/last-place-repository.ts'
import { writeLastPlace } from '../../packages/learn/src/host/reading/storage/last-place-write.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  nativeDomain,
  openNativeDomain,
} from '../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const stepId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const at = '2026-01-03T03:04:05.000Z'
const data = { courseId, stepId, openedAt: '2026-01-02T03:04:05.000Z' }
const value = { v: 1, owner: courseId, data }
const raw: unknown = JSON.parse('{"invalid":[false,null,{"__proto__":{"whole":true}}]}')
const current = createGenerationFence({ kind: 'current' })
const damaged = {
  code: 'dsh-learn/content-unavailable',
  details: { reason: 'record-damaged' },
}
const writeFailed = { code: 'dsh-learn/write-failed', details: { reason: 'backend-error' } }
const readFailed = { code: 'dsh-learn/storage-unavailable', details: { reason: 'read-failed' } }

type Store = Awaited<ReturnType<typeof openNativeDomain>>

interface FixtureUnit {
  db: { exec(sql: string): void }
  putRecord(table: string, key: string, value: unknown): Promise<void>
}

async function reopen(exercise: (store: Store) => Promise<void>, verify: (store: Store) => void) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-last-place-'))
  try {
    await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
      const store = await facility.open(nativeDomain)
      await store.table('last_places').put(courseId, raw)
      await exercise(store)
      await store.close()
      const reopened = await facility.open(nativeDomain)
      verify(reopened)
      await reopened.close()
    })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

function preserved(store: Store, previous: unknown) {
  const entries = [...store.table('set_aside_records').entries()]
  const saved = {
    setAsideId: entries[0]?.[0],
    table: 'last_places',
    key: courseId,
    raw: previous,
    problem: 'damaged',
    at,
  }
  expect(entries).toStrictEqual([[expect.any(String), { v: 1, owner: courseId, data: saved }]])
}

test('reads the exact last-place value after native SQLite reopen', async () => {
  await reopen(
    async (store) => {
      await store.table('last_places').put(courseId, value)
    },
    (store) => {
      const repository = createLastPlaceRepository(store, vi.fn())
      expect(repository.read(courseId)).toStrictEqual({ kind: 'readable', value: data })
    },
  )
})

test('distinguishes missing, damaged and newer last places without modifying rows', async () => {
  const invalidKey = 'invalid-course-key'
  const newerId = 'af81c98b-2d46-404a-86fa-2b4824490533'
  const newer = { v: 2, owner: newerId, data: 'future fixture contents' }
  await reopen(
    async (store) => {
      await store.table('last_places').put(invalidKey, raw)
      await store.table('last_places').put(newerId, newer)
    },
    (store) => {
      const report = vi.fn()
      const repository = createLastPlaceRepository(store, report)
      expect(repository.read(stepId)).toStrictEqual({ kind: 'missing' })
      expect(repository.read(courseId)).toStrictEqual({ kind: 'record-damaged' })
      expect(repository.read(invalidKey)).toStrictEqual({ kind: 'record-damaged' })
      expect(repository.read(newerId)).toStrictEqual({ kind: 'record-newer', version: 2 })
      expect(report.mock.calls).toHaveLength(3)
      expect(report.mock.calls).toContainEqual([
        { table: 'last_places', key: courseId, problem: 'damaged' },
      ])
      expect(report.mock.calls).toContainEqual([
        { table: 'last_places', key: invalidKey, problem: 'damaged' },
      ])
      expect(report.mock.calls).toContainEqual([
        { table: 'last_places', key: newerId, problem: 'newer-version' },
      ])
      expect(store.table('last_places').get(courseId)).toStrictEqual(raw)
      expect(store.table('last_places').get(invalidKey)).toStrictEqual(raw)
      expect(store.table('last_places').get(newerId)).toStrictEqual(newer)
    },
  )
})

test('reports unavailable when SQLite refuses to open a newer native domain', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-last-place-'))
  try {
    await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
      const newer = await facility.open({ ...nativeDomain, version: 2 })
      await newer.close()
      const store = await openNativeDomain(facility, vi.fn()).catch((error: unknown) => {
        expect(error).toMatchObject({
          code: 'dsh-learn/storage-unavailable',
          details: { reason: 'not-open' },
        })
        return undefined
      })
      expect(store).toBeUndefined()
      const repository = createLastPlaceRepository(store, vi.fn())
      expect(repository.read(courseId)).toStrictEqual({ kind: 'unavailable', reason: 'not-open' })
    })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('preserves the original and writes the validated replacement only after acknowledgement', async () => {
  await reopen(
    async (store) => {
      const rows = store.table('set_aside_records')
      const put = rows.put.bind(rows)
      const entered = Promise.withResolvers<undefined>()
      const release = Promise.withResolvers<undefined>()
      vi.spyOn(rows, 'put').mockImplementationOnce(async (...args) => {
        await put(...args)
        entered.resolve(undefined)
        await release.promise
      })
      const decidingPut = vi.spyOn(store.table('last_places'), 'put')
      const writer = createRecordWriter(store, current, () => [])
      const replacement = { ...data }
      const writing = writeLastPlace(writer, courseId, replacement, at)
      try {
        await Promise.race([entered.promise, writing])
        expect(decidingPut).not.toHaveBeenCalled()
        preserved(store, raw)
        Object.assign(replacement, { courseId: stepId, extra: true })
      } finally {
        release.resolve(undefined)
        await writing
      }
    },
    (store) => {
      expect(store.table('last_places').get(courseId)).toStrictEqual(value)
      preserved(store, raw)
    },
  )
})

test('refuses unsafe replacements without changing the existing records', async () => {
  const newer = { v: 2, owner: stepId, data: false }
  await reopen(
    async (store) => {
      await store.table('last_places').put(stepId, newer)
      await store.table('courses').put(courseId, raw)
      await store.table('set_aside_records').put(stepId, null)
      const writer = createRecordWriter(store, current, () => [])
      await expect(writeLastPlace(writer, courseId, data)).rejects.toMatchObject(damaged)
      await expect(writeLastPlace(writer, 'invalid-key', data, at)).rejects.toThrow(TypeError)
      for (const changes of [{ extra: true }, { courseId: stepId }]) {
        const candidate = { ...data, ...changes }
        await expect(writeLastPlace(writer, courseId, candidate, at)).rejects.toThrow(TypeError)
      }
      await expect(writeLastPlace(writer, courseId, data, 'not a timestamp')).rejects.toThrow(
        'Invalid preserved record',
      )
      const missing = createGenerationFence({ kind: 'missing' })
      const unknown = createRecordWriter(store, missing, () => [])
      await expect(writeLastPlace(unknown, courseId, data, at)).rejects.toMatchObject({
        code: 'dsh-learn/storage-unavailable',
        details: { reason: 'not-open' },
      })
      const newerData = { ...data, courseId: stepId }
      await expect(writeLastPlace(writer, stepId, newerData, at)).rejects.toMatchObject({
        code: 'dsh-learn/content-unavailable',
        details: { reason: 'record-newer' },
      })
      const course = {
        table: 'courses',
        key: courseId,
        courseId,
        value: { ...value, data: true },
        contract: {
          version: 1,
          parse: (_key: string, candidate: unknown) => (candidate === true ? candidate : undefined),
          ownerOf: () => courseId,
          ownerFromKey: () => courseId,
        },
      } as const
      await expect(writer.write(course, () => at)).rejects.toMatchObject(damaged)
      const mint = vi.spyOn(globalThis.crypto, 'randomUUID').mockReturnValue(stepId)
      try {
        await expect(writeLastPlace(writer, courseId, data, at)).rejects.toThrow(
          'Cannot overwrite a preserved record',
        )
      } finally {
        mint.mockRestore()
      }
      const plans = store.table('plan_versions')
      await plans.put(courseId, raw)
      const decidingPut = vi.spyOn(plans, 'put')
      const preservationPut = vi.spyOn(store.table('set_aside_records'), 'put')
      const plan = { ...course, table: 'plan_versions' } as const
      await expect(writer.write(plan, () => at)).rejects.toMatchObject(damaged)
      expect(decidingPut).not.toHaveBeenCalled()
      expect(preservationPut).not.toHaveBeenCalled()
    },
    (store) => {
      expect(store.table('last_places').get(courseId)).toStrictEqual(raw)
      expect(store.table('last_places').get(stepId)).toStrictEqual(newer)
      expect(store.table('courses').get(courseId)).toStrictEqual(raw)
      expect([...store.table('set_aside_records').entries()]).toStrictEqual([[stepId, null]])
    },
  )
})

function unknownState() {
  const peers = createRequire(import.meta.resolve('@deepseek-ai/dsh-storage-domain'))
  const { StorageError } = peers('@deepseek-ai/dsh-storage') as {
    StorageError: new (code: 'unknown-state', message: string) => Error
  }
  return new StorageError('unknown-state', 'Fixture rollback fault')
}

test.each([
  { ordered: ['set_aside_records'], unknown: false },
  { ordered: ['set_aside_records', 'last_places'], unknown: false },
  { ordered: ['set_aside_records'], unknown: true },
  { ordered: ['set_aside_records', 'last_places'], unknown: true },
])('$ordered failure (unknown: $unknown)', async ({ ordered, unknown }) => {
  const failingTable = ordered.at(-1)
  await reopen(
    async (store) => {
      assert('unit' in store)
      const unit = store.unit as FixtureUnit
      const put = unit.putRecord.bind(unit)
      const injectFault: FixtureUnit['putRecord'] = async (table, key, payload) => {
        if (table === failingTable) {
          if (unknown) throw unknownState()
          unit.db.exec('PRAGMA query_only = ON')
        }
        await put(table, key, payload)
      }
      const fault = vi.spyOn(unit, 'putRecord').mockImplementation(injectFault)
      try {
        const writer = createRecordWriter(store, current, () => [])
        const outcome = unknown ? readFailed : writeFailed
        await expect(writeLastPlace(writer, courseId, data, at)).rejects.toMatchObject(outcome)
        if (unknown) {
          const read = () => writer.read('last_places', courseId)
          expect(read).toThrow(expect.objectContaining(outcome))
          await expect(writeLastPlace(writer, courseId, data, at)).rejects.toMatchObject(outcome)
        }
        expect(fault.mock.calls.map(([table]) => table)).toEqual(ordered)
      } finally {
        fault.mockRestore()
        unit.db.exec('PRAGMA query_only = OFF')
      }
    },
    (store) => {
      expect(store.table('last_places').get(courseId)).toStrictEqual(raw)
      if (failingTable === 'last_places') preserved(store, raw)
      else expect(store.table('set_aside_records').size).toBe(0)
    },
  )
})
