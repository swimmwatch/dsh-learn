import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

import { expect, test, vi } from 'vitest'

import type { SavedCoursePreferences } from '../../../packages/learn/src/host/authoring/index.ts'
import * as deciding from '../../../packages/learn/src/host/authoring/service/decide-course-deletion.ts'
import * as finishing from '../../../packages/learn/src/host/authoring/service/finish-course-deletion.ts'
import * as cleanupStore from '../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts'
import { emptyLearnerProfile } from '../../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import * as decisionStore from '../../../packages/learn/src/host/authoring/storage/course-deletion-decision.ts'
import * as openings from '../../../packages/learn/src/host/authoring/tools/course-opening-message.ts'
import type { prepareCourseDeletionQuestion } from '../../../packages/learn/src/host/authoring/tools/course-question.ts'
import { apply } from '../../../packages/learn/src/host/index.ts'
import { LibraryChanges } from '../../../packages/learn/src/host/library/events/index.ts'
import * as agentList from '../../../packages/learn/src/host/library/service/list-agent-courses.ts'
import { courseRequests } from '../../../packages/learn/src/host/library/tools/course-requests.ts'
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
import {
  STORE_READINESS,
  type StoreReadiness,
} from '../../../packages/learn/src/host/storage/store-readiness.ts'
import { publication } from '../../fixtures/storage/course-crash-profile.ts'

type Context = Parameters<typeof apply>[0]
type Caller = registration.CourseToolCaller
type Agent = Caller['agent']
type Event = NonNullable<ReturnType<Agent['session']['eventAt']>>
type Reply = Extract<Event, { type: 'tool/result' }>
type Call = Extract<Event, { type: 'tool/call' }>
type ModelReply = Extract<Event, { type: 'assistant/message' }>
type UserMessage = Extract<Event, { type: 'user/message' }>
type RootExecution = Omit<Caller, 'parent' | 'toolStep'> & {
  name: string
  arguments: unknown
  toolStep: NonNullable<Caller['toolStep']>
}
type Outcome = Awaited<ReturnType<ReturnType<typeof deciding.decideCourseDeletion>>>
type Cleanup = ReturnType<typeof cleanupStore.bindCourseDeletionCleanup>
type Pending = NonNullable<ReturnType<Cleanup['readPending']>>
type Scope = privateStore.StoreAssembly['scope']
type Store = privateStore.StoreAssembly['store']
type TableName = Parameters<Store['table']>[0]
type Questions = NonNullable<
  Parameters<typeof prepareCourseDeletionQuestion<Agent>>[0]['userQuestions']
>

const cordis = createRequire(import.meta.resolve('@deepseek-ai/dsh-storage-domain')).resolve(
  '@deepseek-ai/cordis',
)
const learnRequire = createRequire(new URL('../../../packages/learn/package.json', import.meta.url))
const courseId = '242390ba-6d87-474c-9c2a-a812cd547938'
const otherId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const absentId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const linkedId = 'linked-conversation'
const at = '2026-01-02T03:04:05.000Z'
const signal = new AbortController().signal
const code = (code: string) => ({ code })

/**
 * Start with readable draft authority and no published or deleting state so the fixture can vary
 * pending decisions without making the seeded course itself unreadable.
 * @param id - Address used by both the owning envelope and the course data.
 * @returns The unmodified draft against which wiring effects can be distinguished.
 */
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

// eslint-disable-next-line jsdoc-length/require-jsdoc -- One literal reply envelope with caller and source event identities supplied by the test.
function replyFor(
  rootCallId: Caller['rootCallId'],
  source: Event['seq'],
  turn: number,
  seq: number,
): Reply {
  return {
    type: 'tool/result',
    time: 0,
    seq: seq as Reply['seq'],
    surfaceOp: 'append',
    sourceEventSeqs: [source],
    data: {
      turn,
      step: 1,
      message: {
        role: 'tool',
        id: 'tool-reply' as Reply['data']['message']['id'],
        toolCallId: rootCallId,
        source: { kind: 'tool', callId: rootCallId },
        content: [],
      },
    },
  }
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

/**
 * Mount the real Host composition while controlling native events and storage separately.
 * A tool reply, a deciding write and cleanup can therefore fail or settle independently.
 * @returns The mounted operations and independently controllable reply and store evidence.
 */
async function mountFixture() {
  const { Context: NativeContext } = (await import(pathToFileURL(cordis).href)) as {
    Context: new () => Context
  }
  const { ToolStep } = (await import(
    pathToFileURL(learnRequire.resolve('@deepseek-ai/dsh-tools/pipeline')).href
  )) as {
    ToolStep: {
      capture(tools: Pick<Context['tools'], 'getAll'>, agent: Agent): RootExecution['toolStep']
    }
  }
  const ctx = new NativeContext()
  let publication: Event | undefined
  let nextSeq = 0
  const agent = {
    ctx,
    session: {
      id: 'fixture-caller',
      header: {},
      get currentBatchPublication() {
        return publication
      },
      get seq() {
        return nextSeq
      },
    },
    model: {
      current: () => ({ provider: 'fixture-provider', model: 'fixture-model' }),
    },
  } as Agent
  const modelStep = () => ToolStep.capture({ getAll: () => [] }, agent)
  const child = {
    ...agent,
    session: { ...agent.session, header: { ...agent.session.header, origin: 'subagent' } },
  } satisfies Agent
  const caller: Caller = {
    agent,
    callId: 'invocation' as Caller['callId'],
    rootCallId: 'program-call' as Caller['rootCallId'],
    token: Symbol() as Caller['token'],
    parent: { token: Symbol() as Caller['token'], host: undefined },
    toolStep: undefined,
    signal,
  }
  let operations: registration.CourseOperations | undefined
  const publish = (event: Event) => {
    nextSeq = event.seq + 1
    publication = event
    try {
      ctx.emit('session/event', agent.session, event)
    } finally {
      publication = undefined
    }
  }
  type Scenario =
    | 'delayed-approval'
    | 'different-tool'
    | 'invalid-arguments'
    | 'missing-model-step'
    | 'ambiguous-model-call'
    | 'substituted-model-reply'
  /**
   * Bind the model step before publishing its synthetic call. Vary missing, duplicate and
   * replaced evidence independently of the tool invocation that follows.
   * @param turn - Turn identity carried by the synthetic events.
   * @param root - Root call whose model step and tool identity must correlate.
   * @param raw - Wire argument text, which can deliberately be malformed.
   * @param scenario - Which model or publication evidence to vary.
   * @returns The published model reply used by later correlation assertions.
   */
  function prepareModel(turn: number, root: RootExecution, raw: string, scenario?: Scenario) {
    assert(operations?.prepareReplyStep)
    if (scenario !== 'missing-model-step') {
      operations.prepareReplyStep(agent.session, root.toolStep)
      operations.prepareReplyStep(agent.session, root.toolStep)
    }
    publish({ type: 'step/start', seq: nextSeq as Event['seq'], time: 0, data: { turn, step: 1 } })
    const block = { type: 'tool-call' as const, id: root.callId, name: root.name, arguments: raw }
    const modelMessage: ModelReply = {
      type: 'assistant/message',
      seq: nextSeq as Event['seq'],
      time: 0,
      surfaceOp:
        scenario === 'substituted-model-reply'
          ? {
              op: 'replace',
              startSeq: (nextSeq - 1) as Event['seq'],
              endSeq: (nextSeq - 1) as Event['seq'],
            }
          : 'append',
      data: {
        turn,
        step: 1,
        stream: [],
        message: {
          role: 'assistant',
          id: 'fixture-step' as ModelReply['data']['message']['id'],
          source: { kind: 'model', provider: 'fixture', model: 'fixture' },
          content: [
            { type: 'text', text: 'Substitute model response' },
            block,
            ...(scenario === 'ambiguous-model-call' ? [block] : []),
          ],
        },
      },
    }
    publish(modelMessage)
    return modelMessage
  }
  /**
   * Give a programmatic child its own execution identity while retaining the same root call.
   * Settlement emits the child result before the root so tests can detect premature cleanup.
   * @param ptc - Choose programmatic child execution rather than a direct tool call.
   * @param turn - Turn whose model, tool and reply events should correlate.
   * @param scenario - Which caller, approval or model evidence to vary.
   * @returns Synthetic invocation and reply evidence with explicit settlement control.
   */
  const start = async (ptc = true, turn = 1, scenario?: Scenario) => {
    const toolStep = modelStep()
    const root: RootExecution = {
      agent,
      toolStep,
      signal,
      name: ptc ? 'run_code' : 'learn_discard',
      arguments: {},
      callId: caller.rootCallId,
      rootCallId: caller.rootCallId,
      token: Symbol() as Caller['token'],
    }
    const raw = scenario === 'invalid-arguments' ? '{' : '{}'
    const modelMessage = prepareModel(turn, root, raw, scenario)
    const call: Call = {
      type: 'tool/call',
      seq: nextSeq as Event['seq'],
      time: 0,
      data: {
        turn,
        step: 1,
        callId: root.callId,
        name: scenario === 'different-tool' ? 'another_tool' : root.name,
        arguments: raw,
      },
    }
    publish(call)
    if (scenario === 'delayed-approval') {
      // Prior middleware owns approval and need never call the rest of the pre-execute waterfall.
      await Promise.resolve()
      publish({
        type: 'user/message',
        seq: nextSeq as Event['seq'],
        time: 0,
        surfaceOp: 'append',
        data: {
          role: 'user',
          id: 'fixture-context' as UserMessage['data']['id'],
          source: { kind: 'user' },
          content: [{ type: 'text', text: 'Substitute earlier middleware append' }],
        },
      })
    } else await ctx.waterfall('tools/pre-execute', root, () => Promise.resolve({ kind: 'allow' }))
    const execution: Caller = ptc
      ? { ...caller, toolStep, parent: { token: root.token, host: undefined } }
      : {
          agent,
          signal,
          callId: root.callId,
          rootCallId: root.callId,
          token: root.token,
          parent: undefined,
          toolStep,
        }
    return {
      execution,
      call,
      modelMessage,
      reply: replyFor(root.callId, call.seq, turn, nextSeq),
      settle: (override?: Partial<RootExecution>) => {
        const result = { isError: false as const, value: null, content: [] }
        if (ptc) {
          const parent = { token: root.token, host: undefined }
          ctx.emit(
            'tools/result',
            {
              ...root,
              name: 'learn_discard',
              callId: execution.callId,
              token: execution.token,
              parent,
            },
            result,
          )
        }
        ctx.emit('tools/result', { ...root, ...override }, result)
      },
    }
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
  const unexpectedWrite = () => Promise.reject(new Error('Unexpected native write'))
  const writeLastPlace = vi.fn<(key: string, value: unknown) => Promise<void>>(unexpectedWrite)
  const writePractice = vi.fn<(key: string, value: unknown) => Promise<void>>(unexpectedWrite)
  const writeDraft =
    vi.fn<(table: TableName, key: string, value: unknown) => Promise<void>>(unexpectedWrite)
  const puts: Partial<Record<TableName, typeof writePractice>> = {
    last_places: writeLastPlace,
    practice_choice: writePractice,
  }
  const table = (name: TableName): ReturnType<Store['table']> => {
    const current = records(name)
    if (refusals.has(name)) throw new Error('Unconfirmed fixture table access')
    return {
      get: current.get.bind(current),
      entries: current.entries.bind(current),
      keys: current.keys.bind(current),
      size: current.size,
      put: puts[name] ?? ((key, value) => writeDraft(name, key, value)),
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
  const cleanupUnknown = new Set<string>()
  const state = {
    ready: true,
    eligible: true,
    throwPending: false,
    outcome: undefined as Outcome | undefined,
    loseDecision: false,
    failCleanup: false,
    deferCleanup: false,
    confirm: false,
    duringFinish: undefined as (() => void) | undefined,
  }
  const readPending: Cleanup['readPending'] = (id) => {
    if (state.throwPending || (cleanupUnknown.has(id) && !pending.has(id)))
      throw storageUnavailable('read-failed', 'Fixture read failed')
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
    indexScope: () => undefined,
    changeIndexRetirement: () => Promise.resolve(false),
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
    possibleDamagedDecisionIds: () => [],
    uncertainCourseIds: () => cleanupUnknown.keys(),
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
          state.duringFinish?.()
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
  let withdrawStore: (() => void) | undefined
  const activate = vi
    .spyOn(privateStore, 'activatePrivateStore')
    .mockImplementation((scopeCtx, ready, assemble) => {
      plan = assemble(store, { kind: 'current' }, scopeCtx.logger('dsh-learn'), scope)
      withdrawStore = scopeCtx.provide(
        STORE_OPEN,
        plan.service({ canChangeCourse: () => state.eligible }),
      )
      ready.gateActive = () => state.ready
      ready.opened()
    })
  const tryOpen = vi.spyOn(startup, 'attemptProfileStore').mockResolvedValue(undefined)
  const register = vi
    .spyOn(registration, 'registerCourseTools')
    .mockImplementation((_ctx, provided) => {
      operations = provided
      return Promise.resolve()
    })
  const mount = ctx.plugin({ apply })
  await mount
  assert(operations && plan && archive && withdrawStore)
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
    writeLastPlace,
    writePractice,
    writeDraft,
    records,
    refusals,
    cleanup,
    cleanupUnknown,
    queue,
    publish,
    start,
    modelStep,
    setLive: (value: Agent | undefined) => {
      live = value
    },
    archive,
    withdrawStore,
    async dispose() {
      await mount.dispose()
      await queue.dispose()
      for (const mock of [knowledge, decisions, decisionsOut, finish, activate, tryOpen, register])
        mock.mockRestore()
    },
  }
}

test('ordinary native Bash does not ask for storage when the Learn opening is absent', async () => {
  await fixture(async ({ ctx, caller, modelStep, withdrawStore }) => {
    withdrawStore()
    expect(ctx.get(STORE_OPEN)).toBeUndefined()
    const readiness = ctx.get(STORE_READINESS) as StoreReadiness | undefined
    assert(readiness)
    using wait = vi.spyOn(readiness, 'wait')
    const { agent, signal, token, callId } = caller
    const execution = {
      name: 'bash',
      agent,
      signal,
      token,
      callId,
      rootCallId: callId,
      toolStep: modelStep(),
      arguments: { command: "printf 'ordinary fixture'" },
      definition: {
        name: 'bash',
        description: 'Controlled ordinary result',
        parameters: {},
        output: { schema: { type: 'string' as const }, render: () => [] },
        execute: () => Promise.resolve('ordinary fixture'),
      },
    }
    const delegated = vi.fn(() =>
      Promise.resolve({ isError: false as const, value: 'ordinary fixture', content: [] }),
    )
    const result = await ctx.waterfall('tools/execute', execution, delegated)
    expect(result).toMatchObject({ isError: false, value: 'ordinary fixture' })
    expect(delegated).toHaveBeenCalledOnce()
    expect(wait).not.toHaveBeenCalled()
  })
})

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

// Failure changes the opening guard or its use in Host draft readback, not native durability.
test('a lost practice acknowledgement blocks read and replay but leaves acknowledged draft facts available', async ({
  onTestFinished,
}) => {
  const registerOpening = openings.registerCourseOpeningMessages
  const opening = vi
    .spyOn(openings, 'registerCourseOpeningMessages')
    .mockImplementationOnce((ctx) => ({
      ...registerOpening(ctx),
      read: () => Promise.resolve('fixture-opened-draft'),
    }))
  onTestFinished(() => {
    opening.mockRestore()
  })
  await fixture(async ({ ctx, operations, caller, records, writePractice, writeDraft, learn }) => {
    ctx.provide('sessionQuery', {
      listSessions: () => Promise.resolve([{ header: { id: caller.agent.session.id } }]),
    })
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    records('learner_context').set('profile', {
      v: 1,
      owner: '',
      data: {
        updatedAt: at,
        facts: [{ key: 'explanation-language', language: 'ja', updatedAt: at }],
      },
    })
    const reading = { view: 'course', courseId } as const
    await expect(operations.course(reading, caller)).resolves.toMatchObject({
      texts: { title: 'Geometry' },
      missingForPlan: ['goal', 'materials', 'diagnostic'],
    })
    const nativeFailure = Object.assign(new Error('synthetic write acknowledgement loss'), {
      code: 'unknown-state',
    })
    writePractice.mockImplementationOnce((key, value) => {
      records('practice_choice').set(key, value)
      return Promise.reject(nativeFailure)
    })
    const request = { kind: 'practice', choice: 'enabled' } as const
    await expect(operations.learnerWrite(request, caller)).rejects.toMatchObject(
      code('TOOL_OUTCOME_UNKNOWN'),
    )
    await expect(operations.profileRead({ view: 'practice' }, caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(operations.profileRead({ view: 'learner' }, caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(
      operations.learnerWrite(
        { kind: 'facts', actions: [{ action: 'erase', key: 'age' }] },
        caller,
      ),
    ).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
    await expect(operations.learnerWrite(request, caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    expect(writePractice).toHaveBeenCalledOnce()
    await expect(operations.course(reading, caller)).resolves.toMatchObject({
      texts: { title: 'Geometry' },
      missingForPlan: ['goal', 'materials', 'diagnostic'],
    })
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    await expect(
      operations.create({ kind: 'create', title: 'Topology' }, caller),
    ).resolves.toMatchObject({
      acknowledgement: { needsOwnConversation: false },
      view: {
        state: 'draft',
        texts: { title: 'Topology' },
        conversations: [{ sessionId: 'fixture-caller', role: 'main' }],
        missingForPlan: ['goal', 'materials', 'diagnostic'],
      },
    })
    expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
      'learner_profiles',
      'conversation_links',
      'courses',
    ])
    const list = await operations.list({ view: 'list' }, caller)
    expect(list).toMatchObject({ total: 2, unreadableProfileRecords: [] })
    expect(JSON.stringify(list)).not.toContain('explanation-language')
    records('learner_context').set('profile', { v: 2, owner: '', data: 'Synthetic future value' })
    await expect(operations.list({ view: 'list' }, caller)).resolves.toMatchObject({
      total: 2,
      unreadableProfileRecords: [
        { table: 'learner_context', key: 'profile', problem: 'newer-version' },
      ],
    })
    const stream = learn.watchChanges({ after: null })[Symbol.asyncIterator]()
    try {
      expect(await stream.next()).toMatchObject({
        value: { topic: 'opened', cursor: { sequence: 0 } },
      })
    } finally {
      await stream.return?.()
    }
  })
})

// A provisional singleton is irrelevant to listing, but never available through profile reads.
test.each(['confirmed', 'unknown'] as const)(
  'lists unrelated courses while the learner context put is visibly pending (later ACK: %s)',
  (ack) =>
    fixture(async ({ ctx, operations, caller, records, writeDraft }) => {
      ctx.provide('sessionQuery', {
        listSessions: () => Promise.resolve([{ header: { id: caller.agent.session.id } }]),
      })
      ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
      const entered = Promise.withResolvers<undefined>()
      const confirm = Promise.withResolvers<undefined>()
      writeDraft.mockImplementationOnce((table, key, value) => {
        records(table).set(key, value)
        entered.resolve(undefined)
        return confirm.promise
      })
      const controller = new AbortController()
      const write = operations.learnerWrite(
        {
          kind: 'facts',
          actions: [
            { action: 'set', value: { key: 'occupation', text: 'Synthetic private occupation' } },
          ],
        },
        { ...caller, signal: controller.signal },
      )
      const settled = Promise.resolve(write).catch((error: unknown) => error)
      await entered.promise
      try {
        const page = await operations.list({ view: 'list' }, caller)
        expect(page).toMatchObject({
          total: 1,
          items: [{ title: 'Geometry' }],
          unreadableProfileRecords: [],
        })
        expect(JSON.stringify(page)).not.toContain('Synthetic private occupation')
        await expect(operations.profileRead({ view: 'learner' }, caller)).rejects.toMatchObject(
          code('dsh-learn/storage-unavailable'),
        )
      } finally {
        controller.abort()
        if (ack === 'unknown')
          confirm.reject(
            Object.assign(new Error('Fixture lost acknowledgement'), { code: 'unknown-state' }),
          )
        else confirm.resolve(undefined)
        await settled
      }
      if (ack === 'unknown') {
        expect(await settled).toMatchObject(code('TOOL_OUTCOME_UNKNOWN'))
        await expect(operations.profileRead({ view: 'learner' }, caller)).rejects.toMatchObject(
          code('dsh-learn/storage-unavailable'),
        )
        await expect(operations.list({ view: 'list' }, caller)).resolves.toMatchObject({
          total: 1,
          items: [{ title: 'Geometry' }],
          unreadableProfileRecords: [],
        })
      } else {
        const confirmed = await settled
        expect(confirmed).toMatchObject({
          context: [{ key: 'occupation', text: 'Synthetic private occupation' }],
        })
        await expect(operations.profileRead({ view: 'learner' }, caller)).resolves.toEqual(
          confirmed,
        )
      }
    }),
)

// Failure changes the facts admission guard, not native queue cancellation.
test.each(['withdrawn', 'replaced'] as const)(
  'refuses a %s caller when its queued facts write is admitted',
  (change) =>
    fixture(async ({ ctx, operations, caller, queue, records, writeDraft, setLive }) => {
      ctx.provide('sessionQuery', {
        listSessions: () => Promise.resolve([{ header: { id: caller.agent.session.id } }]),
      })
      ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
      writeDraft.mockImplementation((table, key, value) => {
        records(table).set(key, value)
        return Promise.resolve()
      })
      const held = Promise.withResolvers<undefined>()
      const predecessor = queue.withinProfile(() => held.promise, caller.signal)
      const waiting = Promise.withResolvers<undefined>()
      const within = queue.within.bind(queue)
      using admission = vi.spyOn(queue, 'within').mockImplementation((...args) => {
        const queued = within(...args)
        waiting.resolve(undefined)
        return queued
      })
      const write = operations.learnerWrite(
        { kind: 'facts', actions: [{ action: 'set', value: { key: 'age', text: '27' } }] },
        caller,
      )
      await waiting.promise
      expect(admission).toHaveBeenCalledOnce()
      setLive(change === 'withdrawn' ? undefined : { ...caller.agent })
      expect(caller.signal.aborted).toBe(false)
      held.resolve(undefined)
      await predecessor
      await expect(write).rejects.toMatchObject({
        code: 'dsh-learn/confirmation-unavailable',
        details: { reason: 'no-live-agent' },
      })
      expect(writeDraft).not.toHaveBeenCalled()
    }),
)

type CourseRecords = Awaited<ReturnType<typeof mountFixture>>['records']

type MountedCourseFixture = Awaited<ReturnType<typeof mountFixture>>

function learnerTools({ ctx, operations, caller }: MountedCourseFixture, other?: Agent) {
  const agents = other ? [caller.agent, other] : [caller.agent]
  ctx.provide('sessionQuery', {
    listSessions: () => Promise.resolve(agents.map(({ session: { id } }) => ({ header: { id } }))),
  })
  ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
  const write = (patch: object, author = caller) =>
    courseRequests.learnerWrite.execute({ request: { kind: 'facts', ...patch } }, (request) =>
      operations.learnerWrite(request, author),
    )
  const read = (id?: string) => operations.profileRead({ view: 'learner', courseId: id }, caller)
  return { write, read }
}

// Failure changes the facts decoder or shared save workflow, not native session concurrency.
test('reports the value displaced by the second chat after both read the same old shared fact', () =>
  fixture(async (mounted) => {
    const { operations, caller, records, setLive, writeDraft } = mounted
    const agent = {
      ...caller.agent,
      session: { ...caller.agent.session, id: linkedId as Agent['session']['id'] },
    }
    const other = { ...caller, agent }
    const { read, write } = learnerTools(mounted, agent)
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    const age = (value: string) => [{ key: 'age', action: 'set', values: [value] }]
    await write({ facts: age('20') })
    await expect(read()).resolves.toMatchObject({ context: [{ key: 'age', text: '20' }] })
    setLive(agent)
    await expect(operations.profileRead({ view: 'learner' }, other)).resolves.toMatchObject({
      context: [{ key: 'age', text: '20' }],
    })

    const baseline = [{ scope: 'shared', field: 'age', value: '20' }]
    setLive(caller.agent)
    const first = await write({ facts: age('21'), baseline })
    expect(first).toMatchObject({ context: [{ key: 'age', text: '21' }] })
    expect(first).not.toHaveProperty('conflicts')
    setLive(agent)
    const second = await write({ facts: age('22'), baseline }, other)
    expect(second).toMatchObject({
      context: [{ key: 'age', text: '22' }],
      conflicts: [{ scope: 'shared', field: 'age', value: '21' }],
    })
  }))

// Failure changes the addressed workflow, which must compare stored, not inherited, values.
test.each(['draft', 'active'] as const)(
  'compares edited answers and %s preferences independently',
  (state) =>
    fixture(async (mounted) => {
      const { records, writeDraft } = mounted
      const id = state === 'draft' ? courseId : otherId
      const { read, write } = learnerTools(mounted)
      if (state === 'active')
        seedSavedCourse(records, id, 'Geometry practice', 'ja', { readingLanguages: ['de'] })
      const empty = emptyLearnerProfile(id)
      records('learner_profiles').set(id, {
        v: 1,
        owner: id,
        data: {
          ...empty,
          goal: 'Initial goal',
          scope: 'Triangles',
          updatedAt: at,
          ownPreferences: {
            ...empty.ownPreferences,
            readingLanguages: state === 'draft' ? ['de'] : null,
          },
        },
      })
      writeDraft.mockImplementation((table, key, value) => {
        records(table).set(key, value)
        return Promise.resolve()
      })
      await expect(read(id)).resolves.toMatchObject({
        profile: { goal: 'Initial goal', scope: 'Triangles', updatedAt: at },
        preferences: { readingLanguages: ['de'] },
      })

      const baseline = [
        { scope: 'profile', field: 'goal', value: 'Initial goal' },
        { scope: 'profile', field: 'readingLanguages', value: ['de'] },
      ]
      const first = await write({
        courseId: id,
        profile: { goal: 'Interim goal', readingLanguages: ['it'] },
        baseline,
      })
      expect(first).not.toHaveProperty('conflicts')
      assert('profile' in first && first.profile)
      expect(first.profile.updatedAt).not.toBe(at)
      const second = await write({
        courseId: id,
        profile: { goal: 'Final goal', readingLanguages: ['fr'] },
        baseline,
      })
      expect(second).toMatchObject({
        profile: { goal: 'Final goal', scope: 'Triangles' },
        preferences: { readingLanguages: ['fr'] },
        conflicts: [
          { scope: 'profile', field: 'goal', value: 'Interim goal' },
          { scope: 'profile', field: 'readingLanguages', value: ['it'] },
        ],
      })
      const independent = await write({
        courseId: id,
        profile: { scope: 'Similar triangles' },
        baseline: [{ scope: 'profile', field: 'scope', value: 'Triangles' }],
      })
      expect(independent).toMatchObject({
        profile: { goal: 'Final goal', scope: 'Similar triangles' },
      })
      expect(independent).not.toHaveProperty('conflicts')
      const before = writeDraft.mock.calls.length
      const unchanged = await write({
        courseId: id,
        profile: { readingLanguages: ['FR'] },
        baseline: [{ scope: 'profile', field: 'readingLanguages', value: ['de'] }],
      })
      expect(unchanged).toEqual(independent)
      expect(writeDraft).toHaveBeenCalledTimes(before)
    }),
)

// Failure changes mixed readback: an addressed course may identify but never return an excluded value.
test('withholds the value of an erased excluded shared fact while reporting a competing course clear', () =>
  fixture(async (mounted) => {
    const { records, writeDraft } = mounted
    const { read, write } = learnerTools(mounted)
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    const occupation = (text: string) => [{ key: 'occupation', action: 'set', values: [text] }]
    await write({ facts: occupation('Prior occupation') })
    await write({
      courseId,
      facts: [{ key: 'occupation', action: 'exclude' }],
      profile: { motivation: 'Prior motivation' },
    })
    await write({ facts: occupation('Withheld occupation') })
    await write({ courseId, profile: { motivation: 'Competing motivation' } })

    const mixed = await write({
      courseId,
      facts: [{ key: 'occupation', action: 'erase' }],
      clearProfile: ['motivation'],
      baseline: [
        { scope: 'shared', field: 'occupation', value: 'Prior occupation' },
        { scope: 'profile', field: 'motivation', value: 'Prior motivation' },
      ],
    })
    expect(mixed).toMatchObject({
      context: [],
      profile: { motivation: null, excludedFacts: ['occupation'] },
      conflicts: [
        { scope: 'shared', field: 'occupation', withheld: true },
        { scope: 'profile', field: 'motivation', value: 'Competing motivation' },
      ],
    })
    expect(JSON.stringify(mixed)).not.toContain('Withheld occupation')
    expect(JSON.stringify(mixed)).not.toContain('Prior motivation')
    await expect(read()).resolves.toMatchObject({ context: [] })
  }))

// Failure changes format-pair conflict comparison, not draft inheritance or active publication.
test.each([
  ['draft', 'inherit'],
  ['draft', 'explicit-empty'],
  ['active', 'inherit'],
] as const)(
  'reports a displaced %s format-pair decision after both chats read %s',
  (state, starting) =>
    fixture(async (mounted) => {
      const { operations, caller, setLive, records, writeDraft } = mounted
      const agent = {
        ...caller.agent,
        session: { ...caller.agent.session, id: linkedId as Agent['session']['id'] },
      }
      const other = { ...caller, agent }
      const { read, write } = learnerTools(mounted, agent)
      const id = state === 'draft' ? courseId : otherId
      const empty = { impossible: [], inconvenient: [] }
      const original = starting === 'inherit' ? null : empty
      const inherited = { impossible: ['video'], inconvenient: [] }
      if (state === 'active')
        seedSavedCourse(records, id, 'Geometry practice', 'ja', { formatLimits: original })
      else {
        const profile = emptyLearnerProfile(id)
        records('learner_profiles').set(id, {
          v: 1,
          owner: id,
          data: {
            ...profile,
            updatedAt: at,
            ownPreferences: { ...profile.ownPreferences, formatLimits: original },
          },
        })
      }
      writeDraft.mockImplementation((table, key, value) => {
        records(table).set(key, value)
        return Promise.resolve()
      })
      if (state === 'draft')
        await write({ facts: [{ key: 'format-limits', action: 'set', impossible: ['video'] }] })
      const atFormatPair = (pair: { impossible: string[]; inconvenient: string[] } | null) =>
        state === 'draft'
          ? {
              ownPreferences: { formatLimits: pair },
              preferences: { formatLimits: pair ?? inherited },
            }
          : { preferences: { formatLimits: pair } }
      await expect(read(id)).resolves.toMatchObject(atFormatPair(original))
      setLive(agent)
      await expect(
        operations.profileRead({ view: 'learner', courseId: id }, other),
      ).resolves.toMatchObject(atFormatPair(original))

      const fields = ['impossibleFormats', 'inconvenientFormats']
      const baseline = fields.map((field) => ({
        scope: 'profile',
        field,
        value: original === null ? null : [],
      }))
      setLive(caller.agent)
      const firstEdit =
        starting === 'inherit'
          ? { profile: { impossibleFormats: [], inconvenientFormats: [] } }
          : { clearProfile: fields }
      const intermediate = starting === 'inherit' ? empty : null
      const first = await write({ courseId: id, baseline, ...firstEdit })
      expect(first).toMatchObject(atFormatPair(intermediate))
      expect(first).not.toHaveProperty('conflicts')

      setLive(agent)
      const replacement = {
        courseId: id,
        baseline,
        profile: { impossibleFormats: ['audio'], inconvenientFormats: ['drawing'] },
      }
      const second = await write(replacement, other)
      expect(second).toMatchObject({
        ...atFormatPair({ impossible: ['audio'], inconvenient: ['drawing'] }),
        conflicts: fields.map((field) => ({
          scope: 'profile',
          field,
          value: intermediate === null ? null : [],
        })),
      })
      const puts = writeDraft.mock.calls.length
      const unchanged = await write(replacement, other)
      expect(unchanged).not.toHaveProperty('conflicts')
      expect(writeDraft).toHaveBeenCalledTimes(puts)
      if (state === 'active') {
        const observed = [{ scope: 'profile', field: 'inconvenientFormats', value: ['drawing'] }]
        const cleared = await write(
          { courseId: id, baseline: observed, clearProfile: ['inconvenientFormats'] },
          other,
        )
        expect(cleared).toMatchObject(atFormatPair({ impossible: ['audio'], inconvenient: [] }))
        const activeReplacement = await write(
          {
            courseId: id,
            baseline: observed,
            profile: { inconvenientFormats: ['slides'] },
          },
          other,
        )
        expect(activeReplacement).toMatchObject({
          conflicts: [{ scope: 'profile', field: 'inconvenientFormats', value: [] }],
        })
      }
    }),
)

// Failure changes side comparison: populating a sibling does not replace an unchanged saved list.
test('preserves disjoint format edits even when both chats observed an explicit empty pair', () =>
  fixture(async (mounted) => {
    const { records, writeDraft } = mounted
    const { read, write } = learnerTools(mounted)
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    await write({ courseId, profile: { impossibleFormats: [], inconvenientFormats: [] } })
    await expect(read(courseId)).resolves.toMatchObject({
      ownPreferences: { formatLimits: { impossible: [], inconvenient: [] } },
    })
    await write({
      courseId,
      profile: { impossibleFormats: ['audio'] },
      baseline: [{ scope: 'profile', field: 'impossibleFormats', value: [] }],
    })
    const second = await write({
      courseId,
      profile: { inconvenientFormats: ['drawing'] },
      baseline: [{ scope: 'profile', field: 'inconvenientFormats', value: [] }],
    })
    expect(second).toMatchObject({
      ownPreferences: { formatLimits: { impossible: ['audio'], inconvenient: ['drawing'] } },
    })
    expect(second).not.toHaveProperty('conflicts')
  }))

// Failure changes the observation comparison, not the existing format set/clear workflow.
test.each(['set', 'clear'] as const)(
  'does not report a conflict after another chat removes the last populated sibling with %s',
  (action) =>
    fixture(async (mounted) => {
      const { operations, caller, setLive, records, writeDraft } = mounted
      const agent = {
        ...caller.agent,
        session: { ...caller.agent.session, id: linkedId as Agent['session']['id'] },
      }
      const other = { ...caller, agent }
      const { read, write } = learnerTools(mounted, agent)
      writeDraft.mockImplementation((table, key, value) => {
        records(table).set(key, value)
        return Promise.resolve()
      })
      await write({ courseId, profile: { inconvenientFormats: ['x'] } })
      const observation = {
        ownPreferences: { formatLimits: { impossible: [], inconvenient: ['x'] } },
      }
      await expect(read(courseId)).resolves.toMatchObject(observation)
      setLive(agent)
      await expect(
        operations.profileRead({ view: 'learner', courseId }, other),
      ).resolves.toMatchObject(observation)
      setLive(caller.agent)
      const edit =
        action === 'set'
          ? { profile: { inconvenientFormats: [] } }
          : { clearProfile: ['inconvenientFormats'] }
      const first = await write({
        courseId,
        ...edit,
        baseline: [{ scope: 'profile', field: 'inconvenientFormats', value: ['x'] }],
      })
      expect(first).toMatchObject({
        ownPreferences: {
          formatLimits: action === 'set' ? { impossible: [], inconvenient: [] } : null,
        },
      })
      setLive(agent)
      const second = await write(
        {
          courseId,
          profile: { impossibleFormats: ['y'] },
          baseline: [
            { scope: 'profile', field: 'impossibleFormats', value: { kind: 'paired-empty' } },
          ],
        },
        other,
      )
      expect(second).toMatchObject({
        ownPreferences: { formatLimits: { impossible: ['y'], inconvenient: [] } },
      })
      expect(second).not.toHaveProperty('conflicts')
    }),
)

// Failure changes stored course field comparison: exclusions and format sides must not borrow a default.
test('does not treat a format-side edit as changing the other side and reports actual course conflicts', () =>
  fixture(async (mounted) => {
    const { records, writeDraft } = mounted
    const { write } = learnerTools(mounted)
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    await write({
      facts: [{ key: 'format-limits', action: 'set', impossible: ['inherited format'] }],
    })
    const first = await write({
      courseId,
      profile: { impossibleFormats: ['audio'] },
      baseline: [{ scope: 'profile', field: 'impossibleFormats', value: null }],
    })
    expect(first).not.toHaveProperty('conflicts')
    const independent = await write({
      courseId,
      profile: {
        inconvenientFormats: ['drawing'],
        hoursPerWeek: '3–4',
        exampleContext: 'Geometry',
      },
      baseline: [
        { scope: 'profile', field: 'inconvenientFormats', value: null },
        { scope: 'profile', field: 'hoursPerWeek', value: null },
        { scope: 'profile', field: 'exampleContext', value: null },
      ],
    })
    expect(independent).toMatchObject({
      ownPreferences: { formatLimits: { impossible: ['audio'], inconvenient: ['drawing'] } },
    })
    expect(independent).not.toHaveProperty('conflicts')
    await write({ courseId, facts: [{ key: 'interests', action: 'exclude' }] })
    const replaced = await write({
      courseId,
      facts: [{ key: 'interests', action: 'include' }],
      clearProfile: ['inconvenientFormats', 'hoursPerWeek', 'exampleContext'],
      baseline: [
        { scope: 'exclusion', field: 'interests', value: false },
        { scope: 'profile', field: 'inconvenientFormats', value: null },
        { scope: 'profile', field: 'hoursPerWeek', value: null },
        { scope: 'profile', field: 'exampleContext', value: null },
      ],
    })
    expect(replaced).toMatchObject({
      profile: { excludedFacts: [], time: null },
      ownPreferences: {
        exampleContext: null,
        formatLimits: { impossible: ['audio'], inconvenient: [] },
      },
      conflicts: [
        { scope: 'exclusion', field: 'interests', value: true },
        { scope: 'profile', field: 'inconvenientFormats', value: ['drawing'] },
        { scope: 'profile', field: 'hoursPerWeek', value: '3–4' },
        { scope: 'profile', field: 'exampleContext', value: 'Geometry' },
      ],
    })
  }))

// Failure changes the acknowledged evidence projection, not the historical record schema.
test('identifies an oversized historical displaced answer without returning it', () =>
  fixture(async (mounted) => {
    const { records, writeDraft } = mounted
    const { write } = learnerTools(mounted)
    const old = 'Synthetic historical text '.repeat(100)
    records('learner_profiles').set(courseId, {
      v: 1,
      owner: courseId,
      data: { ...emptyLearnerProfile(courseId), goal: old, updatedAt: at },
    })
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    const confirmed = await write({
      courseId,
      profile: { goal: 'Bounded replacement' },
      baseline: [{ scope: 'profile', field: 'goal', value: 'Earlier bounded goal' }],
    })
    expect(confirmed).toMatchObject({
      profile: { goal: 'Bounded replacement' },
      conflicts: [{ scope: 'profile', field: 'goal', withheld: true }],
    })
    expect(JSON.stringify(confirmed)).not.toContain('Synthetic historical text')
  }))

// Failure changes shared evidence: absence and the two limits lists have distinct stored shapes.
test('reports overwritten shared absence and bounded format lists without returning a legacy oversize list', () =>
  fixture(async (mounted) => {
    const { records, writeDraft } = mounted
    const { write } = learnerTools(mounted)
    const longName = 'Synthetic historical format '.repeat(25)
    records('learner_context').set('profile', {
      v: 1,
      owner: '',
      data: {
        facts: [
          {
            key: 'format-limits',
            limits: { impossible: ['music'], inconvenient: [longName] },
            updatedAt: at,
          },
        ],
        updatedAt: at,
      },
    })
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    const erased = await write({
      facts: [{ key: 'format-limits', action: 'erase' }],
      baseline: [
        {
          scope: 'shared',
          field: 'format-limits',
          value: { impossible: [], inconvenient: ['drawing'] },
        },
      ],
    })
    expect(erased).toMatchObject({
      context: [],
      conflicts: [{ scope: 'shared', field: 'format-limits', withheld: true }],
    })
    expect(JSON.stringify(erased)).not.toContain('Synthetic historical format')
    const restored = await write({
      facts: [{ key: 'format-limits', action: 'set', impossible: ['audio'] }],
      baseline: [
        {
          scope: 'shared',
          field: 'format-limits',
          value: { impossible: [], inconvenient: ['drawing'] },
        },
      ],
    })
    expect(restored).toMatchObject({
      conflicts: [{ scope: 'shared', field: 'format-limits', value: null }],
    })
    const updated = await write({
      facts: [{ key: 'format-limits', action: 'set', inconvenient: ['drawing'] }],
      baseline: [{ scope: 'shared', field: 'format-limits', value: null }],
    })
    expect(updated).toMatchObject({
      conflicts: [
        {
          scope: 'shared',
          field: 'format-limits',
          value: { impossible: ['audio'], inconvenient: [] },
        },
      ],
    })
  }))

const damagedContext = { v: 1, owner: '', data: 'Synthetic malformed private context' }
const damagedContextError = {
  code: 'dsh-learn/content-unavailable',
  details: { entity: 'learner-context', id: '[redacted]', reason: 'record-damaged' },
}

// Failure changes the course facts service or its typed tool outcome, not native durability.
test('acknowledges independent draft answers without representing damaged shared context as a view', () =>
  fixture(async (mounted) => {
    const { operations, caller, records, writeDraft } = mounted
    const { write, read } = learnerTools(mounted)
    records('learner_context').set('profile', damagedContext)
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    const request = { view: 'course', courseId } as const
    await expect(operations.course(request, caller)).resolves.toMatchObject({
      missingForPlan: ['goal', 'explanation-language', 'materials', 'diagnostic'],
    })

    const saved = Promise.resolve(
      write({
        courseId,
        profile: { goal: 'Prove similarity', scope: 'Triangles', hoursPerWeek: '3–4' },
      }),
    )
    await expect(saved).rejects.toMatchObject(damagedContextError)
    await expect(saved).rejects.toThrow(
      'The course answers were saved; shared learner context is unreadable',
    )
    await expect(saved).rejects.not.toThrow('Synthetic malformed private context')
    expect(writeDraft.mock.calls.map(([table]) => table)).toEqual(['learner_profiles'])
    expect(records('learner_context').get('profile')).toEqual(damagedContext)
    await expect(operations.course(request, caller)).resolves.toMatchObject({
      changeNumber: 0,
      missingForPlan: ['explanation-language', 'materials', 'diagnostic'],
    })
    const readback = read(courseId)
    await expect(readback).rejects.toMatchObject(damagedContextError)
    await expect(readback).rejects.toThrow('The content is unreadable')
  }))

// Failure changes facts admission: a dependent or mixed request must not save its course prefix.
test.each([
  ['shared erase', { facts: [{ key: 'age', action: 'erase' }] }],
  ['shared set', { facts: [{ key: 'age', action: 'set', values: ['28'] }] }],
  ['exclusion', { facts: [{ key: 'age', action: 'exclude' }] }],
  ['inheritance clear', { clearProfile: ['readingLanguages'] }],
] as const)(
  'leaves a whole draft block unapplied on classified shared damage with %s',
  (_, extra) =>
    fixture(async (mounted) => {
      const { records, writeDraft } = mounted
      const { write } = learnerTools(mounted)
      records('learner_context').set('profile', damagedContext)
      const request = Promise.resolve(
        write({ courseId, profile: { goal: 'Not applied' }, ...extra }),
      )
      await expect(request).rejects.toMatchObject(damagedContextError)
      await expect(request).rejects.toThrow('The content is unreadable')
      expect(writeDraft).not.toHaveBeenCalled()
    }),
)

// Failure changes the degraded write gate, which must not grant writes against newer authority.
test('does not save independent draft answers against a newer shared context record', () =>
  fixture(async (mounted) => {
    const { records, writeDraft } = mounted
    const { write } = learnerTools(mounted)
    records('learner_context').set('profile', { ...damagedContext, v: 2 })
    const request = Promise.resolve(write({ courseId, profile: { goal: 'Not applied' } }))
    await expect(request).rejects.toMatchObject({
      code: 'dsh-learn/content-unavailable',
      details: { entity: 'learner-context', id: '[redacted]', reason: 'record-newer' },
    })
    await expect(request).rejects.toThrow('The content is unreadable')
    expect(writeDraft).not.toHaveBeenCalled()
  }))

// Failure changes facts admission: a lost deciding ACK is not classified damage or absence.
test('blocks a queued independent draft block when the pending shared authority becomes unknown', () =>
  fixture(async (mounted) => {
    const { queue, records, writeDraft } = mounted
    const { write } = learnerTools(mounted)
    records('learner_context').set('profile', damagedContext)
    const entered = Promise.withResolvers<undefined>()
    const release = Promise.withResolvers<undefined>()
    // The full explicit replacement is admissible, but its deciding ACK will be lost.
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      if (table !== 'learner_context') return Promise.resolve()
      entered.resolve(undefined)
      return release.promise
    })
    const facts = [
      'age',
      'education',
      'occupation',
      'interests',
      'familiar-areas',
      'learning-experience',
      'explanation-language',
      'reading-languages',
      'explanation-detail',
      'example-context',
      'format-limits',
    ].map((key) => ({ key, action: 'erase' }))
    const repair = Promise.resolve(write({ facts })).catch((error: unknown) => error)
    await Promise.race([entered.promise, repair])
    const queued = Promise.withResolvers<undefined>()
    const within = queue.within.bind(queue)
    using admission = vi.spyOn(queue, 'within').mockImplementation((...args) => {
      const request = within(...args)
      if (args[0] !== courseId) queued.resolve(undefined)
      return request
    })
    const block = Promise.resolve(write({ courseId, profile: { goal: 'Not applied' } })).catch(
      (error: unknown) => error,
    )
    try {
      await Promise.race([queued.promise, block])
      expect(admission.mock.calls.map(([id]) => id)).toContain(courseId)
      expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
        'set_aside_records',
        'learner_context',
      ])
    } finally {
      release.reject(
        Object.assign(new Error('Fixture lost acknowledgement'), { code: 'unknown-state' }),
      )
      await Promise.all([repair, block])
    }
    expect(await repair).toMatchObject(code('TOOL_OUTCOME_UNKNOWN'))
    expect(await block).toMatchObject(code('dsh-learn/storage-unavailable'))
    expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
      'set_aside_records',
      'learner_context',
    ])
  }))

/**
 * Queue two answers while the first shared put is held, then observe only confirmed state. Using
 * both scopes proves the course patch cannot merge against a stale row or invert the lock order.
 * @param mounted The existing Host with independently controlled native acknowledgements.
 * @returns Addressed readback and native puts, observed after all three callers finish.
 */
async function competingAnswers(mounted: MountedCourseFixture) {
  const { records, writeDraft } = mounted
  const { write, read } = learnerTools(mounted)
  const started = Promise.withResolvers<undefined>()
  const release = Promise.withResolvers<undefined>()
  const persist = (table: TableName, key: string, value: unknown) => {
    records(table).set(key, value)
    return Promise.resolve()
  }
  writeDraft.mockImplementation(persist).mockImplementationOnce(async (...args) => {
    started.resolve(undefined)
    await release.promise
    await persist(...args)
  })
  const first = write({
    courseId,
    facts: [{ key: 'age', action: 'set', values: ['28'] }],
    profile: { goal: 'Earlier answer', scope: 'Triangles' },
  })
  await started.promise
  const later = write({ courseId, profile: { goal: 'Corrected answer', difficulties: 'Proofs' } })
  const sharedOnly = write({ facts: [{ key: 'interests', action: 'set', values: ['Geometry'] }] })
  release.resolve(undefined)
  await Promise.all([first, later, sharedOnly])
  return { view: await read(courseId), tables: writeDraft.mock.calls.map(([table]) => table) }
}

// Failure changes queue handoff or the merge base, not CourseWriteQueue in isolation.
test('preserves independent course and shared answers during a competing correction', () =>
  fixture(async (mounted) => {
    const { view, tables } = await competingAnswers(mounted)
    expect(view).toMatchObject({
      profile: { goal: 'Corrected answer', scope: 'Triangles', difficulties: 'Proofs' },
      context: [
        { key: 'age', text: '28' },
        { key: 'interests', text: 'Geometry' },
      ],
    })
    expect(tables.filter((table) => table === 'learner_profiles')).toHaveLength(2)
  }))

// Failure changes the preference owner: addressed profile, live draft defaults and saved active
// preferences are different projections of the same facts, never copies between courses.
test('clears only named overrides, restores applicable defaults, and keeps no-op dates', () =>
  fixture(async (mounted) => {
    const { records, writeDraft } = mounted
    const { write, read } = learnerTools(mounted)
    seedSavedCourse(records, otherId, 'Active course', 'ja')
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    await write({
      facts: [
        { key: 'explanation-language', action: 'set', values: ['fr'] },
        { key: 'explanation-detail', action: 'set', values: ['Brief'] },
        { key: 'example-context', action: 'set', values: ['Shared example'] },
        { key: 'reading-languages', action: 'set', values: ['it'] },
        { key: 'format-limits', action: 'set', impossible: ['audio'] },
      ],
    })
    const initial = await write({
      courseId,
      facts: [{ key: 'explanation-language', action: 'exclude' }],
      profile: {
        readingLanguages: ['pt-BR'],
        exampleContext: 'Own example',
        impossibleFormats: ['video'],
        hoursPerWeek: '3–4',
      },
    })
    expect(initial).toMatchObject({
      context: [
        { key: 'explanation-detail' },
        { key: 'example-context' },
        { key: 'reading-languages' },
        { key: 'format-limits' },
      ],
      preferences: {
        language: null,
        readingLanguages: ['pt-BR'],
        detail: 'Brief',
        exampleContext: 'Own example',
        formatLimits: { impossible: ['video'], inconvenient: [] },
      },
    })
    await expect(
      write({
        courseId,
        profile: { readingLanguages: ['pt-br'] },
        clearProfile: ['goal', 'inconvenientFormats'],
      }),
    ).resolves.toEqual(initial)
    expect(writeDraft).toHaveBeenCalledTimes(2)
    await expect(
      write({
        courseId,
        facts: [{ key: 'explanation-language', action: 'include' }],
        clearProfile: ['exampleContext', 'readingLanguages', 'impossibleFormats', 'hoursPerWeek'],
      }),
    ).resolves.toMatchObject({
      profile: { excludedFacts: [], time: null },
      ownPreferences: { readingLanguages: null, exampleContext: null, formatLimits: null },
      preferences: {
        language: 'fr',
        readingLanguages: ['it'],
        detail: 'Brief',
        exampleContext: 'Shared example',
        formatLimits: { impossible: ['audio'], inconvenient: [] },
      },
    })
    await expect(
      write({
        courseId: otherId,
        facts: [{ key: 'example-context', action: 'exclude' }],
        profile: { goal: 'Active goal' },
        clearProfile: ['motivation'],
      }),
    ).resolves.toMatchObject({
      profile: { goal: 'Active goal', excludedFacts: ['example-context'] },
      preferences: { language: 'ja' },
      ownPreferences: null,
    })
    await write({ facts: [{ key: 'reading-languages', action: 'set', values: ['en'] }] })
    await expect(read(courseId)).resolves.toMatchObject({
      profile: { goal: null },
      preferences: { readingLanguages: ['en'] },
    })
    await expect(read(otherId)).resolves.toMatchObject({
      profile: { goal: 'Active goal' },
      preferences: { language: 'ja', readingLanguages: [] },
    })
    expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
      'learner_context',
      'learner_profiles',
      'learner_profiles',
      'learner_profiles',
      'learner_context',
    ])
  }))

// Failure changes the draft format merge, not persistence or the shared preference projection.
test('keeps an explicit empty format override until both sides are cleared', () =>
  fixture(async (mounted) => {
    const { records, writeDraft } = mounted
    const { write, read } = learnerTools(mounted)
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    await write({ facts: [{ key: 'format-limits', action: 'set', impossible: ['audio'] }] })
    const saved = await write({
      courseId,
      profile: { impossibleFormats: [], goal: 'Geometry', exampleContext: 'Own example' },
    })
    expect(saved).toMatchObject({
      ownPreferences: { formatLimits: { impossible: [], inconvenient: [] } },
      preferences: { formatLimits: { impossible: [], inconvenient: [] } },
    })
    // The full view comparison includes the saved timestamp, even if the wall clock has not ticked.
    await expect(write({ courseId, clearProfile: ['inconvenientFormats'] })).resolves.toEqual(saved)
    await expect(read(courseId)).resolves.toEqual(saved)
    expect(writeDraft).toHaveBeenCalledTimes(2)

    const cleared = await write({
      courseId,
      clearProfile: ['impossibleFormats', 'inconvenientFormats'],
    })
    expect(cleared).toMatchObject({
      profile: { goal: 'Geometry' },
      ownPreferences: { exampleContext: 'Own example', formatLimits: null },
      preferences: { formatLimits: { impossible: ['audio'], inconvenient: [] } },
    })
    await expect(read(courseId)).resolves.toEqual(cleared)
    expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
      'learner_context',
      'learner_profiles',
      'learner_profiles',
    ])
  }))

// Failure changes the mixed workflow, readiness projection or exact acknowledged-slot guard.
test.each(['rejected', 'unknown'] as const)(
  'retains shared confirmation after the course put is %s',
  (failure) =>
    fixture(async (mounted) => {
      const { operations, caller, records, writeDraft } = mounted
      const { write, read } = learnerTools(mounted)
      records('learner_context').set('profile', {
        v: 1,
        owner: '',
        data: { facts: [{ key: 'age', text: '29', updatedAt: at }], updatedAt: at },
      })
      const reached = Promise.withResolvers<undefined>()
      const hold = Promise.withResolvers<undefined>()
      const persist = (table: TableName, key: string, value: unknown) => {
        records(table).set(key, value)
        return Promise.resolve()
      }
      writeDraft
        .mockImplementation(persist)
        .mockImplementationOnce(persist)
        .mockImplementationOnce((table, key, value) => {
          if (failure === 'unknown') records(table).set(key, value)
          reached.resolve(undefined)
          return hold.promise
        })
      const patch = {
        courseId,
        facts: [{ key: 'age', action: 'set', values: ['30'] }],
        profile: { goal: 'Practice', scope: 'Angles' },
        baseline: [
          { scope: 'shared', field: 'age', value: '28' },
          { scope: 'profile', field: 'goal', value: null },
          { scope: 'profile', field: 'scope', value: null },
        ],
      }
      const save = Promise.resolve(write(patch)).catch((error: unknown) => error)
      await reached.promise
      try {
        expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
          'learner_context',
          'learner_profiles',
        ])
        await expect(read()).resolves.toMatchObject({ context: [{ key: 'age', text: '30' }] })
        await expect(read(courseId)).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
        await expect(operations.course({ view: 'course', courseId }, caller)).rejects.toMatchObject(
          code('dsh-learn/storage-unavailable'),
        )
      } finally {
        hold.reject(
          failure === 'unknown'
            ? { code: 'unknown-state' }
            : { code: 'ERR_SQLITE_ERROR', errcode: 13 },
        )
        await save
      }
      const refusal = await save
      expect(refusal).not.toHaveProperty('conflicts')
      expect(String(refusal)).not.toContain('"value":"29"')
      if (failure === 'unknown') {
        expect(await save).toMatchObject(code('TOOL_OUTCOME_UNKNOWN'))
        await expect(write(patch)).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
        await expect(
          operations.update({ kind: 'update', courseId, language: 'en' }, caller),
        ).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
        expect(writeDraft).toHaveBeenCalledTimes(2)
      } else {
        expect(await save).toMatchObject({
          code: 'dsh-learn/write-failed',
          details: { reason: 'disk-full' },
        })
        await expect(read(courseId)).resolves.toMatchObject({
          profile: { goal: null },
          context: [{ key: 'age', text: '30' }],
        })
        await expect(write(patch)).resolves.toMatchObject({
          profile: { goal: 'Practice', scope: 'Angles' },
        })
        expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
          'learner_context',
          'learner_profiles',
          'learner_profiles',
        ])
      }
    }),
)

// Failure changes the mixed continuation: losing caller identity after the shared ACK stops
// course dispatch, without losing the durable shared answer or requiring transport cancellation.
test('requires a live caller again between the two acknowledged writes', () =>
  fixture(async (mounted) => {
    const { caller, records, writeDraft, setLive } = mounted
    const { write, read } = learnerTools(mounted)
    writeDraft.mockImplementationOnce((table, key, value) => {
      records(table).set(key, value)
      setLive(undefined)
      return Promise.resolve()
    })
    await expect(
      write({
        courseId,
        facts: [{ key: 'age', action: 'set', values: ['30'] }],
        profile: { goal: 'Do not write this' },
      }),
    ).rejects.toMatchObject(code('dsh-learn/confirmation-unavailable'))
    expect(writeDraft.mock.calls.map(([table]) => table)).toEqual(['learner_context'])
    expect(caller.signal.aborted).toBe(false)
    setLive(caller.agent)
    await expect(read(courseId)).resolves.toMatchObject({
      profile: { goal: null },
      context: [{ key: 'age', text: '30' }],
    })
  }))

// Failure changes the mixed erase report: a sibling's saved match survives the target's clear,
// even when both courses have the same title.
test('reports the sibling but not the cleared draft after a mixed erase', () =>
  fixture(async (mounted) => {
    const { records, writeDraft } = mounted
    const { write } = learnerTools(mounted)
    records('courses').set(otherId, course(otherId))
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    const profile = { exampleContext: 'Geometry diagrams' }
    const set = { key: 'example-context', action: 'set', values: ['Geometry diagrams'] }
    const erase = { key: 'example-context', action: 'erase' }
    await write({ courseId: otherId, profile })
    await write({ courseId, facts: [set], profile })
    await expect(
      write({ courseId, facts: [erase], clearProfile: ['exampleContext'] }),
    ).resolves.toMatchObject({
      preferences: { exampleContext: null },
      erasedStillUsedIn: ['Geometry'],
    })
    await write({ facts: [set] })
    await expect(write({ courseId, facts: [erase], profile })).resolves.toMatchObject({
      preferences: { exampleContext: 'Geometry diagrams' },
      erasedStillUsedIn: ['Geometry', 'Geometry'],
    })
  }))

// Failure changes course acknowledgement readback, not native ACK or standalone erase behavior.
test.each(['corrected', 'erased'] as const)(
  'shows shared language %s by another chat before course ACK without recomputing the erase report',
  (change) =>
    fixture(async (mounted) => {
      const { ctx, caller, records, writeDraft } = mounted
      const chatId = 'second-chat' as Agent['session']['id']
      const second = { ...caller.agent, session: { ...caller.agent.session, id: chatId } }
      const { write, read } = learnerTools(mounted, second)
      vi.spyOn(ctx.agents, 'get').mockImplementation((id) =>
        id === second.session.id ? second : caller.agent,
      )
      const sibling = course(otherId)
      records('courses').set(otherId, { ...sibling, data: { ...sibling.data, title: 'Sibling' } })
      writeDraft.mockImplementation((table, key, value) => {
        records(table).set(key, value)
        return Promise.resolve()
      })
      await write({
        courseId: otherId,
        facts: [
          { key: 'example-context', action: 'set', values: ['Old example'] },
          { key: 'explanation-language', action: 'set', values: ['fr'] },
        ],
        profile: { exampleContext: 'Old example' },
      })
      const entered = Promise.withResolvers<undefined>()
      const confirm = Promise.withResolvers<undefined>()
      writeDraft.mockClear().mockImplementation((table, key, value) => {
        records(table).set(key, value)
        if (table !== 'learner_profiles' || key !== courseId) return Promise.resolve()
        entered.resolve(undefined)
        return confirm.promise
      })
      const pending = write({
        courseId,
        facts: [{ key: 'example-context', action: 'erase' }],
        profile: { goal: 'New goal', exampleContext: 'Old example' },
      })
      const outcome = Promise.resolve(pending).catch((error: unknown) => error)
      await entered.promise
      try {
        const language = { key: 'explanation-language' }
        const fact =
          change === 'corrected'
            ? { ...language, action: 'set', values: ['ja'] }
            : { ...language, action: 'erase' }
        await write(
          { courseId: otherId, facts: [fact], profile: { exampleContext: 'New example' } },
          { ...caller, agent: second },
        )
      } finally {
        confirm.resolve(undefined)
        await outcome
      }
      const latest = {
        profile: { goal: 'New goal' },
        context: change === 'corrected' ? [{ key: 'explanation-language', language: 'ja' }] : [],
        preferences: {
          language: change === 'corrected' ? 'ja' : null,
          exampleContext: 'Old example',
        },
      }
      await expect(outcome).resolves.toMatchObject({
        ...latest,
        erasedStillUsedIn: ['Geometry', 'Sibling'],
      })
      await expect(read(courseId)).resolves.toMatchObject({ ...latest, erasedStillUsedIn: [] })
      expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
        'learner_context',
        'learner_profiles',
        'learner_context',
        'learner_profiles',
      ])
    }),
)

// Failure changes the post-ACK readback guard; it must not compensate for the course put.
test.each(['newer', 'pending'] as const)(
  'does not confirm %s shared readback after course ACK',
  (state) =>
    fixture(async (mounted) => {
      const { records, writeDraft } = mounted
      const { write, read } = learnerTools(mounted)
      const profileRows = records('learner_context')
      const courseEntered = Promise.withResolvers<undefined>()
      const courseAck = Promise.withResolvers<undefined>()
      const sharedEntered = Promise.withResolvers<undefined>()
      const sharedAck = Promise.withResolvers<undefined>()
      writeDraft.mockImplementation((table, key, value) => {
        records(table).set(key, value)
        if (table === 'learner_profiles') {
          courseEntered.resolve(undefined)
          return courseAck.promise
        }
        sharedEntered.resolve(undefined)
        return sharedAck.promise
      })
      const pending = write({ courseId, profile: { goal: 'Durable goal' } })
      const outcome = Promise.resolve(pending).catch((error: unknown) => error)
      await courseEntered.promise
      let sharedWrite: Promise<unknown> | undefined
      try {
        if (state === 'newer') profileRows.set('profile', { v: 2, owner: '', data: {} })
        else {
          const patch = write({
            facts: [{ key: 'explanation-language', action: 'set', values: ['ja'] }],
          })
          sharedWrite = Promise.resolve(patch).catch((error: unknown) => error)
          await sharedEntered.promise
        }
        courseAck.resolve(undefined)
        await expect(outcome).resolves.toMatchObject(
          state === 'newer'
            ? { code: 'dsh-learn/content-unavailable', details: { reason: 'record-newer' } }
            : code('dsh-learn/storage-unavailable'),
        )
      } finally {
        if (state === 'newer') profileRows.delete('profile')
        courseAck.resolve(undefined)
        sharedAck.resolve(undefined)
        await Promise.all([outcome, sharedWrite])
      }
      await expect(read(courseId)).resolves.toMatchObject({
        profile: { goal: 'Durable goal' },
        preferences: { language: state === 'newer' ? null : 'ja' },
      })
      expect(writeDraft.mock.calls.map(([table]) => table)).toEqual(
        state === 'newer' ? ['learner_profiles'] : ['learner_profiles', 'learner_context'],
      )
    }),
)

// Failure changes stateful preflight, not the native table or the shared validator.
test('refuses unsafe merges and unproved courses before any shared put', () =>
  fixture(async (mounted) => {
    const { pending, records, state, writeDraft } = mounted
    const { write, read } = learnerTools(mounted)
    const prefix = [{ key: 'age', action: 'set', values: ['30'] }]
    seedSavedCourse(records, otherId, 'Existing active', 'ja', {
      formatLimits: { impossible: [], inconvenient: ['video'] },
    })
    await expect(
      write({
        courseId: otherId,
        facts: [...prefix, { key: 'format-limits', action: 'set', impossible: ['video'] }],
        clearProfile: ['impossibleFormats'],
      }),
    ).rejects.toMatchObject({
      code: 'dsh-learn/invalid-input',
      details: {
        issues: [{ path: 'request.clearProfile.0', reason: 'not-allowed-together', limit: null }],
      },
    })
    await expect(write({ courseId: absentId, facts: prefix })).rejects.toMatchObject(
      code('dsh-learn/course-not-found'),
    )
    await expect(read(absentId)).rejects.toMatchObject(code('dsh-learn/course-not-found'))
    pending.set(absentId, pendingCourse(absentId))
    await expect(write({ courseId: absentId, facts: prefix })).rejects.toMatchObject(
      code('dsh-learn/course-deleting'),
    )
    const deleted = course(absentId)
    records('courses').set(absentId, {
      ...deleted,
      data: {
        ...deleted.data,
        state: 'deleting',
        deletion: { confirmedAt: at, sessionIds: [], lastFailure: null },
      },
    })
    pending.delete(absentId)
    await expect(read(absentId)).rejects.toMatchObject(code('dsh-learn/course-deleting'))
    records('learner_context').set('profile', {
      v: 2,
      owner: '',
      data: { private: 'Opaque' },
    })
    const newer = { code: 'dsh-learn/content-unavailable', details: { reason: 'record-newer' } }
    await expect(read(courseId)).rejects.toMatchObject(newer)
    await expect(
      write({ courseId, profile: { goal: 'Unconfirmed context' } }),
    ).rejects.toMatchObject(newer)
    records('learner_context').delete('profile')
    state.eligible = false
    await expect(
      write({ courseId, facts: prefix, profile: { goal: 'New goal' } }),
    ).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
    state.eligible = true
    const blank = emptyLearnerProfile(courseId)
    records('learner_profiles').set(courseId, {
      v: 1,
      owner: courseId,
      data: {
        ...blank,
        updatedAt: at,
        ownPreferences: {
          ...blank.ownPreferences,
          formatLimits: { impossible: ['video'], inconvenient: [] },
        },
      },
    })
    await expect(
      write({ courseId, facts: prefix, profile: { inconvenientFormats: ['video'] } }),
    ).rejects.toMatchObject({
      code: 'dsh-learn/invalid-input',
      details: {
        issues: [
          {
            path: 'request.profile.inconvenientFormats.0',
            reason: 'not-allowed-together',
            limit: null,
          },
        ],
      },
    })
    records('learner_profiles').set(courseId, {
      v: 2,
      owner: courseId,
      data: { private: 'Opaque' },
    })
    await expect(
      write({ courseId, facts: prefix, profile: { goal: 'Cannot replace' } }),
    ).rejects.toMatchObject({
      code: 'dsh-learn/content-unavailable',
      details: { reason: 'record-newer' },
    })
    records('learner_profiles').set(courseId, {
      v: 1,
      owner: otherId,
      data: { ...blank, updatedAt: at },
    })
    await expect(
      write({ courseId, facts: prefix, profile: { goal: 'Wrong owner' } }),
    ).rejects.toMatchObject({
      code: 'dsh-learn/content-unavailable',
      details: { reason: 'record-damaged' },
    })
    expect(writeDraft).not.toHaveBeenCalled()
    await expect(read()).resolves.toMatchObject({ context: [] })
  }))

/**
 * Seed only the active authority and plan needed to distinguish confirmed preferences from updates.
 * @param records - The existing Host fixture's addressed tables.
 * @param id - Stable owner of the seeded authority and plan.
 * @param title - Independently asserted title, never a learner body.
 * @param language - The starting saved preference.
 * @param overrides - Other explicit preferences when the fixture needs a retained value.
 */
function seedSavedCourse(
  records: CourseRecords,
  id: string,
  title: string,
  language: string,
  overrides?: Partial<SavedCoursePreferences>,
) {
  const { plan, preferences } = publication(title, 'Synthetic lesson', 0)
  const row = course(id)
  records('courses').set(id, {
    ...row,
    data: {
      ...row.data,
      state: 'active',
      title,
      currentPlanVersion: 1,
      changeNumber: 1,
      preferences: { ...preferences, language, ...overrides },
      rules: plan.rules,
    },
  })
  records('plan_versions').set(`${id}/1`, {
    v: 1,
    owner: id,
    data: { ...plan, courseId: id, planVersion: 1, createdAt: at },
  })
}

// Failure changes numbered admission: an unseen history put with an unknown ACK is not absent.
test('does not repeat an active preference publication after an unseen history ACK is lost', () =>
  fixture(async (mounted) => {
    const { caller, learn, operations, records, writeDraft } = mounted
    const { read, write } = learnerTools(mounted)
    seedSavedCourse(records, courseId, 'Active course', 'ja')
    writeDraft.mockRejectedValueOnce(
      Object.assign(new Error('Lost history ACK'), { code: 'unknown-state' }),
    )
    const patch = { courseId, profile: { exampleContext: 'Geometry diagrams' } }
    await expect(write(patch)).rejects.toMatchObject(code('TOOL_OUTCOME_UNKNOWN'))
    await expect(read(courseId)).resolves.toMatchObject({ preferences: { exampleContext: null } })
    await expect(operations.course({ view: 'course', courseId }, caller)).resolves.toMatchObject({
      changeNumber: 1,
      preferences: { exampleContext: null },
    })
    await expect(
      write({
        ...patch,
        facts: [{ key: 'age', action: 'set', values: ['30'] }],
      }),
    ).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
    expect(writeDraft.mock.calls.map(([table]) => table)).toEqual(['course_changes'])
    const stream = learn.watchChanges({ after: null })[Symbol.asyncIterator]()
    try {
      expect(await stream.next()).toMatchObject({ value: { cursor: { sequence: 0 } } })
    } finally {
      await stream.return?.()
    }
  }))

// Failure changes active fallback selection, numbered metadata, or the shared/course ACK order.
test('snapshots only named clears and retains the original erase report until the numbered ACK', () =>
  fixture(async (mounted) => {
    const { learn, records, writeDraft } = mounted
    const { write, read } = learnerTools(mounted)
    seedSavedCourse(records, courseId, 'Active course', 'ja', { exampleContext: 'Old example' })
    seedSavedCourse(records, otherId, 'Unchanged sibling', 'en', { exampleContext: 'Old example' })
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    await write({ facts: [{ key: 'example-context', action: 'set', values: ['Old example'] }] })
    writeDraft.mockClear()
    const answer = await write({
      courseId,
      facts: [
        { key: 'example-context', action: 'erase' },
        { key: 'reading-languages', action: 'set', values: ['pt-BR'] },
        { key: 'format-limits', action: 'set', inconvenient: ['audio'] },
      ],
      profile: { goal: 'Read proofs', impossibleFormats: ['video'] },
      clearProfile: ['readingLanguages', 'exampleContext', 'inconvenientFormats'],
    })
    const preferences = {
      language: 'ja',
      detail: null,
      readingLanguages: ['pt-BR'],
      exampleContext: null,
      formatLimits: { impossible: ['video'], inconvenient: ['audio'] },
    }
    expect(answer).toMatchObject({
      profile: { goal: 'Read proofs' },
      preferences,
      ownPreferences: null,
      erasedStillUsedIn: ['Unchanged sibling'],
    })
    expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
      'learner_context',
      'learner_profiles',
      'course_changes',
      'courses',
    ])
    expect(writeDraft.mock.calls[2]?.[2]).toMatchObject({
      data: {
        changeNumber: 2,
        infoChanges: [{ field: 'preferences', value: preferences }],
        basis: { kind: 'direct-request', sessionId: 'fixture-caller' },
        compositions: [],
        acceptedMaterials: [],
        regradedSubmissionIds: [],
      },
    })
    await write({ facts: [{ key: 'reading-languages', action: 'set', values: ['fr'] }] })
    const afterShared = await read(courseId)
    expect(afterShared).toMatchObject({ preferences, ownPreferences: null })
    await expect(read(otherId)).resolves.toMatchObject({
      preferences: { language: 'en', exampleContext: 'Old example', readingLanguages: [] },
    })
    await expect(
      write({ courseId, profile: { readingLanguages: ['pt-br'], goal: 'Read proofs' } }),
    ).resolves.toEqual(afterShared)
    expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
      'learner_context',
      'learner_profiles',
      'course_changes',
      'courses',
      'learner_context',
    ])
    await expect(
      write({
        courseId,
        facts: [{ key: 'reading-languages', action: 'exclude' }],
        clearProfile: ['readingLanguages'],
      }),
    ).resolves.toMatchObject({ preferences: { readingLanguages: [] } })
    const stream = learn.watchChanges({ after: null })[Symbol.asyncIterator]()
    try {
      expect(await stream.next()).toMatchObject({ value: { cursor: { sequence: 2 } } })
    } finally {
      await stream.return?.()
    }
  }))

// Failure changes the real shared-detail reader or update's typed validation before publication.
test('update clears draft detail live and active detail once, but requires active language', () =>
  fixture(async (mounted) => {
    const { operations, caller, records, writeDraft } = mounted
    const { write, read } = learnerTools(mounted)
    seedSavedCourse(records, otherId, 'Active course', 'ja', { detail: 'Long' })
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    const update = (id: string, patch: { language?: string | null; detail?: string | null }) =>
      operations.update({ kind: 'update', courseId: id, ...patch }, caller)
    const defaultDetail = (detail: string) =>
      write({ facts: [{ key: 'explanation-detail', action: 'set', values: [detail] }] })
    await defaultDetail('Brief')
    await update(courseId, { language: 'es', detail: 'Long' })
    await expect(update(otherId, { language: null, detail: null })).rejects.toMatchObject({
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'request.language', reason: 'required', limit: null }] },
    })
    await expect(update(courseId, { language: null, detail: null })).resolves.toMatchObject({
      changeNumber: 0,
    })
    await expect(update(otherId, { detail: null })).resolves.toMatchObject({
      preferences: { language: 'ja', detail: 'Brief' },
      changeNumber: 2,
    })
    await defaultDetail('Worked examples')
    await expect(read(courseId)).resolves.toMatchObject({
      ownPreferences: { language: null, detail: null },
      preferences: { detail: 'Worked examples' },
    })
    await expect(read(otherId)).resolves.toMatchObject({
      ownPreferences: null,
      preferences: { detail: 'Brief' },
    })
    await write({ courseId: otherId, facts: [{ key: 'explanation-detail', action: 'exclude' }] })
    await expect(update(otherId, { detail: null })).resolves.toMatchObject({
      preferences: { language: 'ja', detail: null },
      changeNumber: 3,
    })
    await expect(update(otherId, { detail: null })).resolves.toMatchObject({ changeNumber: 3 })
    expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
      'learner_context',
      'learner_profiles',
      'learner_profiles',
      'course_changes',
      'courses',
      'learner_context',
      'learner_profiles',
      'course_changes',
      'courses',
    ])
    await write({
      courseId: otherId,
      facts: [
        { key: 'explanation-detail', action: 'include' },
        { key: 'age', action: 'set', values: ['30'] },
      ],
    })
    await write({ facts: [{ key: 'explanation-detail', action: 'erase' }] })
    writeDraft.mockClear()
    // Missing is an empty fallback, but unreadable is not permission to clear or write title.
    await expect(update(otherId, { detail: null })).resolves.toMatchObject({ changeNumber: 3 })
    records('learner_context').set('profile', { v: 2, owner: '', data: {} })
    await expect(update(otherId, { detail: null })).rejects.toMatchObject({
      code: 'dsh-learn/content-unavailable',
      details: { entity: 'learner-context', reason: 'record-newer' },
    })
    expect(writeDraft).not.toHaveBeenCalled()
  }))

// Failure changes use of the deciding ACK: a history row is not a decision, even if it is readable.
test.each(['rejected', 'unknown'] as const)(
  'does not publish when the active authority put is %s',
  (failure) =>
    fixture(async (mounted) => {
      const { caller, learn, operations, records, writeDraft } = mounted
      const { write, read } = learnerTools(mounted)
      seedSavedCourse(records, courseId, 'Active course', 'ja')
      writeDraft.mockImplementation((table, key, value) => {
        if (table !== 'courses' || failure === 'unknown') records(table).set(key, value)
        if (table !== 'courses') return Promise.resolve()
        return Promise.reject(
          Object.assign(new Error('Unconfirmed authority'), {
            code: failure === 'unknown' ? 'unknown-state' : 'ERR_SQLITE_ERROR',
          }),
        )
      })
      const patch = {
        courseId,
        profile: { exampleContext: 'Geometry diagrams', goal: 'Read proofs' },
        facts: [{ key: 'age', action: 'set', values: ['30'] }],
      }
      await expect(write(patch)).rejects.toMatchObject(
        code(failure === 'unknown' ? 'TOOL_OUTCOME_UNKNOWN' : 'dsh-learn/write-failed'),
      )
      await expect(read()).resolves.toMatchObject({ context: [{ key: 'age', text: '30' }] })
      if (failure === 'unknown') {
        await expect(read(courseId)).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
        await expect(operations.course({ view: 'course', courseId }, caller)).rejects.toMatchObject(
          code('dsh-learn/storage-unavailable'),
        )
        await expect(
          operations.update({ kind: 'update', courseId, language: 'es' }, caller),
        ).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
        await expect(
          operations.link({ kind: 'link-conversation', role: 'main', courseId }, caller),
        ).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
        expect(records('conversation_links').size).toBe(0)
      } else
        await expect(read(courseId)).resolves.toMatchObject({
          profile: { goal: 'Read proofs' },
          preferences: { exampleContext: null },
        })
      await expect(write(patch)).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
      expect(writeDraft.mock.calls.map(([table]) => table)).toEqual([
        'learner_context',
        'learner_profiles',
        'course_changes',
        'courses',
      ])
      const stream = learn.watchChanges({ after: null })[Symbol.asyncIterator]()
      try {
        expect(await stream.next()).toMatchObject({ value: { cursor: { sequence: 0 } } })
      } finally {
        await stream.return?.()
      }
    }),
)

// Failure changes effect dispatch after each independently acknowledged prerequisite.
test.each([
  ['learner_profiles', ['learner_profiles']],
  ['course_changes', ['learner_profiles', 'course_changes']],
] as const)('cancellation after %s ACK cannot decide an active preference', (stopAfter, puts) =>
  fixture(async (mounted) => {
    const { caller, learn, records, writeDraft } = mounted
    const { write, read } = learnerTools(mounted)
    seedSavedCourse(records, courseId, 'Active course', 'ja')
    const controller = new AbortController()
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      if (table === stopAfter) controller.abort()
      return Promise.resolve()
    })
    const profile = { goal: 'Read proofs', exampleContext: 'Geometry diagrams' }
    await expect(
      write({ courseId, profile }, { ...caller, signal: controller.signal }),
    ).rejects.toMatchObject(code('ABORTED'))
    await expect(read(courseId)).resolves.toMatchObject({
      profile: { goal: 'Read proofs' },
      preferences: { exampleContext: null },
    })
    expect(writeDraft.mock.calls.map(([table]) => table)).toEqual(puts)
    const stream = learn.watchChanges({ after: null })[Symbol.asyncIterator]()
    try {
      expect(await stream.next()).toMatchObject({ value: { cursor: { sequence: 0 } } })
    } finally {
      await stream.return?.()
    }
  }),
)

// Failure changes the live admission at deciding dispatch, not a separately acknowledged put.
test.each(['course_changes', 'courses'] as const)(
  'rechecks the exact learner caller before deciding, not after the %s ACK',
  (replaceAfter) =>
    fixture(async (mounted) => {
      const { caller, learn, operations, records, writeDraft, setLive } = mounted
      const { write } = learnerTools(mounted)
      seedSavedCourse(records, courseId, 'Active course', 'ja')
      writeDraft.mockImplementation((table, key, value) => {
        records(table).set(key, value)
        if (table === replaceAfter) setLive({ ...caller.agent })
        return Promise.resolve()
      })
      const profile = { exampleContext: 'Geometry diagrams' }
      const edit = { courseId, profile }
      if (replaceAfter === 'course_changes') {
        await expect(write(edit)).rejects.toMatchObject(code('dsh-learn/confirmation-unavailable'))
        expect(writeDraft.mock.calls.map(([table]) => table)).toEqual(['course_changes'])
      } else await expect(write(edit)).resolves.toMatchObject({ preferences: profile })
      expect(caller.signal.aborted).toBe(false)
      expect(records('course_changes').get(`${courseId}/2`)).toMatchObject({
        data: { changeNumber: 2, infoChanges: [{ field: 'preferences', value: profile }] },
      })
      setLive(caller.agent)
      const changeNumber = replaceAfter === 'courses' ? 2 : 1
      await expect(operations.course({ view: 'course', courseId }, caller)).resolves.toMatchObject({
        changeNumber,
        preferences: { exampleContext: changeNumber === 2 ? 'Geometry diagrams' : null },
      })
      if (replaceAfter === 'course_changes') {
        await expect(write(edit)).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
        expect(writeDraft).toHaveBeenCalledTimes(1)
      }
      const stream = learn.watchChanges({ after: null })[Symbol.asyncIterator]()
      try {
        expect(await stream.next()).toMatchObject({
          value: { cursor: { sequence: changeNumber - 1 } },
        })
      } finally {
        await stream.return?.()
      }
    }),
)

// Failure changes the notification boundary, not the queue or stream's vendor behavior.
test.each([
  'late cancellation',
  'unreadable readback',
  'update observer failure',
  'late update readback cancellation',
] as const)('attempts exactly one invalidation outside the scope after %s', (failure) =>
  fixture(async (mounted) => {
    const { caller, operations, queue, records, writeDraft } = mounted
    const { write, read } = learnerTools(mounted)
    seedSavedCourse(records, courseId, 'Active course', 'ja')
    const controller = new AbortController()
    const lateUpdate = failure === 'late update readback cancellation'
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      if (table === 'courses' && (failure === 'late cancellation' || lateUpdate)) controller.abort()
      if (table === 'courses' && failure === 'unreadable readback')
        records('learner_context').set('profile', { v: 2, owner: '', data: {} })
      return Promise.resolve()
    })
    let courseReleased = false
    const within = queue.within.bind(queue)
    const scope = vi.spyOn(queue, 'within').mockImplementation(async (id, work, active) => {
      const result = await within(id, work, active)
      if (id === courseId) courseReleased = true
      return result
    })
    const invalidations: unknown[] = []
    const observer = vi.spyOn(LibraryChanges.prototype, 'publish').mockImplementation((change) => {
      invalidations.push({ change, courseReleased })
      throw new Error('Unavailable invalidation observer')
    })
    try {
      const profile = { exampleContext: 'Geometry diagrams' }
      if (failure === 'update observer failure')
        await expect(
          operations.update({ kind: 'update', courseId, language: 'es' }, caller),
        ).resolves.toMatchObject({ changeNumber: 2, preferences: { language: 'es' } })
      else if (lateUpdate)
        await expect(
          operations.update(
            { kind: 'update', courseId, language: 'es' },
            { ...caller, signal: controller.signal },
          ),
        ).resolves.toBeNull()
      else if (failure === 'unreadable readback')
        await expect(write({ courseId, profile })).rejects.toMatchObject(
          code('dsh-learn/content-unavailable'),
        )
      else
        await expect(
          write({ courseId, profile }, { ...caller, signal: controller.signal }),
        ).resolves.toMatchObject({ preferences: profile })
      expect(invalidations).toEqual([
        { change: { topic: 'course', courseId, changeNumber: 2 }, courseReleased: true },
      ])
      if (failure === 'unreadable readback') records('learner_context').delete('profile')
      const updated = failure === 'update observer failure' || lateUpdate
      const preferences = updated ? { language: 'es' } : profile
      await expect(read(courseId)).resolves.toMatchObject({ preferences })
      expect(writeDraft.mock.calls.map(([table]) => table)).toEqual(['course_changes', 'courses'])
    } finally {
      observer.mockRestore()
      scope.mockRestore()
    }
  }),
)

/**
 * Provisional authority is not a course view or a related title; the proved sibling still works.
 * @param mounted The agent and panel surfaces sharing the pending record's native opening.
 */
async function expectActiveAuthorityHidden(
  mounted: Pick<MountedCourseFixture, 'operations' | 'caller' | 'learn'>,
) {
  const { operations, caller, learn } = mounted
  const unavailable = code('dsh-learn/storage-unavailable')
  await expect(operations.profileRead({ view: 'learner', courseId }, caller)).rejects.toMatchObject(
    unavailable,
  )
  await expect(operations.course({ view: 'course', courseId }, caller)).rejects.toMatchObject(
    unavailable,
  )
  await expect(learn.getCourse({ courseId })).rejects.toMatchObject(unavailable)
  await expect(learn.getProgram({ courseId })).rejects.toMatchObject(unavailable)
  await expect(learn.listCourses({})).resolves.toMatchObject({ total: 1 })
  const list = await operations.list({ view: 'list' }, caller)
  expect(JSON.stringify(list)).toContain('Confirmed sibling')
  expect(JSON.stringify(list)).not.toContain('Revised title')
  await expect(
    operations.course({ view: 'course', courseId: otherId }, caller),
  ).resolves.toMatchObject({
    texts: { title: 'Confirmed sibling' },
    conversations: [{ otherCourseTitles: [] }],
  })
  await expect(
    operations.link({ kind: 'link-conversation', role: 'additional', courseId: otherId }, caller),
  ).resolves.toMatchObject({ role: 'additional', otherCourseTitles: [] })
}

// Failure changes the same-opening writer observation or the erase report's read scope.
test.each([
  ['active', 'confirmed'],
  ['active', 'unknown'],
  ['draft', 'confirmed'],
  ['draft', 'unknown'],
] as const)('omits pending %s updates and keeps confirmed siblings (later ACK: %s)', (state, ack) =>
  fixture(async ({ ctx, operations, caller, records, writeDraft, learn }) => {
    ctx.provide('sessionQuery', {
      listSessions: () => Promise.resolve([{ header: { id: caller.agent.session.id } }]),
    })
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    if (state === 'active') {
      seedSavedCourse(records, courseId, 'Previous title', 'en')
      const sessionId = caller.agent.session.id
      for (const id of [courseId, otherId])
        records('conversation_links').set(conversationLinkKey(id, sessionId), {
          v: 1,
          owner: id,
          data: { courseId: id, sessionId, linkedAt: at },
        })
    }
    seedSavedCourse(records, otherId, 'Confirmed sibling', 'fr')
    const targetTable = state === 'active' ? 'courses' : 'learner_profiles'
    const entered = Promise.withResolvers<undefined>()
    const decision = Promise.withResolvers<undefined>()
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      if (table !== targetTable) return Promise.resolve()
      entered.resolve(undefined)
      return decision.promise
    })
    type Request = Parameters<registration.CourseOperations['learnerWrite']>[0]
    const set: Request = {
      kind: 'facts',
      actions: [{ action: 'set', value: { key: 'explanation-language', language: 'fr' } }],
    }
    const erase: Request = {
      kind: 'facts',
      actions: [{ action: 'erase', key: 'explanation-language' }],
    }
    await operations.learnerWrite(set, caller)
    const title = state === 'active' ? 'Revised title' : 'Geometry'
    const update = operations.update({ kind: 'update', courseId, title, language: 'fr' }, caller)
    const settled = Promise.resolve(update).catch((error: unknown) => error)
    await entered.promise
    try {
      if (state === 'active') await expectActiveAuthorityHidden({ operations, caller, learn })
      await expect(operations.learnerWrite(erase, caller)).resolves.toMatchObject({
        erasedStillUsedIn: ['Confirmed sibling'],
      })
    } finally {
      if (ack === 'unknown')
        decision.reject(
          Object.assign(new Error('Fixture lost acknowledgement'), { code: 'unknown-state' }),
        )
      else decision.resolve(undefined)
      await settled
    }
    if (ack === 'unknown') expect(await settled).toMatchObject(code('TOOL_OUTCOME_UNKNOWN'))
    else expect(await settled).toMatchObject({ texts: { title } })
    if (state === 'active') {
      const afterAckTitles = { unknown: [], confirmed: ['Revised title'] }[ack]
      await expect(
        operations.link(
          { kind: 'link-conversation', role: 'additional', courseId: otherId },
          caller,
        ),
      ).resolves.toMatchObject({ otherCourseTitles: afterAckTitles })
    }
    await operations.learnerWrite(set, caller)
    await expect(operations.learnerWrite(erase, caller)).resolves.toMatchObject({
      erasedStillUsedIn: ack === 'unknown' ? ['Confirmed sibling'] : [title, 'Confirmed sibling'],
    })
  }),
)

function holdAuthorityAcknowledgement({
  records,
  writeDraft,
}: Pick<MountedCourseFixture, 'records' | 'writeDraft'>) {
  const dispatched = Promise.withResolvers<undefined>()
  const ack = Promise.withResolvers<undefined>()
  writeDraft.mockImplementation((table, key, value) => {
    records(table).set(key, value)
    if (table !== 'courses') return Promise.resolve()
    dispatched.resolve(undefined)
    return ack.promise
  })
  return { dispatched: dispatched.promise, ack }
}

// Failure changes the related main reservation in canonical detail, not the related title.
test('keeps the proved main reservation over an unsettled sibling preference put', () =>
  fixture(async (mounted) => {
    const { operations, caller, records, setLive } = mounted
    const independent = {
      ...caller.agent,
      session: { ...caller.agent.session, id: linkedId as Agent['session']['id'] },
    }
    const { write } = learnerTools(mounted, independent)
    seedSavedCourse(records, otherId, 'Confirmed main course', 'ja')
    const linking = holdAuthorityAcknowledgement(mounted)
    await operations.link({ kind: 'link-conversation', role: 'additional', courseId }, caller)
    const read = () => operations.course({ view: 'course', courseId }, caller)
    const assigned = operations.link(
      { kind: 'link-conversation', role: 'main', courseId: otherId },
      caller,
    )
    await linking.dispatched
    try {
      await expect(read()).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
      setLive(independent)
      await expect(
        operations.course({ view: 'course', courseId }, { ...caller, agent: independent }),
      ).resolves.toMatchObject({ needsOwnConversation: false })
    } finally {
      setLive(caller.agent)
      linking.ack.resolve(undefined)
      await assigned
    }
    await expect(read()).resolves.toMatchObject({
      needsOwnConversation: true,
      conversations: [{ otherCourseTitles: ['Confirmed main course'] }],
    })
    const saving = holdAuthorityAcknowledgement(mounted)
    const result = write({ courseId: otherId, profile: { exampleContext: 'Geometry diagrams' } })
    const outcome = Promise.resolve(result).catch((problem: unknown) => problem)
    const sibling = { needsOwnConversation: true, conversations: [{ otherCourseTitles: [] }] }
    await saving.dispatched
    try {
      await expect(read()).resolves.toMatchObject(sibling)
    } finally {
      saving.ack.reject(Object.assign(new Error('Lost authority ACK'), { code: 'unknown-state' }))
      await outcome
    }
    expect(await outcome).toMatchObject(code('TOOL_OUTCOME_UNKNOWN'))
    await expect(read()).resolves.toMatchObject(sibling)
    await expect(
      operations.course({ view: 'course', courseId: otherId }, caller),
    ).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
  }))

// Failure changes the saved preference source, not draft readiness or its live defaults.
test('reports acknowledged draft overrides but not inherited values or coincident titles', () =>
  fixture(async ({ ctx, operations, caller, records, writeDraft }) => {
    ctx.provide('sessionQuery', {
      listSessions: () => Promise.resolve([{ header: { id: caller.agent.session.id } }]),
    })
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    const fallback = course(otherId)
    records('courses').set(otherId, {
      ...fallback,
      data: { ...fallback.data, title: 'Inherited only' },
    })
    const titleMatch = course(absentId)
    records('courses').set(absentId, {
      ...titleMatch,
      data: { ...titleMatch.data, title: 'Concise' },
    })
    const saved = emptyLearnerProfile(courseId)
    const ownPreferences = {
      ...saved.ownPreferences,
      exampleContext: 'Optics',
      readingLanguages: ['pt-BR'],
      formatLimits: { impossible: ['video'], inconvenient: [] },
    }
    records('learner_profiles').set(courseId, {
      v: 1,
      owner: courseId,
      data: { ...saved, ownPreferences, updatedAt: at },
    })
    records('learner_profiles').set(otherId, {
      v: 1,
      owner: otherId,
      data: { ...emptyLearnerProfile(otherId), updatedAt: at },
    })
    records('learner_profiles').set(absentId, { v: 2, owner: absentId, data: { ownPreferences } })
    writeDraft.mockImplementation((table, key, value) => {
      records(table).set(key, value)
      return Promise.resolve()
    })
    await operations.learnerWrite(
      {
        kind: 'facts',
        actions: [
          { action: 'set', value: { key: 'explanation-language', language: 'fr' } },
          { action: 'set', value: { key: 'explanation-detail', text: 'Concise' } },
          { action: 'set', value: { key: 'example-context', text: 'Optics' } },
          { action: 'set', value: { key: 'reading-languages', languages: ['pt-br'] } },
          {
            action: 'set',
            value: { key: 'format-limits', limits: { impossible: ['video'], inconvenient: [] } },
          },
        ],
      },
      caller,
    )
    await operations.update({ kind: 'update', courseId, language: 'fr', detail: 'Concise' }, caller)
    for (const key of [
      'explanation-language',
      'explanation-detail',
      'example-context',
      'reading-languages',
      'format-limits',
    ] as const) {
      const report = await operations.learnerWrite(
        { kind: 'facts', actions: [{ action: 'erase', key }] },
        caller,
      )
      expect(report).toMatchObject({ erasedStillUsedIn: ['Geometry'] })
    }
  }))

// Failure changes the learner composition and agent-only profile warnings, not native classification.
test('names an unreadable shared singleton without exposing keys or learner data to the tool or panel', () =>
  fixture(async ({ ctx, operations, caller, records, learn }) => {
    ctx.provide('sessionQuery', {
      listSessions: () => Promise.resolve([{ header: { id: caller.agent.session.id } }]),
    })
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    const stored = records('learner_context')
    stored.set('Synthetic private address', { v: 1, owner: '', data: 'Synthetic private value' })
    const list = await operations.list({ view: 'list' }, caller)
    expect(list.unreadableProfileRecords).toContainEqual({
      table: 'learner_context',
      key: '[invalid-key]',
      problem: 'damaged',
    })
    expect(JSON.stringify(list)).not.toContain('Synthetic private')
    const failure = {
      code: 'dsh-learn/content-unavailable',
      details: { entity: 'learner-context', id: '[redacted]', reason: 'record-damaged' },
    }
    await expect(operations.profileRead({ view: 'learner' }, caller)).rejects.toMatchObject(failure)
    await expect(
      operations.learnerWrite(
        { kind: 'facts', actions: [{ action: 'erase', key: 'age' }] },
        caller,
      ),
    ).rejects.toMatchObject(failure)
    const panel = await learn.listCourses({})
    expect(panel).not.toHaveProperty('unreadableProfileRecords')
    expect(JSON.stringify(panel)).not.toContain('Synthetic private')
    stored.clear()
    stored.set('profile', { v: 2, owner: '', data: 'Synthetic future value' })
    await expect(operations.profileRead({ view: 'learner' }, caller)).rejects.toMatchObject({
      ...failure,
      details: { ...failure.details, reason: 'record-newer' },
    })
    await expect(operations.list({ view: 'list' }, caller)).resolves.toMatchObject({
      unreadableProfileRecords: [
        { table: 'learner_context', key: 'profile', problem: 'newer-version' },
      ],
    })
  }))

// Failure changes course-tool-operations.ts: use the native preference or explicitly fall back to English.
test.for([
  { preference: 'sv', locale: 'sv', titles: ['Zoology', 'Ålgebra'] },
  { preference: 'qaa', locale: 'en', titles: ['Ålgebra', 'Zoology'] },
  { preference: 'sv_SE', locale: 'en', titles: ['Ålgebra', 'Zoology'] },
])('uses $locale for title sorting with native locale preference $preference', (entry) =>
  fixture(async ({ ctx, operations, caller, records }) => {
    const { createVolatile } = (await import(
      pathToFileURL(learnRequire.resolve('@deepseek-ai/cosmokit')).href
    )) as { createVolatile: (value: string) => { get(): string } }
    const effectiveConfig = { preference: createVolatile(entry.preference) }
    const locale = { fiber: { uid: 1, effectiveConfig } }
    ctx.provide('loader', { store: { include: { subtree: { store: { locale } } } } })

    const courses = records('courses')
    for (const [id, title] of [
      [courseId, 'Ålgebra'],
      [otherId, 'Zoology'],
    ] as const) {
      const row = course(id)
      courses.set(id, { ...row, data: { ...row.data, title } })
    }
    using list = vi.spyOn(agentList, 'listAgentCourses')
    const request = { view: 'list', sort: 'title' } as const
    const page = await operations.list(request, caller)
    expect(list).toHaveBeenCalledExactlyOnceWith(expect.any(Function), request, entry.locale)
    expect(page.items.map(({ title }) => title)).toStrictEqual(entry.titles)
  }),
)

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
    await expect(ops.list(list, { ...caller, signal: AbortSignal.abort() })).rejects.toMatchObject(
      code('ABORTED'),
    )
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
    await expect(
      ops.link({ kind: 'link-conversation', role: 'additional', courseId }, delegated),
    ).rejects.toMatchObject(code('dsh-learn/entity-not-found'))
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

    const describeSettings = vi.fn(() => {
      throw new Error('Unrelated settings failure')
    })
    ctx.provide('settings', { describe: describeSettings })
    const titleList = { ...list, sort: 'title' } as const
    await expect(ops.list(titleList, caller)).resolves.toMatchObject({ total: 1 })
    const get = vi.fn(() => {
      throw new Error('This is not a native volatile preference')
    })
    const effectiveConfig = { preference: { get } }
    const locale = { fiber: { uid: 1, effectiveConfig } }
    ctx.provide('loader', { store: { include: { subtree: { store: { locale } } } } })
    await expect(ops.list(titleList, caller)).resolves.toMatchObject({ total: 1 })
    expect(describeSettings).not.toHaveBeenCalled()
    expect(get).not.toHaveBeenCalled()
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
    await expect(ops.link({ ...link, courseId: absentId }, caller)).rejects.toMatchObject(
      code('dsh-learn/course-not-found'),
    )
    f.records('courses').set(otherId, { ...course(otherId), v: 50 })
    await expect(ops.link({ ...link, courseId: otherId }, caller)).rejects.toMatchObject(
      code('dsh-learn/content-unavailable'),
    )
    const linkKey = conversationLinkKey(courseId, linkedId)
    const futureLink = { v: 50, owner: courseId, data: null }
    f.records('conversation_links').set(linkKey, futureLink)
    const refusal = await Promise.resolve(ops.link(link, caller)).catch((error: unknown) => error)
    expect(refusal).toMatchObject(code('dsh-learn/content-unavailable'))
    assert(refusal instanceof Error)
    expect(refusal.message).toContain('"reason":"record-newer"')
    expect(f.records('conversation_links').get(linkKey)).toEqual(futureLink)
    f.records('conversation_links').delete(linkKey)
    state.eligible = true
    await expect(
      f.reading.replace({ courseId, stepId: otherId, openedAt: at }),
    ).rejects.toBeDefined()
    f.writeLastPlace.mockClear()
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
    await expect(f.learn.readAuthoredCourse(courseId)).resolves.toStrictEqual({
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
    expect(f.writeLastPlace).not.toHaveBeenCalled()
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

// Failure changes the composed last-place guard or the authored readback, not the queue primitive.
test('ordinary deletion remains readable but cancels last-place writes at queue admission', () =>
  fixture(async ({ learn, reading, records, pending, queue, writeLastPlace, cleanupUnknown }) => {
    const lastPlace = { courseId, stepId: otherId, openedAt: at }
    writeLastPlace.mockResolvedValue(undefined)
    await expect(reading.replace(lastPlace)).resolves.toStrictEqual({ kind: 'confirmed' })
    expect(writeLastPlace).toHaveBeenCalledExactlyOnceWith(courseId, {
      v: 1,
      owner: courseId,
      data: lastPlace,
    })
    writeLastPlace.mockClear()

    const held = Promise.withResolvers<undefined>()
    const turn = queue.within(courseId, () => held.promise)
    const replacement = { ...lastPlace, stepId: absentId }
    const blocked = reading.replace(replacement)
    const row = course(courseId)
    records('courses').set(courseId, {
      ...row,
      data: {
        ...row.data,
        state: 'deleting',
        deletion: { confirmedAt: at, sessionIds: [], lastFailure: null },
      },
    })
    pending.set(courseId, pendingCourse(courseId))
    held.resolve(undefined)
    await turn
    await expect(blocked).resolves.toStrictEqual({ kind: 'cancelled' })
    await expect(learn.readAuthoredCourse(courseId)).resolves.toStrictEqual({
      kind: 'deleting',
      courseId,
      changeNumber: 0,
      creationKey: 'fixture-course',
    })

    cleanupUnknown.add(courseId)
    pending.delete(courseId)
    await expect(reading.replace(replacement)).rejects.toMatchObject({
      outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
    })
    expect(writeLastPlace).not.toHaveBeenCalled()
  }))

// Failure changes caller signal forwarding in the composed last-place guard.
test('caller abort cancels a queued last-place write for a writable course', () =>
  fixture(async ({ reading, queue, writeLastPlace }) => {
    writeLastPlace.mockResolvedValue(undefined)
    const entered = Promise.withResolvers<undefined>()
    const held = Promise.withResolvers<undefined>()
    const turn = queue.within(courseId, () => {
      entered.resolve(undefined)
      return held.promise
    })
    await entered.promise
    const abort = new AbortController()
    const lastPlace = { courseId, stepId: otherId, openedAt: at }
    const replacement = reading.replace(lastPlace, undefined, abort.signal)
    abort.abort()
    held.resolve(undefined)
    await turn

    await expect(replacement).resolves.toStrictEqual({ kind: 'cancelled' })
    expect(writeLastPlace).not.toHaveBeenCalled()
  }))

// Failure changes host/index.ts: archive outcomes and native replies are separate from post-commit cleanup.
test('the composed discard returns the canonical answer and binds cleanup to a proved PTC append', () =>
  fixture(async (f) => {
    const { operations: ops, caller, state, ctx } = f
    const discard = { kind: 'course', courseId } as const
    state.outcome = { kind: 'course-changed' }
    await expect(ops.discard(discard, caller)).resolves.toMatchObject({ result: 'course-changed' })
    state.outcome = { kind: 'consequences-changed' }
    await expect(ops.discard(discard, caller)).resolves.toMatchObject({ result: 'course-changed' })
    state.outcome = { kind: 'no-answer', learnerText: 'Не сейчас' }
    await expect(ops.discard(discard, caller)).resolves.toEqual({
      result: 'no-answer',
      confirmationId: null,
      changeNumber: null,
      approvedParts: [],
      proposal: null,
      operation: null,
      queue: null,
      practice: null,
      processingEnvironment: null,
      gapChoice: null,
      learnerText: 'Не сейчас',
      failedSessions: [],
    })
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
    state.failCleanup = true
    f.records('courses').set(otherId, { ...course(otherId), v: 50 })
    f.records('conversation_links').set(conversationLinkKey(otherId, linkedId), {
      v: 1,
      owner: otherId,
      data: { courseId: otherId, sessionId: linkedId, linkedAt: at },
    })
    ctx.provide('sessionQuery', {
      listSessions: () => Promise.resolve([{ header: { id: linkedId } }]),
    })
    const archived: string[] = []
    ctx.provide('workspaceRegistry', {
      archivedSessionIds: archived,
      archiveSession: () => Promise.resolve(),
    })
    const shown: string[] = []
    const details: string[] = []
    let questionId: string | undefined
    ctx.provide('userQuestions', {
      ask: ({ questions }) => {
        const [first, archives] = questions
        assert(first)
        questionId = first.id
        details.push(first.detail)
        shown.push(...(archives?.options.map(({ label }) => label) ?? []))
        return Promise.resolve({ answers: [{ id: first.id, selected: ['Удалить курс'] }] })
      },
    } satisfies Questions)
    const { execution, reply, settle } = await f.start()
    const decided = await ops.discard(discard, execution)
    assert(questionId)
    expect(decided).toMatchObject({
      result: 'applied',
      confirmationId: questionId,
      changeNumber: null,
      approvedParts: ['main'],
    })
    expect(shown).toEqual(['1. «Без названия» — архивировать (общая беседа)'])
    f.publish(reply) // The root has not emitted its final result.
    expect(f.cleanup).not.toHaveBeenCalled()
    settle()
    ctx.emit('session/event', caller.agent.session, reply) // Not a real append publication.
    f.publish({ ...reply, data: { ...reply.data, turn: 2 } })
    f.publish({ ...reply, data: { ...reply.data, step: 2 } })
    f.publish({ ...reply, sourceEventSeqs: [] })
    const noSource = { ...reply }
    delete noSource.sourceEventSeqs
    f.publish(noSource)
    f.publish({ ...reply, sourceEventSeqs: [reply.seq] })
    f.publish({ ...reply, seq: (reply.seq - 1) as Reply['seq'] })
    f.publish({
      ...reply,
      data: { ...reply.data, message: { ...reply.data.message, toolCallId: caller.callId } },
    })
    f.publish({
      ...reply,
      data: { ...reply.data, message: { ...reply.data.message, isError: true } },
    })
    f.publish({
      ...reply,
      data: {
        ...reply.data,
        message: {
          ...reply.data.message,
          source: { kind: 'tool' as const, callId: caller.callId },
        },
      },
    })
    f.publish({ ...reply, surfaceOp: { op: 'replace', startSeq: reply.seq, endSeq: reply.seq } })
    expect(f.cleanup).not.toHaveBeenCalled()
    f.publish(reply)
    expect(f.cleanup).toHaveBeenCalledTimes(1)
    f.publish(reply)
    expect(f.cleanup).toHaveBeenCalledTimes(1)
    state.deferCleanup = true
    archived.push(linkedId)
    await expect(ops.discard({ ...discard, courseId: otherId }, caller)).resolves.toMatchObject({
      result: 'applied',
    })
    await expect(ops.discard(discard, caller)).resolves.toMatchObject({ result: 'applied' })
    expect(details.at(-1)).toContain('«Без названия» (общая беседа)')
    expect(f.cleanup).toHaveBeenCalledTimes(1)
    state.loseDecision = true
    const unknown = { ...discard, courseId: absentId }
    await expect(ops.discard(unknown, caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(f.learn.listCourses({})).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(ops.list({ view: 'list' }, caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(ops.discard(unknown, caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(
      ops.update({ kind: 'update', courseId: absentId, title: 'Do not replay' }, caller),
    ).rejects.toMatchObject(code('dsh-learn/storage-unavailable'))
  }))

test('both lists distinguish a lost final authority from durable deletion and addressed siblings', () =>
  fixture(async (f) => {
    f.cleanupUnknown.add(courseId)
    f.pending.set(courseId, pendingCourse(courseId))
    await expect(f.learn.listCourses({})).resolves.toMatchObject({ total: 0 })
    await expect(f.operations.list({ view: 'list' }, f.caller)).resolves.toMatchObject({ total: 0 })
    f.pending.delete(courseId)
    f.records('courses').delete(courseId)
    f.records('courses').set(otherId, { ...course(otherId), v: 50 })
    await expect(f.learn.listCourses({})).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(f.operations.list({ view: 'list' }, f.caller)).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(f.learn.getProgram({ courseId })).rejects.toMatchObject(
      code('dsh-learn/storage-unavailable'),
    )
    await expect(f.learn.getProgram({ courseId: absentId })).rejects.toMatchObject(
      code('dsh-learn/course-not-found'),
    )
    await expect(f.learn.getProgram({ courseId: otherId })).rejects.toMatchObject(
      code('dsh-learn/content-unavailable'),
    )
  }))

function approveFirst({ questions }: Parameters<Questions['ask']>[0]) {
  const first = questions[0]
  assert(first)
  return { answers: [{ id: first.id, selected: ['Удалить курс'] }] }
}

test('a late native reply cannot release a newer use of the same model call ID', () =>
  fixture(async (f) => {
    f.state.confirm = true
    f.ctx.provide('userQuestions', {
      ask: (request) => Promise.resolve(approveFirst(request)),
    } satisfies Questions)
    const request = { kind: 'course', courseId } as const
    const old = await f.start(false)
    await expect(f.operations.discard(request, old.execution)).resolves.toMatchObject({
      result: 'applied',
    })
    old.settle()
    f.publish({ type: 'step/end', seq: old.reply.seq, time: 0, data: { turn: 1, step: 1 } })
    f.publish(old.reply)
    f.publish({
      type: 'turn/end',
      seq: old.reply.seq,
      time: 0,
      data: { turn: 1, reason: { kind: 'interrupted' } },
    })
    f.publish(old.reply)
    assert(old.execution.toolStep)
    f.operations.prepareReplyStep?.(old.execution.agent.session, old.execution.toolStep)
    const next = await f.start(false, 2)
    f.state.duringFinish = () => {
      next.settle()
      f.publish(old.reply)
      expect(f.cleanup).not.toHaveBeenCalled()
      f.publish(next.reply)
      expect(f.cleanup).not.toHaveBeenCalled()
    }
    await expect(f.operations.discard(request, next.execution)).resolves.toMatchObject({
      result: 'applied',
    })
    expect(f.cleanup).toHaveBeenCalledOnce()
  }))

test.each([false, true])(
  'cleanup waits for a proved reply after earlier middleware granted approval (PTC: %s)',
  (ptc) =>
    fixture(async (f) => {
      f.state.confirm = true
      f.ctx.provide('userQuestions', {
        ask: (request) => Promise.resolve(approveFirst(request)),
      } satisfies Questions)
      const approved = await f.start(ptc, 1, 'delayed-approval')
      await expect(
        f.operations.discard({ kind: 'course', courseId }, approved.execution),
      ).resolves.toMatchObject({ result: 'applied' })
      expect(f.cleanup).not.toHaveBeenCalled()
      approved.settle()
      f.publish(approved.reply)
      expect(f.cleanup).toHaveBeenCalledOnce()
    }),
)

test.each([
  'different-tool',
  'invalid-arguments',
  'missing-model-step',
  'ambiguous-model-call',
  'substituted-model-reply',
] as const)('leaves cleanup to startup when the logged source is unproved (%s)', (mismatch) =>
  fixture(async (f) => {
    f.state.confirm = true
    f.ctx.provide('userQuestions', {
      ask: (request) => Promise.resolve(approveFirst(request)),
    } satisfies Questions)
    const unmatched = await f.start(false, 1, mismatch)
    const { callId, rootCallId, token, signal } = unmatched.execution
    f.ctx.emit(
      'tools/result',
      { name: 'learn_discard', arguments: {}, callId, rootCallId, token, signal },
      { isError: false, value: null, content: [] },
    )
    await expect(
      f.operations.discard({ kind: 'course', courseId }, unmatched.execution),
    ).resolves.toMatchObject({ result: 'applied' })
    unmatched.settle()
    f.publish(unmatched.reply)
    expect(f.cleanup).not.toHaveBeenCalled()
  }),
)

test.each([
  'duplicate call',
  'duplicate declaration',
  'different final token',
  'different step',
  'competing step',
  'competing execution',
] as const)('ambiguous or foreign native evidence leaves cleanup pending (%s)', (mismatch) =>
  fixture(async (f) => {
    f.state.confirm = true
    f.ctx.provide('userQuestions', {
      ask: (request) => Promise.resolve(approveFirst(request)),
    } satisfies Questions)
    const request = { kind: 'course', courseId } as const
    const foreignStep = f.modelStep()
    const independentToken = Symbol() as Caller['token']
    if (mismatch === 'competing step')
      f.operations.prepareReplyStep?.(f.caller.agent.session, foreignStep)
    const native = await f.start(false)
    if (mismatch === 'duplicate call') f.publish({ ...native.call, seq: native.reply.seq })
    if (mismatch === 'duplicate declaration')
      f.publish({ ...native.modelMessage, seq: native.reply.seq })
    const invocation =
      mismatch === 'different step'
        ? { ...native.execution, toolStep: foreignStep }
        : native.execution
    await expect(f.operations.discard(request, invocation)).resolves.toMatchObject({
      result: 'applied',
    })
    if (mismatch === 'competing execution')
      await expect(
        f.operations.discard(request, { ...invocation, token: independentToken }),
      ).resolves.toMatchObject({ result: 'applied' })
    if (mismatch === 'different final token') native.settle({ token: independentToken })
    else if (mismatch === 'different step') native.settle({ toolStep: foreignStep })
    else native.settle()
    f.publish(native.reply)
    expect(f.cleanup).not.toHaveBeenCalled()
  }),
)

test.each(['metadata', 'question'] as const)(
  'withdrawal during %s cannot become a native decision',
  (stage) =>
    fixture(async (f) => {
      f.state.confirm = true
      const enter = Promise.withResolvers<AbortSignal>()
      const proceed = Promise.withResolvers<undefined>()
      const ask = vi.fn<Questions['ask']>(async (request) => {
        enter.resolve(request.signal)
        await proceed.promise
        return approveFirst(request)
      })
      f.ctx.provide('userQuestions', { ask } satisfies Questions)
      if (stage === 'metadata') {
        f.ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
        f.ctx.provide('sessionQuery', {
          listSessions: async (signal: AbortSignal) => {
            enter.resolve(signal)
            await proceed.promise
            return []
          },
        })
      }
      const storeDrained = f.queue.signal
      const result = f.operations.discard({ kind: 'course', courseId }, f.caller)
      const active = await enter.promise
      try {
        await f.queue.dispose()
        expect(storeDrained.aborted).toBe(true)
        expect(active.aborted).toBe(true)
      } finally {
        proceed.resolve(undefined)
        await expect(result).rejects.toMatchObject(code('ABORTED'))
      }
      expect(ask).toHaveBeenCalledTimes(stage === 'question' ? 1 : 0)
      expect(f.cleanup).not.toHaveBeenCalled()
    }),
)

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
    link(otherId, linkedId)
    const sibling = course(otherId)
    records('courses').set(otherId, { ...sibling, v: 50 })
    expect(await ops.hasCourseLink(linkedId as Agent['session']['id'], signal)).toBe(false)
    records('courses').set(otherId, {
      ...sibling,
      data: {
        ...sibling.data,
        state: 'deleting',
        deletion: { confirmedAt: at, sessionIds: [], lastFailure: null },
      },
    })
    expect(await ops.hasCourseLink(linkedId as Agent['session']['id'], signal)).toBe(false)
    records('courses').set(otherId, course(otherId))
    const { resumeDeletions, recoverNumberedPublications, captureLeftovers } = plan.steps
    assert(resumeDeletions && recoverNumberedPublications && captureLeftovers)
    await resumeDeletions(signal)
    expect(f.recover).toHaveBeenCalledExactlyOnceWith(signal)
    expect([...recoverNumberedPublications.courses()]).not.toContain(courseId)
    expect([...recoverNumberedPublications.courses()]).toContain(otherId)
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
    const removeLeftovers = await captureLeftovers({ canChangeCourse: () => true }, signal)
    await removeLeftovers(signal)
    expect(capture).toHaveBeenCalledOnce()
    expect(remove).not.toHaveBeenCalled()
  }))
