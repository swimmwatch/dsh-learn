import assert from 'node:assert/strict'

import { expect, test, vi } from 'vitest'

import type { BuildOperation } from '../../packages/learn/src/host/materials/model/knowledge-base.ts'
import { bindKnowledgeBaseRecords } from '../../packages/learn/src/host/materials/storage/knowledge-base-records.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { courseId, stepId } from '../fixtures/storage/course-crash-profile.ts'
import {
  type Agent,
  call,
  mounted,
  type OpenStore,
  rendered,
  valueOf,
} from './fixtures/material-chat.ts'
import type { Context } from './fixtures/native-store.ts'

const read = (ctx: Context, agent: Agent, request: object = {}) =>
  call(ctx, agent, 'learn_course_read', { view: 'operations', ...request })
const emptyPage = { items: [], total: 0, offset: 0, limit: 10, hasMore: false, details: null }

// Owns the closed native request and absence of any unaddressed build read.
test('validates exact filters without enumerating builds when the course is omitted', async () => {
  await mounted(async (ctx, agent, _sibling, _home, store) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    using table = vi.spyOn(store, 'table')
    expect(valueOf(await read(ctx, agent)).answer).toEqual(emptyPage)
    expect(valueOf(await read(ctx, agent, { offset: 39, limit: 50 })).answer).toEqual({
      ...emptyPage,
      offset: 39,
      limit: 50,
    })
    for (const [filters, issue] of [
      [{ moduleId: stepId }, { path: 'request.courseId', reason: 'required', limit: null }],
      [{ courseId: null }, { path: 'request.courseId', reason: 'format', limit: null }],
      [{ offset: -1 }, { path: 'request.offset', reason: 'too-small', limit: 0 }],
      [{ offset: 0.5 }, { path: 'request.offset', reason: 'not-integer', limit: null }],
      [{ limit: 0 }, { path: 'request.limit', reason: 'too-small', limit: 1 }],
      [{ limit: 51 }, { path: 'request.limit', reason: 'too-large', limit: 50 }],
      [{ limit: '1' }, { path: 'request.limit', reason: 'format', limit: null }],
      [{ sort: 'newest' }, { path: 'request.sort', reason: 'unknown-value', limit: null }],
      [{ search: 'draft' }, { path: 'request.search', reason: 'unknown-value', limit: null }],
    ] as const) {
      const denied = await read(ctx, agent, filters)
      expect(denied).toMatchObject({ error: { info: { code: 'dsh-learn/invalid-input' } } })
      expect(rendered(denied)).toContain(JSON.stringify(issue))
    }
    const absent = await read(ctx, agent, { operationId: courseId })
    expect(absent).toMatchObject({ error: { info: { code: 'dsh-learn/entity-not-found' } } })
    expect(rendered(absent)).toContain(JSON.stringify({ entity: 'operation', id: courseId }))
    expect(table).not.toHaveBeenCalled()
  })
})

const id = (number: number) => `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`
const day = (number: number) => `2026-01-0${String(number)}T00:00:00.000Z`
const safeModel: BuildOperation['subject']['model'] = {
  processorId: 'fixture-embedding',
  location: 'local',
  modelName: 'Fixture model',
}
const version = { materialId: id(80), materialVersion: 1 }
type State = 'running' | 'stopped' | 'failed' | 'done'
type Seeds = { number?: number; state?: State; createdAt?: string; owner?: string; label?: string }

/**
 * Seed admitted decisions independently of preview, start, or any result producer.
 * @param store The temporary profile opening.
 * @param sessionId The synthetic conversation that last requested the build.
 * @param overrides Distinct state, order, owner or framing input for the consumer case.
 * @returns The occupied operation payload for a controlled native acknowledgement.
 */
async function seed(store: OpenStore, sessionId: string, overrides: Seeds = {}) {
  const { number, state, createdAt, owner, label } = {
    number: 1,
    state: 'running' as const,
    createdAt: day(1),
    owner: courseId,
    label: 'Fragment',
    ...overrides,
  }
  const operationId = id(number)
  const completedAt = state === 'done' ? day(9) : null
  const ready = completedAt ? 2 : 0
  const failure: BuildOperation['failure'] =
    state === 'failed'
      ? { reason: 'storage-error', detail: 'private-storage-diagnostic', stepIds: [] }
      : null
  const envelope = (data: object) => ({ v: 1, owner, data: { courseId: owner, ...data } })
  const base = {
    baseNumber: number,
    model: safeModel,
    operationId,
    updatedAt: day(9),
    sources: [{ version, resultNumber: 1, fragmentCount: 65, indexedCount: 0 }],
    completedAt,
  }
  await store.table('knowledge_bases').put(`${owner}/${String(number)}`, envelope(base))
  for (const [partId, first, last] of [
    ['p0001', 0, 63],
    ['p0002', 64, 64],
  ] as const) {
    await store.table('processing_parts').put(
      `${operationId}/${partId}`,
      envelope({
        operationId,
        partId,
        version,
        locator: { kind: 'whole', label, start: null, end: null },
        fragmentRange: { resultNumber: 1, first, last },
        processingKind: 'search-data',
        processorId: 'fixture-embedding',
        state: partId === 'p0001' || ready ? 'read' : 'not-started',
        unreadReason: null,
        sends: [],
        repeatConfirmationId: null,
        contentFileId: null,
        imageFileIds: [],
        innerGaps: [],
        cost: null,
        updatedAt: day(9),
      }),
    )
  }
  const decision: BuildOperation = {
    updatedAt: day(9),
    courseId: owner,
    createdAt,
    operationId,
    baseNumber: number,
    kind: 'knowledge-base',
    subject: {
      kind: 'knowledge-base',
      model: safeModel,
      materials: [version],
      scope: 'Stored scope',
    },
    starts: [
      {
        sessionId,
        previewId: id(number + 100),
        requestedAt: createdAt,
        shown: 'Preview',
        planVersion: null,
        estimate: null,
      },
    ],
    state,
    stopReason: state === 'stopped' ? 'learner' : null,
    failure,
    executorSessionId: null,
    lessons: [],
    repairs: [],
    processingCounts: { ready, unfinished: 2 - ready, outcomeUnknown: 0, total: 2 },
    actualCost: null,
    outcome: state === 'done' ? { kind: 'knowledge-base' } : null,
    closure: null,
    finishedAt: completedAt,
  }
  await store.table('operations').put(operationId, envelope(decision))
  return decision
}

// Owns the consumer's scoping, page order, truthful states and addressed-only part projection.
test('projects acknowledged course builds in stable order without leaking list parts or foreign builds', async () => {
  await mounted(async (ctx, agent, sibling, _home, store) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    await seed(store, agent.session.id)
    await seed(store, agent.session.id, { number: 3, state: 'failed', createdAt: day(3) })
    await seed(store, agent.session.id, { number: 2, state: 'stopped', createdAt: day(3) })
    await seed(store, agent.session.id, { number: 4, state: 'done', createdAt: day(4) })
    await seed(store, sibling.session.id, { number: 5, owner: stepId })

    const reply = valueOf(await read(ctx, agent, { courseId, limit: 3 })).answer
    expect(reply).toMatchObject({
      total: 4,
      offset: 0,
      limit: 3,
      hasMore: true,
      details: null,
      items: [
        { operationId: id(2), state: 'stopped', stopReason: 'learner', allowedActions: ['resume'] },
        {
          operationId: id(3),
          state: 'failed',
          failureReason: 'storage-error',
          allowedActions: ['resume'],
        },
        { operationId: id(1), state: 'running', allowedActions: ['stop'] },
      ],
    })
    expect(JSON.stringify(reply)).not.toMatch(
      /parts|subject|percent|private-storage-diagnostic|p000[12]/u,
    )
    expect(
      valueOf(await read(ctx, sibling, { courseId, offset: 3, limit: 1 })).answer,
    ).toMatchObject({
      total: 4,
      offset: 3,
      limit: 1,
      hasMore: false,
      details: null,
      items: [{ operationId: id(4), state: 'done', allowedActions: [], executor: 'none' }],
    })
    expect(valueOf(await read(ctx, sibling, { courseId, offset: 40 })).answer).toEqual({
      ...emptyPage,
      total: 4,
      offset: 40,
    })
    expect(valueOf(await read(ctx, sibling, { courseId, moduleId: stepId })).answer).toEqual(
      emptyPage,
    )

    const request = { courseId, operationId: id(1), offset: 2 }
    const detail = valueOf(await read(ctx, agent, request)).answer
    const otherDetail = valueOf(await read(ctx, sibling, request)).answer
    expect(detail).toMatchObject({
      ...emptyPage,
      total: 1,
      offset: 2,
      details: {
        operationId: id(1),
        courseId,
        state: 'running',
        executor: 'this-conversation',
        allowedActions: ['stop'],
        createdAt: day(1),
        updatedAt: day(9),
        actualCost: null,
        partCounts: { ready: 1, unfinished: 1, outcomeUnknown: 0, total: 2 },
        parts: [
          {
            kind: 'processing',
            partId: 'p0002',
            version,
            state: 'not-started',
            locator: { kind: 'whole', label: 'Fragment', start: null, end: null },
            unreadReason: null,
            outcomeCheckable: null,
          },
        ],
      },
    })
    assert(detail && typeof detail === 'object' && 'details' in detail)
    assert(detail.details && typeof detail.details === 'object' && !Array.isArray(detail.details))
    expect(otherDetail).toEqual({
      ...detail,
      details: { ...detail.details, executor: 'other-conversation' },
    })
    const failed = valueOf(await read(ctx, sibling, { courseId, operationId: id(3) })).answer
    expect(failed).toMatchObject({
      details: {
        state: 'failed',
        allowedActions: ['resume'],
        failure: { reason: 'storage-error', detail: '', stepIds: [] },
      },
    })
    expect(JSON.stringify(otherDetail)).not.toMatch(
      /p0001|starts|fragmentRange|fixture-material-owner/u,
    )

    for (const [operationId, moduleId] of [
      [id(5), undefined],
      [id(6), undefined],
      [id(1), stepId],
    ]) {
      const missing = await read(ctx, sibling, { courseId, operationId, moduleId })
      expect(missing).toMatchObject({ error: { info: { code: 'dsh-learn/entity-not-found' } } })
      expect(rendered(missing)).toContain(JSON.stringify({ entity: 'operation', id: operationId }))
    }
    expect(await read(ctx, sibling, { courseId: id(90) })).toMatchObject({
      error: { info: { code: 'dsh-learn/course-not-found' } },
    })
    expect(await read(ctx, sibling, { courseId: id(90), operationId: id(1) })).toMatchObject({
      error: { info: { code: 'dsh-learn/entity-not-found' } },
    })
  })
})

const code = (code: string) => ({ isError: true, error: { info: { code } } })

async function markDeleting(store: OpenStore) {
  const courses = store.table('courses')
  const course = courses.get(courseId)
  assert(course && typeof course === 'object' && 'data' in course)
  assert(course.data && typeof course.data === 'object')
  await courses.put(courseId, {
    ...course,
    data: {
      ...course.data,
      state: 'deleting',
      deletion: { confirmedAt: day(9), sessionIds: [], lastFailure: null },
    },
  })
}

// Failure changes the consumer guard, not the writer's already-proven ACK/recovery behavior.
test('withholds visible operation bytes until acknowledgement and refuses contradictory result pins', async () => {
  await mounted(async (ctx, agent, sibling, _home, store) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    const operation = await seed(store, agent.session.id, { state: 'stopped' })
    const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
    const build = bindKnowledgeBaseRecords(store, writer, {
      pending: () => undefined,
      canChange: () => true,
    })
    const rows = store.table('operations')
    const put = rows.put.bind(rows)
    const visible = Promise.withResolvers<undefined>()
    const ack = Promise.withResolvers<undefined>()
    using intercepted = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      visible.resolve(undefined)
      await ack.promise
    })
    const decide = build.decide(
      { ...operation, state: 'running', stopReason: null },
      new AbortController().signal,
    )
    const request = { courseId, operationId: id(1) }
    await visible.promise
    try {
      expect(await read(ctx, sibling, request)).toMatchObject(code('dsh-learn/storage-unavailable'))
    } finally {
      ack.resolve(undefined)
      await decide
    }
    expect(intercepted).toHaveBeenCalledTimes(1)
    expect(valueOf(await read(ctx, sibling, request)).answer).toMatchObject({
      details: { state: 'running', allowedActions: ['stop'] },
    })
    const parts = store.table('processing_parts')
    const key = `${id(1)}/p0002`
    const part = parts.get(key)
    assert(part && typeof part === 'object' && 'data' in part)
    assert(part.data && typeof part.data === 'object')
    await parts.put(key, {
      ...part,
      data: { ...part.data, fragmentRange: { resultNumber: 2, first: 64, last: 64 } },
    })
    expect(await read(ctx, sibling, request)).toMatchObject(code('dsh-learn/storage-unavailable'))
  })
})

// Admission can suspend: no operation is released after chat withdrawal or a deletion decision.
test('requires a current profile conversation and rechecks deletion after admission', async () => {
  await mounted(async (ctx, agent, sibling, _home, store, withdraw) => {
    await seed(store, agent.session.id)
    const request = { courseId, operationId: id(1) }
    const archivedSessionIds = [agent.session.id]
    ctx.provide('workspaceRegistry', { archivedSessionIds })
    const denied = await read(ctx, agent, request)
    expect(denied).toMatchObject(code('dsh-learn/entity-not-found'))
    expect(rendered(denied)).toContain('"entity":"conversation"')

    archivedSessionIds.length = 0
    const header = (actor: Agent) => ({ header: actor.session.header })
    const query = ctx.get('sessionQuery') as {
      listSessions(): Promise<ReturnType<typeof header>[]>
    }
    using profile = vi.spyOn(query, 'listSessions').mockImplementationOnce(() => {
      withdraw()
      return Promise.resolve([header(agent), header(sibling)])
    })
    expect(await read(ctx, agent, request)).toMatchObject(
      code('dsh-learn/confirmation-unavailable'),
    )

    const wentToProfile = Promise.withResolvers<undefined>()
    const resumeProfile = Promise.withResolvers<ReturnType<typeof header>[]>()
    profile.mockImplementationOnce(() => {
      wentToProfile.resolve(undefined)
      return resumeProfile.promise
    })
    const pending = read(ctx, sibling, request)
    await wentToProfile.promise
    try {
      await markDeleting(store)
    } finally {
      resumeProfile.resolve([header(sibling)])
    }
    expect(await pending).toMatchObject(code('dsh-learn/course-deleting'))
  })
})

// The native response must continue the original operation page through the ordinary course cursor.
test('continues a bounded operation detail only in the originating course conversation', async () => {
  await mounted(async (ctx, agent, sibling, _home, store) => {
    const archivedSessionIds: string[] = []
    ctx.provide('workspaceRegistry', { archivedSessionIds })
    const label = 'Fixture locator. '.repeat(3_000)
    await seed(store, agent.session.id, { label })
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    let response = await read(ctx, agent, { courseId, operationId: id(1) })
    const first = valueOf(response)
    assert('nextCursor' in first && typeof first.nextCursor === 'string')
    const more = { view: 'more', cursor: first.nextCursor }
    expect(await call(ctx, sibling, 'learn_course_read', more)).toMatchObject(
      code('dsh-learn/entity-not-found'),
    )
    expect(await call(ctx, agent, 'learn_material_read', more)).toMatchObject(
      code('dsh-learn/entity-not-found'),
    )

    await seed(store, agent.session.id, { label: 'New locator' })
    let json = ''
    for (let frame = 0; frame < 3; frame++) {
      expect(rendered(response).length).toBeLessThanOrEqual(40_000)
      const { answer, nextCursor } = valueOf(response)
      assert(answer && typeof answer === 'object' && 'fragment' in answer)
      assert(typeof answer.fragment === 'string')
      json += answer.fragment
      if (nextCursor === null) break
      response = await call(ctx, agent, 'learn_course_read', { view: 'more', cursor: nextCursor })
    }
    expect(JSON.parse(json)).toMatchObject({
      total: 1,
      items: [{ operationId: id(1) }],
      details: { parts: [{ partId: 'p0002', locator: { label } }] },
    })

    archivedSessionIds.push(agent.session.id)
    const archived = await call(ctx, agent, 'learn_course_read', more)
    expect(archived).toMatchObject(code('dsh-learn/entity-not-found'))
    expect(rendered(archived)).toContain('"entity":"conversation"')
    archivedSessionIds.length = 0
    await markDeleting(store)
    expect(await call(ctx, agent, 'learn_course_read', more)).toMatchObject(
      code('dsh-learn/course-deleting'),
    )
  })
})
