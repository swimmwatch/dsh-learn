import assert from 'node:assert/strict'

import { expect, test, vi } from 'vitest'

import { decideCourseDeletion } from '../../../packages/learn/src/host/authoring/service/decide-course-deletion.ts'
import {
  type DeletionCleanupRepository,
  finishCourseDeletion,
} from '../../../packages/learn/src/host/authoring/service/finish-course-deletion.ts'
import { bindArchiveCourseConversation } from '../../../packages/learn/src/host/authoring/tools/archive-course-conversation.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'

const expectedOrder = [
  'prove:geometry',
  'stop:geometry',
  'archive:selected',
  'prove:geometry',
  'selection:geometry',
  'files',
  'records',
  'authority',
]
type Plan = Extract<ReturnType<DeletionCleanupRepository['prove']>, { kind: 'verified' }>
const done = () => Promise.resolve(undefined)

function fixture(archiveSessionIds = ['selected']) {
  const calls: string[] = []
  const step = (name: string) => () => {
    calls.push(name)
    return done()
  }
  const queue = new CourseWriteQueue()
  const approval = { confirmationId: 'approved', callingSessionId: 'current', archiveSessionIds }
  const plan: Plan = {
    kind: 'verified',
    ...approval,
    stillVerified: () => true,
    hasVerifiedArchiveLink: () => true,
    removeFiles: step('files'),
    removeRecords: step('records'),
    removeAuthority: step('authority'),
    reportFailure: (reason) => step(`failure:${reason}`)(),
  }
  const repository: DeletionCleanupRepository = {
    signal: queue.signal,
    within: queue.within.bind(queue),
    pendingCourseIds: () => ['geometry'],
    prove(courseId) {
      calls.push(`prove:${courseId}`)
      return plan
    },
  }
  const effects: Parameters<typeof finishCourseDeletion>[1] = {
    stopCourseWork: (id) => step(`stop:${id}`)(),
    clearLastSelectionIf: (id) => step(`selection:${id}`)(),
    archiveConversation: (id) => {
      calls.push(`archive:${id}`)
      return Promise.resolve({
        kind: 'failed',
        title: 'Selected chat',
        reason: 'conversation-active',
      })
    },
  }
  const decide = decideCourseDeletion(
    {
      signal: queue.signal,
      within: queue.within.bind(queue),
      read: (courseId) => ({
        kind: 'readable',
        title: 'Geometry',
        changeNumber: 1,
        scope: {
          courseId,
          generation: 7,
          authorityChecksum: null,
          inventory: { rows: [], files: [] },
        },
        links: archiveSessionIds.map((sessionId) => ({
          sessionId,
          linkedAt: '2026-01-02T03:04:05.000Z',
        })),
      }),
      writeDecision: ({ questionId, archiveSessionIds }) =>
        Promise.resolve({ kind: 'decided', confirmationId: questionId, archiveSessionIds }),
    },
    () => ({
      archiveSupported: true,
      conversations: archiveSessionIds.map((sessionId) => ({
        sessionId,
        title: 'Selected chat',
        canArchive: true,
        otherCourseTitles: [],
      })),
      operations: [],
      charged: false,
      sentExternally: false,
    }),
  )
  async function acknowledge(signal = new AbortController().signal) {
    const binding = {
      courseId: 'geometry',
      sessionId: approval.callingSessionId,
      questionId: approval.confirmationId,
    }
    const result = await decide(binding.courseId, {
      signal,
      caller: () => ({ sessionId: binding.sessionId, callId: 'fixture-call' }),
      prepare: () => ({
        kind: 'prepared',
        binding,
        shown: 'Fixture approval',
        ask: () => Promise.resolve({ kind: 'approved', binding, archiveSessionIds }),
      }),
    })
    assert(result.kind === 'decided')
    return result.acknowledgement
  }
  return {
    acknowledge,
    calls,
    plan,
    repository,
    effects,
    queue,
    finish: finishCourseDeletion(repository, effects),
  }
}

test('stops only the decided course and archives its selected conversation before clearing data', async () => {
  const { calls, finish, acknowledge } = fixture()
  const reply = await finish.live(await acknowledge())
  assert(reply.kind === 'ready')
  expect(reply.failedSessions).toStrictEqual([
    { sessionId: 'selected', title: 'Selected chat', reason: 'conversation-active' },
  ])
  expect(calls).toStrictEqual(expectedOrder.slice(0, 3))
  await expect(reply.cleanup()).resolves.toStrictEqual({ kind: 'finished' })
  await expect(reply.cleanup()).resolves.toStrictEqual({ kind: 'finished' })
  expect(calls).toStrictEqual(expectedOrder)
})

const fail = () => Promise.reject(new Error('Private fixture diagnostics'))
test.for([
  ['selection:geometry', 'selection-clear-failed'],
  ['files', 'file-cleanup-failed'],
  ['records', 'record-cleanup-failed'],
  ['authority', 'authority-cleanup-failed'],
] as const)('leaves the deciding record pending when %s fails', async ([phase, reason]) => {
  const { calls, finish, plan, effects, acknowledge } = fixture()
  const failed = () => {
    calls.push(phase)
    return fail()
  }
  const phases = {
    'selection:geometry': () => {
      effects.clearLastSelectionIf = failed
    },
    files: () => {
      plan.removeFiles = failed
    },
    records: () => {
      plan.removeRecords = failed
    },
    authority: () => {
      plan.removeAuthority = failed
    },
  }
  phases[phase]()
  const reply = await finish.live(await acknowledge())
  assert(reply.kind === 'ready')
  await expect(reply.cleanup()).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: reason,
  })
  expect(calls).toStrictEqual([
    ...expectedOrder.slice(0, expectedOrder.indexOf(phase) + 1),
    `failure:${reason}`,
  ])
})

test('reports selected archives as not attempted after a stop failure, including when startup retries only cleanup', async () => {
  const { calls, finish, effects, acknowledge } = fixture()
  effects.stopCourseWork = fail
  await expect(finish.live(await acknowledge())).resolves.toStrictEqual({
    kind: 'pending',
    lastFailure: 'activity-stop-failed',
    failedSessions: [
      { sessionId: 'selected', title: 'Без названия', reason: 'archive-not-attempted' },
    ],
  })
  await finish.recover(new AbortController().signal)
  expect(calls).toStrictEqual([
    'prove:geometry',
    'failure:activity-stop-failed',
    'prove:geometry',
    'failure:activity-stop-failed',
  ])
})

test.for([
  { confirmationId: 'forged' },
  { callingSessionId: 'foreign' },
  { archiveSessionIds: ['unchosen'] },
])('mismatched durable facts grant no live effects: %j', async (mismatch) => {
  const { calls, finish, plan, acknowledge } = fixture()
  Object.assign(plan, mismatch)
  await expect(finish.live(await acknowledge())).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  expect(calls).toStrictEqual(['prove:geometry'])
})

test('startup respects its lifetime and pending proof; a different lifetime cannot spend the original acknowledgement', async () => {
  const { calls, finish, repository, queue, acknowledge } = fixture()
  await expect(fixture().finish.live(await acknowledge())).resolves.toMatchObject({
    kind: 'invalid-acknowledgement',
  })
  repository.prove = () => ({ kind: 'unverified' })
  await expect(finish.live(await acknowledge())).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  repository.prove = () => undefined
  await expect(finish.live(await acknowledge())).resolves.toMatchObject({ kind: 'not-pending' })
  const closed = new AbortController()
  closed.abort()
  await finish.recover(closed.signal)
  const onClose = await acknowledge()
  await queue.dispose()
  await expect(finish.live(onClose)).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: null,
  })
  expect(calls).toStrictEqual([])
})

test('lost proof after stopping forbids archives', async () => {
  const { calls, plan, finish, acknowledge } = fixture()
  plan.stillVerified = () => false
  await expect(finish.live(await acknowledge())).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  expect(calls).toStrictEqual(['prove:geometry', 'stop:geometry', 'failure:scope-unverified'])
})

test('the continuation re-proves the original decision before touching data', async () => {
  const { repository, calls, finish, acknowledge } = fixture()
  const reply = await finish.live(await acknowledge())
  assert(reply.kind === 'ready')
  repository.prove = () => ({ kind: 'unverified' })
  await expect(reply.cleanup()).resolves.toStrictEqual({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  expect(calls).toStrictEqual(expectedOrder.slice(0, 3))
})

test('invocation cancellation mid-archive skips later choices while store-lifetime cleanup continues', async () => {
  const { finish, effects, acknowledge } = fixture(['selected', 'later'])
  const invocation = new AbortController()
  const normal = vi.fn(() => {
    invocation.abort()
    return fail()
  })
  effects.archiveConversation = normal
  const reply = await finish.live(await acknowledge(invocation.signal))
  assert(reply.kind === 'ready')
  expect(reply.failedSessions).toStrictEqual([
    { sessionId: 'selected', title: 'Без названия', reason: 'archive-outcome-unknown' },
    { sessionId: 'later', title: 'Без названия', reason: 'archive-not-attempted' },
  ])
  await expect(reply.cleanup()).resolves.toStrictEqual({ kind: 'finished' })
  expect(normal.mock.calls).toStrictEqual([['selected', expect.any(AbortSignal)]])
})

test('a cancelled invocation waiting on the course queue cannot start native archive', async () => {
  const { calls, queue, finish, acknowledge } = fixture()
  const invocation = new AbortController()
  const approval = await acknowledge(invocation.signal)
  const gate = Promise.withResolvers<undefined>()
  const held = queue.within('geometry', () => gate.promise)
  const replyPromise = finish.live(approval)
  invocation.abort()
  gate.resolve(undefined)
  await held
  const reply = await replyPromise
  assert(reply.kind === 'ready')
  expect(reply.failedSessions).toStrictEqual([
    { sessionId: 'selected', title: 'Без названия', reason: 'archive-not-attempted' },
  ])
  expect(calls).toStrictEqual(['prove:geometry', 'stop:geometry'])
  await expect(reply.cleanup()).resolves.toStrictEqual({ kind: 'finished' })
})

test.for(['stop', 'before-cleanup', 'selection'] as const)(
  'store disposal leaves the acknowledged decision pending at %s',
  async (phase) => {
    const { queue, effects, acknowledge, finish, calls } = fixture()
    const approval = await acknowledge()
    const dispose = () => {
      void queue.dispose()
      return done()
    }
    if (phase === 'stop') effects.stopCourseWork = dispose
    if (phase === 'selection') effects.clearLastSelectionIf = dispose
    const reply = await finish.live(approval)
    if (phase === 'stop') {
      expect(reply).toMatchObject({ kind: 'pending', lastFailure: null })
      expect(calls).not.toContain('archive:selected')
    } else {
      assert(reply.kind === 'ready')
      if (phase === 'before-cleanup') await queue.dispose()
      await expect(reply.cleanup()).resolves.toStrictEqual({ kind: 'pending', lastFailure: null })
    }
    expect(calls).not.toContain('files')
  },
)

test('ordinary archive calls the native registry with the known conversation ID and no options', async () => {
  const archiveSession = vi.fn<(sessionId: string) => Promise<void>>().mockResolvedValue(undefined)
  const archive = bindArchiveCourseConversation({ archiveSession }, () =>
    Promise.resolve(new Map([['selected', { title: 'Selected chat', available: true }]])),
  )
  await expect(archive('selected', new AbortController().signal)).resolves.toStrictEqual({
    kind: 'archived',
  })
  expect(archiveSession.mock.calls).toStrictEqual([['selected']])
})

test.for([
  ['WorkspaceActiveSessionError', 'conversation-active'],
  ['WorkspaceUnknownSessionError', 'conversation-unavailable'],
  ['UnexpectedNativeError', 'archive-outcome-unknown'],
  [null, 'archive-outcome-unknown'],
])(
  'maps native archive refusal or uncertainty %s without another attempt',
  async ([name, reason]) => {
    const fault = name
      ? Object.assign(new Error('Private native diagnostics'), { name })
      : 'unknown'
    const archiveSession = vi.fn<(id: string) => Promise<void>>().mockRejectedValue(fault)
    const archive = bindArchiveCourseConversation({ archiveSession }, () =>
      Promise.resolve(new Map([['selected', { title: null, available: true }]])),
    )
    await expect(archive('selected', new AbortController().signal)).resolves.toStrictEqual({
      kind: 'failed',
      title: null,
      reason,
    })
    expect(archiveSession.mock.calls).toStrictEqual([['selected']])
  },
)

test('unknown, unavailable, interrupted and unreadable conversations are never sent to native archive', async () => {
  const archiveSession = vi.fn<(id: string) => Promise<void>>()
  const facts = vi.fn<Parameters<typeof bindArchiveCourseConversation>[1]>()
  const archive = bindArchiveCourseConversation({ archiveSession }, facts)
  const active = new AbortController().signal
  const stopped = new AbortController()
  stopped.abort()
  const unavailable = { kind: 'failed', title: null, reason: 'conversation-unavailable' }
  facts.mockResolvedValueOnce(new Map())
  await expect(archive('selected', active)).resolves.toStrictEqual(unavailable)
  facts.mockResolvedValueOnce(new Map([['selected', { title: null, available: false }]]))
  await expect(archive('selected', active)).resolves.toStrictEqual(unavailable)
  facts.mockResolvedValueOnce(new Map([['selected', { title: null, available: true }]]))
  await expect(archive('selected', stopped.signal)).resolves.toStrictEqual(unavailable)
  facts.mockRejectedValueOnce(new Error('Cannot read facts'))
  await expect(archive('selected', active)).resolves.toStrictEqual(unavailable)
  expect(archiveSession).not.toHaveBeenCalled()
})
