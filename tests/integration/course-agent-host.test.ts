import assert from 'node:assert/strict'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { expect, test, vi } from 'vitest'

import * as finishing from '../../packages/learn/src/host/authoring/service/finish-course-deletion.ts'
import type { prepareCourseDeletionQuestion } from '../../packages/learn/src/host/authoring/tools/course-question.ts'
import { apply } from '../../packages/learn/src/host/index.ts'
import type { DshLearnService } from '../../packages/learn/src/host/rpc.ts'
import type { StoreReadiness } from '../../packages/learn/src/host/storage/store-readiness.ts'
import type { ChangeEvent } from '../../packages/learn/src/host/types.ts'
import {
  courseId,
  initializeProfile,
  publication,
} from '../fixtures/storage/course-crash-profile.ts'
import { type Context, withNativeStore } from './fixtures/native-store.ts'

type Agent = NonNullable<Parameters<Context['tools']['execute']>[0]['agent']>
type Call = Parameters<Context['tools']['execute']>[0]['calls'][number]
type Plugin<T> = { default: new (ctx: Context) => T }
type SessionEvent = NonNullable<ReturnType<Agent['session']['eventAt']>>
type ToolReply = Extract<SessionEvent, { type: 'tool/result' }>
type Questions = NonNullable<
  Parameters<typeof prepareCourseDeletionQuestion<Agent>>[0]['userQuestions']
>
const resolve = createRequire(new URL('../../packages/learn/package.json', import.meta.url)).resolve
const load = async <T>(name: string) => (await import(pathToFileURL(resolve(name)).href)) as T

async function call(
  ctx: Context,
  agent: Agent,
  name: string,
  request: object,
  id = name,
  signal = new AbortController().signal,
) {
  const { results } = await ctx.tools.execute({
    agent,
    calls: [
      { type: 'tool-call', id: id as Call['id'], name, arguments: JSON.stringify({ request }) },
    ],
    signal,
  })
  assert(results[0])
  return results[0].result
}

function reply(ctx: Context, agent: Agent, id: string) {
  const callId = id as Call['id']
  ctx.emit('session/event', agent.session, {
    type: 'tool/result',
    time: 0,
    seq: 1 as ToolReply['seq'],
    surfaceOp: 'append',
    data: {
      turn: 1,
      step: 1,
      message: {
        role: 'tool',
        id: 'tool-message' as ToolReply['data']['message']['id'],
        toolCallId: callId,
        source: { kind: 'tool', callId },
        content: [],
      },
    },
  })
}

async function deletion(
  ctx: Context,
  agent: Agent,
  learn: DshLearnService,
  stream: AsyncIterator<ChangeEvent>,
) {
  const archiveId = 'synthetic-archive-target'
  const archiveSession = vi.fn<(id: string) => Promise<void>>().mockRejectedValue(
    Object.assign(new Error('Synthetic activity refusal'), {
      name: 'WorkspaceActiveSessionError',
    }),
  )
  ctx.provide('sessionQuery', {
    listSessions: () => Promise.resolve([{ header: { id: archiveId } }]),
  })
  ctx.provide('workspaceRegistry', { archivedSessionIds: [], archiveSession })
  expect(
    await call(ctx, agent, 'learn_course_write', {
      kind: 'link-conversation',
      courseId,
      role: 'additional',
      sessionId: archiveId,
    }),
  ).toMatchObject({ isError: false })
  expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject({
    isError: false,
    value: { answer: { conversations: [{ sessionId: archiveId }] } },
  })

  let approve = false
  const prompt = Promise.withResolvers<undefined>()
  const respond = Promise.withResolvers<undefined>()
  const ask = vi.fn<Questions['ask']>(async ({ questions }) => {
    const [main, archives] = questions
    assert(main)
    if (!approve) return { answers: [{ id: main.id, selected: ['Оставить курс'] }] }
    const option = archives?.options[0]
    assert(archives && option)
    prompt.resolve(undefined)
    await respond.promise
    return {
      answers: [
        { id: main.id, selected: ['Удалить курс'] },
        { id: archives.id, selected: [option.label] },
      ],
    }
  })
  ctx.provide('userQuestions', { ask } satisfies Questions)
  const request = { kind: 'course', courseId }
  expect(await call(ctx, agent, 'learn_discard', request, 'decline')).toMatchObject({
    isError: false,
    value: { answer: { result: 'declined' } },
  })
  expect(archiveSession).not.toHaveBeenCalled()
  const opening = learn.watchChanges({ after: null })[Symbol.asyncIterator]()
  try {
    expect(await opening.next()).toMatchObject({ value: { cursor: { sequence: 3 } } })
  } finally {
    await opening.return?.()
  }
  approve = true
  const signal = new AbortController()
  const callId = 'approve-once'
  const confirming = call(ctx, agent, 'learn_discard', request, callId, signal.signal)
  try {
    await Promise.race([prompt.promise, confirming])
    expect(await call(ctx, agent, 'learn_discard', request, 'overlapping')).toMatchObject({
      isError: false,
      value: { answer: { result: 'no-answer' } },
    })
  } finally {
    respond.resolve(undefined)
  }
  const confirmed = await confirming
  expect(confirmed).toMatchObject({
    isError: false,
    value: {
      answer: {
        result: 'applied',
        failedSessions: [{ sessionId: archiveId, reason: 'conversation-active' }],
      },
    },
  })
  expect(archiveSession).toHaveBeenCalledExactlyOnceWith(archiveId)
  expect(await stream.next()).toMatchObject({
    value: { topic: 'course-removed', courseId, cursor: { sequence: 4 } },
  })
  expect(await stream.next()).toMatchObject({
    value: { topic: 'library', cursor: { sequence: 5 } },
  })
  await expect(learn.getProgram({ courseId })).rejects.toMatchObject({
    code: 'dsh-learn/course-deleting',
  })
  await expect(learn.listCourses({})).resolves.toMatchObject({ total: 0 })
  expect(await call(ctx, agent, 'learn_discard', request, 'repeat')).toMatchObject({
    isError: true,
    error: { info: { code: 'dsh-learn/course-deleting' } },
  })
  expect(ask).toHaveBeenCalledTimes(2)
  signal.abort()
  return callId
}

// A wiring or topic failure changes packages/learn/src/host/index.ts.
test('the mounted tools share one store, publish acknowledgements and release cleanup only after reply', async () => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'Learn agent Host ')))
  const dir = join(home, 'profiles', 'test-profile')
  const cleanup = vi
    .fn<() => Promise<{ kind: 'finished' }>>()
    .mockResolvedValue({ kind: 'finished' })
  const finish = finishing.finishCourseDeletion
  const substituted = vi
    .spyOn(finishing, 'finishCourseDeletion')
    .mockImplementation((repo, effects) => {
      const workflow = finish(repo, effects)
      return {
        ...workflow,
        async live(ack) {
          const result = await workflow.live(ack)
          return result.kind === 'ready' ? { ...result, cleanup } : result
        },
      }
    })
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
      let modelReadFails = false
      const agent = {
        ctx,
        model: {
          current: () => {
            if (modelReadFails) throw new Error('Unconfirmed synthetic readback')
            return undefined
          },
        },
        session: { id: 'course-agent', header: {}, requestHeader: () => undefined },
      } as Agent
      const agents = {
        list: () => [agent],
        get: (id) => (id === agent.session.id ? agent : undefined),
      } satisfies Pick<Context['agents'], 'get' | 'list'>
      const systemPrompt = {
        tools: () => () => undefined,
        getSectionOrder: () => 0,
        section: () => () => undefined,
      } satisfies Pick<Context['systemPrompt'], 'tools' | 'getSectionOrder' | 'section'>
      ctx.provide('agents', agents)
      ctx.provide('systemPrompt', systemPrompt)
      ctx.provide('profileContext', { home, name: 'test-profile', dir })
      const infrastructure = ctx.plugin(async (scope) => {
        await scope.plugin(tools.default)
        await scope.plugin(skill.default)
      })
      await infrastructure
      ctx.tools.setRoot(new pipeline.NativeToolRegistry())
      const mount = ctx.plugin({ apply })
      try {
        await mount
        const readiness = ctx.get('dshLearnStoreReadiness') as StoreReadiness
        expect(await readiness.wait()).toBe('ready')
        const learn = ctx.get('dshLearn') as DshLearnService
        await expect(
          learn.publishCourseContent(publication('Original geometry', 'Triangle', 0)),
        ).resolves.toEqual({ kind: 'confirmed', changeNumber: 1 })
        const stream = learn.watchChanges({ after: null })[Symbol.asyncIterator]()
        const opening = await stream.next()
        assert(!opening.done && opening.value.topic === 'opened')
        const list = await call(ctx, agent, 'learn_course_read', {
          view: 'list',
          search: 'geometry',
        })
        expect(list).toMatchObject({ isError: false, value: { answer: { total: 1 } } })
        const update = { kind: 'update', courseId, title: 'Revised geometry' }
        expect(await call(ctx, agent, 'learn_course_write', update)).toMatchObject({
          isError: false,
          value: { answer: { texts: { title: 'Revised geometry' } } },
        })
        expect(await call(ctx, agent, 'learn_course_write', update)).toMatchObject({
          isError: false,
        })
        const nextOpening = learn.watchChanges({ after: null })[Symbol.asyncIterator]()
        try {
          expect(await nextOpening.next()).toMatchObject({ value: { cursor: { sequence: 2 } } })
          expect(await stream.next()).toMatchObject({
            value: { topic: 'course', courseId, changeNumber: 2 },
          })
          modelReadFails = true
          expect(
            await call(ctx, agent, 'learn_course_write', {
              ...update,
              title: 'Saved without readback',
            }),
          ).toMatchObject({ isError: true })
          modelReadFails = false
          expect(await stream.next()).toMatchObject({
            value: { topic: 'course', courseId, changeNumber: 3 },
          })
          await expect(learn.listCourses({ search: 'Saved without' })).resolves.toMatchObject({
            total: 1,
          })
          const callId = await deletion(ctx, agent, learn, stream)
          expect(cleanup).not.toHaveBeenCalled()
          reply(ctx, agent, 'different-call')
          expect(cleanup).not.toHaveBeenCalled()
          reply(ctx, agent, callId)
          reply(ctx, agent, callId)
          expect(cleanup).toHaveBeenCalledExactlyOnceWith()
        } finally {
          await nextOpening.return?.()
          await stream.return?.()
        }
        expect(await ctx.skills.get('dsh-learn-course-management')).toBeDefined()
      } finally {
        await mount.dispose()
        expect(ctx.tools.getAll(agent).map(({ name }) => name)).toEqual([])
        await infrastructure.dispose()
      }
    })
  } finally {
    substituted.mockRestore()
    await rm(home, { recursive: true, force: true })
  }
})
