import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { expect } from 'vitest'

import { apply } from '../../../packages/learn/src/host/index.ts'
import {
  nativeDomain,
  openNativeDomain,
} from '../../../packages/learn/src/host/storage/native-domain.ts'
import type { StoreReadiness } from '../../../packages/learn/src/host/storage/store-readiness.ts'
import { initializeProfile } from '../../fixtures/storage/course-crash-profile.ts'
import { type Context, withNativeStore } from './native-store.ts'

type Batch = Parameters<Context['tools']['execute']>[0]
export type Agent = NonNullable<Batch['agent']>
type Call = Batch['calls'][number]
type Session = Agent['session']
type Event = NonNullable<Session['currentBatchPublication']>
type ToolStep = NonNullable<Batch['toolStep']>
type TurnBoundary = Extract<Event, { type: 'turn/start' | 'step/start' | 'turn/end' }>
type Input = {
  [K in TurnBoundary['type']]: Omit<Extract<TurnBoundary, { type: K }>, 'seq' | 'time'>
}[TurnBoundary['type']]
type NativeTurns = { prepare(): ToolStep; end(): void; reset(): void }
const turns = new WeakMap<Agent, NativeTurns>()
type Plugin<T> = { default: new (ctx: Context) => T }
export type OpenStore = Awaited<ReturnType<typeof openNativeDomain>>
const resolve = createRequire(
  new URL('../../../packages/learn/package.json', import.meta.url),
).resolve
const load = async <T>(name: string) => (await import(pathToFileURL(resolve(name)).href)) as T

/**
 * @param ctx The native fixture that receives scalar turn publications.
 * @param id This chat's synthetic Session address.
 * @returns The Agent and the controlled committed boundaries, without running a model.
 */
function chat(ctx: Context, id: string) {
  const sessionId = id as Agent['session']['id']
  const selected = { provider: 'fixture-provider-label' } as NonNullable<
    ReturnType<Agent['model']['current']>
  >
  const committed: Event[] = []
  const session: Pick<
    Session,
    'id' | 'header' | 'requestHeader' | 'inheritedEventCount' | 'readEvents' | 'seq'
  > = {
    id: sessionId,
    header: { id: sessionId } as Session['header'],
    requestHeader: () => undefined,
    inheritedEventCount: 0 as Session['inheritedEventCount'],
    get seq() {
      return committed.length as Session['seq']
    },
    readEvents: (from, to) => Promise.resolve(committed.slice(from, to)),
  }
  const agent = {
    ctx,
    model: { current: () => selected } as Agent['model'],
    session: session as Session,
  } as Agent
  return {
    agent,
    publish: (event: Input) => {
      const accepted = { ...event, seq: committed.length as Event['seq'], time: 0 }
      committed.push(accepted)
      ctx.emit('session/event', agent.session, accepted)
    },
  }
}

/**
 * @param agent Chat whose native model step is about to execute a build tool.
 * @returns The declaration captured through the real native registry.
 */
export function buildModelStep(agent: Agent) {
  const driver = turns.get(agent)
  assert(driver)
  return driver.prepare()
}

/** @param agent Chat whose observed native turn ends without closing that chat. */
export function endBuildTurn(agent: Agent) {
  const driver = turns.get(agent)
  assert(driver)
  driver.end()
}

/**
 * @param ctx Mounted native tool registry.
 * @param agent The live chat that supplies tool visibility and call authority.
 * @param name Native tool under test.
 * @param request The operation DTO, before wrapping in the native request envelope.
 * @param step Whether to dispatch inside the current observed native model step.
 * @param signal The native caller's invocation lifetime.
 * @param callId Optional independent identifier for concurrent QA calls.
 * @returns The first result of one native material-chat dispatch.
 */
export async function call(
  ctx: Context,
  agent: Agent,
  name: string,
  request: object,
  step = name === 'learn_work_start',
  signal = new AbortController().signal,
  callId = name,
) {
  const modelStep = step ? { toolStep: buildModelStep(agent) } : {}
  const {
    results: [first],
  } = await ctx.tools.execute({
    agent,
    ...modelStep,
    calls: [
      { type: 'tool-call', id: callId as Call['id'], name, arguments: JSON.stringify({ request }) },
    ],
    signal,
  })
  assert(first)
  return first.result
}

/**
 * @param result The completed native dispatch.
 * @returns Its canonical native success value, including its answer.
 */
export function valueOf(result: Awaited<ReturnType<typeof call>>) {
  assert(!result.isError)
  const { value } = result
  assert(value && typeof value === 'object' && 'answer' in value)
  return value
}

/**
 * @param result The completed native dispatch.
 * @returns Its sole rendered text block delivered to the model.
 */
export function rendered(result: Awaited<ReturnType<typeof call>>) {
  assert.equal(result.content.length, 1)
  const [block] = result.content
  assert(block?.type === 'text')
  return block.text
}

/**
 * @param run Test body through native tool dispatch and the ordinary mounted Host.
 * @param beforeMount Optional native policy installed ahead of the Host's middleware.
 * @param installAnchor Explicit pinned installed CLI manifest for the opt-in live QA fixture.
 * @param prepare Optional synthetic-only database population before Host mounts; chats are new.
 */
export async function mounted(
  run: (
    ctx: Context,
    owner: Agent,
    sibling: Agent,
    home: string,
    store: OpenStore,
    withdrawOwner: () => void,
    reopen: () => Promise<OpenStore>,
  ) => Promise<void>,
  beforeMount?: (ctx: Context, home: string) => void,
  installAnchor?: string,
  prepare?: (home: string, store: OpenStore) => Promise<void>,
) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'learn-material-chat-')))
  const dir = join(home, 'profiles', 'test-profile')
  try {
    await initializeProfile(home)
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
      if (prepare) {
        const store = await openNativeDomain(facility, () => {})
        try {
          await prepare(home, store)
        } finally {
          await store.close()
        }
      }
      const tools = await load<Plugin<Context['tools']>>('@deepseek-ai/dsh-tools')
      const skills = await load<Plugin<Context['skills']>>('@deepseek-ai/dsh-skill')
      const { NativeToolRegistry, ToolStep: NativeStep } = await load<{
        NativeToolRegistry: new () => Parameters<Context['tools']['setRoot']>[0]
        ToolStep: { capture(tools: Context['tools'], agent: Agent): ToolStep }
      }>('@deepseek-ai/dsh-tools/pipeline')
      const ownerChat = chat(ctx, prepare ? randomUUID() : 'fixture-material-owner')
      const siblingChat = chat(ctx, prepare ? randomUUID() : 'fixture-material-sibling')
      const { agent: owner } = ownerChat
      const { agent: sibling } = siblingChat
      const agents = [owner, sibling]
      const get = (id: string) => agents.find(({ session }) => session.id === id)
      ctx.provide('sessions', {
        list: () => agents.map(({ session }) => session),
        get: (id: string) => get(id)?.session,
      })
      ctx.provide('agents', {
        list: () => agents,
        get,
      })
      ctx.provide('profileContext', {
        home,
        name: 'test-profile',
        dir,
        ...(installAnchor && { installAnchor }),
      })
      ctx.provide('sessionQuery', {
        listSessions: () =>
          Promise.resolve(agents.map(({ session }) => ({ header: session.header }))),
      })
      let render: ((params: { session: Session; toolStep: ToolStep }) => unknown) | undefined
      ctx.provide('systemPrompt', {
        tools: () => () => undefined,
        getSectionOrder: () => 0,
        section(spec: { text: typeof render | string }) {
          const text = spec.text
          if (typeof text !== 'function') return () => undefined
          render = text
          return () => {
            if (render === text) render = undefined
          }
        },
      })
      for (const { agent, publish } of [ownerChat, siblingChat]) {
        let turn = 0
        let step: ToolStep | undefined
        turns.set(agent, {
          prepare() {
            if (step) return step
            turn++
            ctx.emit('agent/status', { agent, status: 'running' })
            publish({ type: 'turn/start', data: { turn } })
            step = NativeStep.capture(ctx.tools, agent)
            render?.({ session: agent.session, toolStep: step })
            publish({ type: 'step/start', data: { turn, step: 1 } })
            return step
          },
          end() {
            assert(step)
            publish({ type: 'turn/end', data: { turn, reason: { kind: 'completed' } } })
            step = undefined
          },
          reset() {
            step = undefined
          },
        })
      }
      const infrastructure = ctx.plugin(async (scope) => {
        await scope.plugin(tools.default)
        await scope.plugin(skills.default)
      })
      await infrastructure
      ctx.tools.setRoot(new NativeToolRegistry())
      beforeMount?.(ctx, home)
      let mount = ctx.plugin({ apply })
      async function opened() {
        await mount
        const readiness = ctx.get('dshLearnStoreReadiness') as StoreReadiness
        expect(await readiness.wait()).toBe('ready')
        // The name is the exact specification applied by the mounted Learn Host.
        const store = facility.get(nativeDomain.name) as OpenStore | undefined
        assert(store)
        return store
      }
      try {
        await run(
          ctx,
          owner,
          sibling,
          home,
          await opened(),
          () => {
            agents.shift()
            ctx.emit('agent/disposed', { agent: owner })
          },
          async () => {
            await mount.dispose()
            for (const agent of agents) turns.get(agent)?.reset()
            mount = ctx.plugin({ apply })
            return opened()
          },
        )
      } finally {
        await mount.dispose()
        await infrastructure.dispose()
      }
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}
