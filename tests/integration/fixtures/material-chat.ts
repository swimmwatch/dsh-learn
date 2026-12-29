import assert from 'node:assert/strict'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { expect } from 'vitest'

import { apply } from '../../../packages/learn/src/host/index.ts'
import {
  nativeDomain,
  type openNativeDomain,
} from '../../../packages/learn/src/host/storage/native-domain.ts'
import type { StoreReadiness } from '../../../packages/learn/src/host/storage/store-readiness.ts'
import { initializeProfile } from '../../fixtures/storage/course-crash-profile.ts'
import { type Context, withNativeStore } from './native-store.ts'

type Batch = Parameters<Context['tools']['execute']>[0]
export type Agent = NonNullable<Batch['agent']>
type Call = Batch['calls'][number]
type Session = Agent['session']
type Plugin<T> = { default: new (ctx: Context) => T }
export type OpenStore = Awaited<ReturnType<typeof openNativeDomain>>
const resolve = createRequire(
  new URL('../../../packages/learn/package.json', import.meta.url),
).resolve
const load = async <T>(name: string) => (await import(pathToFileURL(resolve(name)).href)) as T

function chat(ctx: Context, id: string) {
  const sessionId = id as Agent['session']['id']
  const selected = { provider: 'fixture-provider-label' } as NonNullable<
    ReturnType<Agent['model']['current']>
  >
  const session: Pick<
    Session,
    'id' | 'header' | 'requestHeader' | 'inheritedEventCount' | 'readEvents'
  > = {
    id: sessionId,
    header: { id: sessionId } as Session['header'],
    requestHeader: () => undefined,
    inheritedEventCount: 0 as Session['inheritedEventCount'],
    readEvents: () => Promise.resolve([]),
  }
  return {
    ctx,
    model: { current: () => selected } as Agent['model'],
    session: session as Session,
  } as Agent
}

/**
 * @param ctx Mounted native tool registry.
 * @param agent The live chat that supplies tool visibility and call authority.
 * @param name Native tool under test.
 * @param request The operation DTO, before wrapping in the native request envelope.
 * @returns The first result of one native material-chat dispatch.
 */
export async function call(ctx: Context, agent: Agent, name: string, request: object) {
  const {
    results: [first],
  } = await ctx.tools.execute({
    agent,
    calls: [
      { type: 'tool-call', id: name as Call['id'], name, arguments: JSON.stringify({ request }) },
    ],
    signal: new AbortController().signal,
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

/** @param run Test body through native tool dispatch and the ordinary mounted Host. */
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
) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'learn-material-chat-')))
  const dir = join(home, 'profiles', 'test-profile')
  try {
    await initializeProfile(home)
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (facility, ctx) => {
      const tools = await load<Plugin<Context['tools']>>('@deepseek-ai/dsh-tools')
      const skills = await load<Plugin<Context['skills']>>('@deepseek-ai/dsh-skill')
      const { NativeToolRegistry } = await load<{
        NativeToolRegistry: new () => Parameters<Context['tools']['setRoot']>[0]
      }>('@deepseek-ai/dsh-tools/pipeline')
      const owner = chat(ctx, 'fixture-material-owner')
      const sibling = chat(ctx, 'fixture-material-sibling')
      const agents = [owner, sibling]
      ctx.provide('agents', {
        list: () => agents,
        get: (id: string) => agents.find(({ session }) => session.id === id),
      })
      ctx.provide('profileContext', { home, name: 'test-profile', dir })
      ctx.provide('sessionQuery', {
        listSessions: () =>
          Promise.resolve(agents.map(({ session }) => ({ header: session.header }))),
      })
      ctx.provide('systemPrompt', {
        tools: () => () => undefined,
        getSectionOrder: () => 0,
        section: () => () => undefined,
      })
      const infrastructure = ctx.plugin(async (scope) => {
        await scope.plugin(tools.default)
        await scope.plugin(skills.default)
      })
      await infrastructure
      ctx.tools.setRoot(new NativeToolRegistry())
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
          },
          async () => {
            await mount.dispose()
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
