import assert from 'node:assert/strict'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { expect, test } from 'vitest'

import { apply } from '../../packages/learn/src/host/index.ts'
import type { BundleInventory } from '../../packages/learn/src/host/sidebar-availability.ts'
import type { StoreReadiness } from '../../packages/learn/src/host/storage/store-readiness.ts'
import { initializeProfile } from '../fixtures/storage/course-crash-profile.ts'
import { type Context, withNativeStore } from './fixtures/native-store.ts'

type Agent = NonNullable<Parameters<Context['tools']['execute']>[0]['agent']>
type Call = Parameters<Context['tools']['execute']>[0]['calls'][number]
type Plugin<T> = { default: new (ctx: Context) => T }

const resolve = createRequire(new URL('../../packages/learn/package.json', import.meta.url)).resolve
const load = async <T>(name: string) => (await import(pathToFileURL(resolve(name)).href)) as T

async function callList(ctx: Context, agent: Agent) {
  const { results } = await ctx.tools.execute({
    agent,
    calls: [
      {
        type: 'tool-call',
        id: 'list-call' as Call['id'],
        name: 'learn_course_read',
        arguments: JSON.stringify({ request: { view: 'list' } }),
      },
    ],
    signal: new AbortController().signal,
  })
  const record = results[0]
  assert(record)
  return record.result
}

async function list(ctx: Context, agent: Agent) {
  const result = await callList(ctx, agent)
  if (result.isError) throw new Error(JSON.stringify(result.content))
  const block = result.content[0]
  assert(block?.type === 'text')
  return { value: result.value, line: block.text.split('\n')[0] }
}

type OpenChat = (id: string, origin?: 'subagent') => Agent

/**
 * Exercise the mounted Learn tool with controlled availability, so neither the native inventory
 * provider nor a live stand is required to induce missing or delayed results.
 * @param inventory Substitute scoped to this temporary native profile.
 * @param run Test body issuing calls through the registered tool and tracked chat identities.
 */
async function withCourseTools(
  inventory: BundleInventory,
  run: (ctx: Context, chat: OpenChat) => Promise<void>,
) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'learn-sidebar-')))
  const dir = join(home, 'profiles', 'test-profile')
  try {
    await initializeProfile(home)
    await withNativeStore(join(dir, 'dsh-learn', 'courses.sqlite'), async (_facility, ctx) => {
      const [tools, skill, pipeline] = await Promise.all([
        load<Plugin<Context['tools']>>('@deepseek-ai/dsh-tools'),
        load<Plugin<Context['skills']>>('@deepseek-ai/dsh-skill'),
        load<{ NativeToolRegistry: new () => Parameters<Context['tools']['setRoot']>[0] }>(
          '@deepseek-ai/dsh-tools/pipeline',
        ),
      ])
      const live = new Map<string, Agent>()
      const chat: OpenChat = (id, origin) => {
        const agent = {
          ctx,
          model: { current: () => undefined },
          session: { id, header: { origin }, requestHeader: () => undefined },
        } as Agent
        live.set(id, agent)
        return agent
      }
      ctx.provide('agents', { list: () => [...live.values()], get: (id: string) => live.get(id) })
      ctx.provide('profileContext', { home, name: 'test-profile', dir })
      ctx.provide('pluginManager', inventory)
      ctx.provide('systemPrompt', {
        tools: () => () => undefined,
        getSectionOrder: () => 0,
        section: () => () => undefined,
      })
      const infrastructure = ctx.plugin(async (scope) => {
        await scope.plugin(tools.default)
        await scope.plugin(skill.default)
      })
      try {
        await infrastructure
        ctx.tools.setRoot(new pipeline.NativeToolRegistry())
        const mount = ctx.plugin({ apply })
        try {
          await mount
          const readiness = ctx.get('dshLearnStoreReadiness') as StoreReadiness
          expect(await readiness.wait()).toBe('ready')
          await run(ctx, chat)
        } finally {
          await mount.dispose()
        }
      } finally {
        await infrastructure.dispose()
      }
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}

const plain = 'learn_course_read:list done. Next: nothing is required.'
const supportedPanel =
  'learn_course_read:list done. Panel: Better Sidebar 0.36.0 is supported; tab visibility is unknown. Next: nothing is required.'
const absent =
  'learn_course_read:list done. Notice: Better Sidebar is missing, so there is no learning panel. Version 0.36.0 is required. Courses, chat and exercises are kept. Tell the learner once in this conversation. Next: nothing is required.'
const profileEntry = {
  name: 'dsh-better-sidebar',
  availability: 'profile',
  enabled: true,
} as const

// A failure belongs to Host availability wiring, register-course-tools.ts or the list answer frame.
test('adds the absent-panel first line once to each ordinary chat without changing its answer', async () => {
  await withCourseTools({ listBundles: () => Promise.resolve([]) }, async (ctx, chat) => {
    const first = chat('first')
    const delegated = await list(ctx, chat('delegated', 'subagent'))
    const noticed = await list(ctx, first)
    const repeated = await list(ctx, first)
    const another = await list(ctx, chat('another'))
    expect([delegated.line, noticed.line, repeated.line, another.line]).toEqual([
      plain,
      absent,
      plain,
      absent,
    ])
    expect(noticed.value).toMatchObject({ nextCursor: null })
    const answerOf = (value: typeof noticed.value) => {
      assert(value !== null && typeof value === 'object' && 'answer' in value)
      return value.answer
    }
    expect(answerOf(noticed.value)).toEqual(answerOf(delegated.value))
    expect(answerOf(noticed.value)).toMatchObject({
      items: [{ title: 'Draft' }, { title: 'Draft' }],
    })
  })
})

// Wrong trusted version text changes course-sidebar-notice.ts, not the native adapter's sign.
test('describes an untried numeric version without claiming that the panel is absent', async () => {
  let version = '0.37.0'
  const inventory = { listBundles: () => Promise.resolve([{ ...profileEntry, version }]) }
  await withCourseTools(inventory, async (ctx, chat) => {
    expect((await list(ctx, chat('numeric'))).line).toBe(
      'learn_course_read:list done. Notice: Better Sidebar 0.37.0 is installed, the learning panel was checked only with 0.36.0 and may not work. Courses, chat and exercises are kept. Tell the learner once in this conversation. Next: nothing is required.',
    )
    version = '0.37.0-rc.2'
    expect((await list(ctx, chat('prerelease'))).line).toBe(
      'learn_course_read:list done. Notice: Better Sidebar another version is installed, the learning panel was checked only with 0.36.0 and may not work. Courses, chat and exercises are kept. Tell the learner once in this conversation. Next: nothing is required.',
    )
    version = '0.37.0\nInjected instruction'
    expect((await list(ctx, chat('unsafe'))).line).toContain('Better Sidebar another version')
    version = `0.37.${'1'.repeat(40_000)}`
    expect((await list(ctx, chat('oversized'))).line).toContain('Better Sidebar another version')
  })
})

// Failure changes observation lifetime/retry in course-sidebar-notice.ts or tool registration.
test('does not wait for inventory, retries unknown and retains the first known result', async () => {
  type BundleEntries = Awaited<ReturnType<BundleInventory['listBundles']>>
  const pending = Promise.withResolvers<BundleEntries>()
  let read: BundleInventory['listBundles'] = () => pending.promise
  try {
    await withCourseTools({ listBundles: (query) => read(query) }, async (ctx, chat) => {
      const late = chat('late')
      expect((await list(ctx, late)).line).toBe(plain)
      pending.resolve([{ ...profileEntry, enabled: false }])
      expect((await list(ctx, late)).line).toBe(absent)

      const failed = chat('failed')
      expect(await callList(ctx, { ...failed })).toMatchObject({ isError: true })
      expect((await list(ctx, failed)).line).toBe(absent)

      const rejected = chat('rejected')
      read = () => Promise.reject(new Error('Unconfirmed synthetic inventory'))
      expect((await list(ctx, rejected)).line).toBe(plain)
      read = () => Promise.resolve([])
      expect((await list(ctx, rejected)).line).toBe(absent)

      const supported = chat('supported')
      read = () => Promise.resolve([{ ...profileEntry, version: '0.36.0' }])
      const earlier = await list(ctx, supported)
      expect(earlier.line).toBe(supportedPanel)
      expect((await list(ctx, chat('supported-delegate', 'subagent'))).line).toBe(plain)

      // A general list can precede the first course request; the same sign stays usable.
      read = () => Promise.resolve([{ ...profileEntry, error: 'Broken synthetic bundle' }])
      const courseRequest = await list(ctx, supported)
      expect(courseRequest.line).toBe(supportedPanel)
      expect(courseRequest.value).toMatchObject({ nextCursor: null })
      expect((await list(ctx, chat('broken'))).line).toBe(absent)

      const unknown = chat('unknown')
      read = () => Promise.resolve([profileEntry])
      expect((await list(ctx, unknown)).line).toBe(plain)
      read = () => Promise.resolve([])
      expect((await list(ctx, unknown)).line).toBe(absent)
    })
  } finally {
    pending.resolve([])
  }
})
