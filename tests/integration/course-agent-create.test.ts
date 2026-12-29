import assert from 'node:assert/strict'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { expect, test } from 'vitest'

import { apply } from '../../packages/learn/src/host/index.ts'
import { courseRequests } from '../../packages/learn/src/host/library/tools/course-requests.ts'
import type { DshLearnService } from '../../packages/learn/src/host/rpc.ts'
import type { StoreReadiness } from '../../packages/learn/src/host/storage/store-readiness.ts'
import { courseId, initializeProfile } from '../fixtures/storage/course-crash-profile.ts'
import { type Context, withNativeStore } from './fixtures/native-store.ts'

type Batch = Parameters<Context['tools']['execute']>[0]
type Agent = NonNullable<Batch['agent']>
type ModelStep = NonNullable<Batch['toolStep']>
type Definition = NonNullable<ReturnType<Context['tools']['get']>>
type Execution = Parameters<Definition['execute']>[1]
type Event = NonNullable<Agent['session']['currentBatchPublication']>
type Plugin<T> = { default: new (ctx: Context) => T }
type Claim = { agent: Agent; turn: number; message: Agent['inbox']['nextTurn'][number] }
const resolve = createRequire(new URL('../../packages/learn/package.json', import.meta.url)).resolve
const load = async <T>(name: string) => (await import(pathToFileURL(resolve(name)).href)) as T
const title = 'Synthetic async iterators'
const write = 'learn_course_write'

async function call(
  ctx: Context,
  batch: Omit<Batch, 'calls'>,
  name: string,
  request: object,
  id: string,
) {
  const { results } = await ctx.tools.execute({
    ...batch,
    calls: [
      {
        type: 'tool-call',
        id: id as Batch['calls'][number]['id'],
        name,
        arguments: JSON.stringify({ request }),
      },
    ],
  })
  assert(results[0])
  return results[0].result
}

/**
 * Provide the normal mounted Learn adapter with isolated storage and controllable native input.
 * @param run Test body that runs while the ordinary Host store and registry remain mounted.
 * @param seed Existing Session evidence available before Learn activates, if any.
 */
async function mounted(
  run: (
    ctx: Context,
    chat: ReturnType<typeof chatEvents>,
    learn: DshLearnService,
    step: () => ModelStep,
    snapshot: () => unknown,
  ) => Promise<void>,
  seed?: (chat: ReturnType<typeof chatEvents>) => void,
) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'learn-create-')))
  const dir = join(home, 'profiles', 'test-profile')
  try {
    await initializeProfile(home)
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
      const toolsRequire = createRequire(resolve('@deepseek-ai/dsh-tools'))
      const agentRequire = createRequire(toolsRequire.resolve('@deepseek-ai/dsh-agent'))
      const prompt = (await import(
        pathToFileURL(agentRequire.resolve('@deepseek-ai/dsh-system-prompt')).href
      )) as Plugin<Context['systemPrompt']>
      const tools = await load<Plugin<Context['tools']>>('@deepseek-ai/dsh-tools')
      const skill = await load<Plugin<Context['skills']>>('@deepseek-ai/dsh-skill')
      const { NativeToolRegistry, ToolStep } = await load<{
        NativeToolRegistry: new () => Parameters<Context['tools']['setRoot']>[0]
        ToolStep: { capture(tools: Pick<Context['tools'], 'getAll'>, agent: Agent): ModelStep }
      }>('@deepseek-ai/dsh-tools/pipeline')
      const chat = chatEvents(ctx)
      let entered = seed !== undefined
      ctx.provide('sessions', {
        list: () => (entered ? [chat.agent.session] : []),
        get: (id: string) =>
          entered && chat.listed && id === chat.agent.session.id ? chat.agent.session : undefined,
      })
      ctx.provide('agents', {
        list: () => [chat.agent],
        get: (id: string) => (id === chat.agent.session.id ? chat.agent : undefined),
      })
      ctx.provide('profileContext', { home, name: 'test-profile', dir })
      ctx.provide('sessionQuery', { listSessions: () => chat.profileRead() })
      ctx.provide('workspaceRegistry', { archivedSessionIds: chat.archived })
      ctx.provide('sessionProjections', {
        register: () => Promise.resolve({ stateOf: () => undefined }),
        getProjectionsFromCache: () => undefined,
      })
      const infrastructure = ctx.plugin(async (scope) => {
        await scope.plugin(prompt.default)
        await scope.plugin(tools.default)
        await scope.plugin(skill.default)
      })
      await infrastructure
      ctx.tools.setRoot(new NativeToolRegistry())
      seed?.(chat)
      const mount = ctx.plugin({ apply })
      try {
        await mount
        if (!entered) {
          entered = true
          ctx.emit('session/created', chat.agent.session)
        }
        const readiness = ctx.get('dshLearnStoreReadiness') as StoreReadiness
        expect(await readiness.wait()).toBe('ready')
        const learn = ctx.get('dshLearn') as DshLearnService
        const store = facility.get('dsh_learn')
        assert(store)
        const snapshot = () =>
          ['learner_profiles', 'conversation_links', 'courses'].map((table) => [
            ...store.table(table).entries(),
          ])
        await run(ctx, chat, learn, () => ToolStep.capture(ctx.tools, chat.agent), snapshot)
      } finally {
        entered = false
        ctx.emit('session/disposed', chat.agent.session)
        await mount.dispose()
        await infrastructure.dispose()
      }
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}

/**
 * @param ctx Fixture context dispatching the scalar Session publications.
 * @returns One chat and its committed control-event snapshots, without inspecting message bodies.
 */
function chatEvents(ctx: Context) {
  const committed: Event[] = []
  let deferredProof: Promise<void> | undefined
  const id = 'synthetic-current-chat' as Agent['session']['id']
  const session = {
    id,
    header: { id },
    requestHeader: () => undefined,
    get seq() {
      return committed.length as Agent['session']['seq']
    },
    currentBatchPublication: undefined,
    readEvents(from: number, to: number) {
      const snapshot = committed.slice(from, to)
      const proof = deferredProof
      deferredProof = undefined
      return Promise.resolve(proof).then(() => snapshot)
    },
  } as Agent['session']
  const agent = {
    ctx,
    model: { current: () => undefined },
    session,
  } as Agent
  return {
    agent,
    listed: true,
    archived: Array<Agent['session']['id']>(),
    profileRead: () => Promise.resolve([{ header: agent.session.header }]),
    deferProof: (pending: Promise<void>) => {
      deferredProof = pending
    },
    dispute(event: Event) {
      ctx.emit('session/event', agent.session, event)
    },
    publish(
      event: {
        [K in Event['type']]: Omit<Extract<Event, { type: K }>, 'seq' | 'time'>
      }[Event['type']],
    ) {
      const accepted = Object.freeze({ ...event, seq: committed.length as Event['seq'], time: 0 })
      committed.push(accepted)
      this.dispute(accepted)
      return accepted
    },
    message(id: string) {
      const message = {
        role: 'user',
        id: id as Claim['message']['id'],
        source: { kind: 'user' },
        content: [{ type: 'text', text: 'Synthetic turn body, not course data.' }],
      } satisfies Claim['message']
      return message
    },
    claim(turn: number, id: string, owner = agent) {
      ctx.emit('agent/inbox/claimed', { agent: owner, turn, message: this.message(id) })
    },
  }
}

// Failure changes the mounted write variant and the opening-message adapter, not native dispatch.
test('creates and repeats one draft from the same claimed opener and returns canonical detail', async () => {
  await mounted(async (ctx, chat, learn, step) => {
    const { agent } = chat
    const signal = new AbortController().signal
    const read = (request: object) =>
      call(ctx, { agent, signal }, 'learn_course_read', request, 'read')
    expect(await read({ view: 'list' })).toMatchObject({ isError: false })
    expect(
      await call(
        ctx,
        { agent, signal },
        write,
        { kind: 'link-conversation', role: 'main', courseId },
        'existing-main',
      ),
    ).toMatchObject({ isError: false })
    const before = await learn.listCourses({})
    chat.publish({ type: 'turn/start', data: { turn: 1 } })
    chat.publish({
      type: 'agent/inbox/spliced',
      data: { target: 'next-turn', start: 0, removedCount: 1, inserted: [] },
    })
    chat.claim(1, 'synthetic-turn-opener')
    const toolStep = step()
    await ctx.systemPrompt.assemble({ session: agent.session, toolStep })
    chat.publish({ type: 'step/start', data: { turn: 1, step: 1 } })
    const create = (id: string) =>
      call(ctx, { agent, signal, toolStep }, 'learn_course_write', { kind: 'create', title }, id)
    const first = await create('first-call')
    expect(first.isError ? first.error.info?.code : null).toBeNull()
    expect(first).toMatchObject({
      isError: false,
      value: {
        nextCursor: null,
        answer: {
          texts: { title },
          state: 'draft',
          changeNumber: 0,
          preferences: null,
          rules: null,
          missingForPlan: ['goal', 'explanation-language', 'materials', 'diagnostic'],
          needsOwnConversation: true,
          conversations: [{ role: 'additional' }],
        },
      },
    })
    assert(
      !first.isError && first.value && typeof first.value === 'object' && 'answer' in first.value,
    )
    const { answer } = first.value
    assert(answer && typeof answer === 'object' && 'courseId' in answer)
    expect(first.content).toHaveLength(1)
    const [block] = first.content
    assert(block?.type === 'text')
    expect(block.text).toMatch(/^learn_course_write:create done\./u)
    expect(block.text).not.toContain('synthetic-turn-opener')
    expect(block.text).not.toContain('Synthetic turn body')
    chat.publish({ type: 'step/end', data: { turn: 1, step: 1 } })
    chat.publish({
      type: 'agent/inbox/spliced',
      data: { target: 'next-step', start: 0, removedCount: 1, inserted: [] },
    })
    chat.claim(1, 'later-steering-message')
    const laterModel = step()
    await enter(ctx, chat, laterModel, 1, 2)
    expect(
      await call(
        ctx,
        { agent, signal, toolStep: laterModel },
        write,
        { kind: 'create', title },
        'different-call',
      ),
    ).toMatchObject({ isError: false, value: { answer } })
    expect(await read({ view: 'course', courseId: answer.courseId })).toMatchObject({
      isError: false,
      value: { answer },
    })
    expect(await read({ view: 'course', courseId })).toMatchObject({
      value: { answer: { conversations: [{ role: 'main' }] } },
    })
    expect(await read({ view: 'list', state: 'draft', search: title })).toMatchObject({
      value: { answer: { total: 1 } },
    })
    expect(await learn.listCourses({})).toEqual(before)
    const stream = learn.watchChanges({ after: null })[Symbol.asyncIterator]()
    try {
      expect(await stream.next()).toMatchObject({ value: { cursor: { sequence: 0 } } })
    } finally {
      await stream.return?.()
    }
  })
})

/**
 * Exercise the mounted request boundary without another native batch.
 * @param ctx Registry that exposes the already admitted write tool.
 * @param agent Chat owning the test invocation.
 * @param toolStep Native model-step token, optionally absent like a standalone call.
 * @param signal Invocation lifetime, optionally cancelled during preflight.
 * @returns A substituted body invocation with a typed execution context.
 */
function substitute(
  ctx: Context,
  agent: Agent,
  toolStep?: ModelStep,
  signal = new AbortController().signal,
) {
  const definition = ctx.tools.get(write, agent)
  assert(definition)
  const callId = 'synthetic-invocation' as Execution['callId']
  const args = { request: { kind: 'create', title } }
  const exec: Execution = {
    name: write,
    arguments: args,
    agent,
    signal,
    ...(toolStep && { toolStep }),
    callId,
    rootCallId: callId,
    token: Symbol() as Execution['token'],
    deferContext() {},
    concludeTurn() {},
  }
  return () => definition.execute(args, exec)
}

/**
 * Commit the model step after Learn's prompt contribution has observed its opaque token.
 * @param ctx Prompt owner wired to the mounted Learn adapter.
 * @param chat Chat whose Session publishes the step boundary.
 * @param toolStep Exact token that the host offers as the model's declarations.
 * @param turn Owning turn number.
 * @param step Position within the turn.
 */
async function enter(
  ctx: Context,
  chat: ReturnType<typeof chatEvents>,
  toolStep: ModelStep,
  turn: number,
  step = 1,
) {
  await ctx.systemPrompt.assemble({ session: chat.agent.session, toolStep })
  chat.publish({ type: 'step/start', data: { turn, step } })
}

// Failure changes course-opening-message.ts, or the preflight ordering of course-tool-operations.ts.
test('create refuses stale or missing native evidence, cancellation, and a chat no longer in the profile', async () => {
  await mounted(async (ctx, chat, _learn, step, snapshot) => {
    const { agent } = chat
    await call(
      ctx,
      { agent, signal: new AbortController().signal },
      'learn_course_read',
      { view: 'list' },
      'admit',
    )
    const before = snapshot()
    const refused = { code: 'dsh-learn/storage-unavailable' }
    const unavailable = {
      code: 'dsh-learn/entity-not-found',
      message:
        'dsh-learn/entity-not-found: The requested item is unavailable. Next: use an available chat in the current DSH profile. Details: {"entity":"conversation","id":"[redacted]"}',
    }
    await expect(substitute(ctx, agent)()).rejects.toMatchObject(refused)
    const foreign = chatEvents(ctx).agent
    await ctx.systemPrompt.assemble({ session: foreign.session, toolStep: step() })
    chat.claim(1, 'another-chat', foreign)
    chat.claim(1, 'no-open-turn')
    chat.publish({ type: 'turn/start', data: { turn: 1 } })
    chat.publish({
      type: 'agent/inbox/spliced',
      data: { target: 'next-step', start: 0, removedCount: 1, inserted: [] },
    })
    chat.claim(2, 'wrong-turn')
    const withoutOpening = step()
    chat.publish({ type: 'step/end', data: { turn: 2, step: 1 } })
    await enter(ctx, chat, withoutOpening, 1)
    await expect(substitute(ctx, agent, withoutOpening)()).rejects.toMatchObject(refused)
    chat.publish({ type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } })
    chat.publish({ type: 'turn/start', data: { turn: 2 } })
    chat.publish({
      type: 'agent/inbox/spliced',
      data: { target: 'next-step', start: 0, inserted: [chat.message('queued-steering')] },
    })
    chat.publish({
      type: 'agent/inbox/spliced',
      data: { target: 'next-step', start: 0, removedCount: 1, inserted: [], outcome: 'canceled' },
    })
    const claimedSplice = chat.publish({
      type: 'agent/inbox/spliced',
      data: { target: 'next-step', start: 0, removedCount: 1, inserted: [] },
    })
    chat.dispute(claimedSplice)
    chat.claim(2, 'sole-claimed-message')
    const liveStep = step()
    await ctx.systemPrompt.assemble({ session: agent.session, toolStep: liveStep })
    // Same Session and exact live tail index, but not the committed event at that index.
    const fabricated = {
      type: 'step/start',
      seq: claimedSplice.seq,
      time: 0,
      data: { turn: 2, step: 1 },
    } as const
    chat.dispute(fabricated)
    chat.dispute({ ...fabricated, seq: (claimedSplice.seq + 1) as Event['seq'] })
    await expect(substitute(ctx, agent, liveStep)()).rejects.toMatchObject(refused)
    chat.publish({ type: 'step/start', data: { turn: 1, step: 1 } })
    chat.publish({ type: 'step/start', data: { turn: 2, step: 3 } })
    await expect(substitute(ctx, agent, liveStep)()).rejects.toMatchObject(refused)
    await enter(ctx, chat, liveStep, 2)
    await expect(substitute(ctx, agent, withoutOpening)()).rejects.toMatchObject(refused)
    const listSessions = chat.profileRead
    const controller = new AbortController()
    chat.profileRead = () => {
      controller.abort()
      return listSessions()
    }
    await expect(substitute(ctx, agent, liveStep, controller.signal)()).rejects.toMatchObject({
      name: 'AbortError',
    })
    chat.profileRead = () => Promise.resolve([])
    await expect(substitute(ctx, agent, liveStep)()).rejects.toMatchObject(unavailable)
    chat.profileRead = listSessions
    chat.archived.push(agent.session.id)
    await expect(substitute(ctx, agent, liveStep)()).rejects.toMatchObject(unavailable)
    chat.archived.pop()
    chat.listed = false
    await expect(substitute(ctx, agent, liveStep)()).rejects.toMatchObject(refused)
    chat.listed = true
    chat.publish({ type: 'step/end', data: { turn: 2, step: 1 } })
    await expect(substitute(ctx, agent, liveStep)()).rejects.toMatchObject(refused)
    await enter(ctx, chat, liveStep, 2, 2)
    await expect(substitute(ctx, agent, liveStep)()).rejects.toMatchObject(refused)
    chat.publish({ type: 'turn/end', data: { turn: 2, reason: { kind: 'completed' } } })
    chat.publish({ type: 'turn/start', data: { turn: 3 } })
    chat.publish({
      type: 'agent/inbox/spliced',
      data: { target: 'next-step', start: 0, removedCount: 2, inserted: [] },
    })
    chat.claim(3, 'ambiguous-first-steering')
    chat.claim(3, 'ambiguous-second-steering')
    const ambiguous = step()
    await enter(ctx, chat, ambiguous, 3)
    await expect(substitute(ctx, agent, ambiguous)()).rejects.toMatchObject(refused)
    chat.publish({ type: 'turn/end', data: { turn: 3, reason: { kind: 'completed' } } })
    chat.publish({ type: 'turn/start', data: { turn: 4 } })
    chat.publish({
      type: 'agent/inbox/spliced',
      data: { target: 'next-turn', start: 0, removedCount: 1, inserted: [] },
    })
    chat.claim(4, 'opener-with-conflicting-model-steps')
    const firstModel = step()
    const secondModel = step()
    await ctx.systemPrompt.assemble({ session: agent.session, toolStep: firstModel })
    await enter(ctx, chat, secondModel, 4)
    await expect(substitute(ctx, agent, secondModel)()).rejects.toMatchObject(refused)
    chat.publish({ type: 'turn/end', data: { turn: 4, reason: { kind: 'completed' } } })
    chat.publish({ type: 'turn/start', data: { turn: 5 } })
    chat.publish({
      type: 'agent/inbox/spliced',
      data: { target: 'next-turn', start: 0, removedCount: 1, inserted: [] },
    })
    chat.claim(5, 'claimed-by-another-agent', { ...agent })
    const otherOwner = step()
    await enter(ctx, chat, otherOwner, 5)
    await expect(substitute(ctx, agent, otherOwner)()).rejects.toMatchObject(refused)
    const result = await call(
      ctx,
      { agent, signal: new AbortController().signal },
      'learn_course_read',
      { view: 'list', state: 'draft', search: title },
      'inspect',
    )
    expect(result).toMatchObject({ value: { answer: { total: 0 } } })
    // Agent registry withdrawal may lag behind the Session lifetime.
    chat.listed = false
    ctx.emit('session/disposed', agent.session)
    const afterDisposal = step()
    await ctx.systemPrompt.assemble({ session: agent.session, toolStep: afterDisposal })
    await expect(substitute(ctx, agent, afterDisposal)()).rejects.toMatchObject(refused)
    expect(snapshot()).toEqual(before)
  })
})

// Failure changes Learn's refusal when newer Session evidence interrupts an in-flight lookup.
test('revokes an opening when its step closes while committed evidence is being checked', async () => {
  await mounted(async (ctx, chat, _learn, step, snapshot) => {
    const { agent } = chat
    await call(
      ctx,
      { agent, signal: new AbortController().signal },
      'learn_course_read',
      { view: 'list' },
      'admit',
    )
    const before = snapshot()
    chat.publish({ type: 'turn/start', data: { turn: 1 } })
    chat.publish({ type: 'session/end-seed', data: {} })
    chat.publish({
      type: 'agent/inbox/spliced',
      data: { target: 'next-turn', start: 0, removedCount: 1, inserted: [] },
    })
    chat.claim(1, 'opening-before-step-close')
    const prepared = step()
    const verification = Promise.withResolvers<undefined>()
    chat.deferProof(verification.promise)
    await enter(ctx, chat, prepared, 1)
    const invoking = substitute(ctx, agent, prepared)().catch((error: unknown) => error)
    // Let the dispatch start its evidence lookup, which cannot complete until we settle the proof.
    await new Promise<void>((resolve) => setImmediate(resolve))
    chat.deferProof(Promise.reject(new Error('Synthetic close evidence unavailable')))
    chat.publish({ type: 'step/end', data: { turn: 1, step: 1 } })
    verification.resolve(undefined)
    expect(await invoking).toMatchObject({ code: 'dsh-learn/storage-unavailable' })
    // The failed close proof cannot leave the formerly active step eligible for another call.
    await expect(substitute(ctx, agent, prepared)()).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
    })
    expect(snapshot()).toEqual(before)
  })
})

// Failure changes the opening adapter's activation watermark, not replay in native storage.
test('does not adopt an already-open turn from its exact pre-mount event', async () => {
  let prior: Event | undefined
  await mounted(
    async (ctx, chat, _learn, step, snapshot) => {
      const { agent } = chat
      await call(
        ctx,
        { agent, signal: new AbortController().signal },
        'learn_course_read',
        { view: 'list' },
        'admit',
      )
      const before = snapshot()
      assert(prior)
      chat.dispute(prior)
      chat.publish({
        type: 'agent/inbox/spliced',
        data: { target: 'next-turn', start: 0, removedCount: 1, inserted: [] },
      })
      chat.claim(1, 'a-claim-in-the-already-open-turn')
      const prepared = step()
      await enter(ctx, chat, prepared, 1)
      await expect(substitute(ctx, agent, prepared)()).rejects.toMatchObject({
        code: 'dsh-learn/storage-unavailable',
      })
      expect(snapshot()).toEqual(before)
    },
    (chat) => {
      prior = chat.publish({ type: 'turn/start', data: { turn: 1 } })
    },
  )
})

// Failure changes course-requests.ts, not the native validator's generic error formatter.
test('decodes only create and its bounded working title without passing unknown input to a write', () => {
  const decode = (request: object) =>
    courseRequests.write.execute({ request }, (accepted) => accepted)
  expect(decode({ kind: 'create', title: 'X' })).toEqual({ kind: 'create', title: 'X' })
  expect(decode({ kind: 'create', title: '🧪'.repeat(200) })).toMatchObject({ kind: 'create' })
  for (const [extra, path, reason, limit] of [
    [{ title: ' '.repeat(2) }, 'request.title', 'empty', null],
    [{ title: 'X'.repeat(201) }, 'request.title', 'too-long', 200],
    [{ title: 2 }, 'request.title', 'format', null],
    [{ sessionId: 'provided-identity' }, 'request.sessionId', 'unknown-value', null],
    [{ openingMessageId: 'provided-identity' }, 'request.*', 'unknown-value', null],
    [{ creationKey: 'provided-identity' }, 'request.*', 'unknown-value', null],
  ] as const) {
    expect(() => decode({ kind: 'create', title, ...extra })).toThrow(
      expect.objectContaining({
        code: 'dsh-learn/invalid-input',
        details: { issues: [{ path, reason, limit }] },
      }),
    )
  }
  expect(() => decode({ kind: 'create' })).toThrow(
    expect.objectContaining({
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'request.title', reason: 'required', limit: null }] },
    }),
  )
})
