import assert from 'node:assert/strict'

import { expect, test, vi } from 'vitest'

import { bindCourseIndexProvenance } from '../../packages/learn/src/host/authoring/storage/course-index-provenance.ts'
import type { prepareCourseDeletionQuestion } from '../../packages/learn/src/host/authoring/tools/course-question.ts'
import { bindKnowledgeBaseRecords } from '../../packages/learn/src/host/materials/storage/knowledge-base-records.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import {
  indexFields,
  indexInfo,
  indexProfile,
  keywordSchema,
  setupMarker,
} from '../fixtures/qdrant-index-setup.ts'
import { courseId } from '../fixtures/storage/course-crash-profile.ts'
import {
  type Agent,
  buildModelStep,
  call,
  endBuildTurn,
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
  const supplemental = result.content[1]
  const data =
    supplemental?.type === 'text'
      ? supplemental.text.split('\n')[2]
      : rendered(result).split('\n')[6]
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
  const [basis] = [...store.table('knowledge_bases').entries()]
  assert(operation && part && basis)
  const subject = operationSubject(operation[1])
  assert('materials' in subject && Array.isArray(subject.materials))
  const [version] = subject.materials as unknown[]
  const target = { courseId, baseNumber: 1, checksum: 'approved', confirmationId: 'approved' }
  const signal = new AbortController().signal
  const readFragments = vi.fn(() =>
    Promise.resolve({ kind: 'unreadable' as const, reason: 'record-damaged' as const }),
  )
  const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
  const { read } = bindKnowledgeBaseRecords(store, writer, {
    pending: () => undefined,
    canChange: () => false,
  })
  let quiescent = true
  const point = bindCourseIndexProvenance(read, readFragments, () => quiescent)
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
    [
      'operations',
      operation,
      patchedData(operation[1], {
        subject: { ...subject, materials: [{ materialId: peerId, materialVersion: 1 }] },
      }),
    ],
    [
      'operations',
      operation,
      patchedData(operation[1], {
        processingCounts: { total: 2, ready: 2, unfinished: 0, outcomeUnknown: 0 },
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
    [
      'processing_parts',
      part,
      patchedData(part[1], { fragmentRange: { resultNumber: 1, first: 0, last: 1 } }),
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
  await store.table('knowledge_bases').put(basis[0], patchedData(basis[1], { completedAt: null }))
  await store.table('operations').put(
    operation[0],
    patchedData(operation[1], {
      state: 'running',
      outcome: null,
      finishedAt: null,
    }),
  )
  quiescent = false
  expect(await point(target, signal)).toBeUndefined()
  quiescent = true
  await store.table('operations').put(
    operation[0],
    patchedData(operation[1], {
      state: 'stopped',
      stopReason: 'learner',
      outcome: null,
      finishedAt: null,
      processingCounts: { total: 1, ready: 0, unfinished: 1, outcomeUnknown: 0 },
    }),
  )
  await store.table('knowledge_bases').put(
    basis[0],
    patchedData(basis[1], {
      completedAt: null,
      sources: [{ version, resultNumber: 1, fragmentCount: 1, indexedCount: 0 }],
    }),
  )
  await store.table('processing_parts').put(part[0], patchedData(part[1], { state: 'processing' }))
  expect(await point(target, signal)).toBeUndefined()
  await store.table('processing_parts').put(part[0], patchedData(part[1], { state: 'not-started' }))
  expect(await point(target, signal)).toBeUndefined()
  await store.table('processing_parts').put(part[0], part[1])
  await store.table('operations').put(operation[0], operation[1])
  await store.table('knowledge_bases').put(basis[0], basis[1])
  expect(readFragments).toHaveBeenCalledTimes(1)
  const empty = bindCourseIndexProvenance(
    read,
    () => Promise.resolve({ kind: 'readable', value: [], frameIds: [] }),
    () => true,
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
   * @param signal - Original invocation lifetime, used to prove definite no-launch.
   * @param caller - Native Agent for a case that proves Session isolation.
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
    signal = new AbortController().signal,
    caller = agent,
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
    return dispatch(command, signal, caller)
  }
  async function dispatch(command: string, signal: AbortSignal, caller: Agent) {
    const {
      results: [one],
    } = await ctx.tools.execute({
      agent: caller,
      toolStep: buildModelStep(caller),
      signal,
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
  return {
    body,
    run,
    ordinary() {
      response = 'Ordinary Bash result.\n'
      return dispatch("printf 'Ordinary Bash result.\\n'", new AbortController().signal, agent)
    },
  }
}

/**
 * Use the real native hook with the exact model declaration, call and appended result.
 * @param ctx Mounted native context.
 * @param agent Original calling Agent.
 * @param turn Current observed turn of this fixture's Session.
 * @param selectedCourse Course address; default is the main fixture course.
 * @returns Actual tool outcome; archive and derived cleanup still belong to Learn.
 */
async function discard(ctx: Context, agent: Agent, turn: number, selectedCourse = courseId) {
  buildModelStep(agent)
  const id = 'learn_discard' as Call['data']['callId']
  const request = { kind: 'course', courseId: selectedCourse }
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

/**
 * @param io Controlled native dispatch and final-result fixture, never a vendor connection.
 * @param collection Address learned from the admitted base and asserted by the caller.
 * @param point Exact point from the admitted portion.
 * @param embedding Return the first portion's controlled embedding result.
 */
async function publishPoint(
  io: ReturnType<typeof tap>,
  collection: string,
  point: ReturnType<typeof admittedPoint>,
  embedding: () => Promise<unknown>,
) {
  const path = `/collections/${collection}`
  assert('payload' in point && point.payload && typeof point.payload === 'object')
  const payload = point.payload
  assert('courseId' in payload && typeof payload.courseId === 'string')
  assert('baseNumber' in payload && typeof payload.baseNumber === 'number')
  assert('batchId' in payload && typeof payload.batchId === 'string')
  const operationId = payload.batchId.split('/')[0]
  assert(operationId)
  const metadata = setupMarker(payload.courseId, payload.baseNumber, operationId)
  await io.run('GET', storePort, `${path}/exists`, 'store', gone)
  await io.run('PUT', storePort, path, 'store', yes, { ...indexProfile, metadata })
  await io.run('GET', storePort, path, 'store', indexInfo({}, false, metadata))
  for (const key of indexFields)
    await io.run('PUT', storePort, `${path}/index?wait=true`, 'store', status, {
      field_name: key,
      field_schema: 'keyword',
    })
  await io.run('GET', storePort, path, 'store', indexInfo(keywordSchema, false, metadata))
  await embedding()
  await io.run('PUT', storePort, `${path}/points?wait=true`, 'store', status, {
    points: [{ ...point, vector }],
  })
}

/**
 * @param ctx Mounted Learn Host and native tool registry.
 * @param agent Original owning conversation.
 * @param store Reopened private storage.
 * @param io Controlled scoped command results.
 * @returns The independently addressed confirmed point while the second part is not started.
 */
async function firstActivePoint(
  ctx: Context,
  agent: Agent,
  store: OpenStore,
  io: ReturnType<typeof tap>,
) {
  valueOf(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId: peerId }))
  const otherText = 'Another short paragraph.'
  valueOf(
    await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId: peerId,
      source: { kind: 'chat-text', text: otherText },
      title: 'Second source',
      addedBy: 'agent',
      purpose: 'basis',
    }),
  )
  const active = await qualify(ctx, agent, peerId, io)
  const started = await call(ctx, agent, 'learn_work_start', {
    kind: 'knowledge-base',
    courseId: peerId,
    previewId: active.previewId,
  })
  const point = admittedPoint(started)
  const frame = parseFrame(started)
  assert(frame && typeof frame === 'object' && 'localPortion' in frame)
  const { localPortion } = frame
  assert(localPortion && typeof localPortion === 'object' && 'inputs' in localPortion)
  assert(Array.isArray(localPortion.inputs) && localPortion.inputs.length === 1)
  const [input] = localPortion.inputs as unknown[]
  assert(input === content || input === otherText)
  const collection = `dsh_learn__${peerId}__1`
  await publishPoint(io, collection, point, () => active.embed(input))
  await vi.waitFor(() => {
    expect([...store.table('operations').entries()]).toMatchObject([
      [expect.any(String), { data: { courseId: peerId, state: 'running' } }],
    ])
    expect([...store.table('processing_parts').entries()]).toMatchObject([
      [expect.any(String), { data: { state: 'read' } }],
      [expect.any(String), { data: { state: 'not-started' } }],
    ])
  })
  return { point, collection }
}

/**
 * @param phase The independently retained command outcome before the real SQLite reopen.
 * @returns The reopened course row, or its absence after local cleanup.
 */
async function verifyRetirement(phase: 'attempted' | 'absent') {
  let reopenedCourse: unknown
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
    await publishPoint(io, collection, point, () => embed(content))
    await vi.waitFor(() => {
      expect([...before.table('operations').entries()]).toMatchObject([
        [expect.any(String), { data: { state: 'done' } }],
      ])
    })
    await refusesForgedProvenance(before)

    const overflow = ctx.on('tools/post-execute', (execution, _result, next) => {
      if (execution.name !== 'learn_discard') return next()
      return Promise.resolve({
        kind: 'accept',
        content: [{ type: 'text', text: 'x'.repeat(39_000) }],
      })
    })
    const result = await discard(ctx, agent, 1).finally(overflow)
    expect(valueOf(result).answer).toMatchObject({ result: 'applied', approvedParts: ['main'] })
    expect(valueOf(result).answer).not.toHaveProperty('localIndexCleanup')
    expect(result.content).toHaveLength(1)
    endBuildTurn(agent)
    await qualify(ctx, agent, peerId, io)
    const declinedHandoff = await discard(ctx, agent, 2)
    expect(declinedHandoff).toMatchObject({
      error: { info: { code: 'dsh-learn/course-deleting' } },
    })
    expect(parseFrame(declinedHandoff)).toStrictEqual({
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
    const plainPending = await call(ctx, agent, 'learn_discard', { kind: 'course', courseId })
    expect(plainPending).toMatchObject(pendingError)
    valueOf(await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId: peerId }))
    expect(await discard(ctx, sibling, 1)).toMatchObject(pendingError)
    // An addressed, approved slot without an effect receipt is not a recorded DELETE replay.
    expect((await io.run('DELETE', storePort, path, 'store', {}, undefined, 500)).isError).toBe(
      false,
    )
    // The peer's ordinary use alone can obtain a qualified store, but not deletion authority.
    await io.run('POST', storePort, `${path}/points`, 'store', { result: [point] }, getPoint)
    const pending = await discard(ctx, agent, 2)
    expect(pending).toMatchObject(pendingError)
    expect(pending.error).toEqual(plainPending.error)
    expect(pending.content[0]).toEqual(plainPending.content[0])
    expect(parseFrame(pending)).toStrictEqual({
      localIndexCleanup: [{ collection, pointId: point.id, phase: 'prove' }],
    })
    // Cover loss both before point proof and after a proof gives the arm a native origin.
    if (phase === 'attempted')
      await io.run('POST', storePort, `${path}/points`, 'store', { result: [point] }, getPoint)
    endBuildTurn(agent)
    // The failed match must revoke the old arm without intercepting unrelated Bash.
    const beforeOrdinary = io.body.mock.calls.length
    const beforeCleanup = store.table('courses').get(courseId)
    expect(await io.ordinary()).toMatchObject({
      isError: false,
      value: { stdout: { text: 'Ordinary Bash result.\n' } },
    })
    expect(io.body).toHaveBeenCalledTimes(beforeOrdinary + 1)
    expect(store.table('courses').get(courseId)).toEqual(beforeCleanup)
    await qualify(ctx, agent, peerId, io)
    const newTurn = io.body.mock.calls.length
    expect((await io.run('DELETE', storePort, path, 'store', yes)).isError).toBe(true)
    expect(
      (await io.run('POST', storePort, `${path}/points`, 'store', { result: [point] }, getPoint))
        .isError,
    ).toBe(true)
    expect(io.body).toHaveBeenCalledTimes(newTurn)
    expect(parseFrame(await discard(ctx, agent, 3))).toStrictEqual({
      localIndexCleanup: [{ collection, pointId: point.id, phase: 'prove' }],
    })
    expect(ask).toHaveBeenCalledTimes(1)
    expect((await io.run('DELETE', storePort, '/unrelated', 'store', yes)).isError).toBe(false)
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
    const cancel = new AbortController()
    const stopBeforeBody = ctx.on('tools/execute', (execution, next) => {
      if (execution.name === 'bash') cancel.abort()
      return next()
    })
    try {
      expect(
        await io.run('DELETE', storePort, path, 'store', yes, undefined, 200, cancel.signal),
      ).toMatchObject({
        error: { info: { code: 'ABORTED_BEFORE_DISPATCH' } },
      })
    } finally {
      stopBeforeBody()
    }
    expect(io.body).toHaveBeenCalledTimes(beforeDispatch)
    await vi.waitFor(() => {
      expect(store.table('courses').get(courseId)).toMatchObject({
        data: {
          deletion: expect.not.objectContaining({
            indexRetirement: expect.anything() as unknown,
          }) as unknown,
        },
      })
    })
    const rejectMark = vi
      .spyOn(store.table('courses'), 'put')
      .mockRejectedValueOnce(new Error('Fixture rejected the premark'))
    try {
      expect((await io.run('DELETE', storePort, path, 'store', yes)).isError).toBe(true)
      expect(rejectMark).toHaveBeenCalledTimes(1)
      expect(io.body).toHaveBeenCalledTimes(beforeDispatch)
    } finally {
      rejectMark.mockRestore()
    }
    const observedAttempt = ctx.on('tools/execute', async (execution, next) => {
      if (execution.name === 'bash') {
        expect(store.table('courses').get(courseId)).toMatchObject({
          data: {
            deletion: {
              indexRetirement: [{ key: `${courseId}/1`, pointId: point.id, phase: 'attempted' }],
            },
          },
        })
      }
      return next()
    })
    try {
      expect((await io.run('DELETE', storePort, path, 'store', {}, undefined, 500)).isError).toBe(
        false,
      )
    } finally {
      observedAttempt()
    }
    expect((await io.run('DELETE', storePort, path, 'store', yes)).isError).toBe(true)
    expect(io.body).toHaveBeenCalledTimes(beforeDispatch + 1)
    await io.run('GET', storePort, `${path}/exists`, 'store', {}, undefined, 404)
    await io.run('GET', storePort + 1, `${path}/exists`, 'store', gone)
    expect(store.table('courses').get(courseId)).toBeDefined()
    if (phase === 'attempted') {
      const restarted = await reopen()
      reopenedCourse = restarted.table('courses').get(courseId)
      expect(reopenedCourse).toMatchObject({
        data: {
          state: 'deleting',
          deletion: { indexRetirement: [{ phase: 'attempted', pointId: point.id }] },
        },
      })
      valueOf(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId: peerId }))
      const beforeQualification = io.body.mock.calls.length
      // Replay the original direct request before any local-store qualification in this opening.
      expect((await io.run('DELETE', storePort, path, 'store', {}, undefined, 500)).isError).toBe(
        true,
      )
      expect(io.body).toHaveBeenCalledTimes(beforeQualification)
      expect((await io.run('DELETE', storePort + 1, path, 'store', yes)).isError).toBe(true)
      expect(io.body).toHaveBeenCalledTimes(beforeQualification)
      await qualify(ctx, agent, peerId, io)
      const commands = io.body.mock.calls.length
      // Reissue the exact command that dispatched before reopen; no newly released handoff exists.
      expect((await io.run('DELETE', storePort, path, 'store', {}, undefined, 500)).isError).toBe(
        true,
      )
      expect(io.body).toHaveBeenCalledTimes(commands)
      const blocked = await discard(ctx, agent, 4)
      expect(blocked).toMatchObject(pendingError)
      expect(blocked.content).toHaveLength(1)
      expect(io.body).toHaveBeenCalledTimes(commands)
      // Changing listeners cannot reauthorize this exact slot; a different slot stays ordinary.
      expect((await io.run('DELETE', storePort + 1, path, 'store', yes)).isError).toBe(true)
      expect(io.body).toHaveBeenCalledTimes(commands)
      expect(
        (await io.run('DELETE', storePort, `/collections/dsh_learn__${courseId}__2`, 'store', yes))
          .isError,
      ).toBe(false)
      expect(io.body).toHaveBeenCalledTimes(commands + 1)
      endBuildTurn(agent)
      const afterQualificationLoss = io.body.mock.calls.length
      expect((await io.run('DELETE', storePort, path, 'store', {}, undefined, 500)).isError).toBe(
        true,
      )
      expect(io.body).toHaveBeenCalledTimes(afterQualificationLoss)
      expect(
        (await io.run('DELETE', storePort, path, 'store', {}, undefined, 500, undefined, sibling))
          .isError,
      ).toBe(false)
      expect(
        (await io.run('DELETE', storePort, `/collections/dsh_learn__${peerId}__1`, 'store', yes))
          .isError,
      ).toBe(false)
      expect(io.body).toHaveBeenCalledTimes(afterQualificationLoss + 2)
      expect(restarted.table('courses').get(peerId)).toStrictEqual(peer)
      return
    }
    // Interrupt record cleanup only after native absence. Reopen must consume that receipt, not Qdrant.
    const writes = store.table('courses')
    const holdCleanup = vi
      .spyOn(writes, 'delete')
      .mockRejectedValue(new Error('Fixture cleanup interruption'))
    await io.run('GET', storePort, `${path}/exists`, 'store', gone)
    await vi.waitFor(() => {
      expect(holdCleanup).toHaveBeenCalledWith(courseId)
      expect(writes.get(courseId)).toMatchObject({
        data: { deletion: { indexRetirement: [{ phase: 'absent', pointId: point.id }] } },
      })
    })
    const beforeReopen = io.body.mock.calls.length
    holdCleanup.mockRestore()
    const recovered = await reopen()
    reopenedCourse = recovered.table('courses').get(courseId)
    expect(recovered.table('courses').get(peerId)).toStrictEqual(peer)
    expect(io.body).toHaveBeenCalledTimes(beforeReopen)

    const active = await firstActivePoint(ctx, agent, recovered, io)
    const removedWithActiveBuild = await discard(ctx, agent, 4, peerId)
    expect(valueOf(removedWithActiveBuild).answer).toMatchObject({ result: 'applied' })
    expect(ask.mock.calls.at(-1)?.[0].questions[0]?.detail).toContain(
      'Активная работа остановится: Построение базы знаний.',
    )
    expect(parseFrame(removedWithActiveBuild)).toStrictEqual({
      localIndexCleanup: [
        { collection: active.collection, pointId: active.point.id, phase: 'prove' },
      ],
    })
    expect(recovered.table('courses').get(peerId)).toMatchObject({ data: { state: 'deleting' } })
    const activePath = `/collections/${active.collection}`
    await io.run(
      'POST',
      storePort,
      `${activePath}/points`,
      'store',
      { result: [active.point] },
      {
        ids: [active.point.id],
        with_payload: true,
        with_vector: false,
      },
    )
    expect((await io.run('DELETE', storePort, activePath, 'store', yes)).isError).toBe(false)
    await io.run('GET', storePort, `${activePath}/exists`, 'store', gone)
    await vi.waitFor(() => {
      expect(recovered.table('courses').get(peerId)).toBeUndefined()
    })
  })
  return reopenedCourse
}

test.each([
  ['attempted', { data: { state: 'deleting' } }],
  ['absent', undefined],
] as const)(
  'retains the native course-index %s receipt across store reopen',
  async (phase, expected) => {
    const reopened = await verifyRetirement(phase)
    if (expected) expect(reopened).toMatchObject(expected)
    else expect(reopened).toBeUndefined()
  },
)
