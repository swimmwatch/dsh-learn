import assert from 'node:assert/strict'

import { expect, test, vi } from 'vitest'

import { bindCourseIndexProvenance } from '../../packages/learn/src/host/authoring/storage/course-index-provenance.ts'
import type { prepareCourseDeletionQuestion } from '../../packages/learn/src/host/authoring/tools/course-question.ts'
import { courseId } from '../fixtures/storage/course-crash-profile.ts'
import {
  type Agent,
  buildModelStep,
  call,
  mounted,
  type OpenStore,
  rendered,
  valueOf,
} from './fixtures/material-chat.ts'
import type { Context } from './fixtures/native-store.ts'

type Event = NonNullable<Agent['session']['currentBatchPublication']>
type Call = Extract<Event, { type: 'tool/call' }>
type Model = Extract<Event, { type: 'assistant/message' }>
type Reply = Extract<Event, { type: 'tool/result' }>
type Questions = NonNullable<
  Parameters<typeof prepareCourseDeletionQuestion<Agent>>[0]['userQuestions']
>
const peerId = '78933731-ade9-4414-95bf-d90a2766753b'
const modelPort = 19081
const storePort = 19082
const model = 'Qwen3-Embedding-4B-Q4_K_M/1'
const vector = Array.from({ length: 2560 }, () => 0.125)
const content = 'Readable paragraph.'
const status = { result: { status: 'completed' } }
const yes = { result: true }
const gone = { result: { exists: false } }

function parseFrame(result: Awaited<ReturnType<typeof call>>): unknown {
  const data = rendered(result).split('\n')[6]
  assert(data)
  return JSON.parse(data) as unknown
}

function admittedPoint(result: Awaited<ReturnType<typeof call>>) {
  const frame = parseFrame(result)
  assert(frame && typeof frame === 'object' && 'localPortion' in frame)
  const portion = frame.localPortion
  assert(portion && typeof portion === 'object' && 'points' in portion)
  assert(Array.isArray(portion.points))
  const point: unknown = portion.points[0]
  assert(point && typeof point === 'object' && 'id' in point && typeof point.id === 'string')
  return point
}

function patchedData(raw: unknown, changes: object, owner?: string) {
  assert(raw && typeof raw === 'object' && 'data' in raw)
  assert(raw.data && typeof raw.data === 'object')
  return { ...raw, ...(owner && { owner }), data: { ...raw.data, ...changes } }
}

function operationSubject(raw: unknown) {
  assert(raw && typeof raw === 'object' && 'data' in raw)
  assert(raw.data && typeof raw.data === 'object' && 'subject' in raw.data)
  const { subject } = raw.data
  assert(subject && typeof subject === 'object')
  return subject
}

/**
 * Challenge independent native ownership and provenance facts without invoking a vendor.
 * @param store Opening that just confirmed one genuine native portion.
 */
async function refusesForgedProvenance(store: OpenStore) {
  const [operation] = [...store.table('operations').entries()]
  const [part] = [...store.table('processing_parts').entries()]
  assert(operation && part)
  const subject = operationSubject(operation[1])
  const target = { courseId, baseNumber: 1, checksum: 'approved', confirmationId: 'approved' }
  const signal = new AbortController().signal
  const readFragments = vi.fn(() =>
    Promise.resolve({ kind: 'unreadable' as const, reason: 'record-damaged' as const }),
  )
  const point = bindCourseIndexProvenance(store, readFragments)
  expect(await point({ ...target, baseNumber: 9 }, signal)).toBeUndefined()
  const changes = [
    ['operations', operation, undefined],
    ['operations', operation, patchedData(operation[1], { courseId: peerId }, peerId)],
    ['operations', operation, patchedData(operation[1], { baseNumber: 9 })],
    [
      'operations',
      operation,
      patchedData(operation[1], {
        subject: {
          ...subject,
          model: { processorId: 'fixture', location: 'local', modelName: 'other-model' },
        },
      }),
    ],
    ['processing_parts', part, patchedData(part[1], { state: 'unknown-variant' })],
    ['processing_parts', part, patchedData(part[1], { state: 'processing' })],
    ['processing_parts', part, patchedData(part[1], { state: 'not-started' })],
    ['processing_parts', part, patchedData(part[1], { processorId: 'foreign-processor' })],
    [
      'processing_parts',
      part,
      patchedData(part[1], { fragmentRange: { resultNumber: 2, first: 0, last: 0 } }),
    ],
  ] as const
  for (const [table, [key, original], changed] of changes) {
    const records = store.table(table)
    if (changed) await records.put(key, changed)
    else await records.delete(key)
    expect(await point(target, signal)).toBeUndefined()
    await records.put(key, original)
  }
  expect(readFragments).not.toHaveBeenCalled()
  expect(await point(target, signal)).toBeUndefined()
  expect(readFragments).toHaveBeenCalledTimes(1)
  const empty = bindCourseIndexProvenance(store, () =>
    Promise.resolve({ kind: 'readable', value: [], frameIds: [] }),
  )
  expect(await empty(target, signal)).toBeUndefined()
}

/**
 * Supply the native result independently of command recognition. The registered Bash body is only
 * a synthetic foreground DTO, not shell execution.
 * @param ctx Mounted native test context.
 * @param agent Live Agent providing native dispatch identity.
 * @param cwd Expected local work directory.
 * @returns One bounded native curl dispatcher and its call-body observer.
 */
function tap(ctx: Context, agent: Agent, cwd: string) {
  let response = ''
  let next = 0
  const body = vi.fn(() =>
    Promise.resolve({
      kind: 'foreground',
      cwd,
      exitCode: 0,
      signal: null,
      timedOut: false,
      aborted: false,
      timeoutMs: 65_000,
      stdout: { text: response, truncated: false },
      stderr: { text: '', truncated: false },
    }),
  )
  ctx.provide('workingDirectory', { get: () => cwd, host: () => undefined })
  ctx.tools.register({
    name: 'bash',
    description: 'Controlled command result',
    parameters: { command: { type: 'string' }, timeoutMs: { type: 'number' } },
    output: { schema: { type: 'object' }, render: () => [] },
    execute: body,
  })
  /**
   * @param method - Literal direct HTTP method.
   * @param port - Synthetic local service port.
   * @param path - Exact collection or probe address.
   * @param header - Synthetic authorized header filename, not a credential.
   * @param reply - Independently controlled outcome body.
   * @param data - Optional request body to be validated by Learn.
   * @param code - Independently controlled HTTP outcome code.
   * @returns The actual native tool result seen by Learn.
   */
  async function run(
    method: string,
    port: number,
    path: string,
    header: string | null,
    reply: object,
    data?: object,
    code = 200,
  ) {
    response = `${JSON.stringify(reply)}\nLEARN_HTTP:${String(code)}\n`
    const command = [
      `curl --disable --silent --show-error --noproxy '*' --max-time 60 --request ${method}`,
      ...(header ? [`--header '@./${header}.headers'`] : []),
      ...(data
        ? [`--header 'Content-Type: application/json' --data-raw '${JSON.stringify(data)}'`]
        : []),
      `--write-out '\\nLEARN_HTTP:%{http_code}\\n' 'http://127.0.0.1:${String(port)}${path}'`,
    ].join(' ')
    const {
      results: [one],
    } = await ctx.tools.execute({
      agent,
      toolStep: buildModelStep(agent),
      signal: new AbortController().signal,
      calls: [
        {
          type: 'tool-call',
          name: 'bash',
          id: `index-cleanup-${String(++next)}` as Call['data']['callId'],
          arguments: JSON.stringify({ command, timeoutMs: 65_000 }),
        },
      ],
    })
    assert(one)
    return one.result
  }
  return { body, run }
}

/**
 * Use the real native hook with the exact model declaration, call and appended result.
 * @param ctx Mounted native context.
 * @param agent Original calling Agent.
 * @param turn Current observed turn of this fixture's Session.
 * @returns Actual tool outcome; archive and derived cleanup still belong to Learn.
 */
async function discard(ctx: Context, agent: Agent, turn: number) {
  buildModelStep(agent)
  const id = 'learn_discard' as Call['data']['callId']
  const request = { kind: 'course', courseId }
  const args = JSON.stringify({ request })
  const seq = Number(agent.session.seq)
  const publish = (event: Event) => {
    Object.defineProperty(agent.session, 'currentBatchPublication', {
      configurable: true,
      value: event,
    })
    try {
      ctx.emit('session/event', agent.session, event)
    } finally {
      Reflect.deleteProperty(agent.session, 'currentBatchPublication')
    }
  }
  const position = { turn, step: 1 }
  publish({ type: 'step/start', seq: seq as Event['seq'], time: 0, data: position })
  const callEvent = {
    type: 'tool/call',
    seq: (seq + 2) as Event['seq'],
    time: 0,
    data: { ...position, callId: id, name: 'learn_discard', arguments: args },
  } as const satisfies Call
  publish({
    type: 'assistant/message',
    seq: (seq + 1) as Event['seq'],
    time: 0,
    surfaceOp: 'append',
    data: {
      ...position,
      stream: [],
      message: {
        role: 'assistant',
        id: 'fixture-discard' as Model['data']['message']['id'],
        source: { kind: 'model', provider: 'fixture', model: 'fixture' },
        content: [{ type: 'tool-call', name: 'learn_discard', id, arguments: args }],
      },
    },
  })
  publish(callEvent)
  const result = await call(ctx, agent, 'learn_discard', request, true)
  publish({
    type: 'tool/result',
    seq: (seq + 3) as Event['seq'],
    time: 0,
    surfaceOp: 'append',
    sourceEventSeqs: [callEvent.seq],
    data: {
      ...position,
      ...(result.error?.info && { error: result.error.info }),
      ...(result.meta !== undefined && { meta: result.meta }),
      message: {
        role: 'tool',
        id: 'fixture-discard-reply' as Reply['data']['message']['id'],
        source: { kind: 'tool', callId: id },
        toolCallId: id,
        content: result.content,
        isError: result.isError,
      },
    },
  })
  return result
}

/**
 * Use the existing G8 readiness recipe with controlled outcomes, not a substitute lease.
 * @param ctx Mounted Learn and Tools context.
 * @param agent Live scoped caller.
 * @param id Course supplying the qualified local use.
 * @param io Controlled native command path.
 * @returns The verified readiness preview plus its embedding call.
 */
async function qualify(ctx: Context, agent: Agent, id: string, io: ReturnType<typeof tap>) {
  const { run } = io
  const show = () =>
    call(ctx, agent, 'learn_preview', { view: 'knowledge-base', courseId: id }, true)
  const before = valueOf(await show()).answer
  assert(before && typeof before === 'object' && 'previewId' in before)
  assert(typeof before.previewId === 'string')
  const probe = `/collections/dsh_learn_probe__${before.previewId}`
  await run('GET', modelPort, '/v1/models', null, {}, undefined, 401)
  await run('GET', modelPort, '/v1/models', 'model', { data: [{ id: model }] })
  const embed = (text: string) =>
    run(
      'POST',
      modelPort,
      '/v1/embeddings',
      'model',
      {
        model,
        data: [{ index: 0, embedding: vector }],
      },
      { model, input: [text], encoding_format: 'float' },
    )
  await embed('DSH Learn local embedding control.')
  await run('GET', storePort, '/collections', null, {}, undefined, 401)
  await run('GET', storePort, '/collections', 'store', { result: { collections: [] } })
  await run('PUT', storePort, probe, 'store', yes, { vectors: { size: 2560, distance: 'Cosine' } })
  const control = { probe: 'learn' }
  await run('PUT', storePort, `${probe}/points?wait=true`, 'store', status, {
    points: [{ id: 1, vector, payload: control }],
  })
  await run(
    'POST',
    storePort,
    `${probe}/points/query`,
    'store',
    { result: { points: [{ id: 1, payload: control }] } },
    { query: vector, limit: 1, with_payload: true },
  )
  await run('DELETE', storePort, probe, 'store', yes)
  const ready = valueOf(await show()).answer
  expect(ready).toMatchObject({ failedChecks: [] })
  assert(ready && typeof ready === 'object' && 'previewId' in ready)
  return { previewId: ready.previewId, embed }
}

test('resumes the exact native course-index cleanup after reopening and a repeated confirmed discard', async () => {
  await mounted(async (ctx, agent, sibling, home, before, _withdraw, reopen) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    const ask = vi.fn<Questions['ask']>(({ questions }) => {
      const [main] = questions
      assert(main)
      return Promise.resolve({ answers: [{ id: main.id, selected: ['Удалить курс'] }] })
    })
    ctx.provide('userQuestions', { ask } satisfies Questions)
    const source = before.table('courses').get(courseId)
    assert(source && typeof source === 'object' && 'data' in source)
    assert(source.data && typeof source.data === 'object')
    const peer = {
      v: 1,
      owner: peerId,
      data: { ...source.data, courseId: peerId, title: 'Unrelated' },
    }
    await before.table('courses').put(peerId, peer)
    for (const id of [courseId, peerId]) {
      valueOf(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId: id }))
      valueOf(
        await call(ctx, agent, 'learn_material_write', {
          kind: 'add',
          courseId: id,
          source: { kind: 'chat-text', text: content },
          title: 'Synthetic source',
          addedBy: 'agent',
          purpose: 'basis',
        }),
      )
    }
    const io = tap(ctx, agent, home)
    const { embed, previewId } = await qualify(ctx, agent, courseId, io)
    const start = await call(ctx, agent, 'learn_work_start', {
      kind: 'knowledge-base',
      courseId,
      previewId,
    })
    const point = admittedPoint(start)
    expect(point).toMatchObject({
      payload: { courseId, baseNumber: 1, position: 0, textStart: 0, textEnd: 19 },
    })
    const collection = `dsh_learn__${courseId}__1`
    const path = `/collections/${collection}`
    await io.run('GET', storePort, `${path}/exists`, 'store', gone)
    await io.run('PUT', storePort, path, 'store', yes, {
      vectors: { size: 2560, distance: 'Cosine' },
      hnsw_config: { m: 0 },
      optimizers_config: { indexing_threshold: 0 },
    })
    for (const key of ['versionKey', 'fragmentKind', 'batchId'])
      await io.run('PUT', storePort, `${path}/index?wait=true`, 'store', status, {
        field_name: key,
        field_schema: 'keyword',
      })
    await embed(content)
    await io.run('PUT', storePort, `${path}/points?wait=true`, 'store', status, {
      points: [{ ...point, vector }],
    })
    await vi.waitFor(() => {
      expect([...before.table('operations').entries()]).toMatchObject([
        [expect.any(String), { data: { state: 'done' } }],
      ])
    })
    await refusesForgedProvenance(before)

    const result = await discard(ctx, agent, 1)
    expect(valueOf(result).answer).toMatchObject({ result: 'applied', approvedParts: ['main'] })
    expect(valueOf(result).answer).not.toHaveProperty('localIndexCleanup')
    expect(parseFrame(result)).toStrictEqual({
      localIndexCleanup: [{ collection, pointId: point.id, phase: 'prove' }],
    })
    const store = await reopen()
    expect(store.table('courses').get(courseId)).toMatchObject({ data: { state: 'deleting' } })
    const peerRead = await call(ctx, agent, 'learn_course_read', {
      view: 'course',
      courseId: peerId,
    })
    if (peerRead.isError) throw new Error(peerRead.error.message)
    await qualify(ctx, agent, peerId, io)
    const getPoint = { ids: [point.id], with_payload: true, with_vector: false }
    const pendingError = { isError: true, error: { info: { code: 'dsh-learn/course-deleting' } } }
    expect(await call(ctx, agent, 'learn_discard', { kind: 'course', courseId })).toMatchObject(
      pendingError,
    )
    valueOf(await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId: peerId }))
    expect(await discard(ctx, sibling, 1)).toMatchObject(pendingError)
    // The peer's ordinary use alone can obtain a qualified store, but not deletion authority.
    await io.run('POST', storePort, `${path}/points`, 'store', { result: [point] }, getPoint)
    const pending = await discard(ctx, agent, 2)
    expect(pending).toMatchObject(pendingError)
    expect(ask).toHaveBeenCalledTimes(1)
    await io.run('POST', storePort, `${path}/points`, 'store', {}, getPoint, 404)
    const beforeRefusal = io.body.mock.calls.length
    expect((await io.run('DELETE', storePort, path, 'store', yes)).isError).toBe(true)
    expect(io.body).toHaveBeenCalledTimes(beforeRefusal)
    await io.run(
      'POST',
      storePort,
      `${path}/points`,
      'store',
      { result: [{ ...point, payload: { courseId: peerId } }] },
      getPoint,
    )
    expect((await io.run('DELETE', storePort, path, 'store', yes)).isError).toBe(true)
    await io.run('POST', storePort, `${path}/points`, 'store', { result: [point] }, getPoint)
    const beforeDispatch = io.body.mock.calls.length
    expect((await io.run('DELETE', storePort, path, 'store', {}, undefined, 500)).isError).toBe(
      false,
    )
    expect((await io.run('DELETE', storePort, path, 'store', yes)).isError).toBe(true)
    expect(io.body).toHaveBeenCalledTimes(beforeDispatch + 1)
    await io.run('GET', storePort, `${path}/exists`, 'store', {}, undefined, 404)
    await io.run('GET', storePort + 1, `${path}/exists`, 'store', gone)
    expect(store.table('courses').get(courseId)).toBeDefined()
    await io.run('GET', storePort, `${path}/exists`, 'store', gone)
    await vi.waitFor(() => {
      expect(store.table('courses').get(courseId)).toBeUndefined()
    })
    expect(store.table('courses').get(peerId)).toStrictEqual(peer)
  })
})
