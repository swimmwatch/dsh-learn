import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

import { expect, test, vi } from 'vitest'

import * as composition from '../../../packages/learn/src/host/index.ts'
import { InvalidChangeCursor } from '../../../packages/learn/src/host/library/events/index.ts'
import { createLibraryService } from '../../../packages/learn/src/host/library/index.ts'
import { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'
import { STORE_OPEN } from '../../../packages/learn/src/host/storage/profile-store-lock.ts'
import {
  STORE_READINESS,
  type StoreReadiness,
} from '../../../packages/learn/src/host/storage/store-readiness.ts'
import type { ChangeEvent } from '../../../packages/learn/src/host/types.ts'

type Context = ConstructorParameters<typeof DshLearnService>[0]
const peer = createRequire(import.meta.resolve('@deepseek-ai/dsh-typert-protocol'))
const { Context } = (await import(pathToFileURL(peer.resolve('@deepseek-ai/cordis')).href)) as {
  Context: new () => Context
}

async function withAdapter(
  readSnapshot: Parameters<typeof createLibraryService>[0],
  watch: ConstructorParameters<typeof DshLearnService>[1]['changes']['watch'],
  use: (rpc: DshLearnService) => void | Promise<void>,
) {
  const host = new Context()
  const mount = host.plugin(DshLearnService, {
    useStore: () => Promise.resolve(undefined),
    readSidebarAvailability: () => Promise.resolve({ kind: 'unknown' }),
    library: createLibraryService(readSnapshot),
    changes: { watch },
  })
  try {
    await mount
    await use(host.get('dshLearn') as DshLearnService)
  } finally {
    await mount.dispose()
  }
}

// Failure changes host/rpc.ts: translate our validation issues without entering the snapshot.
test('the list adapter preserves typed limit, offset and search issues before reading', async () => {
  const readSnapshot = vi.fn<Parameters<typeof createLibraryService>[0]>()
  await withAdapter(readSnapshot, vi.fn(), async (rpc) => {
    await expect(
      rpc.listCourses({ limit: 0, offset: -1, search: 'x'.repeat(201) }),
    ).rejects.toMatchObject({
      code: 'dsh-learn/invalid-input',
      details: {
        issues: [
          { path: 'offset', reason: 'too-small', limit: 0 },
          { path: 'limit', reason: 'too-small', limit: 1 },
          { path: 'search', reason: 'too-long', limit: 200 },
        ],
      },
    })
  })
  expect(readSnapshot).not.toHaveBeenCalled()
})

// Failure changes host/rpc.ts: map our cursor error, not arbitrary errors from the stream.
test('the watch adapter maps semantic cursor issues but leaves unknown failures to Gateway', async () => {
  const unexpected = new Error('test failure')
  const watch = vi
    .fn<ConstructorParameters<typeof DshLearnService>[1]['changes']['watch']>()
    .mockImplementationOnce(() => {
      throw new InvalidChangeCursor([{ path: 'after.epoch', reason: 'empty', limit: null }])
    })
    .mockImplementationOnce(() => {
      throw unexpected
    })
  await withAdapter(vi.fn(), watch, (rpc) => {
    expect(() => rpc.watchChanges({ after: { epoch: '', sequence: 0 } })).toThrow(
      expect.objectContaining({
        code: 'dsh-learn/invalid-input',
        details: { issues: [{ path: 'after.epoch', reason: 'empty', limit: null }] },
      }),
    )
    expect(() => rpc.watchChanges({ after: null })).toThrow(unexpected)
  })
})

// Failure changes host/rpc.ts: use the common serialized byte limit before either operation.
test('both adapters reject oversized input before the repository or stream', async () => {
  const readSnapshot = vi.fn<Parameters<typeof createLibraryService>[0]>()
  const watch = vi.fn<ConstructorParameters<typeof DshLearnService>[1]['changes']['watch']>()
  const oversized = 'é'.repeat(2_097_152)
  const error = {
    code: 'dsh-learn/invalid-input',
    details: { issues: [{ path: 'request', reason: 'too-large', limit: 4_194_304 }] },
  }
  await withAdapter(readSnapshot, watch, async (rpc) => {
    await expect(rpc.listCourses({ search: oversized })).rejects.toMatchObject(error)
    expect(() => rpc.watchChanges({ after: { epoch: oversized, sequence: 0 } })).toThrow(
      expect.objectContaining(error),
    )
  })
  expect(readSnapshot).not.toHaveBeenCalled()
  expect(watch).not.toHaveBeenCalled()
})

// Failure changes host/rpc.ts: a missing store isn't an empty page or a stream gate.
test.each(['not-open', 'read-failed', 'route-missing'] as const)(
  'reports unavailable list storage (%s) and still opens watch',
  async (reason) => {
    const events: AsyncIterableIterator<ChangeEvent, undefined> = {
      [Symbol.asyncIterator]() {
        return this
      },
      next: () =>
        Promise.resolve({
          done: false,
          value: { topic: 'opened', cursor: { epoch: 'fixture', sequence: 0 }, resumed: false },
        }),
    }
    const watch = vi.fn(() => events)
    await withAdapter(
      () => Promise.resolve({ kind: 'storage-unavailable', reason }),
      watch,
      async (rpc) => {
        await expect(rpc.listCourses({})).rejects.toMatchObject({
          code: 'dsh-learn/storage-unavailable',
          details: { reason },
        })
        const { signal } = new AbortController()
        expect(rpc.watchChanges({ after: null }, signal)).toBe(events)
        expect(watch).toHaveBeenCalledExactlyOnceWith(null, signal)
      },
    )
  },
)

// Failure changes host/rpc.ts: an ordinary result is the page itself, with the native signal forwarded.
test('the list adapter returns the canonical page without a second envelope', async () => {
  const readSnapshot = vi.fn<Parameters<typeof createLibraryService>[0]>().mockResolvedValue({
    kind: 'snapshot',
    courses: [],
    unreadable: [],
  })
  const { signal } = new AbortController()
  await withAdapter(readSnapshot, vi.fn(), async (rpc) => {
    await expect(rpc.listCourses({ offset: 10, limit: 1 }, signal)).resolves.toEqual({
      items: [],
      total: 0,
      offset: 0,
      limit: 1,
      hasMore: false,
      unreadable: [],
    })
  })
  expect(readSnapshot).toHaveBeenCalledExactlyOnceWith(signal)
})

// Failure changes host/index.ts: consume the same readiness result and recheck cancellation before reading.
test('the composed list sees late private readiness and does not read after an abort', async () => {
  const host = new Context()
  const mount = host.plugin(composition)
  try {
    await mount
    const rpc = host.get('dshLearn') as DshLearnService
    const readiness = host.get(STORE_READINESS) as StoreReadiness
    readiness.report('route-missing')
    const snapshot = vi.fn<Parameters<typeof createLibraryService>[0]>().mockResolvedValue({
      kind: 'snapshot',
      courses: [],
      unreadable: [],
    })
    host.provide(STORE_OPEN, { readCourseListSnapshot: snapshot })
    await expect(rpc.listCourses({})).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
      details: { reason: 'route-missing' },
    })
    expect(snapshot).not.toHaveBeenCalled()

    const abort = new AbortController()
    readiness.gateActive = () => true
    readiness.report('opening')
    const abandoned = rpc.listCourses({}, abort.signal)
    const reason = new Error('test cancellation')
    abort.abort(reason)
    readiness.opened()
    await expect(abandoned).rejects.toBe(reason)
    expect(snapshot).not.toHaveBeenCalled()
    await expect(rpc.listCourses({})).resolves.toMatchObject({ total: 0 })
    expect(snapshot).toHaveBeenCalledTimes(1)
  } finally {
    await mount.dispose()
  }
})
