import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

import { expect, test, vi } from 'vitest'

import * as deciding from '../../../packages/learn/src/host/authoring/service/decide-course-deletion.ts'
import * as finishing from '../../../packages/learn/src/host/authoring/service/finish-course-deletion.ts'
import * as cleanupStore from '../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts'
import * as decisionStore from '../../../packages/learn/src/host/authoring/storage/course-deletion-decision.ts'
import type { prepareCourseDeletionQuestion } from '../../../packages/learn/src/host/authoring/tools/course-question.ts'
import { apply } from '../../../packages/learn/src/host/index.ts'
import * as registration from '../../../packages/learn/src/host/library/tools/register-course-tools.ts'
import type { createReading } from '../../../packages/learn/src/host/reading/index.ts'
import * as leftovers from '../../../packages/learn/src/host/reading/storage/course-leftover-inventory.ts'
import type { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'
import * as privateStore from '../../../packages/learn/src/host/storage/private-store.ts'
import { STORE_OPEN } from '../../../packages/learn/src/host/storage/profile-store-lock.ts'
import * as startup from '../../../packages/learn/src/host/storage/profile-store-startup.ts'
import { conversationLinkKey } from '../../../packages/learn/src/host/storage/record-formats.ts'
import { storageUnavailable } from '../../../packages/learn/src/host/storage/store-error.ts'

type Context = Parameters<typeof apply>[0]
type Caller = registration.CourseToolCaller
type Agent = Caller['agent']
type Event = NonNullable<ReturnType<Agent['session']['eventAt']>>
type Reply = Extract<Event, { type: 'tool/result' }>
type Outcome = Awaited<ReturnType<ReturnType<typeof deciding.decideCourseDeletion>>>
type Cleanup = ReturnType<typeof cleanupStore.bindCourseDeletionCleanup>
type Pending = NonNullable<ReturnType<Cleanup['readPending']>>
type Scope = Parameters<privateStore.Assemble>[3]
type Store = Parameters<privateStore.Assemble>[0]
type TableName = Parameters<Store['table']>[0]
type Questions = NonNullable<
  Parameters<typeof prepareCourseDeletionQuestion<Agent>>[0]['userQuestions']
>

const cordis = createRequire(import.meta.resolve('@deepseek-ai/dsh-storage-domain')).resolve(
  '@deepseek-ai/cordis',
)
const courseId = '242390ba-6d87-474c-9c2a-a812cd547938'
const otherId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const absentId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const linkedId = 'linked-conversation'
const at = '2026-01-02T03:04:05.000Z'
const signal = new AbortController().signal
const code = (code: string) => ({ code })

function course(id: string) {
  return {
    v: 1,
    owner: id,
    data: {
      courseId: id,
      title: 'Geometry',
      shortDescription: null,
      description: null,
      iconFileId: null,
      origin: { kind: 'created' },
      state: 'draft',
      currentPlanVersion: null,
      currentCompositions: [],
      preferences: null,
      mainSessionId: null,
      lastPackageVersion: 0,
      rules: null,
      changeNumber: 0,
      createdAt: at,
      creationKey: 'fixture-course',
      deletion: null,
    },
  }
}

function emitReply(ctx: Context, { agent, rootCallId }: Caller) {
  ctx.emit('session/event', agent.session, {
    type: 'tool/result',
    time: 0,
    seq: 1 as Reply['seq'],
    surfaceOp: 'append',
    data: {
      turn: 1,
      step: 1,
      message: {
        role: 'tool',
        id: 'tool-reply' as Reply['data']['message']['id'],
        toolCallId: rootCallId,
        source: { kind: 'tool', callId: rootCallId },
        content: [],
      },
    },
  })
}

async function fixture(
  exercise: (fixture: Awaited<ReturnType<typeof mountFixture>>) => Promise<void>,
) {
  const mounted = await mountFixture()
  try {
    await exercise(mounted)
  } finally {
    await mounted.dispose()
  }
}

async function mountFixture() {
  const { Context: NativeContext } = (await import(pathToFileURL(cordis).href)) as {
    Context: new () => Context
  }
  const ctx = new NativeContext()
  const agent = {
    ctx,
    session: { id: 'fixture-caller', header: {} },
    model: {
      current: () => ({ provider: 'fixture-provider', model: 'fixture-model' }),
    },
  } as Agent
  const child = {
    ...agent,
    session: { ...agent.session, header: { ...agent.session.header, origin: 'subagent' } },
  } satisfies Agent
  const caller: Caller = {
    agent,
    callId: 'invocation' as Caller['callId'],
    rootCallId: 'program-call' as Caller['rootCallId'],
    signal,
  }
  let live: Agent | undefined = agent
  ctx.provide('agents', { get: () => live } satisfies Pick<Context['agents'], 'get'>)
  for (const service of ['tools', 'skills', 'systemPrompt']) ctx.provide(service, {})
  const queue = new CourseWriteQueue()
  const scope: Scope = { queue, directory: { path: 'unused', verify: () => {} } }
  const rows = new Map<TableName, Map<string, unknown>>()
  const records = (table: TableName) => {
    const existing = rows.get(table) ?? new Map<string, unknown>()
    rows.set(table, existing)
    return existing
  }
  records('courses').set(courseId, course(courseId))
  const refusals = new Set<TableName>()
  const table = (name: TableName): ReturnType<Store['table']> => {
    const current = records(name)
    if (refusals.has(name)) throw new Error('Unconfirmed fixture table access')
    return {
      get: current.get.bind(current),
      entries: current.entries.bind(current),
      keys: current.keys.bind(current),
      size: current.size,
      put: () => Promise.reject(new Error('Unexpected native write')),
      delete: () => Promise.reject(new Error('Unexpected native delete')),
      deleteMany: () => Promise.reject(new Error('Unexpected native delete')),
      update: () => Promise.reject(new Error('Unexpected native write')),
    }
  }
  const store = {
    name: 'dsh_learn',
    table: table as Store['table'],
    get global(): never {
      throw new Error('No profile-global fixture storage')
    },
    close: () => Promise.resolve(),
  } satisfies Store
  const pending = new Map<string, Pending>()
  const state = {
    ready: true,
    eligible: true,
    throwPending: false,
    outcome: undefined as Outcome | undefined,
    loseDecision: false,
    failCleanup: false,
    deferCleanup: false,
    confirm: false,
    publishReplyBeforeArchiveReturns: false,
  }
  const readPending: Cleanup['readPending'] = (id) => {
    if (state.throwPending) throw storageUnavailable('read-failed', 'Fixture read failed')
    return pending.get(id)
  }
  const cleanup = vi.fn<() => Promise<{ kind: 'finished' }>>(() =>
    state.failCleanup
      ? Promise.reject(new Error('Fixture cleanup failure'))
      : Promise.resolve({ kind: 'finished' }),
  )
  const recover = vi
    .fn<ReturnType<typeof finishing.finishCourseDeletion>['recover']>()
    .mockResolvedValue(undefined)
  const knowledge = vi.spyOn(cleanupStore, 'bindCourseDeletionCleanup').mockReturnValue({
    signal: queue.signal,
    within: queue.within.bind(queue),
    readPending,
    read: (id) =>
      state.confirm
        ? {
            kind: 'readable',
            title: 'Geometry',
            changeNumber: 0,
            links: [
              { sessionId: linkedId, linkedAt: at },
              { sessionId: 'unknown-chat', linkedAt: at },
            ],
            scope: {
              courseId: id,
              generation: 7,
              authorityChecksum: null,
              inventory: { rows: [], files: [] },
            },
          }
        : { kind: 'course-not-found', courseId: id },
    pendingCourseIds() {
      if (state.throwPending) throw new Error('Fixture unavailable pending list')
      return pending.keys()
    },
    prove: () => undefined,
  })
  const decisions = vi
    .spyOn(decisionStore, 'bindCourseDeletionDecision')
    .mockImplementation((_store, _files, _queue, _writer, noteUncertainty) => ({
      signal: queue.signal,
      within: queue.within.bind(queue),
      readPending,
      read: () => {
        throw new Error('Decision preview must use the cleanup reader')
      },
      pendingCourseIds: () => new Set(pending.keys()),
      writeDecision(intent) {
        if (state.loseDecision) {
          noteUncertainty?.(intent.preview.courseId)
          throw storageUnavailable('read-failed', 'Fixture unknown decision')
        }
        return Promise.resolve({
          kind: 'decided',
          confirmationId: intent.questionId,
          archiveSessionIds: [],
        })
      },
    }))
  const decide = deciding.decideCourseDeletion
  const decisionsOut = vi
    .spyOn(deciding, 'decideCourseDeletion')
    .mockImplementation((repo, describe) => {
      const actual = decide(repo, describe)
      return (id, invocation) =>
        state.outcome ? Promise.resolve(state.outcome) : actual(id, invocation)
    })
  let archive:
    Parameters<typeof finishing.finishCourseDeletion>[1]['archiveConversation'] | undefined
  const finish = vi
    .spyOn(finishing, 'finishCourseDeletion')
    .mockImplementation((_repo, effects) => {
      archive = effects.archiveConversation
      return {
        recover,
        live: () => {
          if (state.publishReplyBeforeArchiveReturns) emitReply(ctx, caller)
          if (state.deferCleanup)
            return Promise.resolve({
              kind: 'pending',
              lastFailure: 'scope-unverified',
              failedSessions: [],
            })
          return Promise.resolve({ kind: 'ready', failedSessions: [], cleanup })
        },
      }
    })
  let plan: ReturnType<privateStore.Assemble> | undefined
  const activate = vi
    .spyOn(privateStore, 'activatePrivateStore')
    .mockImplementation((scopeCtx, ready, assemble) => {
      plan = assemble(store, { kind: 'current' }, scopeCtx.logger('dsh-learn'), scope)
      scopeCtx.provide(STORE_OPEN, plan.service({ canChangeCourse: () => state.eligible }))
      ready.gateActive = () => state.ready
      ready.opened()
    })
  const tryOpen = vi.spyOn(startup, 'attemptProfileStore').mockResolvedValue(undefined)
  let operations: registration.CourseOperations | undefined
  const register = vi
    .spyOn(registration, 'registerCourseTools')
    .mockImplementation((_ctx, provided) => {
      operations = provided
      return Promise.resolve()
    })
  const mount = ctx.plugin({ apply })
  await mount
  assert(operations && plan && archive)
  const learn = ctx.get('dshLearn') as DshLearnService
  const reading = ctx.get(STORE_OPEN) as ReturnType<typeof createReading>
  return {
    ctx,
    operations,
    caller,
    child,
    state,
    pending,
    plan,
    recover,
    learn,
    reading,
    records,
    refusals,
    cleanup,
    setLive: (value: Agent | undefined) => {
      live = value
    },
    archive,
    async dispose() {
      await mount.dispose()
      await queue.dispose()
      for (const mock of [knowledge, decisions, decisionsOut, finish, activate, tryOpen, register])
        mock.mockRestore()
    },
  }
}

function pendingCourse(id: string, lastFailure: string | null = null): Pending {
  return {
    basis: 'readable',
    courseId: id,
    proof: undefined,
    confirmedAt: at,
    lastFailure,
    archiveSessionIds: [],
  }
}

// Failure changes host/index.ts: no operation without ready storage, exact current caller or allowed authority.
test('composed display and write adapters preserve readiness, typed failures and scoped files', () =>
  fixture(async (f) => {
    const { operations: ops, caller, state, ctx, child } = f
    const list = { view: 'list' } as const
    state.ready = false
    await expect(ops.list(list, caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    state.ready = true
    f.setLive(undefined)
    await expect(ops.list(list, caller)).rejects.toMatchObject(
      code('dsh-learn/confirmation-unavailable'),
    )
    await expect(ops.discard({ kind: 'course', courseId }, caller)).rejects.toMatchObject(
      code('dsh-learn/confirmation-unavailable'),
    )
    f.setLive(child)
    const delegated = { ...caller, agent: child }
    const link = {
      kind: 'link-conversation',
      role: 'additional',
      courseId,
      sessionId: linkedId,
    } as const
    await expect(ops.link(link, delegated)).rejects.toMatchObject(
      code('dsh-learn/confirmation-unavailable'),
    )
    await expect(ops.discard({ kind: 'course', courseId }, delegated)).rejects.toMatchObject(
      code('dsh-learn/confirmation-unavailable'),
    )
    f.setLive(caller.agent)
    await expect(ops.course({ view: 'course', courseId: absentId }, caller)).rejects.toMatchObject(
      code('dsh-learn/course-not-found'),
    )
    await expect(ops.course({ view: 'course', courseId }, caller)).resolves.toMatchObject({
      chatModelProvider: 'fixture-provider',
    })

    const nativeSettings = vi.fn(() => [
      { ns: 'elsewhere', value: {} },
      { ns: 'locale', value: { preference: 'ru' } },
    ])
    ctx.provide('settings', { describe: nativeSettings })
    await expect(ops.list({ ...list, sort: 'title' }, caller)).resolves.toMatchObject({ total: 1 })
    expect(nativeSettings).toHaveBeenCalledExactlyOnceWith({ redactSecrets: true })
    await expect(ops.link(link, caller)).rejects.toMatchObject(code('dsh-learn/entity-not-found'))

    const agentContext = ctx.isolate('fs').isolate('workingDirectory')
    const resolve = vi.fn((name: string) => Promise.resolve({ targetKey: name }))
    const contains = vi.fn(() => false)
    agentContext.provide('fs', { resolve, contains })
    agentContext.provide('workingDirectory', {
      host: () => undefined,
      ensure: () => Promise.resolve('fixture-workspace'),
    })
    const scopedAgent = { ...caller.agent, ctx: agentContext }
    f.setLive(scopedAgent)
    await expect(
      ops.update(
        { kind: 'update', courseId, iconPath: 'not-owned.png' },
        { ...caller, agent: scopedAgent },
      ),
    ).rejects.toMatchObject(code('dsh-learn/material-unavailable'))
    expect(contains).toHaveBeenCalledExactlyOnceWith(
      { targetKey: 'fixture-workspace' },
      { targetKey: 'not-owned.png' },
    )
    f.setLive(caller.agent)

    // A metadata-only registry projection, including the case where the Workspace service is still absent.
    ctx.provide('sessionQuery', {
      listSessions: () => Promise.resolve([{ header: { id: linkedId } }]),
    })
    await expect(ops.link(link, caller)).rejects.toMatchObject(code('dsh-learn/entity-not-found'))
    ctx.provide('workspaceRegistry', {
      archivedSessionIds: [],
      archiveSession: () => Promise.resolve(),
    })
    ctx.provide('sessionProjections', {
      getProjectionsFromCache: () => ({ values: { title: 'Synthetic linked chat' } }),
    })
    state.eligible = false
    await expect(ops.link(link, caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    state.eligible = true
    await expect(
      f.reading.replace({ courseId, stepId: otherId, openedAt: at }),
    ).rejects.toBeDefined()
    f.pending.set(courseId, {
      basis: 'damaged',
      courseId,
      confirmedAt: at,
      lastFailure: 'record-damaged',
      archiveSessionIds: [],
      confirmationId: otherId,
      callingSessionId: caller.agent.session.id,
      scope: {
        courseId,
        generation: 7,
        authorityChecksum: 'fixture',
        inventory: { rows: [], files: [] },
      },
    })
    await expect(ops.link(link, caller)).rejects.toMatchObject(code('dsh-learn/course-deleting'))
    await expect(f.learn.readAuthoredCourse(courseId)).resolves.toMatchObject({
      kind: 'unavailable',
    })
    await expect(f.learn.getProgram({ courseId })).rejects.toMatchObject({
      details: { lastFailure: 'При очистке курса произошёл сбой.' },
    })
    await expect(f.reading.replace({ courseId, stepId: otherId, openedAt: at })).resolves.toEqual({
      kind: 'cancelled',
    })
    const aborted = AbortSignal.abort()
    await expect(
      f.reading.replace({ courseId, stepId: otherId, openedAt: at }, undefined, aborted),
    ).resolves.toEqual({ kind: 'cancelled' })
    state.throwPending = true
    await expect(f.learn.getProgram({ courseId })).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(f.learn.listCourses({})).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(ops.list(list, caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    state.throwPending = false
    f.refusals.add('courses')
    await expect(f.learn.listCourses({})).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
  }))

// Failure changes host/index.ts: archive outcomes and native replies are separate from post-commit cleanup.
test('the composed discard wiring preserves refusals and consumes an early outer reply only for an acknowledged effect', () =>
  fixture(async (f) => {
    const { operations: ops, caller, state, ctx } = f
    const discard = { kind: 'course', courseId } as const
    state.outcome = { kind: 'course-changed' }
    await expect(ops.discard(discard, caller)).resolves.toMatchObject({ result: 'course-changed' })
    state.outcome = { kind: 'consequences-changed' }
    await expect(ops.discard(discard, caller)).resolves.toMatchObject({ result: 'course-changed' })
    state.outcome = { kind: 'already-applied' }
    await expect(ops.discard(discard, caller)).rejects.toMatchObject(code('TOOL_OUTCOME_UNKNOWN'))
    state.outcome = undefined
    expect(await f.archive(linkedId, signal)).toEqual({
      kind: 'failed',
      title: null,
      reason: 'conversation-unavailable',
    })
    const stream = f.learn.watchChanges({ after: null })[Symbol.asyncIterator]()
    try {
      expect(await stream.next()).toMatchObject({ value: { cursor: { sequence: 0 } } })
    } finally {
      await stream.return?.()
    }
    state.confirm = true
    state.publishReplyBeforeArchiveReturns = true
    state.failCleanup = true
    ctx.provide('userQuestions', {
      ask: ({ questions }) => {
        const first = questions[0]
        assert(first)
        return Promise.resolve({ answers: [{ id: first.id, selected: ['Удалить курс'] }] })
      },
    } satisfies Questions)
    ctx.emit('session/event', caller.agent.session, {
      type: 'turn/start',
      seq: 0 as Event['seq'],
      time: 0,
      data: { turn: 1 },
    })
    await expect(ops.discard(discard, caller)).resolves.toMatchObject({ result: 'applied' })
    expect(f.cleanup).toHaveBeenCalledTimes(1)
    emitReply(ctx, caller)
    expect(f.cleanup).toHaveBeenCalledTimes(1)
    state.deferCleanup = true
    await expect(ops.discard({ ...discard, courseId: otherId }, caller)).resolves.toMatchObject({
      result: 'applied',
    })
    expect(f.cleanup).toHaveBeenCalledTimes(1)
    state.loseDecision = true
    const unknown = { ...discard, courseId: absentId }
    await expect(ops.discard(unknown, caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(ops.discard(unknown, caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(
      ops.update({ kind: 'update', courseId: absentId, title: 'Do not replay' }, caller),
    ).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
  }))

// Failure changes host/index.ts or the Reading step-6 binding, not any storage or runtime primitive.
test('pending courses are hidden from link restoration and both unrelated startup recovery effects', () =>
  fixture(async (f) => {
    const { records, operations: ops, pending, plan } = f
    const link = (id: string, sessionId: string) => {
      records('conversation_links').set(conversationLinkKey(id, sessionId), {
        v: 1,
        owner: id,
        data: { courseId: id, sessionId, linkedAt: at },
      })
    }
    link(courseId, 'other-chat')
    link(absentId, linkedId)
    records('conversation_links').set(conversationLinkKey(otherId, linkedId), { bad: 'fixture' })
    expect(await ops.hasCourseLink(linkedId as Agent['session']['id'], signal)).toBe(false)
    link(courseId, linkedId)
    expect(await ops.hasCourseLink(linkedId as Agent['session']['id'], signal)).toBe(true)
    pending.set(courseId, pendingCourse(courseId))
    expect(await ops.hasCourseLink(linkedId as Agent['session']['id'], signal)).toBe(false)
    records('courses').set(otherId, course(otherId))
    const { steps } = plan
    assert(steps[1] && steps[2] && steps[6])
    await steps[1](signal)
    expect(f.recover).toHaveBeenCalledExactlyOnceWith(signal)
    expect([...steps[2].courses()]).not.toContain(courseId)
    expect([...steps[2].courses()]).toContain(otherId)
    const remove = vi.fn(() => true)
    using capture = vi
      .spyOn(leftovers, 'captureCourseLeftoverFiles')
      .mockImplementation(function* () {
        yield {
          file: { courseId, fileId: otherId },
          provenance: () => 'temporary',
          authorize: () => undefined,
          remove,
        }
      })
    const step6 = await steps[6]({ canChangeCourse: () => true }, signal)
    await step6(signal)
    expect(capture).toHaveBeenCalledOnce()
    expect(remove).not.toHaveBeenCalled()
  }))
