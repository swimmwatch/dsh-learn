import { afterEach, expect, test, vi } from 'vitest'

import type { ClientContext, RemoteStream } from '../../../packages/learn/src/client/host-types.ts'
import {
  type ChangeNotice,
  startWatchChanges,
} from '../../../packages/learn/src/client/watch-changes.ts'
import type { WatchChangesRequest } from '../../../packages/learn/src/host/types.ts'

type Options = Parameters<ClientContext['remote']['$stream']>[0]
type Delivery = RemoteStream extends AsyncIterable<infer Item> ? Item : never

/**
 * Keep carrier openings, deliveries and logical stream failure under separate test control so
 * recovery assertions do not depend on transport timers or conflate a generation with a stream.
 * @returns A controlled subscription and observations of resume requests, acceptance and notices.
 */
function standIn() {
  let pending = Promise.withResolvers<IteratorResult<Delivery>>()
  let options: Options | undefined
  let generation = 0
  let signal = new AbortController().signal
  const requests: WatchChangesRequest[] = []
  const accepted: number[] = []
  const notices: ChangeNotice[] = []
  const restart = vi.fn()
  const starts = vi.fn()
  const end = () => {
    pending.resolve({ done: true, value: undefined })
  }
  const stop = startWatchChanges(
    {
      $mount: () => Promise.resolve(() => undefined),
      $stream: (config) => {
        starts()
        pending = Promise.withResolvers<IteratorResult<Delivery>>()
        options = config
        return {
          [Symbol.asyncIterator]: () => ({ next: () => pending.promise }),
          restart,
          dispose: () => {
            end()
            return Promise.resolve()
          },
        }
      },
    },
    {
      listCourses: () => Promise.resolve({ ok: false, error: { code: 'not-used' } }),
      getCourse: () => Promise.resolve({ ok: false, error: { code: 'not-used' } }),
      async *watchChanges(request) {
        requests.push(request)
        if (nextFrame instanceof Error) throw nextFrame
        yield await Promise.resolve(nextFrame)
      },
    },
    (notice) => notices.push(notice),
  )
  if (!options) throw new Error('No native stream requested')
  const native = options
  disposals.push(stop)
  let nextFrame: unknown
  function deliver(value: unknown, deliverySignal = signal) {
    const item = pending
    pending = Promise.withResolvers<IteratorResult<Delivery>>()
    item.resolve({
      done: false,
      value: { generation, signal: deliverySignal, value, accept: () => accepted.push(generation) },
    })
  }
  return {
    requests,
    accepted,
    notices,
    restart,
    native,
    deliver,
    stop,
    end,
    starts,
    fail(error: Error) {
      const current = pending
      pending = Promise.withResolvers<IteratorResult<Delivery>>()
      current.reject(error)
    },
    async open(frame: unknown) {
      generation++
      signal = new AbortController().signal
      nextFrame = frame
      const current = options
      if (!current) throw new Error('No current stream')
      for await (const value of current.open(signal)) deliver(value)
    },
  }
}

const disposals: (() => Promise<void>)[] = []
afterEach(async () => {
  for (const dispose of disposals.splice(0)) await dispose()
})

const opened = (epoch: string, sequence: number, resumed: boolean) => ({
  topic: 'opened',
  cursor: { epoch, sequence },
  resumed,
})
const change = (topic: string, sequence: number) => ({ topic, cursor: { epoch: 'one', sequence } })

// Failure changes watch-changes.ts: opening/replay contract and applicable invalidations.
test('each validated opening is accepted and an unknown topic advances replay without rereading', async () => {
  const stream = standIn()
  await stream.open(opened('one', 5, false))
  expect(stream.accepted).toEqual([1])
  stream.deliver(change('future-topic', 6))
  await vi.waitFor(() => {
    expect(stream.notices).toEqual([{ kind: 'waiting' }, { kind: 'opened', resumed: false }])
  })
  stream.native.carrierFailed()
  await stream.open(opened('one', 6, true))
  expect(stream.accepted).toEqual([1, 2])
  const replay = [
    { topic: 'library', notice: { kind: 'invalidated' } },
    { topic: 'course', notice: { kind: 'invalidated', courseId: 'course-a', step: 'selected' } },
    {
      topic: 'lessons-opened',
      notice: { kind: 'invalidated', courseId: 'course-a', step: 'selected' },
    },
    {
      topic: 'progress',
      notice: { kind: 'invalidated', courseId: 'course-a', step: { stepId: 'step-a' } },
    },
    { topic: 'preparation', notice: { kind: 'preparation', courseId: 'course-a' } },
    { topic: 'course-removed', notice: { kind: 'invalidated', removed: 'course-a' } },
  ]
  for (const [index, { topic, notice }] of replay.entries()) {
    const previousCount = stream.notices.length
    stream.deliver({ ...change(topic, index + 7), courseId: 'course-a', stepId: 'step-a' })
    await vi.waitFor(() => {
      expect(stream.notices.slice(previousCount)).toEqual([notice])
    })
  }
  await stream.open(opened('two', 0, false))
  expect(stream.accepted).toEqual([1, 2, 3])
  expect(stream.requests).toEqual([
    { after: null },
    { after: { epoch: 'one', sequence: 6 } },
    { after: { epoch: 'one', sequence: 12 } },
  ])
  expect(stream.notices.at(-1)).toEqual({ kind: 'opened', resumed: false })
  expect(stream.native.ended(true)).toMatchObject({ code: 'gateway/carrier-lost' })
  expect(stream.native.ended(false)).not.toHaveProperty('code')
  await stream.stop()
  expect(stream.notices.at(-1)).toEqual({ kind: 'opened', resumed: false })
})

// Failure changes watch-changes.ts: a missing course identity never becomes a program invalidation.
test('a topic without course identity still advances the cursor and never targets a program', async () => {
  const stream = standIn()
  await stream.open(opened('one', 0, false))
  stream.deliver(change('preparation', 1))
  await Promise.resolve()
  expect(stream.notices).toEqual([{ kind: 'waiting' }, { kind: 'opened', resumed: false }])
  stream.deliver(change('course', 2))
  await vi.waitFor(() => {
    expect(stream.notices).toEqual([
      { kind: 'waiting' },
      { kind: 'opened', resumed: false },
      { kind: 'invalidated' },
    ])
  })
  stream.deliver(change('course-removed', 3))
  await vi.waitFor(() => {
    expect(stream.notices.slice(2)).toEqual([{ kind: 'invalidated' }, { kind: 'invalidated' }])
  })
  await stream.open(opened('one', 3, true))
  expect(stream.requests.at(-1)).toEqual({ after: { epoch: 'one', sequence: 3 } })
})

// Failure changes watch-changes.ts: terminal refusal of malformed opening frames.
test.each([
  null,
  'opened',
  {},
  { ...opened('one', 0, false), topic: 5 },
  { topic: 'opened' },
  { topic: 'opened', cursor: 'bad' },
  { topic: 'opened', cursor: {} },
  { topic: 'opened', cursor: { epoch: 5 } },
  opened('', 0, false),
  { topic: 'opened', cursor: { epoch: 'one' } },
  { topic: 'opened', cursor: { epoch: 'one', sequence: '0' } },
  opened('one', 1.5, false),
  opened('one', -1, false),
  change('library', 0),
  change('opened', 0),
  { ...opened('one', 0, false), resumed: 'no' },
  opened('one', 0, true),
])('a bad first frame is never accepted: %j', async (value) => {
  const stream = standIn()
  await stream.open(value)
  await vi.waitFor(() => {
    expect(stream.notices.at(-1)).toEqual({ kind: 'failed' })
  })
  expect(stream.accepted).toEqual([])
})

// Failure changes watch-changes.ts: validate both halves of a replay cursor and detect gaps.
test.each([
  opened('foreign', 3, true),
  opened('one', 4, true),
  change('opened', 4),
  { ...change('library', 4), cursor: { epoch: 'foreign', sequence: 4 } },
  change('library', 5),
])('does not silently consume a mismatched opening or change: %j', async (frame) => {
  const stream = standIn()
  await stream.open(opened('one', 3, false))
  if ('resumed' in frame) await stream.open(frame)
  else stream.deliver(frame)
  await vi.waitFor(() => {
    expect(stream.notices.at(-1)).toEqual({ kind: 'failed' })
  })
  expect(stream.accepted).toEqual([1])
  expect(stream.notices).not.toContainEqual({ kind: 'invalidated' })
})

const cursorError = Object.assign(new Error('Invalid event cursor'), {
  code: 'dsh-learn/invalid-input',
  details: { issues: [{ path: 'after.sequence', reason: 'too-small', limit: 0 }] },
})

// Failure changes watch-changes.ts: reset only explicit cursor faults inside the native opener.
test('only a Learn cursor refusal restarts the same stream with null', async () => {
  const stream = standIn()
  await expect(stream.open(cursorError)).rejects.toBe(cursorError)
  await stream.open(opened('one', 3, false))
  const unrelated = Object.assign(new Error('Unexpected shape'), {
    code: 'dsh-learn/invalid-input',
    details: { issues: [{ path: 'request' }] },
  })
  const gateway = Object.assign(new Error('Gateway rejected the input'), {
    code: 'gateway/input-invalid',
    details: cursorError.details,
  })
  await expect(stream.open(unrelated)).rejects.toBe(unrelated)
  await expect(stream.open(gateway)).rejects.toBe(gateway)
  await expect(stream.open(new Error('Offline'))).rejects.toThrow('Offline')
  expect(stream.restart).not.toHaveBeenCalled()
  await stream.open(cursorError)
  expect(stream.requests.at(-1)).toEqual({ after: { epoch: 'one', sequence: 3 } })
  expect(stream.restart).toHaveBeenCalledTimes(1)
  await stream.open(opened('two', 1, false))
  expect(stream.requests.at(-1)).toEqual({ after: null })
  expect(stream.notices.at(-1)).toEqual({ kind: 'opened', resumed: false })
})

// Failure changes watch-changes.ts: closed carrier items are ignored; silent terminal end fails closed.
test('an aborted item cannot advance the cursor and terminal completion is unavailable', async () => {
  const stream = standIn()
  await stream.open(opened('one', 2, false))
  stream.deliver(change('library', 3), AbortSignal.abort())
  await stream.open(opened('one', 2, true))
  expect(stream.requests.at(-1)).toEqual({ after: { epoch: 'one', sequence: 2 } })
  expect(stream.notices).not.toContainEqual({ kind: 'invalidated' })
  stream.end()
  await vi.waitFor(() => {
    expect(stream.notices.at(-1)).toEqual({ kind: 'failed' })
  })
})

const internal = Object.assign(new Error('Unclassified Host failure'), { code: 'gateway/internal' })

// Failure changes watch-changes.ts: a live overrun is recoverable, repeated errors do not loop.
test('one internal interruption after acceptance reopens at the cursor and cannot loop without progress', async () => {
  const stream = standIn()
  await stream.open(opened('one', 5, false))
  stream.fail(internal)
  await vi.waitFor(() => {
    expect(stream.starts).toHaveBeenCalledTimes(2)
  })
  await stream.open(opened('one', 20, false))
  expect(stream.requests.at(-1)).toEqual({ after: { epoch: 'one', sequence: 5 } })
  expect(stream.notices.at(-1)).toEqual({ kind: 'opened', resumed: false })
  stream.fail(internal)
  await vi.waitFor(() => {
    expect(stream.starts).toHaveBeenCalledTimes(3)
  })
  await stream.open(opened('one', 20, true))
  stream.fail(internal)
  await vi.waitFor(() => {
    expect(stream.notices.at(-1)).toEqual({ kind: 'failed' })
  })
  expect(stream.starts).toHaveBeenCalledTimes(3)
})

// Failure changes watch-changes.ts: refuse retrying before readiness or for normal business errors.
test.each([
  { ready: false, error: internal },
  {
    ready: true,
    error: Object.assign(new Error('Business failure'), { code: 'dsh-learn/permission-denied' }),
  },
])(
  'does not reopen a terminal failure outside the live interruption case: $error.code',
  async ({ ready, error }) => {
    const stream = standIn()
    if (ready) await stream.open(opened('one', 5, false))
    stream.fail(error)
    await vi.waitFor(() => {
      expect(stream.notices.at(-1)).toEqual({ kind: 'failed' })
    })
    expect(stream.starts).toHaveBeenCalledTimes(1)
  },
)
