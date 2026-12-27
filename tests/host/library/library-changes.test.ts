import { expect, test } from 'vitest'

import {
  type ChangeCursor,
  type ChangeEvent,
  InvalidChangeCursor,
  LibraryChanges,
} from '../../../packages/learn/src/host/library/events/index.ts'

async function opening(stream: AsyncIterableIterator<ChangeEvent, undefined>) {
  const { value } = await stream.next()
  if (value?.topic !== 'opened') throw new Error('Missing opening event')
  return value
}

// Failure changes library/events/index.ts: opening, live and replay ordering.
test('opens at the current cursor and resumes without a gap between replay and live delivery', async () => {
  const changes = new LibraryChanges()
  const first = changes.watch(null)
  const opened = await opening(first)
  const { epoch } = opened.cursor
  expect(opened).toStrictEqual({ topic: 'opened', cursor: { epoch, sequence: 0 }, resumed: false })

  const live = first.next()
  changes.publish({ topic: 'library' })
  const { value: handled } = await live
  if (!handled) throw new Error('Missing live invalidation')
  expect(handled).toStrictEqual({ topic: 'library', cursor: { epoch, sequence: 1 } })

  const fromZero = changes.watch({ epoch, sequence: 0 })
  expect(await opening(fromZero)).toStrictEqual({
    topic: 'opened',
    cursor: { epoch, sequence: 0 },
    resumed: true,
  })
  await expect(fromZero.next()).resolves.toStrictEqual({ value: handled, done: false })
  await fromZero.return?.()

  changes.publish({ topic: 'course', courseId: 'c', changeNumber: 8 })
  const resumed = changes.watch(handled.cursor)
  await expect(resumed.next()).resolves.toStrictEqual({
    value: { topic: 'opened', cursor: { epoch, sequence: 1 }, resumed: true },
    done: false,
  })
  changes.publish({ topic: 'library' })
  for (const next of [first, resumed]) {
    await expect(next.next()).resolves.toStrictEqual({
      value: { topic: 'course', courseId: 'c', changeNumber: 8, cursor: { epoch, sequence: 2 } },
      done: false,
    })
    await expect(next.next()).resolves.toStrictEqual({
      value: { topic: 'library', cursor: { epoch, sequence: 3 } },
      done: false,
    })
    await next.return?.()
  }
  const atHead = changes.watch({ epoch, sequence: 3 })
  expect(await opening(atHead)).toStrictEqual({
    topic: 'opened',
    cursor: { epoch, sequence: 3 },
    resumed: true,
  })
  await atHead.return?.()
})

// Failure changes library/events/index.ts: pending reads belong to the subscriber lifetime.
test.each(['abort', 'return', 'dispose'] as const)(
  'settles a pending read on %s',
  async (stop) => {
    const changes = new LibraryChanges()
    const abort = new AbortController()
    const stream = changes.watch(null, abort.signal)
    const other = changes.watch(null)
    const closed = { value: undefined, done: true }
    await stream.next()
    await other.next()
    const pending = stream.next()
    const unaffected = other.next()
    if (stop === 'abort') abort.abort()
    if (stop === 'return') await expect(stream.return?.()).resolves.toStrictEqual(closed)
    if (stop === 'dispose') changes.dispose()
    await expect(pending).resolves.toStrictEqual(closed)
    changes.publish({ topic: 'library' })
    await expect(stream.next()).resolves.toStrictEqual(closed)
    if (stop === 'dispose') {
      await expect(unaffected).resolves.toStrictEqual(closed)
      await expect(changes.watch(null).next()).resolves.toStrictEqual(closed)
    } else {
      await expect(unaffected).resolves.toMatchObject({ value: { topic: 'library' }, done: false })
      await other.return?.()
    }
  },
  1500,
)

// Failure changes library/events/index.ts: cancellation outranks queued delivery.
test('does not open a cancelled watch or deliver an invalidation after cancellation', async () => {
  const changes = new LibraryChanges()
  const abort = new AbortController()
  const stream = changes.watch(null, abort.signal)
  await stream.next()
  const pending = stream.next()
  changes.publish({ topic: 'library' })
  abort.abort()
  await expect(pending).resolves.toStrictEqual({ value: undefined, done: true })
  await expect(changes.watch(null, abort.signal).next()).resolves.toStrictEqual({
    value: undefined,
    done: true,
  })
})

// Failure changes library/events/index.ts: cursor validity and bounded replay are Host rules.
test.each([
  { epoch: '', sequence: 0, path: 'after.epoch', reason: 'empty', limit: null },
  { epoch: '  ', sequence: 0, path: 'after.epoch', reason: 'empty', limit: null },
  { epoch: 'old', sequence: -1, path: 'after.sequence', reason: 'too-small', limit: 0 },
  { epoch: 'old', sequence: 1.5, path: 'after.sequence', reason: 'not-integer', limit: null },
])('rejects $reason at $path before opening', ({ epoch, sequence, path, reason, limit }) => {
  const changes = new LibraryChanges()
  expect(() => changes.watch({ epoch, sequence })).toThrow(
    expect.objectContaining({
      constructor: InvalidChangeCursor,
      issues: [{ path, reason, limit }],
    }),
  )
})

// Failure changes library/events/index.ts: slow consumers reset from their last handled event.
test('resumes at the replay floor and resets a lagging reader from its last handled cursor', async () => {
  const changes = new LibraryChanges()
  const waiting = changes.watch(null)
  const { epoch } = (await opening(waiting)).cursor
  changes.publish({ topic: 'course', courseId: 'c', changeNumber: 1 })
  const { value: handled } = await waiting.next()
  if (handled?.topic !== 'course') throw new Error('Missing course invalidation')
  expect(handled.cursor).toStrictEqual({ epoch, sequence: 1 })
  for (let changeNumber = 2; changeNumber <= 1002; ++changeNumber) {
    changes.publish({ topic: 'course', courseId: 'c', changeNumber })
  }
  await expect(waiting.next()).rejects.toThrow('Change history evicted')
  const reset = [handled.cursor, null, { epoch, sequence: 1003 }].map((after) =>
    changes.watch(after),
  )
  for (const stream of reset) {
    expect(await opening(stream)).toStrictEqual({
      topic: 'opened',
      cursor: { epoch, sequence: 1002 },
      resumed: false,
    })
  }
  const cursor = { epoch, sequence: 2 } satisfies ChangeCursor
  const resumed = changes.watch(cursor)
  cursor.sequence = 1002
  await expect(resumed.next()).resolves.toStrictEqual({
    value: { topic: 'opened', cursor: { epoch, sequence: 2 }, resumed: true },
    done: false,
  })
  await expect(resumed.next()).resolves.toStrictEqual({
    value: { topic: 'course', courseId: 'c', changeNumber: 3, cursor: { epoch, sequence: 3 } },
    done: false,
  })
  await resumed.return?.()
  changes.publish({ topic: 'progress', courseId: 'c', stepId: 'step' })
  changes.publish({ topic: 'library' })
  for (const stream of reset) {
    await expect(stream.next()).resolves.toStrictEqual({
      value: {
        topic: 'progress',
        courseId: 'c',
        stepId: 'step',
        cursor: { epoch, sequence: 1003 },
      },
      done: false,
    })
    await expect(stream.next()).resolves.toStrictEqual({
      value: { topic: 'library', cursor: { epoch, sequence: 1004 } },
      done: false,
    })
    await stream.return?.()
  }
})

// Failure changes library/events/index.ts: new lifetimes never resume old history.
test('a fresh lifetime starts at zero and declines an old epoch even at zero', async () => {
  const oldStream = new LibraryChanges().watch(null)
  const opened = await opening(oldStream)
  await oldStream.return?.()
  const fresh = new LibraryChanges().watch(opened.cursor)
  const value = await opening(fresh)
  expect(value).toMatchObject({ topic: 'opened', resumed: false, cursor: { sequence: 0 } })
  expect(value.cursor.epoch).not.toBe(opened.cursor.epoch)
  await fresh.return?.()
})
