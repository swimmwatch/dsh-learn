import assert from 'node:assert/strict'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import {
  bindCourseDeletionInventory,
  hasRowsOutsideDeletionInventory,
} from '../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts'
import {
  bindKnowledgeBaseRecords,
  parseKnowledgeBaseOperationRecord,
  parseKnowledgeBasePartRecord,
  parseKnowledgeBaseRecord,
} from '../../packages/learn/src/host/materials/storage/knowledge-base-records.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { generationHistory } from '../../packages/learn/src/host/storage/generation-history.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { courseId, stepId } from '../fixtures/storage/course-crash-profile.ts'
import type { OpenStore } from './fixtures/material-chat.ts'
import {
  type Agent,
  buildModelStep,
  call,
  endBuildTurn,
  mounted,
  valueOf,
} from './fixtures/material-chat.ts'
import type { Context } from './fixtures/native-store.ts'

const preview = { view: 'knowledge-base', courseId }

/**
 * @param ctx The native fixture's context.
 * @param agent The live originating chat.
 * @param workspace Local fixture root.
 * @param count Independently chosen number of separate read paragraphs.
 * @returns A source pin and controls for independently scoped local observations.
 */
async function showBuild(ctx: Context, agent: Agent, workspace: string, count = 1) {
  await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
  const added = valueOf(
    await call(ctx, agent, 'learn_material_write', {
      kind: 'add',
      courseId,
      source: {
        kind: 'chat-text',
        // Equal occurrences remain individual stored fragments instead of grouping short prose.
        text: Array.from({ length: count }, () => 'Readable paragraph.').join('\n\n'),
      },
      title: 'Source',
      addedBy: 'agent',
      purpose: 'basis',
    }),
  ).answer
  assert(added && typeof added === 'object' && 'materialId' in added)
  const version = { materialId: added.materialId, materialVersion: 1 }
  let directory = workspace
  ctx.provide('workingDirectory', { get: () => directory, host: () => undefined })
  let opening: unknown
  let receipt: object | undefined
  let duringRead: (() => void) | undefined
  ctx.provide('dshLearnLocalSearchObservation', {
    read(scope: { opening: unknown }) {
      if (opening !== scope.opening) {
        opening = scope.opening
        receipt = undefined
      }
      duringRead?.()
      return receipt
    },
  })
  await call(ctx, agent, 'learn_preview', preview)
  assert(opening instanceof AbortSignal)
  /**
   * @param session The actual chat to which the fixture observation applies.
   * @param modelVerified Whether the local model observation qualified.
   * @param storeVerified Whether the local store observation qualified.
   * @param generation The independent material-basis revision for this opening.
   */
  const qualified = (
    session = agent.session,
    modelVerified = true,
    storeVerified = true,
    generation = 1,
  ) => {
    receipt = {
      session,
      workspace: directory,
      opening,
      observedAt: 399_000,
      modelVerified,
      storeVerified,
      basis: {
        courseId,
        generation,
        model: {
          processorId: 'qwen-embedding',
          location: 'local',
          modelName: 'Qwen3-Embedding-4B-Q4_K_M/1',
        },
        sources: [{ version, resultNumber: 1, fragmentCount: count }],
      },
    }
  }
  qualified()
  return {
    version,
    qualified,
    onObserve: (action?: () => void) => {
      duringRead = action
    },
    move: (value: string) => {
      directory = value
    },
    unobserve: () => {
      receipt = undefined
    },
  }
}

async function buildRequest(ctx: Context, agent: Agent) {
  const shown = valueOf(await call(ctx, agent, 'learn_preview', preview)).answer
  assert(shown && typeof shown === 'object' && 'previewId' in shown)
  return { kind: 'knowledge-base', courseId, previewId: shown.previewId }
}

/**
 * Read the fixture's single occupied slot through its actual native table.
 * @param store The temporary native store.
 * @param table The exact fixture family expected to contain one occupied row.
 * @returns Its untouched envelope and address for controlled storage cases.
 */
function onlyRow(store: OpenStore, table: 'operations' | 'knowledge_bases' | 'processing_parts') {
  const [entry] = [...store.table(table).entries()]
  assert(entry)
  const [key, envelope] = entry
  assert(envelope && typeof envelope === 'object' && 'data' in envelope)
  return { key, envelope }
}

// Start admission must allocate a distinct slot for the newly selected preparation identity.
test('starts a new model base and resumes only that target after a stop', async () => {
  using clock = vi.spyOn(performance, 'now')
  clock.mockReturnValue(400_000)
  await mounted(async (ctx, agent, _sibling, home, store, _withdraw, reopen) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    const { qualified } = await showBuild(ctx, agent, home)
    const earlier = await buildRequest(ctx, agent)
    expect(await call(ctx, agent, 'learn_work_start', earlier)).toMatchObject({ isError: false })
    const operation = onlyRow(store, 'operations')
    const base = onlyRow(store, 'knowledge_bases')
    const part = onlyRow(store, 'processing_parts')
    const decided = parseKnowledgeBaseOperationRecord(operation.key, operation.envelope.data)
    const saved = parseKnowledgeBaseRecord(base.key, base.envelope.data)
    const planned = parseKnowledgeBasePartRecord(part.key, part.envelope.data)
    assert(decided && saved && planned)
    const previousModel = { ...saved.model, modelName: 'Qwen3-Embedding-4B-Q4_K_M/0' }
    const historical = {
      ...operation.envelope,
      data: {
        ...decided,
        subject: { ...decided.subject, model: previousModel },
        state: 'done',
        processingCounts: { ...decided.processingCounts, ready: 1, unfinished: 0 },
        finishedAt: decided.updatedAt,
        outcome: { kind: 'knowledge-base' },
      },
    }
    await store.table('operations').put(operation.key, historical)
    await store.table('processing_parts').put(part.key, {
      ...part.envelope,
      data: { ...planned, state: 'read' },
    })
    await store.table('knowledge_bases').put(base.key, {
      ...base.envelope,
      data: {
        ...saved,
        model: previousModel,
        sources: saved.sources.map((row) => ({ ...row, indexedCount: 1 })),
        completedAt: saved.updatedAt,
      },
    })
    const opened = await reopen()
    expect(await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })).toMatchObject(
      {
        isError: false,
      },
    )
    const unqualified = await call(ctx, agent, 'learn_preview', preview)
    expect(unqualified).toMatchObject({ isError: false })
    qualified(agent.session, true, true, 0)
    const request = await buildRequest(ctx, agent)
    const started = valueOf(await call(ctx, agent, 'learn_work_start', request)).answer
    expect(started).toMatchObject({
      result: 'applied',
      operation: {
        state: 'running',
        subject: { model: { modelName: 'Qwen3-Embedding-4B-Q4_K_M/1' } },
      },
    })
    assert(started && typeof started === 'object' && 'operation' in started)
    const replacement = started.operation
    assert(replacement && typeof replacement === 'object' && 'operationId' in replacement)
    expect(opened.table('knowledge_bases').get(`${courseId}/2`)).toMatchObject({
      data: { operationId: replacement.operationId, completedAt: null },
    })
    expect(opened.table('operations').get(operation.key)).toEqual(historical)
    expect(
      await call(ctx, agent, 'learn_course_read', { view: 'operations', courseId }),
    ).toMatchObject({
      isError: false,
    })
    const stopped = await call(ctx, agent, 'learn_stop', {
      kind: 'operation',
      courseId,
      operationId: replacement.operationId,
    })
    expect(stopped).toMatchObject({
      isError: false,
      value: { answer: { operation: { state: 'stopped' } } },
    })
    const resumed = await buildRequest(ctx, agent)
    expect(valueOf(await call(ctx, agent, 'learn_work_start', resumed)).answer).toMatchObject({
      result: 'applied',
      operation: { state: 'running', operationId: replacement.operationId },
    })
    expect([...opened.table('knowledge_bases').entries()].map(([key]) => key)).toEqual([
      `${courseId}/1`,
      `${courseId}/2`,
    ])
    expect(
      await call(ctx, agent, 'learn_stop', {
        kind: 'operation',
        courseId,
        operationId: replacement.operationId,
      }),
    ).toMatchObject({ isError: false })
    // At the next opening the pinned target is the already answering identity. The other
    // preparation remains a stopped contender, not a free slot or an applied retry.
    const operations = opened.table('operations')
    const bases = opened.table('knowledge_bases')
    assert(typeof replacement.operationId === 'string')
    const candidateId = replacement.operationId
    const switchIdentity = async (
      slot: string,
      operationId: string,
      model: typeof previousModel,
    ) => {
      const base = bases.get(slot)
      const operation = operations.get(operationId)
      assert(base && typeof base === 'object' && 'data' in base)
      assert(operation && typeof operation === 'object' && 'data' in operation)
      const parsedBase = parseKnowledgeBaseRecord(slot, base.data)
      const parsedOperation = parseKnowledgeBaseOperationRecord(operationId, operation.data)
      assert(parsedBase && parsedOperation)
      await bases.put(slot, { ...base, data: { ...parsedBase, model } })
      await operations.put(operationId, {
        ...operation,
        data: { ...parsedOperation, subject: { ...parsedOperation.subject, model } },
      })
    }
    await switchIdentity(`${courseId}/1`, operation.key, saved.model)
    await switchIdentity(`${courseId}/2`, candidateId, previousModel)
    const next = await reopen()
    const history = [...next.table('operations').entries()]
    const slots = [...next.table('knowledge_bases').entries()]
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    await buildRequest(ctx, agent)
    qualified(agent.session, true, true, 0)
    const competing = await buildRequest(ctx, agent)
    expect(await call(ctx, agent, 'learn_work_start', competing)).toMatchObject({
      error: { info: { code: 'dsh-learn/preview-outdated' } },
    })
    expect([...next.table('operations').entries()]).toEqual(history)
    expect([...next.table('knowledge_bases').entries()]).toEqual(slots)
  })
})

// The agreed native seam checks the closed start request and never treats unobserved tools as ready.
test('refuses a preview with unmet local conditions without writing', async () => {
  await mounted(async (ctx, agent, sibling) => {
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    const shown = valueOf(await call(ctx, agent, 'learn_preview', preview)).answer
    assert(shown && typeof shown === 'object' && 'previewId' in shown)
    const request = { kind: 'knowledge-base', courseId, previewId: shown.previewId }
    expect(
      await call(ctx, agent, 'learn_work_start', { ...request, processorReady: true }),
    ).toMatchObject({
      error: { info: { code: 'dsh-learn/invalid-input' } },
    })
    expect(await call(ctx, sibling, 'learn_work_start', request)).toMatchObject({
      error: { info: { code: 'UNKNOWN_TOOL' } },
    })
    const failed = await call(ctx, agent, 'learn_work_start', request)
    expect(failed).toMatchObject({ error: { info: { code: 'dsh-learn/precondition-failed' } } })
    expect(JSON.stringify(failed.content)).toContain('nothing-to-process')
    expect(JSON.stringify(failed.content)).toContain('processor-not-ready')
  })
})

// Failure changes durable admission, history replay or the acknowledged tool projection.
test('admits one verified numbered build and replays its start without current observations', async () => {
  using clock = vi.spyOn(performance, 'now')
  clock.mockReturnValue(400_000)
  await mounted(async (ctx, agent, sibling, home, store, _withdraw, reopen) => {
    const { version, unobserve } = await showBuild(ctx, agent, home)
    const request = await buildRequest(ctx, agent)
    const [started, repeated] = await Promise.all([
      call(ctx, agent, 'learn_work_start', request),
      call(ctx, agent, 'learn_work_start', request),
    ])
    const first = valueOf(started).answer
    assert(first && typeof first === 'object' && 'operation' in first)
    expect(valueOf(repeated).answer).toEqual({ ...first, result: 'already-applied' })
    expect(first).toMatchObject({
      result: 'applied',
      confirmationId: null,
      changeNumber: null,
      operation: {
        kind: 'knowledge-base',
        courseId,
        state: 'running',
        executor: 'this-conversation',
        subject: { kind: 'knowledge-base', materials: [version] },
        partCounts: { ready: 0, unfinished: 1, outcomeUnknown: 0, total: 1 },
      },
    })
    const operation = first.operation
    assert(operation && typeof operation === 'object' && 'operationId' in operation)
    const { operationId } = operation
    assert(typeof operationId === 'string')
    expect(store.table('operations').get(operationId)).toMatchObject({
      owner: courseId,
      data: {
        courseId,
        operationId,
        baseNumber: 1,
        starts: [{ sessionId: agent.session.id, previewId: request.previewId, estimate: null }],
      },
    })
    expect(store.table('knowledge_bases').get(`${courseId}/1`)).toMatchObject({
      owner: courseId,
      data: {
        operationId,
        baseNumber: 1,
        completedAt: null,
        sources: [{ version, resultNumber: 1, fragmentCount: 1, indexedCount: 0 }],
      },
    })
    expect(store.table('processing_parts').get(`${operationId}/p0001`)).toMatchObject({
      owner: courseId,
      data: {
        operationId,
        partId: 'p0001',
        version,
        fragmentRange: { resultNumber: 1, first: 0, last: 0 },
        processingKind: 'search-data',
        state: 'not-started',
        sends: [],
        cost: null,
      },
    })
    expect([...store.table('confirmations').entries()]).toEqual([])
    expect([...store.table('course_changes').entries()]).toEqual([])
    const courses = store.table('courses')
    const course = courses.get(courseId)
    assert(course && typeof course === 'object' && 'data' in course)
    assert(course.data && typeof course.data === 'object')
    await courses.put(courseId, {
      ...course,
      data: { ...course.data, title: 'Geometry '.repeat(5_000) },
    })
    const oversizedReplay = await call(ctx, agent, 'learn_work_start', request)
    expect(oversizedReplay).toMatchObject({ error: { info: { code: 'TOOL_OUTCOME_UNKNOWN' } } })
    expect(JSON.stringify(oversizedReplay.content)).toContain('output-too-large')
    await courses.put(courseId, course)
    await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId })
    const foreign = await call(ctx, sibling, 'learn_work_start', request)
    expect(foreign).toMatchObject({ error: { info: { code: 'dsh-learn/preview-outdated' } } })
    expect(JSON.stringify(foreign.content)).toContain('other-conversation')
    const ownDisplay = await buildRequest(ctx, sibling)
    expect(valueOf(await call(ctx, sibling, 'learn_work_start', ownDisplay)).answer).toMatchObject({
      result: 'already-applied',
      operation: { operationId, executor: 'other-conversation' },
    })
    unobserve()
    const opened = await reopen()
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    expect(valueOf(await call(ctx, agent, 'learn_work_start', request)).answer).toMatchObject({
      result: 'already-applied',
      operation: { operationId, state: 'stopped', stopReason: 'host-restarted', executor: 'none' },
    })
    expect([...opened.table('operations').entries()]).toHaveLength(1)
  })
})

// Failure changes the shared observed-write fence or the authority of the operations decision.
test.for([
  { table: 'processing_parts', committed: true, decided: false },
  { table: 'knowledge_bases', committed: true, decided: false },
  { table: 'operations', committed: false, decided: false },
  { table: 'operations', committed: true, decided: true },
] as const)(
  'does not replay unknown $table writes (committed: $committed)',
  async ({ table, committed, decided }) => {
    using clock = vi.spyOn(performance, 'now')
    clock.mockReturnValue(400_000)
    await mounted(async (ctx, agent, _sibling, home, store, _withdraw, reopen) => {
      await showBuild(ctx, agent, home)
      const request = await buildRequest(ctx, agent)
      const rows = store.table(table)
      const put = rows.put.bind(rows)
      const entered = Promise.withResolvers<undefined>()
      const ack = Promise.withResolvers<undefined>()
      using intercepted = vi.spyOn(rows, 'put').mockImplementation(async (key, value) => {
        if (committed) await put(key, value)
        entered.resolve(undefined)
        await ack.promise
      })
      const initial = call(ctx, agent, 'learn_work_start', request)
      await entered.promise
      const simultaneous = call(ctx, agent, 'learn_work_start', request)
      try {
        const inventory = bindCourseDeletionInventory(store, () => [])
        expect(inventory.previewEvidence(courseId)).toMatchObject({
          kind: 'storage-unavailable',
          reason: 'read-failed',
        })
      } finally {
        ack.reject(
          Object.assign(new Error('Fixture lost acknowledgement'), { code: 'unknown-state' }),
        )
      }
      expect(await initial).toMatchObject({ error: { info: { code: 'TOOL_OUTCOME_UNKNOWN' } } })
      expect(await simultaneous).toMatchObject({
        error: { info: { code: 'dsh-learn/storage-unavailable' } },
      })
      expect(intercepted).toHaveBeenCalledTimes(1)
      const after = await reopen()
      await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
      const readback = await call(ctx, agent, 'learn_work_start', request)
      if (decided) expect(valueOf(readback).answer).toMatchObject({ result: 'already-applied' })
      else
        expect(readback).toMatchObject({ error: { info: { code: 'dsh-learn/preview-outdated' } } })
      expect([...after.table('operations').entries()]).toHaveLength(decided ? 1 : 0)
    })
  },
)

/**
 * Observe Learn's owned native-tool result before the dispatcher may withhold a cancelled reply.
 * @param ctx Mounted native registration.
 * @param agent Chat whose native model step is supplied.
 * @param request Closed start request.
 * @returns Direct calls with controlled turn authority and cancellation.
 */
function executeBuild(ctx: Context, agent: Agent, request: object) {
  const name = 'learn_work_start'
  const definition = ctx.tools.get(name, agent)
  assert(definition)
  type Execution = Parameters<typeof definition.execute>[1]
  const callId = 'synthetic-start-ack' as Execution['callId']
  const args = { request }
  return (signal: AbortSignal, withStep = true, caller = agent) =>
    definition.execute(args, {
      name,
      arguments: args,
      agent: caller,
      signal,
      ...(withStep ? { toolStep: buildModelStep(agent) } : {}),
      callId,
      rootCallId: callId,
      token: Symbol() as Execution['token'],
      deferContext() {},
      concludeTurn() {},
    })
}

// Exercise the mounted Learn result before DSH can suppress delivery of a cancelled call.
test('returns the confirmed deciding acknowledgement despite cancellation after dispatch', async () => {
  using clock = vi.spyOn(performance, 'now')
  clock.mockReturnValue(400_000)
  await mounted(async (ctx, agent, _sibling, home, store, _withdraw, reopen) => {
    await showBuild(ctx, agent, home)
    const request = await buildRequest(ctx, agent)
    const execute = executeBuild(ctx, agent, request)
    const operations = store.table('operations')
    const put = operations.put.bind(operations)
    const entered = Promise.withResolvers<undefined>()
    const ack = Promise.withResolvers<undefined>()
    using intercepted = vi.spyOn(operations, 'put').mockImplementationOnce(async (key, value) => {
      entered.resolve(undefined)
      await ack.promise
      await put(key, value)
    })
    const stopped = AbortSignal.abort()
    await expect(execute(stopped)).rejects.toBe(stopped.reason)
    await expect(execute(new AbortController().signal, false)).rejects.toThrow(
      'dsh-learn/confirmation-unavailable',
    )
    // A replacement Agent with the same Session cannot borrow the previous Agent's model step.
    const replacement = { ...agent }
    {
      using registry = vi.spyOn(ctx.agents, 'get').mockReturnValue(replacement)
      await expect(execute(new AbortController().signal, true, replacement)).rejects.toThrow(
        'dsh-learn/confirmation-unavailable',
      )
      expect(registry).toHaveBeenCalledWith(agent.session.id)
    }
    expect(intercepted).not.toHaveBeenCalled()
    expect([...store.table('processing_parts').entries()]).toEqual([])

    const controller = new AbortController()
    const pending = execute(controller.signal)
    await entered.promise
    controller.abort()
    ack.resolve(undefined)
    const result = await pending
    const { key: operationId } = onlyRow(store, 'operations')
    expect(result).toMatchObject({
      answer: {
        result: 'applied',
        operation: { operationId, state: 'stopped', stopReason: 'executor-lost' },
      },
    })
    expect(intercepted).toHaveBeenCalledTimes(2)
    const opened = await reopen()
    await call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    expect(valueOf(await call(ctx, agent, 'learn_work_start', request)).answer).toMatchObject({
      result: 'already-applied',
      operation: { operationId, state: 'stopped', stopReason: 'executor-lost' },
    })
    expect([...opened.table('operations').entries()]).toHaveLength(1)
  })
})

// The resume ACK and the automatic executor-loss stop are two distinct decisions.
test.for(['definite', 'unknown'] as const)(
  'keeps a confirmed resume and revokes execution when the follow-up stop failure is %s',
  async (failure) => {
    using clock = vi.spyOn(performance, 'now')
    clock.mockReturnValue(400_000)
    await mounted(async (ctx, agent, sibling, home, store, _withdraw, reopen) => {
      ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
      await showBuild(ctx, agent, home, 65)
      const first = await buildRequest(ctx, agent)
      valueOf(await call(ctx, agent, 'learn_work_start', first))
      const { key: operationId } = onlyRow(store, 'operations')
      const address = { courseId, operationId }
      const operations = { view: 'operations', ...address }
      const parts = store.table('processing_parts')
      const partKey = `${operationId}/p0001`
      const part = parts.get(partKey)
      assert(part && typeof part === 'object' && 'data' in part)
      const data = parseKnowledgeBasePartRecord(partKey, part.data)
      assert(data)
      const confirmed = { ...part, data: { ...data, state: 'read' } }
      await parts.put(partKey, confirmed)
      await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId })
      valueOf(await call(ctx, sibling, 'learn_stop', { kind: 'operation', ...address }))
      const resume = await buildRequest(ctx, agent)
      expect(resume.previewId).not.toEqual(first.previewId)
      const table = store.table('operations')
      const put = table.put.bind(table)
      const dispatched = Promise.withResolvers<undefined>()
      const startAck = Promise.withResolvers<undefined>()
      const stopping = Promise.withResolvers<undefined>()
      const stopAck = Promise.withResolvers<undefined>()
      using writes = vi
        .spyOn(table, 'put')
        .mockImplementationOnce(async (key, value) => {
          dispatched.resolve(undefined)
          await startAck.promise
          await put(key, value)
        })
        .mockImplementationOnce(async (key, value) => {
          try {
            if (failure === 'unknown') await put(key, value)
          } finally {
            stopping.resolve(undefined)
          }
          await stopAck.promise
          throw Object.assign(new Error('Fixture stop acknowledgement failed'), {
            code: failure === 'unknown' ? 'unknown-state' : 'ERR_SQLITE_ERROR',
          })
        })
      const cancellation = new AbortController()
      const pending =
        failure === 'definite'
          ? executeBuild(ctx, agent, resume)(cancellation.signal)
          : call(ctx, agent, 'learn_work_start', resume).then(valueOf)
      await dispatched.promise
      if (failure === 'definite') cancellation.abort()
      else endBuildTurn(agent)
      startAck.resolve(undefined)
      await stopping.promise
      const unavailable = { error: { info: { code: 'dsh-learn/storage-unavailable' } } }
      try {
        expect(await call(ctx, sibling, 'learn_course_read', operations)).toMatchObject(unavailable)
      } finally {
        stopAck.resolve(undefined)
      }
      const receipt = {
        operation: {
          operationId,
          state: 'running',
          stopReason: null,
          executor: 'none',
          allowedActions: [],
          partCounts: { ready: 1, unfinished: 1 },
        },
      }
      await expect(pending).resolves.toMatchObject({ answer: { result: 'applied', ...receipt } })
      expect(valueOf(await call(ctx, agent, 'learn_work_start', resume)).answer).toMatchObject({
        result: 'already-applied',
        ...receipt,
      })
      expect(await call(ctx, sibling, 'learn_course_read', operations)).toMatchObject(unavailable)
      expect(await call(ctx, sibling, 'learn_work_start', resume)).toMatchObject(unavailable)
      expect(await call(ctx, agent, 'learn_preview', preview)).toMatchObject(unavailable)
      expect(writes).toHaveBeenCalledTimes(2)
      expect(parts.get(partKey)).toEqual(confirmed)
      const opened = await reopen()
      expect(
        valueOf(await call(ctx, sibling, 'learn_course_read', operations)).answer,
      ).toMatchObject({
        details: {
          operationId,
          state: 'stopped',
          stopReason: failure === 'definite' ? 'host-restarted' : 'executor-lost',
          executor: 'none',
          partCounts: { ready: 1, unfinished: 1 },
        },
      })
      expect(opened.table('processing_parts').get(partKey)).toEqual(confirmed)
    })
  },
)

// Failure changes the last native execution check before the operations deciding write.
test('does not acknowledge start if its exact turn ends after preparing its numbered records', async () => {
  using clock = vi.spyOn(performance, 'now')
  clock.mockReturnValue(400_000)
  await mounted(async (ctx, agent, _sibling, home, store) => {
    const { onObserve } = await showBuild(ctx, agent, home)
    const request = await buildRequest(ctx, agent)
    let checks = 0
    onObserve(() => {
      checks++
      if (checks === 2) endBuildTurn(agent)
    })
    const result = await call(ctx, agent, 'learn_work_start', request)
    expect(result).toMatchObject({
      error: { info: { code: 'dsh-learn/confirmation-unavailable' } },
    })
    expect([...store.table('operations').entries()]).toEqual([])
    expect([...store.table('processing_parts').entries()]).toHaveLength(1)
  })
})

// Failure changes the mounted turn-loss adapter and the explicitly resumed remainder after reopening.
test.for(['turn-end', 'agent-disposed', 'idle', 'reopen'] as const)(
  'keeps one confirmed portion after %s and only resumes when the second chat starts it',
  async (interruption) => {
    using clock = vi.spyOn(performance, 'now')
    clock.mockReturnValue(400_000)
    await mounted(async (ctx, agent, sibling, home, store, withdraw, reopen) => {
      ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
      const { qualified } = await showBuild(ctx, agent, home, 65)
      const request = await buildRequest(ctx, agent)
      expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({ isError: false })
      const { key: operationId } = onlyRow(store, 'operations')
      ctx.emit('agent/status', { agent: sibling, status: 'idle' })
      const operations = { view: 'operations', courseId, operationId }
      expect(
        valueOf(await call(ctx, sibling, 'learn_course_read', operations)).answer,
      ).toMatchObject({
        details: { state: 'running', executor: 'other-conversation' },
      })
      const parts = store.table('processing_parts')
      const key = `${operationId}/p0001`
      const first = parts.get(key)
      assert(first && typeof first === 'object' && 'data' in first)
      const data = parseKnowledgeBasePartRecord(key, first.data)
      assert(data)
      const confirmed = { ...first, data: { ...data, state: 'read' } }
      await parts.put(key, confirmed)
      let after = store
      if (interruption === 'reopen') after = await reopen()
      else {
        const table = store.table('operations')
        const put = table.put.bind(table)
        const decided = Promise.withResolvers<undefined>()
        using write = vi.spyOn(table, 'put').mockImplementationOnce(async (recordKey, value) => {
          await put(recordKey, value)
          decided.resolve(undefined)
        })
        if (interruption === 'turn-end') endBuildTurn(agent)
        else if (interruption === 'idle') ctx.emit('agent/status', { agent, status: 'idle' })
        else withdraw()
        await decided.promise
        // The addressed repeat queues behind the automatic deciding ACK.
        await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId })
        const stopped = await call(ctx, sibling, 'learn_stop', {
          kind: 'operation',
          courseId,
          operationId,
        })
        expect(valueOf(stopped).answer).toMatchObject({
          operation: { stopReason: 'executor-lost' },
        })
        expect(write).toHaveBeenCalledTimes(1)
      }
      const expected = interruption === 'reopen' ? 'host-restarted' : 'executor-lost'
      const stopped = await call(ctx, sibling, 'learn_course_read', operations)
      expect(valueOf(stopped).answer).toMatchObject({
        details: {
          state: 'stopped',
          stopReason: expected,
          partCounts: { ready: 1, unfinished: 1 },
        },
      })
      await call(ctx, sibling, 'learn_preview', preview)
      qualified(sibling.session, true, true, interruption === 'reopen' ? 0 : 1)
      const continued = await buildRequest(ctx, sibling)
      const resume = await call(ctx, sibling, 'learn_work_start', continued)
      expect(valueOf(resume).answer).toMatchObject({
        result: 'applied',
        confirmationId: null,
        operation: {
          operationId,
          executor: 'this-conversation',
          state: 'running',
          partCounts: { ready: 1, unfinished: 1 },
        },
      })
      expect(after.table('processing_parts').get(key)).toEqual(confirmed)
      expect([...after.table('operations').entries()]).toHaveLength(1)
    })
  },
)

// Failure changes retained scope matching or the fresh qualified pair check, not vendor behavior.
test('refuses unmatched, expired, changed and no-longer-observed previews', async () => {
  using clock = vi.spyOn(performance, 'now').mockReturnValue(400_000)
  await mounted(async (ctx, agent, sibling, home, store) => {
    const { version, unobserve, qualified, move, onObserve } = await showBuild(ctx, agent, home)
    const request = await buildRequest(ctx, agent)
    await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId })
    const assertFailure = async (result: ReturnType<typeof call>, code: string, reason: string) => {
      const native = await result
      expect(native).toMatchObject({ error: { info: { code } } })
      expect(JSON.stringify(native.content)).toContain(reason)
    }
    await assertFailure(
      call(ctx, sibling, 'learn_work_start', request),
      'dsh-learn/preview-outdated',
      'other-conversation',
    )
    await assertFailure(
      call(ctx, agent, 'learn_work_start', { ...request, courseId: stepId }),
      'dsh-learn/preview-outdated',
      'missing',
    )
    const original = agent.session
    try {
      onObserve(() => {
        Object.assign(agent, { session: sibling.session })
      })
      await assertFailure(
        call(ctx, agent, 'learn_work_start', request),
        'dsh-learn/confirmation-unavailable',
        'no-live-agent',
      )
    } finally {
      Object.assign(agent, { session: original })
      onObserve()
    }
    unobserve()
    await assertFailure(
      call(ctx, agent, 'learn_work_start', request),
      'dsh-learn/processor-unavailable',
      'local-pair-unverified',
    )
    qualified(agent.session, false, true)
    await assertFailure(
      call(ctx, agent, 'learn_work_start', request),
      'dsh-learn/processor-unavailable',
      'search-model',
    )
    qualified(agent.session, true, false)
    await assertFailure(
      call(ctx, agent, 'learn_work_start', request),
      'dsh-learn/processor-unavailable',
      'vector-store',
    )
    qualified(agent.session, false, false)
    await assertFailure(
      call(ctx, agent, 'learn_work_start', request),
      'dsh-learn/processor-unavailable',
      'local-pair-unverified',
    )
    move(join(home, 'another-workspace'))
    qualified()
    await assertFailure(
      call(ctx, agent, 'learn_work_start', request),
      'dsh-learn/preview-outdated',
      'basis-changed',
    )
    move(home)
    qualified()
    clock.mockReturnValue(4_000_001)
    await assertFailure(
      call(ctx, agent, 'learn_work_start', request),
      'dsh-learn/preview-outdated',
      'missing',
    )
    clock.mockReturnValue(400_000)
    const current = await buildRequest(ctx, agent)
    expect(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'update',
        courseId,
        materialId: version.materialId,
        excluded: true,
      }),
    ).toMatchObject({ isError: false })
    await assertFailure(
      call(ctx, agent, 'learn_work_start', current),
      'dsh-learn/preview-outdated',
      'basis-changed',
    )
    expect([...store.table('operations').entries()]).toEqual([])
    expect([...store.table('processing_parts').entries()]).toEqual([])
  })
})

// Failure changes the final readiness lookup across acknowledged prerequisite writes.
test('refuses a replaced readiness receipt before deciding the build', async () => {
  using clock = vi.spyOn(performance, 'now')
  clock.mockReturnValue(400_000)
  await mounted(async (ctx, agent, _sibling, home, store) => {
    const { qualified } = await showBuild(ctx, agent, home)
    const request = await buildRequest(ctx, agent)
    const bases = store.table('knowledge_bases')
    const put = bases.put.bind(bases)
    const entered = Promise.withResolvers<undefined>()
    const ack = Promise.withResolvers<undefined>()
    using prepared = vi.spyOn(bases, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      entered.resolve(undefined)
      await ack.promise
    })
    using deciding = vi.spyOn(store.table('operations'), 'put')
    const pending = call(ctx, agent, 'learn_work_start', request)
    await entered.promise
    qualified(agent.session, true, false)
    ack.resolve(undefined)
    const refused = await pending
    expect(refused).toMatchObject({ error: { info: { code: 'dsh-learn/processor-unavailable' } } })
    expect(JSON.stringify(refused.content)).toContain('vector-store')
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/processor-unavailable' } },
    })
    expect(deciding).not.toHaveBeenCalled()
    expect(prepared).toHaveBeenCalledTimes(1)
    expect([...bases.entries()]).toHaveLength(1)
  })
})

// Failure changes prerequisite release and strict acknowledged put readback, not native I/O.
test.for([
  'late expiry',
  'known rejection',
  'unconfirmed readback',
  'unreadable readback',
] as const)('does not decide a start on %s', async (scenario) => {
  using clock = vi.spyOn(performance, 'now')
  clock.mockReturnValue(400_000)
  await mounted(async (ctx, agent, _sibling, home, store) => {
    await showBuild(ctx, agent, home)
    const request = await buildRequest(ctx, agent)
    const table = store.table(scenario === 'late expiry' ? 'knowledge_bases' : 'operations')
    const put = table.put.bind(table)
    using readback = vi.spyOn(table, 'get')
    using intercepted = vi.spyOn(table, 'put').mockImplementationOnce(async (key, value) => {
      if (scenario === 'unconfirmed readback') return
      if (scenario === 'known rejection')
        throw Object.assign(new Error('Fixture full medium'), {
          code: 'ERR_SQLITE_ERROR',
          errcode: 13,
        })
      await put(key, value)
      if (scenario === 'unreadable readback')
        readback.mockImplementationOnce(() => {
          throw new Error('Fixture unreadable slot')
        })
      else clock.mockReturnValue(4_000_001)
    })
    const refused = await call(ctx, agent, 'learn_work_start', request)
    const expected = {
      'late expiry': 'dsh-learn/preview-outdated',
      'known rejection': 'dsh-learn/write-failed',
      'unconfirmed readback': 'TOOL_OUTCOME_UNKNOWN',
      'unreadable readback': 'TOOL_OUTCOME_UNKNOWN',
    }
    expect(refused).toMatchObject({ error: { info: { code: expected[scenario] } } })
    expect([...store.table('operations').entries()]).toHaveLength(
      scenario === 'unreadable readback' ? 1 : 0,
    )
    expect([...store.table('processing_parts').entries()]).toHaveLength(1)
    expect(intercepted).toHaveBeenCalledTimes(1)
    if (scenario === 'unconfirmed readback' || scenario === 'unreadable readback') {
      expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
        error: { info: { code: 'dsh-learn/storage-unavailable' } },
      })
    } else if (scenario === 'known rejection') {
      expect(valueOf(await call(ctx, agent, 'learn_work_start', request)).answer).toMatchObject({
        result: 'applied',
      })
      expect([...store.table('operations').entries()]).toHaveLength(1)
      expect([...store.table('knowledge_bases').entries()]).toHaveLength(2)
    }
  })
})

const repairAcks = ['confirmed', 'unknown'] as const
test('a different selected identity cannot replay an already running build', async () => {
  using clock = vi.spyOn(performance, 'now')
  clock.mockReturnValue(400_000)
  await mounted(async (ctx, agent, sibling, home, store) => {
    const { qualified } = await showBuild(ctx, agent, home)
    valueOf(await call(ctx, agent, 'learn_work_start', await buildRequest(ctx, agent)))
    const { key, envelope } = onlyRow(store, 'operations')
    const operation = parseKnowledgeBaseOperationRecord(key, envelope.data)
    const baseRow = onlyRow(store, 'knowledge_bases')
    const base = parseKnowledgeBaseRecord(baseRow.key, baseRow.envelope.data)
    assert(operation && base)
    const model = { ...base.model, modelName: 'Previously selected fixture identity' }
    const running = {
      ...envelope,
      data: { ...operation, subject: { ...operation.subject, model } },
    }
    await store.table('operations').put(key, running)
    await store
      .table('knowledge_bases')
      .put(baseRow.key, { ...baseRow.envelope, data: { ...base, model } })
    await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId })
    qualified(sibling.session)
    const reply = await call(ctx, sibling, 'learn_work_start', await buildRequest(ctx, sibling))
    expect(reply).toMatchObject({ error: { info: { code: 'dsh-learn/preview-outdated' } } })
    expect(JSON.stringify(reply.content)).toContain('basis-changed')
    expect([...store.table('operations').entries()]).toEqual([[key, running]])
  })
})

// Failure changes the start service's remainder, exact continuation order or accepted history.
test.for(repairAcks)('resumes exact remaining work only after a %s base repair', async (ack) => {
  using clock = vi.spyOn(performance, 'now')
  clock.mockReturnValue(400_000)
  await mounted(async (ctx, agent, sibling, home, store) => {
    const { qualified } = await showBuild(ctx, agent, home, 65)
    const original = await buildRequest(ctx, agent)
    expect(valueOf(await call(ctx, agent, 'learn_work_start', original)).answer).toMatchObject({
      operation: { partCounts: { ready: 0, unfinished: 2, outcomeUnknown: 0, total: 2 } },
    })
    const { key: operationId, envelope } = onlyRow(store, 'operations')
    const saved = parseKnowledgeBaseOperationRecord(operationId, envelope.data)
    assert(saved)
    const rows = store.table('processing_parts')
    const firstKey = `${operationId}/p0001`
    const first = rows.get(firstKey)
    assert(first && typeof first === 'object' && 'data' in first)
    const part = parseKnowledgeBasePartRecord(firstKey, first.data)
    assert(part)
    expect(part.fragmentRange).toEqual({ resultNumber: 1, first: 0, last: 63 })
    expect(rows.get(`${operationId}/p0002`)).toMatchObject({
      data: { fragmentRange: { resultNumber: 1, first: 64, last: 64 } },
    })
    // Seed a completed part and a stopped decision; executor/stop are not invoked by this ticket.
    const confirmed = { ...first, data: { ...part, state: 'read' } }
    await rows.put(firstKey, confirmed)
    await call(ctx, sibling, 'learn_course_read', { view: 'course', courseId })
    qualified(sibling.session)
    const runningDisplay = await buildRequest(ctx, sibling)
    expect(
      valueOf(await call(ctx, sibling, 'learn_work_start', runningDisplay)).answer,
    ).toMatchObject({
      result: 'already-applied',
      operation: { operationId, state: 'running', executor: 'other-conversation' },
    })
    await store.table('operations').put(operationId, {
      ...envelope,
      data: { ...saved, state: 'stopped', stopReason: 'host-restarted' },
    })
    expect(valueOf(await call(ctx, agent, 'learn_work_start', original)).answer).toMatchObject({
      result: 'already-applied',
      operation: { operationId, state: 'stopped', executor: 'none' },
    })
    const runningReplay = await call(ctx, sibling, 'learn_work_start', runningDisplay)
    expect(runningReplay).toMatchObject({
      error: { info: { code: 'dsh-learn/preview-outdated' } },
    })
    expect(JSON.stringify(runningReplay.content)).toContain('basis-changed')
    expect(store.table('operations').get(operationId)).toMatchObject({
      data: { state: 'stopped', starts: saved.starts },
    })
    qualified()
    const firstStopDisplay = await buildRequest(ctx, agent)
    qualified(sibling.session)
    const display = valueOf(await call(ctx, sibling, 'learn_preview', preview)).answer
    assert(display && typeof display === 'object' && 'previewId' in display)
    expect(display).toMatchObject({
      scope: 'Продолжение построения. Фрагментов для построения: 1.',
      failedChecks: [],
    })
    const next = { kind: 'knowledge-base', courseId, previewId: display.previewId }
    const tailKey = `${operationId}/p0002`
    const tail = rows.get(tailKey)
    assert(tail && typeof tail === 'object' && 'data' in tail)
    const tailData = parseKnowledgeBasePartRecord(tailKey, tail.data)
    assert(tailData)
    await rows.put(tailKey, { ...tail, data: { ...tailData, state: 'read' } })
    expect(await call(ctx, sibling, 'learn_work_start', next)).toMatchObject({
      error: { info: { code: 'dsh-learn/preview-outdated' } },
    })
    // Restore the synthetic part and obtain a new display, never reuse the refused one.
    await rows.put(tailKey, tail)
    const continued = await buildRequest(ctx, sibling)
    const bases = store.table('knowledge_bases')
    const { key: baseKey } = onlyRow(store, 'knowledge_bases')
    expect(bases.get(baseKey)).toMatchObject({ data: { sources: [{ indexedCount: 0 }] } })
    const decisions = store.table('operations')
    const putDecision = decisions.put.bind(decisions)
    let atDispatch: unknown
    using deciding = vi.spyOn(decisions, 'put').mockImplementationOnce(async (key, value) => {
      atDispatch = bases.get(baseKey)
      await putDecision(key, value)
    })
    const putBase = bases.put.bind(bases)
    using baseRepair = vi.spyOn(bases, 'put')
    using partsWrite = vi.spyOn(rows, 'put')
    if (ack === 'unknown') {
      baseRepair.mockImplementationOnce(async (key, value) => {
        await putBase(key, value)
        throw Object.assign(new Error('Fixture lost base repair acknowledgement'), {
          code: 'unknown-state',
        })
      })
    }
    const continuation = await call(ctx, sibling, 'learn_work_start', continued)
    expect(baseRepair).toHaveBeenCalledTimes(1)
    expect(partsWrite).not.toHaveBeenCalled()
    expect(rows.get(firstKey)).toEqual(confirmed)
    expect([...rows.entries()]).toHaveLength(2)
    if (ack === 'unknown') {
      expect(continuation).toMatchObject({ error: { info: { code: 'TOOL_OUTCOME_UNKNOWN' } } })
      expect(deciding).not.toHaveBeenCalled()
      expect(onlyRow(store, 'operations').envelope).toMatchObject({
        data: { state: 'stopped', starts: saved.starts },
      })
      expect(await call(ctx, sibling, 'learn_work_start', continued)).toMatchObject({
        error: { info: { code: 'dsh-learn/storage-unavailable' } },
      })
      return
    }
    expect(atDispatch).toMatchObject({
      data: { sources: [{ resultNumber: 1, fragmentCount: 65, indexedCount: 64 }] },
    })
    expect(valueOf(continuation).answer).toMatchObject({
      result: 'applied',
      confirmationId: null,
      operation: {
        operationId,
        state: 'running',
        executor: 'this-conversation',
        partCounts: { ready: 1, unfinished: 1, outcomeUnknown: 0, total: 2 },
      },
    })
    expect(deciding).toHaveBeenCalledTimes(1)
    const resumed = onlyRow(store, 'operations').envelope
    expect(resumed).toMatchObject({
      data: {
        starts: [
          saved.starts[0],
          { sessionId: sibling.session.id, previewId: continued.previewId },
        ],
      },
    })
    const runningAgain = parseKnowledgeBaseOperationRecord(operationId, resumed.data)
    assert(runningAgain)
    // The same pending range in a second stopped attempt is not the first stopped attempt.
    await decisions.put(operationId, {
      ...resumed,
      data: { ...runningAgain, state: 'stopped', stopReason: 'host-restarted' },
    })
    qualified()
    expect(await call(ctx, agent, 'learn_work_start', firstStopDisplay)).toMatchObject({
      error: { info: { code: 'dsh-learn/preview-outdated' } },
    })
    const currentStopDisplay = await buildRequest(ctx, agent)
    expect(
      valueOf(await call(ctx, agent, 'learn_work_start', currentStopDisplay)).answer,
    ).toMatchObject({
      result: 'applied',
      operation: { operationId, state: 'running' },
    })
    expect(baseRepair).toHaveBeenCalledTimes(1)
    expect(partsWrite).not.toHaveBeenCalled()
  })
})

// Failure changes the persisted contract join or the course-only destructive inventory.
test('deletion captures all owned build kinds and admission refuses mismatched or newer dependencies', async () => {
  using clock = vi.spyOn(performance, 'now')
  clock.mockReturnValue(400_000)
  await mounted(async (ctx, agent, _sibling, home, store) => {
    await showBuild(ctx, agent, home)
    const request = await buildRequest(ctx, agent)
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({ isError: false })
    const operation = onlyRow(store, 'operations')
    const base = onlyRow(store, 'knowledge_bases')
    const part = onlyRow(store, 'processing_parts')
    const saved = parseKnowledgeBaseRecord(base.key, base.envelope.data)
    const planned = parseKnowledgeBasePartRecord(part.key, part.envelope.data)
    assert(saved && planned)
    const otherOp = '716b3602-7739-4ad0-91e7-5e74d43a0065'
    const otherBase = {
      ...base.envelope,
      owner: stepId,
      data: { ...saved, courseId: stepId, operationId: otherOp },
    }
    const bases = store.table('knowledge_bases')
    await bases.put(`${stepId}/1`, otherBase)
    const inventory = bindCourseDeletionInventory(store, () => [])
    const ownProof = inventory.previewEvidence(courseId)
    assert(ownProof.kind === 'readable')
    const buildRows = ownProof.scope.inventory.rows.filter(({ table }) =>
      ['operations', 'processing_parts', 'knowledge_bases'].includes(table),
    )
    expect(buildRows.map(({ table, key }) => ({ table, key }))).toEqual([
      { table: 'knowledge_bases', key: base.key },
      { table: 'operations', key: operation.key },
      { table: 'processing_parts', key: part.key },
    ])
    await bases.put(base.key, {
      ...base.envelope,
      data: { ...saved, sources: saved.sources.map((row) => ({ ...row, fragmentCount: 2 })) },
    })
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
    await bases.put(base.key, base.envelope)
    const rows = store.table('processing_parts')
    const crossOwner = { ...part.envelope, owner: stepId, data: { ...planned, courseId: stepId } }
    await rows.put(part.key, crossOwner)
    expect(inventory.previewEvidence(courseId)).toMatchObject({
      kind: 'content-unavailable',
      reason: 'record-damaged',
    })
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
    expect(rows.get(part.key)).toEqual(crossOwner)
    const damaged = { ...part.envelope, data: { ...planned, operationId: 'damaged-address' } }
    await rows.put(part.key, damaged)
    expect(inventory.previewEvidence(courseId)).toMatchObject({
      kind: 'content-unavailable',
      reason: 'record-damaged',
    })
    const generation = generationHistory.at(-1)
    assert(generation)
    expect(hasRowsOutsideDeletionInventory(store, generation)).toBe(true)
    expect(rows.get(part.key)).toEqual(damaged)
    await rows.put(part.key, part.envelope)
    const decided = parseKnowledgeBaseOperationRecord(operation.key, operation.envelope.data)
    assert(decided)
    await store.table('operations').put(otherOp, {
      ...operation.envelope,
      owner: stepId,
      data: { ...decided, courseId: stepId, operationId: otherOp },
    })
    expect(hasRowsOutsideDeletionInventory(store, generation)).toBe(false)
    const foreignPayload = {
      ...part.envelope,
      owner: stepId,
      data: { ...planned, courseId: stepId, operationId: otherOp },
    }
    await rows.put(part.key, foreignPayload)
    expect(inventory.previewEvidence(courseId)).toMatchObject({
      kind: 'content-unavailable',
      reason: 'record-damaged',
    })
    expect(inventory.capture(courseId)).toMatchObject({
      kind: 'content-unavailable',
      reason: 'record-damaged',
    })
    expect(hasRowsOutsideDeletionInventory(store, generation)).toBe(true)
    expect(rows.get(part.key)).toEqual(foreignPayload)
    await rows.put(part.key, part.envelope)
    for (const partId of ['p0000', 'p00001']) {
      const alias = `${operation.key}/${partId}`
      const invalid = { ...part.envelope, data: { ...planned, partId } }
      await rows.put(alias, invalid)
      expect(inventory.previewEvidence(courseId)).toMatchObject({
        kind: 'content-unavailable',
        reason: 'record-damaged',
      })
      expect(rows.get(alias)).toEqual(invalid)
      await rows.delete(alias)
    }
    const newer = { ...part.envelope, v: 2 }
    await rows.put(part.key, newer)
    expect(inventory.previewEvidence(courseId)).toMatchObject({
      kind: 'content-unavailable',
      reason: 'record-newer',
    })
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
    expect(rows.get(part.key)).toEqual(newer)
    expect(bases.get(`${stepId}/1`)).toEqual(otherBase)
  })
})

// Failure changes exact join/refusal. These are storage corruption probes, not alternate producers.
test('preserves occupied noncanonical, contradictory and incomplete durable start records', async () => {
  using clock = vi.spyOn(performance, 'now')
  clock.mockReturnValue(400_000)
  await mounted(async (ctx, agent, _sibling, home, store) => {
    await showBuild(ctx, agent, home)
    const request = await buildRequest(ctx, agent)
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({ isError: false })
    const operation = onlyRow(store, 'operations')
    const base = onlyRow(store, 'knowledge_bases')
    const part = onlyRow(store, 'processing_parts')
    const decided = parseKnowledgeBaseOperationRecord(operation.key, operation.envelope.data)
    const saved = parseKnowledgeBaseRecord(base.key, base.envelope.data)
    const planned = parseKnowledgeBasePartRecord(part.key, part.envelope.data)
    assert(decided && saved && planned)
    const wrongPin = { ...planned.version, materialVersion: 2 }
    const complete = {
      ...decided,
      state: 'done',
      outcome: { kind: 'knowledge-base' },
      finishedAt: decided.updatedAt,
    }
    const cases = [
      { table: 'operations', slot: operation, data: { ...decided, baseNumber: 2 } },
      { table: 'operations', slot: operation, data: { ...decided, cloudCharge: 'not supported' } },
      {
        table: 'operations',
        slot: operation,
        data: {
          ...decided,
          processingCounts: { ...decided.processingCounts, ready: 1, unfinished: 0 },
        },
      },
      {
        table: 'operations',
        slot: operation,
        data: {
          ...decided,
          processingCounts: { ...decided.processingCounts, total: 2, unfinished: 2 },
        },
      },
      { table: 'operations', slot: operation, data: complete },
      { table: 'knowledge_bases', slot: base, data: { ...saved, baseNumber: 2 } },
      {
        table: 'knowledge_bases',
        slot: base,
        data: { ...saved, model: { ...saved.model, modelName: 'Wrong model' } },
      },
      {
        table: 'knowledge_bases',
        slot: base,
        data: { ...saved, sources: saved.sources.map((row) => ({ ...row, version: wrongPin })) },
      },
      {
        table: 'knowledge_bases',
        slot: base,
        data: { ...saved, sources: saved.sources.map((row) => ({ ...row, indexedCount: 1 })) },
      },
      { table: 'processing_parts', slot: part, data: { ...planned, partId: 'p0002' } },
      { table: 'processing_parts', slot: part, data: { ...planned, version: wrongPin } },
      {
        table: 'processing_parts',
        slot: part,
        data: { ...planned, processorId: 'foreign-local-processor' },
      },
      {
        table: 'processing_parts',
        slot: part,
        data: { ...planned, fragmentRange: { ...planned.fragmentRange, resultNumber: 2 } },
      },
      {
        table: 'processing_parts',
        slot: part,
        data: { ...planned, fragmentRange: { resultNumber: 1, first: 1, last: 1 } },
      },
      {
        table: 'processing_parts',
        slot: part,
        data: { ...planned, fragmentRange: { ...planned.fragmentRange, last: 1 } },
      },
    ] as const
    for (const { table, slot, data } of cases) {
      const rows = store.table(table)
      const corrupted = { ...slot.envelope, data }
      await rows.put(slot.key, corrupted)
      expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
        error: { info: { code: 'dsh-learn/storage-unavailable' } },
      })
      expect(rows.get(slot.key)).toEqual(corrupted)
      await rows.put(slot.key, slot.envelope)
    }
    const parts = store.table('processing_parts')
    const decisions = store.table('operations')
    const extraKey = `${operation.key}/p0002`
    const duplicateRange = { ...part.envelope, data: { ...planned, partId: 'p0002' } }
    await parts.put(extraKey, duplicateRange)
    await decisions.put(operation.key, {
      ...operation.envelope,
      data: {
        ...decided,
        processingCounts: { ...decided.processingCounts, total: 2, unfinished: 2 },
      },
    })
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
    expect(parts.get(extraKey)).toEqual(duplicateRange)
    await parts.delete(extraKey)
    await decisions.put(operation.key, operation.envelope)
    await parts.delete(part.key)
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
    await parts.put(part.key, { ...part.envelope, data: { ...planned, state: 'read' } })
    await decisions.put(operation.key, { ...operation.envelope, data: complete })
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
    await store
      .table('knowledge_bases')
      .put(base.key, { ...base.envelope, data: { ...saved, completedAt: decided.updatedAt } })
    expect(valueOf(await call(ctx, agent, 'learn_work_start', request)).answer).toMatchObject({
      result: 'already-applied',
      operation: { state: 'done', allowedActions: [], executor: 'none' },
    })
    await parts.put(part.key, { ...part.envelope, owner: stepId })
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
    await parts.put(part.key, { ...part.envelope, data: { ...planned, state: 'read' } })
    const secondId = '22792d61-a49e-46b9-98d7-6188adead228'
    await store.table('knowledge_bases').put(`${courseId}/2`, {
      ...base.envelope,
      data: { ...saved, baseNumber: 2, operationId: secondId },
    })
    await parts.put(`${secondId}/p0001`, {
      ...part.envelope,
      data: { ...planned, operationId: secondId },
    })
    await decisions.put(secondId, {
      ...operation.envelope,
      data: { ...decided, baseNumber: 2, operationId: secondId },
    })
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
    await decisions.put(operation.key, operation.envelope)
    expect(await call(ctx, agent, 'learn_work_start', request)).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
  })
})

// Failure changes native course admission, complete framing or the existing mutation gate.
test('withholds deciding writes for an unavailable course, damaged source or nonfitting reply', async () => {
  using clock = vi.spyOn(performance, 'now')
  clock.mockReturnValue(400_000)
  await mounted(async (ctx, agent, _sibling, home, store) => {
    await showBuild(ctx, agent, home)
    const request = await buildRequest(ctx, agent)
    const result = () => call(ctx, agent, 'learn_work_start', request)
    expect(
      await call(ctx, agent, 'learn_work_start', {
        ...request,
        courseId: 'aa8659e0-c1fe-4356-bd5e-72ecc3a15ba2',
      }),
    ).toMatchObject({ error: { info: { code: 'dsh-learn/course-not-found' } } })
    const courses = store.table('courses')
    const row = courses.get(courseId)
    assert(row && typeof row === 'object' && 'data' in row)
    const { data } = row
    assert(data && typeof data === 'object')
    await courses.put(courseId, { ...row, data: { ...data, title: 'Geometry '.repeat(5_000) } })
    const nonfitting = await result()
    expect(nonfitting).toMatchObject({ error: { info: { code: 'TOOL_OUTCOME_UNKNOWN' } } })
    expect(JSON.stringify(nonfitting.content)).toContain('output-too-large')
    await courses.put(courseId, {
      ...row,
      data: {
        ...data,
        state: 'deleting',
        deletion: { confirmedAt: '2026-01-02T03:04:05.000Z', sessionIds: [], lastFailure: null },
      },
    })
    expect(await result()).toMatchObject({ error: { info: { code: 'dsh-learn/course-deleting' } } })
    await courses.put(courseId, row)
    const repository = bindKnowledgeBaseRecords(
      store,
      createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => []),
      { pending: () => undefined, canChange: () => false },
    )
    expect(() => repository.title(courseId)).toThrow('Хранилище недоступно.')
    const results = store.table('processing_results')
    const [saved] = [...results.entries()]
    assert(saved)
    await results.delete(saved[0])
    expect(await result()).toMatchObject({
      error: { info: { code: 'dsh-learn/storage-unavailable' } },
    })
    expect([...store.table('processing_parts').entries()]).toEqual([])
    expect([...store.table('operations').entries()]).toEqual([])
  })
})
