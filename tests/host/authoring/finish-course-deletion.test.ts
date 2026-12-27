import { expect, test, vi } from 'vitest'

import {
  type DeletionCleanupRepository,
  finishCourseDeletion,
} from '../../../packages/learn/src/host/authoring/service/finish-course-deletion.ts'
import { bindArchiveCourseConversation } from '../../../packages/learn/src/host/authoring/tools/archive-course-conversation.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'

const approval = {
  confirmationId: 'approved',
  callingSessionId: 'current',
  archiveSessionIds: ['selected'],
}
const expectedOrder = [
  'prove:geometry',
  'stop:geometry',
  'archive:selected',
  'selection:geometry',
  'files',
  'records',
  'authority',
]
type Plan = Extract<ReturnType<DeletionCleanupRepository['prove']>, { kind: 'verified' }>
const done = () => Promise.resolve(undefined)

function fixture() {
  const calls: string[] = []
  const step = (name: string) => () => {
    calls.push(name)
    return done()
  }
  const queue = new CourseWriteQueue()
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
  return {
    calls,
    plan,
    repository,
    effects,
    queue,
    finish: finishCourseDeletion(repository, effects),
  }
}

test('stops only the decided course and archives its selected conversation before clearing data', async () => {
  const { calls, finish } = fixture()
  await expect(finish.live('geometry', approval)).resolves.toStrictEqual({
    kind: 'finished',
    failedSessions: [
      { sessionId: 'selected', title: 'Selected chat', reason: 'conversation-active' },
    ],
  })
  expect(calls).toStrictEqual(expectedOrder)
})

const fail = () => Promise.reject(new Error('Private fixture diagnostics'))
test.for([
  ['selection:geometry', 'selection-clear-failed'],
  ['files', 'file-cleanup-failed'],
  ['records', 'record-cleanup-failed'],
  ['authority', 'authority-cleanup-failed'],
] as const)('leaves the deciding record pending when %s fails', async ([phase, reason]) => {
  const { calls, finish, plan, effects } = fixture()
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
  await expect(finish.live('geometry', approval)).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: reason,
  })
  expect(calls).toStrictEqual([
    ...expectedOrder.slice(0, expectedOrder.indexOf(phase) + 1),
    `failure:${reason}`,
  ])
})

test('reports selected archives as not attempted after a stop failure, including when startup retries only cleanup', async () => {
  const { calls, finish, effects } = fixture()
  effects.stopCourseWork = fail
  await expect(finish.live('geometry', approval)).resolves.toStrictEqual({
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

test('startup respects its lifetime and no proof or mismatched live reply makes effects', async () => {
  const { calls, finish, repository, queue } = fixture()
  await expect(
    finish.live('geometry', { ...approval, confirmationId: 'forged' }),
  ).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  await expect(
    finish.live('geometry', { ...approval, callingSessionId: 'foreign' }),
  ).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  repository.prove = () => ({ kind: 'unverified' })
  await expect(finish.live('geometry', approval)).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  repository.prove = () => undefined
  await expect(finish.live('geometry', approval)).resolves.toMatchObject({ kind: 'not-pending' })
  const closed = new AbortController()
  closed.abort()
  await finish.recover(closed.signal)
  await queue.dispose()
  await expect(finish.live('geometry', approval)).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: null,
  })
  expect(calls).toStrictEqual(['prove:geometry', 'prove:geometry'])
})

test.for([false, true])(
  'a lost proof at either await boundary forbids further effects (archive reached: %s)',
  async (afterArchive) => {
    const { calls, plan, finish } = fixture()
    plan.stillVerified = vi
      .fn<() => boolean>()
      .mockReturnValueOnce(afterArchive)
      .mockReturnValue(false)
    await expect(finish.live('geometry', approval)).resolves.toMatchObject({
      kind: 'pending',
      lastFailure: 'scope-unverified',
    })
    const ran = afterArchive ? ['archive:selected'] : []
    expect(calls).toStrictEqual([
      'prove:geometry',
      'stop:geometry',
      ...ran,
      'failure:scope-unverified',
    ])
  },
)

test('a current or interrupted choice is not sent to native archive and a lost archive result does not cancel deletion', async () => {
  const { plan, finish, effects, queue } = fixture()
  plan.archiveSessionIds = ['current', 'selected', 'later']
  const normal = vi.fn(() => {
    void queue.dispose()
    return fail()
  })
  effects.archiveConversation = normal
  await expect(
    finish.live('geometry', { ...approval, archiveSessionIds: plan.archiveSessionIds }),
  ).resolves.toStrictEqual({
    kind: 'pending',
    lastFailure: null,
    failedSessions: [
      { sessionId: 'current', title: 'Без названия', reason: 'archive-not-attempted' },
      { sessionId: 'selected', title: 'Без названия', reason: 'archive-outcome-unknown' },
      { sessionId: 'later', title: 'Без названия', reason: 'archive-not-attempted' },
    ],
  })
  expect(normal.mock.calls).toStrictEqual([['selected', expect.any(AbortSignal)]])
})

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
