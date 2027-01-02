import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { LastPlaceService } from '../../packages/learn/src/host/reading/service/last-place.ts'
import { createLastPlaceRepository } from '../../packages/learn/src/host/reading/storage/last-place-repository.ts'
import {
  createLastPlaceTransactions,
  lastPlaceAdmission,
  writeLastPlace,
} from '../../packages/learn/src/host/reading/storage/last-place-write.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  nativeDomain,
  type openNativeDomain,
} from '../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { type Context, withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const stepId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const at = '2026-01-03T03:04:05.000Z'
const data = { courseId, stepId, openedAt: '2026-01-02T03:04:05.000Z' }
const value = { v: 1, owner: courseId, data }
const raw: unknown = JSON.parse('{"invalid":[false,null,{"__proto__":{"whole":true}}]}')
const current = createGenerationFence({ kind: 'current' })
const damaged = {
  outcome: { kind: 'content-unavailable', reason: 'record-damaged' },
}
const writeFailed = {
  outcome: { kind: 'write-failed', reason: 'backend-error' },
  message: 'Запись не сохранена.',
}
const readFailed = {
  outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
  message: 'Хранилище недоступно.',
}

type Store = Awaited<ReturnType<typeof openNativeDomain>>

function lastPlaceStorage(store: Store) {
  return {
    repository: createLastPlaceRepository(store, vi.fn()),
    transactions: createLastPlaceTransactions(createRecordWriter(store, current, () => [])),
  }
}

async function reopen(
  exercise: (store: Store, ctx: Context) => Promise<void>,
  verify: (store: Store) => void,
) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-last-place-'))
  try {
    await withNativeStore(join(root, 'fixture.sqlite'), async (facility, ctx) => {
      const store = await facility.open(nativeDomain)
      await store.table('last_places').put(courseId, raw)
      await exercise(store, ctx)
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

// Failure changes last-place-write.ts: an ordinary readable slot does not bypass recovery admission.
test('refuses a place while recovery withholds course mutations without changing its native slot', async () => {
  await reopen(
    async (store) => {
      const slots = store.table('last_places')
      await slots.put(courseId, value)
      const writer = createRecordWriter(store, current, () => [])
      const service = new LastPlaceService(
        createLastPlaceRepository(store, vi.fn()),
        createLastPlaceTransactions(writer),
      )
      let eligible = false
      const save = service.bindSave(
        { within: (_id, run) => run(new AbortController().signal) },
        {
          subject: () => Promise.resolve({ kind: 'current', diagnostic: () => false }),
          requireChange: lastPlaceAdmission(writer, { canChangeCourse: () => eligible }),
          now: () => at,
        },
      )
      await expect(save({ courseId, stepId })).rejects.toMatchObject({
        outcome: { kind: 'storage-unavailable', reason: 'not-open' },
      })
      expect(slots.get(courseId)).toStrictEqual(value)
      expect(store.table('set_aside_records').size).toBe(0)
      eligible = true
      await expect(save({ courseId, stepId })).resolves.toStrictEqual({
        kind: 'saved',
        value: { courseId, stepId, openedAt: at },
      })
    },
    (store) => {
      expect(store.table('last_places').get(courseId)).toStrictEqual({
        v: 1,
        owner: courseId,
        data: { courseId, stepId, openedAt: '2026-01-03T03:04:05.000Z' },
      })
      expect(store.table('set_aside_records').size).toBe(0)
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
      expect(repository.read(stepId)).toStrictEqual({ kind: 'missing' })
      expect(repository.read(courseId)).toStrictEqual({ kind: 'record-damaged' })
      expect(repository.read(courseId)).toStrictEqual({ kind: 'record-damaged' })
      expect(repository.read(invalidKey)).toStrictEqual({ kind: 'record-damaged' })
      expect(repository.read(newerId)).toStrictEqual({
        kind: 'record-newer',
        version: 2,
        message: 'Обновите DSH Learn до последней версии.',
      })
      expect(report.mock.calls).toHaveLength(3)
      expect(store.table('last_places').get(courseId)).toStrictEqual(raw)
      expect(store.table('last_places').get(invalidKey)).toStrictEqual(raw)
      expect(store.table('last_places').get(newerId)).toStrictEqual(newer)
    },
  )
})

test('reports last place unavailable rather than missing without an open store', () => {
  const repository = createLastPlaceRepository(undefined, vi.fn())
  expect(repository.read(courseId)).toStrictEqual({ kind: 'unavailable', reason: 'not-open' })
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

test('confirms the native deciding put despite late abort and observer failure', async () => {
  const later = { ...data, courseId: stepId, openedAt: at }
  await reopen(
    async (store, ctx) => {
      const abort = new AbortController()
      const observed = vi.fn()
      const unsubscribe = ctx.on('domain/changed', (change) => {
        if (change.table !== 'last_places') return
        observed(change)
        abort.abort()
        throw new Error('Fixture observer failure')
      })
      const rows = store.table('last_places')
      const put = rows.put.bind(rows)
      const acknowledged = Promise.withResolvers<undefined>()
      const release = Promise.withResolvers<undefined>()
      const deciding = vi.spyOn(rows, 'put').mockImplementationOnce(async (...args) => {
        await put(...args)
        acknowledged.resolve(undefined)
        await release.promise
      })
      const { repository, transactions } = lastPlaceStorage(store)
      const service = new LastPlaceService(repository, transactions)
      const saving = service.replace(data, at, abort.signal)
      try {
        await Promise.race([acknowledged.promise, saving])
        expect(abort.signal.aborted).toBe(true)
        expect(await Promise.race([saving, Promise.resolve('pending')])).toBe('pending')
      } finally {
        release.resolve(undefined)
        try {
          await expect(saving).resolves.toStrictEqual({ kind: 'confirmed' })
        } finally {
          unsubscribe()
        }
      }
      expect(observed).toHaveBeenCalledTimes(1)
      expect(observed).toHaveBeenCalledWith({
        domain: 'dsh_learn',
        table: 'last_places',
        key: courseId,
        operation: 'put',
        value,
      })
      expect(deciding).toHaveBeenCalledTimes(1)
      expect(service.read(courseId)).toStrictEqual({ kind: 'readable', value: data })
      await expect(service.replace(later)).resolves.toStrictEqual({ kind: 'confirmed' })
    },
    (store) => {
      const repository = createLastPlaceRepository(store, vi.fn())
      expect(repository.read(courseId)).toStrictEqual({ kind: 'readable', value: data })
      expect(repository.read(later.courseId)).toStrictEqual({ kind: 'readable', value: later })
      preserved(store, raw)
    },
  )
})

test('never dispatches a pre-aborted scope or a thrown preparation', async () => {
  await reopen(
    async (store) => {
      const deciding = vi.spyOn(store.table('last_places'), 'put')
      const preserving = vi.spyOn(store.table('set_aside_records'), 'put')
      const { transactions } = lastPlaceStorage(store)
      const prepare = vi.fn(() => ({ value: data, preserveAt: at }))
      const abort = new AbortController()
      abort.abort()
      await expect(transactions.within(prepare, abort.signal)).resolves.toStrictEqual({
        kind: 'cancelled',
      })
      expect(prepare).not.toHaveBeenCalled()
      const failure = new Error('Fixture preparation failure')
      await expect(
        transactions.within(() => {
          throw failure
        }),
      ).rejects.toBe(failure)
      const during = new AbortController()
      await expect(
        transactions.within(() => {
          during.abort()
          return { value: data, preserveAt: at }
        }, during.signal),
      ).resolves.toStrictEqual({ kind: 'cancelled' })
      expect(deciding).not.toHaveBeenCalled()
      expect(preserving).not.toHaveBeenCalled()
    },
    (store) => {
      expect(store.table('last_places').get(courseId)).toStrictEqual(raw)
      expect(store.table('set_aside_records').size).toBe(0)
    },
  )
})

test('cancellation after acknowledged preservation leaves the previous record active', async () => {
  await reopen(
    async (store) => {
      const abort = new AbortController()
      const preservation = store.table('set_aside_records')
      const put = preservation.put.bind(preservation)
      vi.spyOn(preservation, 'put').mockImplementationOnce(async (...args) => {
        await put(...args)
        abort.abort()
      })
      const deciding = vi.spyOn(store.table('last_places'), 'put')
      const { repository, transactions } = lastPlaceStorage(store)
      const service = new LastPlaceService(repository, transactions)
      await expect(service.replace(data, at, abort.signal)).resolves.toStrictEqual({
        kind: 'cancelled',
      })
      expect(deciding).not.toHaveBeenCalled()
    },
    (store) => {
      expect(store.table('last_places').get(courseId)).toStrictEqual(raw)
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
        outcome: { kind: 'storage-unavailable', reason: 'not-open' },
      })
      const newerData = { ...data, courseId: stepId }
      await expect(writeLastPlace(writer, stepId, newerData, at)).rejects.toMatchObject({
        outcome: { kind: 'content-unavailable', reason: 'record-newer' },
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

function captureWriteLogs(ctx: Context, fail: boolean) {
  const name = 'dsh-learn:last-place'
  const logs: unknown[][] = []
  const stop = ctx.logger.exporter({
    export: (message) => {
      if (message.name !== name) return
      logs.push(message.args)
      if (fail) throw new Error('Fixture diagnostic sink failure')
    },
  })
  return { logs, stop, logger: ctx.logger(name) }
}

function expectWriteLogs(logs: unknown[][], state: string) {
  const start = logs[0]?.[1]
  assert(start && typeof start === 'object' && 'correlation' in start)
  expect(start.correlation).toEqual(expect.any(String))
  expect(logs).toStrictEqual([
    ['Last-place write %o', { correlation: start.correlation, state: 'started' }],
    ['Last-place write %o', { correlation: start.correlation, state }],
  ])
  return start.correlation
}

test.each([false, true])(
  'correlates confirmed and cancelled writes (sink failure: %s)',
  async (fail) => {
    await reopen(
      async (store, ctx) => {
        const { logger, logs, stop } = captureWriteLogs(ctx, fail)
        const put = vi.spyOn(store.table('last_places'), 'put')
        try {
          const writer = createRecordWriter(store, current, () => [])
          const transactions = createLastPlaceTransactions(writer, logger)
          await expect(
            transactions.within(() => ({ value: data, preserveAt: at })),
          ).resolves.toEqual({
            kind: 'confirmed',
          })
          const confirmed = expectWriteLogs(logs.splice(0), 'confirmed')
          const prepare = vi.fn(() => ({ value: data, preserveAt: at }))
          await expect(transactions.within(prepare, AbortSignal.abort())).resolves.toStrictEqual({
            kind: 'cancelled',
          })
          expect(prepare).not.toHaveBeenCalled()
          expect(expectWriteLogs(logs, 'cancelled')).not.toBe(confirmed)
          expect(put).toHaveBeenCalledTimes(1)
        } finally {
          put.mockRestore()
          await stop()
        }
      },
      (store) => {
        expect(store.table('last_places').get(courseId)).toStrictEqual(value)
        preserved(store, raw)
      },
    )
  },
)

test('skips diagnostics without changing native outcomes when correlation generation throws', async () => {
  const updated = { ...data, openedAt: at }
  const failure = new Error('Fixture correlation unavailable')
  const refusal = new Error('Fixture preparation refused')
  await reopen(
    async (store, ctx) => {
      const rows = store.table('last_places')
      await rows.put(courseId, value)
      const { logger, logs, stop } = captureWriteLogs(ctx, false)
      const put = vi.spyOn(rows, 'put')
      const uuid = vi.spyOn(globalThis.crypto, 'randomUUID').mockImplementation(() => {
        throw failure
      })
      try {
        const writer = createRecordWriter(store, current, () => [])
        const transactions = createLastPlaceTransactions(writer, logger)
        const prepare = vi.fn(() => ({ value: updated, preserveAt: undefined }))
        await expect(transactions.within(prepare, AbortSignal.abort())).resolves.toStrictEqual({
          kind: 'cancelled',
        })
        expect(prepare).not.toHaveBeenCalled()
        await expect(
          transactions.within(() => {
            throw refusal
          }),
        ).rejects.toBe(refusal)
        await expect(transactions.within(prepare)).resolves.toStrictEqual({ kind: 'confirmed' })
        expect(uuid).toHaveBeenCalledTimes(3)
        expect(put).toHaveBeenCalledTimes(1)
        expect(logs).toStrictEqual([])
      } finally {
        uuid.mockRestore()
        put.mockRestore()
        await stop()
      }
    },
    (store) => {
      expect(store.table('last_places').get(courseId)).toStrictEqual({ ...value, data: updated })
      expect(store.table('set_aside_records').size).toBe(0)
    },
  )
})

test('refuses a write when the native read fails without reporting an unknown outcome', async () => {
  await reopen(
    async (store, ctx) => {
      const active = store.table('last_places')
      const read = active.get.bind(active)
      const get = vi.spyOn(active, 'get').mockImplementation((key) => {
        if (key === courseId) throw new Error('private fixture read path: /fixture/local/raw')
        return read(key)
      })
      const preserve = vi.spyOn(store.table('set_aside_records'), 'put')
      const decide = vi.spyOn(active, 'put')
      const { logger, logs, stop } = captureWriteLogs(ctx, true)
      try {
        const repository = createLastPlaceRepository(store, vi.fn())
        const writer = createRecordWriter(store, current, () => [])
        const transactions = createLastPlaceTransactions(writer, logger)
        const service = new LastPlaceService(repository, transactions)
        const replacing = service.replace(data, at)
        await expect(replacing).rejects.toHaveProperty('outcome', readFailed.outcome)
        await expect(replacing).rejects.toHaveProperty('message', readFailed.message)
        await expect(replacing).rejects.toHaveProperty('nativeCause', 'unclassified')
        await expect(replacing).rejects.not.toHaveProperty('cause')
        await expect(replacing).rejects.not.toHaveProperty('code')
        expectWriteLogs(logs, 'refused')
        expect(get).toHaveBeenCalledTimes(1)
        expect(get).toHaveBeenCalledWith(courseId)
        expect(preserve).not.toHaveBeenCalled()
        expect(decide).not.toHaveBeenCalled()
      } finally {
        get.mockRestore()
        preserve.mockRestore()
        decide.mockRestore()
        await stop()
      }
    },
    (store) => {
      expect(store.table('last_places').get(courseId)).toStrictEqual(raw)
      expect([...store.table('set_aside_records').entries()]).toStrictEqual([])
    },
  )
})

test.each([
  { failingTable: 'set_aside_records', unknown: false },
  { failingTable: 'last_places', unknown: false },
  { failingTable: 'set_aside_records', unknown: true },
  { failingTable: 'last_places', unknown: true },
] as const)(
  '$failingTable refusal or unknown outcome (unknown: $unknown)',
  async ({ failingTable, unknown }) => {
    const decidingFailure = failingTable === 'last_places'
    await reopen(
      async (store, ctx) => {
        const privateText = 'private fixture write metadata: /fixture/local/raw'
        const unavailable = Object.assign(new Error(privateText), { code: 'unknown-state' })
        const refused = Object.assign(new Error(privateText), {
          code: 'ERR_SQLITE_ERROR',
          errcode: 8,
        })
        const failure = unknown ? unavailable : refused
        const active = store.table('last_places')
        const preserving = store.table('set_aside_records')
        const saveOriginal = preserving.put.bind(preserving)
        const attempted: [string, string][] = []
        const preserve = vi.spyOn(preserving, 'put').mockImplementation(async (key, payload) => {
          attempted.push(['set_aside_records', key])
          if (!decidingFailure) throw failure
          await saveOriginal(key, payload)
        })
        const decide = vi.spyOn(active, 'put').mockImplementation((key) => {
          attempted.push(['last_places', key])
          return Promise.reject(failure)
        })
        const get = vi.spyOn(active, 'get')
        const { logger, logs, stop } = captureWriteLogs(ctx, true)
        try {
          const repository = createLastPlaceRepository(store, vi.fn())
          const writer = createRecordWriter(store, current, () => [])
          const transactions = createLastPlaceTransactions(writer, logger)
          const service = new LastPlaceService(repository, transactions)
          const outcome = unknown ? readFailed : writeFailed
          const replacing = service.replace(data, at)
          await expect(replacing).rejects.toHaveProperty('outcome', outcome.outcome)
          await expect(replacing).rejects.toHaveProperty('message', outcome.message)
          await expect(replacing).rejects.not.toHaveProperty('cause')
          await expect(replacing).rejects.not.toHaveProperty('code')
          expectWriteLogs(logs, unknown ? 'unknown-state' : 'refused')
          const preservationAttempt = ['set_aside_records', expect.any(String)]
          const ordered = decidingFailure
            ? [preservationAttempt, ['last_places', courseId]]
            : [preservationAttempt]
          expect(attempted).toStrictEqual(ordered)
          if (unknown) {
            // Model an adapter whose next read is unavailable; this is not unit quarantine proof.
            get.mockImplementation(() => {
              throw unavailable
            })
            expect(() => service.read(courseId)).toThrow(expect.objectContaining(outcome))
            await expect(service.replace(data, at)).rejects.toMatchObject(outcome)
          } else {
            expect(service.read(courseId)).toStrictEqual({ kind: 'record-damaged' })
          }
          expect(attempted).toStrictEqual(ordered)
        } finally {
          get.mockRestore()
          preserve.mockRestore()
          decide.mockRestore()
          await stop()
        }
      },
      (store) => {
        const { repository, transactions } = lastPlaceStorage(store)
        const service = new LastPlaceService(repository, transactions)
        expect(service.read(courseId)).toStrictEqual({ kind: 'record-damaged' })
        expect(store.table('last_places').get(courseId)).toStrictEqual(raw)
        if (decidingFailure) preserved(store, raw)
        else expect(store.table('set_aside_records').size).toBe(0)
      },
    )
  },
)
