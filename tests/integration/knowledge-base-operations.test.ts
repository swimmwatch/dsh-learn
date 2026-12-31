import assert from 'node:assert/strict'

import { expect, test, vi } from 'vitest'

import type { prepareCourseDeletionQuestion } from '../../packages/learn/src/host/authoring/tools/course-question.ts'
import {
  buildBasis,
  type BuildOperation,
} from '../../packages/learn/src/host/materials/model/knowledge-base.ts'
import { prepareLocalPortion } from '../../packages/learn/src/host/materials/model/local-portion.ts'
import {
  KnowledgeBasePreviews,
  projectKnowledgeBasePreview,
} from '../../packages/learn/src/host/materials/service/preview-knowledge-base.ts'
import { startKnowledgeBase } from '../../packages/learn/src/host/materials/service/start-knowledge-base.ts'
import {
  bindBuildExecutors,
  bindInterruptedKnowledgeBases,
  bindStopKnowledgeBase,
} from '../../packages/learn/src/host/materials/service/stop-knowledge-base.ts'
import {
  bindKnowledgeBaseRecords,
  hasCompletedRetirementSuccessor,
  inspectKnowledgeBaseInventory,
} from '../../packages/learn/src/host/materials/storage/knowledge-base-records.ts'
import { bindBuildPortions } from '../../packages/learn/src/host/materials/tools/local-search-results.ts'
import { localSearchPreviews } from '../../packages/learn/src/host/materials/tools/native-local-search.ts'
import { qdrantVectorStore } from '../../packages/learn/src/host/materials/tools/qdrant-vector-store.ts'
import type { VectorStore } from '../../packages/learn/src/host/materials/tools/vector-store.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import * as startup from '../../packages/learn/src/host/storage/startup-recovery.ts'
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
const stop = (ctx: Context, agent: Agent, operationId: string, extra: object = {}) =>
  call(ctx, agent, 'learn_stop', { kind: 'operation', courseId, operationId, ...extra })
const emptyPage = { items: [], total: 0, offset: 0, limit: 10, hasMore: false, details: null }
const emptyList = { ...emptyPage, nextOffset: null }

// Owns the closed native request and absence of any unaddressed build read.
test('validates exact filters without enumerating builds when the course is omitted', async () => {
  await mounted(async (ctx, agent, _sibling, _home, store) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    using table = vi.spyOn(store, 'table')
    expect(valueOf(await read(ctx, agent)).answer).toEqual(emptyList)
    expect(valueOf(await read(ctx, agent, { offset: 39, limit: 50 })).answer).toEqual({
      ...emptyList,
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
const closureOf = (closed: boolean | undefined): BuildOperation['closure'] =>
  closed ? { reason: 'restarted', at: day(9) } : null
const version = { materialId: id(80), materialVersion: 1 }
type State = 'running' | 'stopped' | 'failed' | 'done'
type Seeds = {
  number?: number
  state?: State
  createdAt?: string
  owner?: string
  label?: string
  closed?: boolean
  model?: BuildOperation['subject']['model']
  indexedCount?: number
}

/**
 * Seed admitted decisions independently of preview, start, or any result producer.
 * @param store The temporary profile opening.
 * @param sessionId The synthetic conversation that last requested the build.
 * @param overrides Distinct state, order, owner or framing input for the consumer case.
 * @returns The occupied operation payload for a controlled native acknowledgement.
 */
async function seed(store: OpenStore, sessionId: string, overrides: Seeds = {}) {
  const { number, state, createdAt, owner, label, closed, model, indexedCount } = {
    number: 1,
    state: 'running' as const,
    createdAt: day(1),
    owner: courseId,
    label: 'Fragment',
    model: safeModel,
    indexedCount: 0,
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
    model,
    operationId,
    updatedAt: day(9),
    sources: [{ version, resultNumber: 1, fragmentCount: 65, indexedCount }],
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
        processorId: model.processorId,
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
      model,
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
    closure: closureOf(closed),
    finishedAt: completedAt,
  }
  await store.table('operations').put(operationId, envelope(decision))
  return decision
}

const nextModel = { ...safeModel, modelName: 'Replacement fixture model' }
const retirementEvidence = {
  phase: 'attempted' as const,
  replacementBaseNumber: 2,
  replacementOperationId: id(2),
  pointId: id(120),
  pointChecksum: `sha256:${'ab'.repeat(32)}`,
}

test.for(['already stopped under the queue', 'completed same-slot repair'] as const)(
  'recovery does not rewrite a %s as a replacement terminal mark',
  async (scenario) => {
    await mounted(async (_ctx, agent, _sibling, _home, store) => {
      await seed(store, agent.session.id, { state: 'done', indexedCount: 65 })
      const current = await seed(store, agent.session.id, {
        number: 2,
        state: 'done',
        indexedCount: 65,
        model: nextModel,
        createdAt: day(2),
      })
      const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
      const records = bindKnowledgeBaseRecords(store, writer, {
        canChange: () => true,
        pending: () => undefined,
      })
      const history = records.read(courseId)
      const replacement = history.builds[1]
      assert(replacement)
      const raw = { ...current, state: 'running' as const, outcome: null, finishedAt: null }
      replacement.operation =
        scenario === 'already stopped under the queue'
          ? { ...raw, state: 'stopped', stopReason: 'learner' }
          : { ...current, reconciliationSources: [{ version, resultNumber: 1, fragmentCount: 65 }] }
      const queue = new CourseWriteQueue()
      const decide = vi.fn(() => Promise.resolve())
      const recover = bindInterruptedKnowledgeBases(
        {
          interrupted: () => [raw],
          readForRecovery: () => history,
          within: queue.within.bind(queue),
          decide,
        },
        () => {},
      )
      await recover(new AbortController().signal)
      expect(decide).not.toHaveBeenCalled()
    })
  },
)

test.for(['unknown slot', 'same model', 'unfinished successor', 'wrong successor number'] as const)(
  'strict retirement history rejects %s without writing bytes',
  async (defect) => {
    await mounted(async (_ctx, agent, _sibling, _home, store) => {
      await seed(store, agent.session.id, { state: 'done', indexedCount: 65 })
      const state = defect === 'unfinished successor' ? 'stopped' : 'done'
      if (defect !== 'unknown slot')
        await seed(store, agent.session.id, {
          number: 2,
          state,
          createdAt: day(2),
          indexedCount: state === 'done' ? 65 : 0,
          model: defect === 'same model' ? safeModel : nextModel,
        })
      const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
      const records = bindKnowledgeBaseRecords(store, writer, {
        canChange: () => true,
        pending: () => undefined,
      })
      const [old] = records.read(courseId).builds
      assert(old)
      const receipt =
        defect === 'wrong successor number'
          ? { ...retirementEvidence, replacementBaseNumber: 3 }
          : retirementEvidence
      const inventory = inspectKnowledgeBaseInventory(store, () => {})
      expect(hasCompletedRetirementSuccessor(inventory, old.base, receipt)).toBe(false)
      const table = store.table('knowledge_bases')
      const key = `${courseId}/1`
      const forged = { v: 1, owner: courseId, data: { ...old.base, retirement: receipt } }
      await table.put(key, forged)
      expect(() => records.read(courseId)).toThrow()
      expect(table.get(key)).toEqual(forged)
    })
  },
)

test.for([
  'deleting owner',
  'missing successor',
  'incomplete successor',
  'running old slot',
  'changed old slot',
  'unattempted readback',
] as const)('the confirmed retirement writer refuses %s', async (defect) => {
  await mounted(async (_ctx, agent, _sibling, _home, store) => {
    const running = defect === 'running old slot'
    await seed(store, agent.session.id, {
      state: running ? 'running' : 'done',
      indexedCount: running ? 0 : 65,
    })
    const indexedCount = defect === 'incomplete successor' ? 64 : 65
    await seed(store, agent.session.id, {
      number: 2,
      state: 'done',
      createdAt: day(2),
      indexedCount,
      model: nextModel,
    })
    const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
    const records = bindKnowledgeBaseRecords(store, writer, {
      canChange: () => true,
      pending: () => (defect === 'deleting owner' ? { lastFailure: null } : undefined),
    })
    const [old] = records.read(courseId).builds
    assert(old)
    const target = defect === 'changed old slot' ? { ...old.base, updatedAt: day(8) } : old.base
    const receipt =
      defect === 'unattempted readback'
        ? { ...retirementEvidence, phase: 'absent' as const }
        : defect === 'missing successor'
          ? { ...retirementEvidence, replacementOperationId: id(3) }
          : retirementEvidence
    const table = store.table('knowledge_bases')
    using put = vi.spyOn(table, 'put')
    expect(await records.recordRetirement(target, receipt, new AbortController().signal)).toBe(
      false,
    )
    expect(put).not.toHaveBeenCalled()
  })
})

// The portion consumer, not the repository alone, owns the staged final proof.
test('requires same-turn proof and each acknowledged sparse part before producing a final handoff', async () => {
  await mounted(async (_ctx, agent, _sibling, home, store) => {
    await seed(store, agent.session.id, {
      state: 'done',
      indexedCount: 65,
      model: {
        processorId: 'qwen-embedding',
        location: 'local',
        modelName: 'Qwen3-Embedding-4B-Q4_K_M/1',
      },
    })
    const queue = new CourseWriteQueue()
    try {
      const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
      const records = bindKnowledgeBaseRecords(store, writer, {
        canChange: () => true,
        pending: () => undefined,
      })
      const ports = { ...records, within: queue.within.bind(queue) }
      const executors = bindBuildExecutors(ports, () => {}, queue.signal)
      const second = { materialId: id(81), materialVersion: 1 }
      const pins = [
        { version, resultNumber: 2, fragmentCount: 1 },
        { version: second, resultNumber: 1, fragmentCount: 1 },
      ]
      const turn = { identity: new AbortController().signal, live: () => true }
      const [first, last] = pins.map((pin, index) => ({
        ...pin,
        title: 'Source',
        fragments: [
          {
            position: 0,
            text: index === 0 ? 'Earlier saved paragraph.' : 'Final saved paragraph.',
            locator: { kind: 'whole' as const, label: 'Fragment', start: null, end: null },
            fragmentKind: 'verbatim' as const,
            processingKind: null,
            recognised: false,
            checkOriginal: false,
            imageId: null,
          },
        ],
      }))
      assert(first && last)
      let earlier = first
      const readPinned = vi.fn(() => Promise.resolve(undefined))
      const previewCurrent = vi.fn(() => true)
      const snapshot = () =>
        ({
          kind: 'readable',
          value: { sources: [earlier, last], gaps: [] },
          checkCurrent: () => undefined,
          previewBasis: { generation: 1, isCurrent: previewCurrent },
          readPinned,
        }) as const
      const repair = {
        observed: new Map<string, never>(),
        retained: [],
        obsolete: [],
        cleanupCurrent: () => true,
      }
      const pair = { modelVerified: true, storeVerified: true, workspace: home }
      const display = projectKnowledgeBasePreview(
        { courseId, generation: 1 },
        snapshot().value,
        null,
        { selected: true, ...pair },
        undefined,
        {
          plan: {
            ...repair,
            count: 2,
            materials: [version, second],
            key: 'fixture-sparse',
            slots: [
              { version, first: 0, last: 0 },
              { version: second, first: 0, last: 0 },
            ],
            current: () => true,
            finish: false,
          },
        },
      )
      const previews = new KnowledgeBasePreviews()
      previews.remember(agent.session, display, home)
      const { previewId } = display.answer
      const started = await startKnowledgeBase(
        { ...ports, eligible: () => Promise.resolve(snapshot()) },
        previews,
        { courseId, previewId },
        {
          conversation: agent.session,
          sessionId: agent.session.id,
          requireLive() {},
          observe: () => Promise.resolve(() => pair),
          answerFits: () => true,
          turn: Promise.resolve(turn),
          execution: executors,
          signal: queue.signal,
        },
      )
      assert(started.kind === 'applied')
      const { operationId } = started.operation
      const prepare = bindBuildPortions(
        {
          ...records,
          eligible: () => Promise.resolve({ ...snapshot(), buildCurrent: () => true }),
        },
        executors,
        queue.signal,
      )
      const address = { courseId, operationId, previewId }
      const caller = { session: agent.session, workspace: () => home, turn, signal: queue.signal }
      const bases = store.table('knowledge_bases')
      const previous = bases.get(`${courseId}/1`)
      await expect(prepare(address, caller)).resolves.toEqual({ kind: 'unverified' })
      const next = () => prepare(address, { ...caller, repair })
      const initial = await next()
      assert(initial?.kind === 'prepared')
      expect(initial.handoff.verify).toEqual([])
      expect(initial.handoff.passages.map(({ text }) => text)).toEqual(['Earlier saved paragraph.'])
      expect(previewCurrent).toHaveBeenCalled()
      await expect(initial.begin(queue.signal)).resolves.toBe(true)
      await initial.confirm(queue.signal)
      expect(bases.get(`${courseId}/1`)).toEqual(previous)
      expect(store.table('processing_parts').get(`${operationId}/p0001`)).toMatchObject({
        data: { state: 'read' },
      })

      earlier = { ...first, resultNumber: 3 }
      await expect(next()).resolves.toEqual({ kind: 'unverified' })
      expect(readPinned).toHaveBeenCalledWith(
        { version, resultNumber: 2, fragmentCount: 1, indexedCount: 1 },
        expect.any(AbortSignal),
      )
      expect(store.table('processing_parts').get(`${operationId}/p0002`)).toMatchObject({
        data: { state: 'not-started' },
      })
      expect(bases.get(`${courseId}/1`)).toEqual(previous)
    } finally {
      await queue.dispose()
    }
  })
})

// Test the repository directly: no preview, tools or vector store can decide these writes.
test.for([
  'partial',
  'missing base',
  'missing owner',
  'foreign owner',
  'lost base after owner ack',
] as const)('preserves the deciding publication on a %s reconciliation write', async (change) => {
  await mounted(async (_ctx, agent, _sibling, _home, store) => {
    const initial = await seed(store, agent.session.id, { state: 'done', indexedCount: 65 })
    const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
    const records = bindKnowledgeBaseRecords(store, writer, {
      canChange: () => true,
      pending: () => undefined,
    })
    const [old] = records.read(courseId).builds
    assert(old)
    const operationId = id(2)
    const pins = [{ version, resultNumber: 2, fragmentCount: 65 }]
    const target = {
      ...old.base,
      operationId,
      completedAt: null,
      sources: pins.map((pin) => ({ ...pin, indexedCount: 0 })),
    }
    const operation: BuildOperation = {
      ...initial,
      operationId,
      reconciliationSources: pins,
      state: 'running',
      outcome: null,
      finishedAt: null,
    }
    const parts = old.parts.map((part) => ({
      ...part,
      operationId,
      state:
        change === 'partial' && part.partId === 'p0002'
          ? ('not-started' as const)
          : ('read' as const),
      fragmentRange: { ...part.fragmentRange, resultNumber: 2 },
    }))
    const key = `${courseId}/1`
    const bases = store.table('knowledge_bases')
    const operations = store.table('operations')
    const original = bases.get(key)
    const signal = new AbortController().signal
    const requireCurrent = vi.fn()
    const write = () =>
      records.recordProgress(target, parts, day(9), signal, operation, requireCurrent)
    if (change === 'missing base') await bases.delete(key)
    if (change === 'missing owner') await operations.delete(id(1))
    if (change === 'foreign owner' || change === 'lost base after owner ack') {
      const owner = change === 'foreign owner' ? stepId : courseId
      // A deciding base can be durable while its separately written terminal mark still lags.
      await operations.put(id(1), {
        v: 1,
        owner,
        data: { ...initial, courseId: owner, state: 'running', outcome: null, finishedAt: null },
      })
    }
    const putOwner = operations.put.bind(operations)
    using ownerWrite = vi.spyOn(operations, 'put').mockImplementation(async (address, value) => {
      await putOwner(address, value)
      if (change === 'lost base after owner ack') await bases.delete(key)
    })
    using baseWrite = vi.spyOn(bases, 'put')
    if (change === 'partial') expect(await write()).toBe(target)
    else
      await expect(write()).rejects.toMatchObject({
        outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
      })
    expect(baseWrite).not.toHaveBeenCalled()
    expect(requireCurrent).not.toHaveBeenCalled()
    if (change === 'lost base after owner ack') {
      expect(ownerWrite).toHaveBeenCalledTimes(1)
      expect(operations.get(id(1))).toMatchObject({ data: { operationId: id(1), state: 'done' } })
    } else expect(ownerWrite).not.toHaveBeenCalled()
    if (change !== 'missing base' && change !== 'lost base after owner ack')
      expect(bases.get(key)).toEqual(original)
  })
})

test.for(['missing pointer owner', 'tied sparse starts'] as const)(
  'refuses a history with %s without rewriting any record',
  async (damage) => {
    await mounted(async (_ctx, agent, _sibling, _home, store) => {
      const initial = await seed(store, agent.session.id, { state: 'done', indexedCount: 65 })
      const records = bindKnowledgeBaseRecords(
        store,
        createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => []),
        { canChange: () => true, pending: () => undefined },
      )
      const bases = store.table('knowledge_bases')
      const operations = store.table('operations')
      const [build] = records.read(courseId).builds
      assert(build)
      const address = `${courseId}/1`
      const envelope = (data: object) => ({ v: 1, owner: courseId, data })
      if (damage === 'missing pointer owner') {
        await bases.put(address, envelope({ ...build.base, operationId: id(2) }))
      } else {
        const [start] = initial.starts
        assert(start)
        for (const ordinal of [2, 3]) {
          const operationId = id(ordinal)
          await operations.put(
            operationId,
            envelope({
              ...initial,
              operationId,
              createdAt: day(2),
              state: 'stopped',
              stopReason: 'learner',
              outcome: null,
              finishedAt: null,
              reconciliationSources: [{ version, resultNumber: 1, fragmentCount: 65 }],
              starts: [{ ...start, previewId: id(100 + ordinal), requestedAt: day(2) }],
              processingCounts: { ready: 1, unfinished: 0, outcomeUnknown: 0, total: 1 },
            }),
          )
          const [part] = build.parts
          assert(part)
          await store
            .table('processing_parts')
            .put(`${operationId}/p0001`, envelope({ ...part, operationId }))
        }
      }
      using writes = vi.spyOn(operations, 'put')
      expect(() => records.read(courseId)).toThrow(
        expect.objectContaining({
          outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
        }),
      )
      expect(writes).not.toHaveBeenCalled()
    })
  },
)

// Owns the addressed stop decision, not a chat cancellation or the portion publisher.
test('stops an addressed build from another authorized chat without discarding its work', async () => {
  await mounted(async (ctx, agent, sibling, _home, store) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    const build = await seed(store, agent.session.id)
    await seed(store, agent.session.id, { number: 2, state: 'failed' })
    await seed(store, agent.session.id, { number: 3, state: 'done' })
    await seed(store, sibling.session.id, { number: 4, owner: stepId })
    await seed(store, agent.session.id, { number: 6, state: 'stopped', closed: true })
    const parts = [...store.table('processing_parts').entries()]
    const bases = [...store.table('knowledge_bases').entries()]
    await read(ctx, sibling, { courseId })
    expect(await stop(ctx, sibling, id(1), { reason: 'host-restarted' })).toMatchObject({
      error: { info: { code: 'dsh-learn/invalid-input' } },
    })
    expect(await stop(ctx, sibling, id(1), { courseId: id(90) })).toMatchObject(
      code('dsh-learn/entity-not-found'),
    )
    const reply = valueOf(await stop(ctx, sibling, id(1))).answer
    expect(reply).toMatchObject({
      queue: null,
      operation: {
        operationId: id(1),
        state: 'stopped',
        stopReason: 'learner',
        executor: 'none',
        allowedActions: ['resume'],
        partCounts: { ready: 1, unfinished: 1, outcomeUnknown: 0, total: 2 },
        parts: [{ partId: 'p0002', state: 'not-started' }],
      },
    })
    expect(valueOf(await stop(ctx, sibling, id(1))).answer).toEqual(reply)
    expect(valueOf(await read(ctx, agent, { courseId, operationId: id(1) })).answer).toMatchObject({
      details: { state: 'stopped', stopReason: 'learner' },
    })
    const failed = store.table('operations').get(id(2))
    expect(valueOf(await stop(ctx, sibling, id(2))).answer).toMatchObject({
      queue: null,
      operation: { state: 'failed', failure: { reason: 'storage-error' } },
    })
    expect(store.table('operations').get(id(2))).toEqual(failed)
    const done = await stop(ctx, sibling, id(3))
    expect(done).toMatchObject({ error: { info: { code: 'dsh-learn/operation-state-conflict' } } })
    expect(rendered(done)).toContain(
      JSON.stringify({ operationId: id(3), state: 'done', executor: 'none', allowedActions: [] }),
    )
    // Publication has decided; the subsequent technical operation mark has not arrived.
    const operation = store.table('operations').get(id(3))
    assert(operation && typeof operation === 'object' && 'data' in operation)
    assert(operation.data && typeof operation.data === 'object')
    await store.table('operations').put(id(3), {
      ...operation,
      data: { ...operation.data, state: 'running', finishedAt: null, outcome: null },
    })
    expect(await stop(ctx, sibling, id(3))).toEqual(done)
    expect(
      valueOf(await read(ctx, sibling, { courseId, operationId: id(3) })).answer,
    ).toMatchObject({
      details: { state: 'done', executor: 'none', partCounts: { ready: 2, unfinished: 0 } },
    })
    const closed = await stop(ctx, sibling, id(6))
    expect(closed).toMatchObject({
      error: { info: { code: 'dsh-learn/operation-state-conflict' } },
    })
    expect(rendered(closed)).toContain(
      JSON.stringify({
        operationId: id(6),
        state: 'stopped',
        executor: 'none',
        allowedActions: [],
      }),
    )
    for (const address of [id(4), id(5)]) {
      const missing = await stop(ctx, sibling, address)
      expect(missing).toMatchObject({ error: { info: { code: 'dsh-learn/entity-not-found' } } })
      expect(rendered(missing)).toContain(JSON.stringify({ entity: 'operation', id: address }))
    }
    expect(store.table('operations').get(id(1))).toMatchObject({
      owner: courseId,
      data: { starts: build.starts, subject: build.subject, executorSessionId: null },
    })
    expect([...store.table('processing_parts').entries()]).toEqual(parts)
    expect([...store.table('knowledge_bases').entries()]).toEqual(bases)
    expect([...store.table('confirmations').entries()]).toEqual([])
  })
})

// Unsupported store state and unproved row ownership cannot license recovery or tool writes.
test.for(['owner', 'generation'] as const)(
  'leaves interrupted bytes unchanged when %s is unproved',
  async (refusal) => {
    await mounted(async (ctx, agent, sibling, _home, store, _withdraw, reopen) => {
      ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
      const decision = await seed(store, agent.session.id)
      if (refusal === 'owner')
        await store.table('operations').put(id(1), { v: 1, owner: stepId, data: decision })
      else {
        const state = store.table('store_state').get('profile')
        assert(state && typeof state === 'object' && 'data' in state)
        assert(state.data && typeof state.data === 'object')
        await store
          .table('store_state')
          .put('profile', { ...state, data: { ...state.data, generation: 999 } })
      }
      const capture = (opening: OpenStore) => [
        [...opening.table('operations').entries()],
        [...opening.table('processing_parts').entries()],
        [...opening.table('knowledge_bases').entries()],
        [...opening.table('store_state').entries()],
      ]
      const before = capture(store)
      const opened = await reopen()
      const stopped = await read(ctx, sibling, { courseId, operationId: id(1) })
      expect(stopped).toMatchObject(code('dsh-learn/storage-unavailable'))
      // A general list still opens the native tool stage without granting ownership.
      await read(ctx, sibling)
      expect(await stop(ctx, sibling, id(1))).toMatchObject(code('dsh-learn/storage-unavailable'))
      expect(capture(opened)).toEqual(before)
    })
  },
)

// Failure changes the pre-ready stop slot or its exact build-owner checks.
test('recovers confirmed interrupted builds before ready without changing their portions or start history', async () => {
  await mounted(async (ctx, agent, sibling, _home, store, _withdraw, reopen) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    const prior = await seed(store, agent.session.id)
    const orphan = await seed(store, sibling.session.id, { number: 2, owner: id(90) })
    const completed = await seed(store, sibling.session.id, { number: 3, state: 'done' })
    const published = { ...completed, state: 'running', finishedAt: null, outcome: null }
    await store.table('operations').put(id(3), { v: 1, owner: courseId, data: published })
    const parts = [...store.table('processing_parts').entries()]
    const reopened = await reopen()
    const outcome = await read(ctx, sibling, { courseId, operationId: id(1) })
    expect(valueOf(outcome).answer).toMatchObject({
      details: {
        state: 'stopped',
        stopReason: 'host-restarted',
        executor: 'none',
        allowedActions: ['resume'],
        partCounts: { ready: 1, unfinished: 1, outcomeUnknown: 0, total: 2 },
      },
    })
    expect(valueOf(await stop(ctx, sibling, id(1))).answer).toMatchObject({
      queue: null,
      operation: { state: 'stopped', stopReason: 'host-restarted' },
    })
    expect(reopened.table('operations').get(id(1))).toMatchObject({
      data: { starts: prior.starts, subject: prior.subject, executorSessionId: null },
    })
    expect(reopened.table('operations').get(id(2))).toMatchObject({ data: orphan })
    expect(reopened.table('operations').get(id(3))).toMatchObject({ data: published })
    expect([...reopened.table('processing_parts').entries()]).toEqual(parts)
  })
})

// Recovery must not confuse unproved build history with a failed profile opening.
test.for(['damaged part', 'newer base', 'damaged sibling', 'unknown owner'] as const)(
  'opens the profile with a readable interrupted decision and a separate %s',
  async (defect) => {
    await mounted(async (ctx, agent, sibling, _home, store, _withdraw, reopen) => {
      ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
      const healthyCourse = id(90)
      const courses = store.table('courses')
      const course = courses.get(courseId)
      assert(course && typeof course === 'object' && 'data' in course)
      assert(course.data && typeof course.data === 'object')
      await courses.put(healthyCourse, {
        ...course,
        owner: healthyCourse,
        data: { ...course.data, courseId: healthyCourse, title: 'Unrelated healthy course' },
      })
      const damaged = await seed(store, agent.session.id)
      const healthy = await seed(store, sibling.session.id, { number: 2, owner: healthyCourse })
      if (defect === 'damaged part') {
        await store.table('processing_parts').put(`${id(1)}/p0002`, {
          v: 1,
          owner: courseId,
          data: { courseId },
        })
      } else if (defect === 'newer base') {
        const bases = store.table('knowledge_bases')
        const base = bases.get(`${courseId}/1`)
        assert(base && typeof base === 'object')
        await bases.put(`${courseId}/1`, { ...base, v: 99 })
      } else {
        await store
          .table('operations')
          .put(
            id(3),
            defect === 'damaged sibling'
              ? { v: 1, owner: courseId, data: { courseId } }
              : { v: 1, data: {} },
          )
      }
      const family = (opening: OpenStore) => [
        [...opening.table('processing_parts').entries()],
        [...opening.table('knowledge_bases').entries()],
        opening.table('operations').get(id(3)),
      ]
      const bytes = family(store)
      const opened = await reopen()
      expect(family(opened)).toEqual(bytes)
      expect(opened.table('operations').get(id(1))).toMatchObject({ data: damaged })
      expect(await read(ctx, sibling, { courseId, operationId: id(1) })).toMatchObject(
        code('dsh-learn/storage-unavailable'),
      )
      if (defect === 'unknown owner') {
        const unrelated = await call(ctx, sibling, 'learn_course_read', {
          view: 'course',
          courseId: healthyCourse,
        })
        expect(rendered(unrelated)).toContain('Unrelated healthy course')
        expect(unrelated.isError).toBe(false)
        expect(await stop(ctx, sibling, id(2), { courseId: healthyCourse })).toMatchObject(
          code('dsh-learn/storage-unavailable'),
        )
        expect(opened.table('operations').get(id(2))).toMatchObject({ data: healthy })
      } else {
        expect(
          valueOf(await read(ctx, sibling, { courseId: healthyCourse, operationId: id(2) })).answer,
        ).toMatchObject({
          details: { state: 'stopped', stopReason: 'host-restarted', executor: 'none' },
        })
      }
    })
  },
)

// A wider write refusal can block interruption recovery but not an acknowledged publication.
test.for(['interrupted', 'published'] as const)(
  'shows only proved %s build state when recovery finds a newer learner profile',
  async (state) => {
    await mounted(async (ctx, _agent, sibling, _home, store, _withdraw, reopen) => {
      ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
      const target = await seed(store, sibling.session.id, {
        state: state === 'published' ? 'done' : 'running',
      })
      const { operationId } = target
      const operations = store.table('operations')
      if (state === 'published') {
        // The base publication has acknowledged, but its technical operation mark has not.
        await operations.put(operationId, {
          v: 1,
          owner: courseId,
          data: { ...target, state: 'running', finishedAt: null, outcome: null },
        })
      }
      const decision = operations.get(operationId)
      const healthy = await seed(store, sibling.session.id, { number: 2, owner: stepId })
      const newer = { v: 99, owner: courseId, data: { courseId, format: 'future-learner-profile' } }
      const prepare = startup.prepareStartupRecovery
      // Keep the earlier transcript check real and settled; the build stop must own its own proof.
      using startupSteps = vi.spyOn(startup, 'prepareStartupRecovery')
      startupSteps.mockImplementationOnce((steps, generation, signal) =>
        prepare(
          {
            ...steps,
            async finishTechnicalWrites(active) {
              await steps.finishTechnicalWrites?.(active)
              const reopening = ctx.storageDomain.get(nativeDomain.name)
              assert(reopening)
              await reopening.table('learner_profiles').put(courseId, newer)
            },
          },
          generation,
          signal,
        ),
      )
      const opened = await reopen()
      expect(opened.table('learner_profiles').get(courseId)).toEqual(newer)
      expect(opened.table('operations').get(operationId)).toEqual(decision)
      const siblingRead = await read(ctx, sibling, {
        courseId: stepId,
        operationId: healthy.operationId,
      })
      expect(valueOf(siblingRead).answer).toMatchObject({
        details: { state: 'stopped', stopReason: 'host-restarted', executor: 'none' },
      })
      const detail = await read(ctx, sibling, { courseId, operationId })
      const repeat = await call(ctx, sibling, 'learn_work_start', {
        kind: 'knowledge-base',
        courseId,
        previewId: id(101),
      })
      if (state === 'published') {
        expect(valueOf(detail).answer).toMatchObject({
          details: { state: 'done', executor: 'none' },
        })
        expect(valueOf(repeat).answer).toMatchObject({
          result: 'already-applied',
          operation: { state: 'done', executor: 'none' },
        })
      } else {
        const unavailable = code('dsh-learn/storage-unavailable')
        const list = await read(ctx, sibling, { courseId })
        const preview = await call(ctx, sibling, 'learn_preview', {
          view: 'knowledge-base',
          courseId,
        })
        expect([list, detail, preview, repeat]).toMatchObject([
          unavailable,
          unavailable,
          unavailable,
          unavailable,
        ])
      }
    })
  },
)

// Failure changes the acknowledged build join, not physical command or index behavior.
test.for([
  'two active builds',
  'completed with unfinished portions',
  'completed after stop',
  'owned planned part missing',
] as const)('refuses a contradictory publication: %s', async (contradiction) => {
  await mounted(async (ctx, agent, sibling, _home, store) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    if (contradiction === 'two active builds') {
      await seed(store, agent.session.id)
      await seed(store, sibling.session.id, { number: 2 })
    } else if (contradiction === 'owned planned part missing') {
      await seed(store, agent.session.id)
      await store.table('processing_parts').delete(`${id(1)}/p0002`)
    } else {
      const stopped = await seed(store, agent.session.id, { state: 'done' })
      if (contradiction === 'completed after stop') {
        const decision = {
          ...stopped,
          state: 'stopped',
          stopReason: 'learner',
          outcome: null,
          finishedAt: null,
          processingCounts: { ...stopped.processingCounts, ready: 1, unfinished: 1 },
        }
        await store.table('operations').put(id(1), { v: 1, owner: courseId, data: decision })
      } else {
        const part = store.table('processing_parts').get(`${id(1)}/p0002`)
        assert(part && typeof part === 'object' && 'data' in part)
        assert(part.data && typeof part.data === 'object')
        await store
          .table('processing_parts')
          .put(`${id(1)}/p0002`, { ...part, data: { ...part.data, state: 'not-started' } })
        const decision = {
          ...stopped,
          state: 'running',
          outcome: null,
          finishedAt: null,
          processingCounts: { ...stopped.processingCounts, ready: 1, unfinished: 1 },
        }
        await store.table('operations').put(id(1), { v: 1, owner: courseId, data: decision })
      }
    }
    await read(ctx, sibling)
    using deciding = vi.spyOn(store.table('operations'), 'put')
    expect(await stop(ctx, sibling, id(1))).toMatchObject(code('dsh-learn/storage-unavailable'))
    expect(deciding).not.toHaveBeenCalled()
  })
})

// Failure changes the ordered deciding ACK boundary and its same-opening unknown-outcome fence.
test('withholds visible stopped bytes and refuses a repeat until an unknown stop is settled by reopen', async () => {
  await mounted(async (ctx, agent, sibling, _home, store, _withdraw, reopen) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    await seed(store, agent.session.id)
    await read(ctx, sibling, { courseId })
    const operations = store.table('operations')
    const put = operations.put.bind(operations)
    const visible = Promise.withResolvers<undefined>()
    const ack = Promise.withResolvers<undefined>()
    using intercepted = vi.spyOn(operations, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      visible.resolve(undefined)
      await ack.promise
      throw Object.assign(new Error('Fixture lost stop acknowledgement'), { code: 'unknown-state' })
    })
    const initial = stop(ctx, sibling, id(1))
    await visible.promise
    const repeat = stop(ctx, sibling, id(1))
    try {
      expect(await read(ctx, agent, { courseId, operationId: id(1) })).toMatchObject(
        code('dsh-learn/storage-unavailable'),
      )
    } finally {
      ack.resolve(undefined)
    }
    expect(await initial).toMatchObject(code('TOOL_OUTCOME_UNKNOWN'))
    expect(await repeat).toMatchObject(code('dsh-learn/storage-unavailable'))
    expect(intercepted).toHaveBeenCalledTimes(1)
    await reopen()
    expect(
      valueOf(await read(ctx, sibling, { courseId, operationId: id(1) })).answer,
    ).toMatchObject({
      details: { state: 'stopped', stopReason: 'learner', partCounts: { ready: 1, unfinished: 1 } },
    })
  })
})

test('prepares local passage parts without changing whole saved fragments or copying text into points', async () => {
  await mounted(async (_ctx, agent, _sibling, _home, store) => {
    await seed(store, agent.session.id)
    const records = bindKnowledgeBaseRecords(
      store,
      createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => []),
      { canChange: () => true, pending: () => undefined },
    )
    const [build] = records.read(courseId).builds
    assert(build)
    const [first, last] = build.parts
    assert(first)
    assert(last)
    const long = `${'😀'.repeat(700)}Z`
    const fragments = Array.from({ length: 65 }, (_, position) => ({
      position,
      text: position === 64 ? long : 'Same paragraph.',
      locator: first.locator,
      fragmentKind: 'verbatim' as const,
      processingKind: null,
      recognised: false,
      checkOriginal: false,
      imageId: null,
    }))
    const source = { version, resultNumber: 1, title: 'Source', fragmentCount: 65, fragments }
    const initial = prepareLocalPortion(build.base, first, source)
    const tail = prepareLocalPortion(build.base, last, source)
    assert(initial)
    assert(tail)
    expect(tail).toMatchObject({
      address: { courseId, baseNumber: 1 },
      passages: [
        {
          text: '😀'.repeat(700),
          point: { payload: { textStart: 0, textEnd: 700, position: 64, batchSize: 2 } },
        },
        {
          text: 'Z',
          point: { payload: { textStart: 700, textEnd: 701, position: 64, batchSize: 2 } },
        },
      ],
    })
    const tailPoints = tail.passages.map(({ point }) => point)
    const initialPoints = initial.passages.map(({ point }) => point)
    const [tailFirst, tailSecond] = tailPoints
    expect(tailFirst?.payload).toMatchObject({
      courseId,
      baseNumber: 1,
      materialId: version.materialId,
      materialVersion: 1,
      versionKey: `${version.materialId}/1`,
      resultNumber: 1,
      fragmentKind: 'verbatim',
      processingKind: null,
      batchId: `${id(1)}/p0002`,
    })
    expect(initial.passages.map(({ text }) => text)).toEqual(
      Array.from({ length: 64 }, () => 'Same paragraph.'),
    )
    expect(initialPoints[0]?.id).not.toBe(initialPoints[1]?.id)
    expect(tailPoints.map(({ payload }) => payload.fragmentKey)).toEqual([
      tailFirst?.payload.fragmentKey,
      tailFirst?.payload.fragmentKey,
    ])
    expect(tailFirst?.id).not.toBe(tailSecond?.id)
    expect(JSON.stringify([...initialPoints, ...tailPoints])).not.toMatch(/Same paragraph|😀/u)
    expect(prepareLocalPortion(build.base, last, source)).toEqual(tail)
    const otherBase = prepareLocalPortion({ ...build.base, baseNumber: 2 }, last, source)
    assert(otherBase)
    expect(otherBase.passages.map(({ point }) => point.id)).not.toContain(tailFirst?.id)
    expect(fragments.at(-1)?.text).toBe(long)
    /** Preserve character offsets at a Unicode sentence break and refuse inconsistent source pins. */
    const verifySplitAndBadSource = () => {
      const atEnd = (text: string, position = 64) => ({
        ...source,
        fragments: fragments.map((fragment) =>
          fragment.position === 64 ? { ...fragment, text, position } : fragment,
        ),
      })
      const clause = '😀'.repeat(650) + '。'
      const remainder = ' ' + 'x'.repeat(70) + '！no spacing'
      const split = prepareLocalPortion(build.base, last, atEnd(clause + remainder))
      expect(
        split?.passages.map(({ text, point }) => ({
          text,
          start: point.payload.textStart,
          end: point.payload.textEnd,
        })),
      ).toEqual([
        { text: clause, start: 0, end: 651 },
        { text: remainder, start: 651, end: 733 },
      ])
      expect(prepareLocalPortion(build.base, last, undefined)).toBeUndefined()
      expect(prepareLocalPortion(build.base, last, atEnd(''))).toBeUndefined()
      expect(
        prepareLocalPortion(build.base, last, atEnd('result at the wrong position', 63)),
      ).toBeUndefined()
    }
    verifySplitAndBadSource()
  })
})

test.for([
  'replaced executor',
  'course withdrawn',
  'later decided attempt',
  'changed joined result basis',
] as const)('does not restore a known-unwritten mark after %s', async (change) => {
  await mounted(async (_ctx, agent, sibling, _home, store) => {
    await seed(store, agent.session.id)
    const queue = new CourseWriteQueue()
    try {
      const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
      const records = bindKnowledgeBaseRecords(store, writer, {
        canChange: () => true,
        pending: () => undefined,
      })
      const ports = { ...records, within: queue.within.bind(queue) }
      const executors = bindBuildExecutors(ports, () => {}, queue.signal)
      const [build] = records.read(courseId).builds
      assert(build)
      const turn = { identity: new AbortController().signal, live: () => true }
      await executors.admit(build, turn, queue.signal, () => true)
      const address = { courseId, operationId: id(1) }
      const admission = executors.capture(address, turn, id(101))
      const original = build.parts[1]
      assert(admission && original)
      const row = { ...original, state: 'processing' } as const
      await records.recordPart(row, queue.signal)
      if (change === 'course withdrawn') await store.table('courses').delete(courseId)
      else if (change === 'changed joined result basis') {
        const bases = store.table('knowledge_bases')
        const originalBase = bases.get(`${courseId}/1`)
        assert(originalBase && typeof originalBase === 'object')
        await bases.put(`${courseId}/1`, {
          ...originalBase,
          data: {
            ...build.base,
            sources: build.base.sources.map((source) => ({ ...source, resultNumber: 2 })),
          },
        })
        for (const part of [build.parts[0], row]) {
          assert(part)
          await records.recordPart(
            { ...part, fragmentRange: { ...part.fragmentRange, resultNumber: 2 } },
            queue.signal,
          )
        }
      } else {
        const stopBuild = bindStopKnowledgeBase(ports, () => {}, executors.retire)
        const stopped = await stopBuild(address, {
          sessionId: agent.session.id,
          signal: queue.signal,
          admitProfile: async () => {},
          requireLive() {},
        })
        expect(stopped).toMatchObject({ kind: 'result' })
        await seed(store, sibling.session.id, {
          number: 2,
          state: change === 'later decided attempt' ? 'stopped' : 'running',
        })
        if (change === 'replaced executor') {
          const replacement = records
            .read(courseId)
            .builds.find(({ operation }) => operation.operationId === id(2))
          assert(replacement)
          await executors.admit(replacement, turn, queue.signal, () => true)
        }
      }
      const restore = vi.fn((signal: AbortSignal) => records.recordPart(original, signal))
      await expect(
        executors.settleUnwritten({ admission, build, row, stillUnwritten: () => true }, restore),
      ).resolves.toBe(false)
      expect(restore).not.toHaveBeenCalled()
    } finally {
      await queue.dispose()
    }
  })
})

test.for([
  'publication',
  'unknown part write',
  'rejected base write',
  'acknowledged stop',
  'one passage timing out',
  'material authority lost after the part acknowledgement',
  'admitted basis lost after the part acknowledgement',
  'adapter-owned setup and qualification progression',
] as const)('handles exact internal portion evidence and %s', async (scenario) => {
  await mounted(async (_ctx, agent, sibling, home, store) => {
    await seed(store, agent.session.id, {
      indexedCount: scenario === 'publication' ? 64 : 0,
      model: {
        processorId: 'qwen-embedding',
        location: 'local',
        modelName: 'Qwen3-Embedding-4B-Q4_K_M/1',
      },
    })
    const queue = new CourseWriteQueue()
    try {
      const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
      const records = bindKnowledgeBaseRecords(store, writer, {
        canChange: () => true,
        pending: () => undefined,
      })
      const executors = bindBuildExecutors(
        { ...records, within: queue.within.bind(queue) },
        () => {},
        queue.signal,
      )
      const [build] = records.read(courseId).builds
      assert(build)
      const turn = { identity: new AbortController().signal, live: () => true }
      let admissionCurrent = true
      await executors.admit(build, turn, queue.signal, () => admissionCurrent)
      const address = { courseId, operationId: id(1) }
      const fragments = Array.from({ length: 65 }, (_, position) => ({
        position,
        text: 'Readable paragraph.',
        locator: { kind: 'whole' as const, label: 'Fragment', start: null, end: null },
        fragmentKind: 'verbatim' as const,
        processingKind: null,
        recognised: false,
        checkOriginal: false,
        imageId: null,
      }))
      let materialCurrent = true
      const source = { version, resultNumber: 1, title: 'Source', fragmentCount: 65, fragments }
      const snapshot = {
        kind: 'readable' as const,
        value: { sources: [source], gaps: [] },
        checkCurrent: () => undefined,
        previewBasis: { generation: 1, isCurrent: () => materialCurrent },
      }
      const eligible = vi
        .fn<Parameters<typeof bindBuildPortions>[0]['eligible']>()
        .mockResolvedValue(snapshot)
      const prepare = bindBuildPortions({ ...records, eligible }, executors, queue.signal)
      let directory = home
      const addressed = { ...address, previewId: id(101) }
      const caller = {
        session: agent.session,
        turn,
        workspace: () => directory,
        signal: queue.signal,
      }
      const currentPortion = () => prepare(addressed, caller)
      /** Verify distinct result-ownership losses without any part mutation. */
      async function refuseUnownedSource() {
        await expect(prepare({ ...addressed, previewId: id(132) }, caller)).resolves.toEqual({
          kind: 'unverified',
        })
        await expect(prepare(addressed, { ...caller, session: sibling.session })).resolves.toEqual({
          kind: 'unverified',
        })
        expect(eligible).not.toHaveBeenCalled()
        const materialVersionId = `${version.materialId}/1`
        const missing = {
          kind: 'content-unavailable',
          entity: 'material-version',
          id: materialVersionId,
          reason: 'missing',
        } as const
        const damaged = { ...missing, reason: 'record-damaged' } as const
        eligible.mockResolvedValueOnce(missing)
        await expect(currentPortion()).resolves.toEqual(missing)
        eligible.mockResolvedValueOnce({ ...snapshot, checkCurrent: () => damaged })
        await expect(currentPortion()).resolves.toEqual(damaged)
        eligible.mockResolvedValueOnce({
          ...snapshot,
          value: { ...snapshot.value, sources: [{ ...source, fragments: fragments.slice(0, -1) }] },
        })
        await expect(currentPortion()).resolves.toEqual({ kind: 'unbounded-portion' })
        eligible.mockResolvedValueOnce({
          ...snapshot,
          value: { ...snapshot.value, sources: [{ ...source, resultNumber: 2 }] },
        })
        await expect(currentPortion()).resolves.toEqual({ kind: 'unverified' })
        expect(records.read(courseId).builds[0]?.parts.map(({ state }) => state)).toEqual([
          'read',
          'not-started',
        ])
      }
      if (scenario === 'publication') {
        await refuseUnownedSource()
        const stale = await currentPortion()
        assert(stale?.kind === 'prepared')
        // The real admission and material row alone cannot qualify an ordinary Bash listener.
        const unqualified = localSearchPreviews(queue.signal, qdrantVectorStore())
        expect(unqualified.install(stale)).toBeUndefined()
        const entered = Promise.withResolvers<undefined>()
        const release = Promise.withResolvers<undefined>()
        const held = queue.within(
          courseId,
          async () => {
            entered.resolve(undefined)
            await release.promise
          },
          queue.signal,
        )
        await entered.promise
        const waiting = stale.begin(queue.signal)
        directory = `${home}/moved`
        release.resolve(undefined)
        await held
        await expect(waiting).resolves.toBe(false)
        directory = home
        await expect(stale.begin(queue.signal)).resolves.toBe(false)
      }
      const competing = scenario === 'publication' ? await currentPortion() : undefined
      const pending = await currentPortion()
      assert(pending?.kind === 'prepared')
      if (scenario === 'adapter-owned setup and qualification progression') {
        await verifyAdapterProgression(agent, home, turn, queue.signal, build.base, pending)
        return
      }
      await expect(pending.begin(queue.signal)).resolves.toBe(true)
      expect(pending.handoff.passages.map(({ text }) => text)).toEqual(['Readable paragraph.'])
      const partTable = store.table('processing_parts')
      const putPart = partTable.put.bind(partTable)
      using part = vi.spyOn(partTable, 'put')
      using base = vi.spyOn(store.table('knowledge_bases'), 'put')
      const operations = store.table('operations')
      const putOperation = operations.put.bind(operations)
      using operation = vi.spyOn(operations, 'put')
      const submit = () => pending.confirm(queue.signal)
      async function loseAuthorityAfterPart() {
        const losesAdmission = scenario === 'admitted basis lost after the part acknowledgement'
        part.mockImplementationOnce(async (key, value) => {
          await putPart(key, value)
          if (losesAdmission) admissionCurrent = false
          else materialCurrent = false
        })
        await expect(submit()).rejects.toThrow(
          losesAdmission
            ? 'Build execution is no longer current'
            : 'Local scope changed during publication',
        )
        if (!losesAdmission) await expect(submit()).resolves.toEqual({ kind: 'unverified' })
        expect(part).toHaveBeenCalledTimes(1)
        expect(base).not.toHaveBeenCalled()
        expect(operation).not.toHaveBeenCalled()
      }
      /** Observe only deciding writes after the original eligible scope has reserved its part. */
      const verifyDecision = async () => {
        if (scenario === 'publication') {
          await expect(pending.begin(queue.signal)).resolves.toBe(true)
          assert(competing?.kind === 'prepared')
          await expect(competing.begin(queue.signal)).resolves.toBe(false)
          await expect(currentPortion()).resolves.toEqual({ kind: 'no-portion' })
          expect(part).not.toHaveBeenCalled()
          const stored = records.read(courseId).builds[0]
          assert(stored)
          await expect(
            records.recordProgress(
              stored.base,
              stored.parts,
              '2026-12-30T00:00:00.000Z',
              queue.signal,
            ),
          ).resolves.toEqual(stored.base)
          expect(base).not.toHaveBeenCalled()
        }
        if (scenario === 'one passage timing out') {
          await expect(
            pending.fail(
              {
                detail: 'Локальная модель не успела обработать даже один фрагмент.',
                effect: 'not-dispatched',
                reason: 'processor-unavailable',
              },
              queue.signal,
            ),
          ).resolves.toMatchObject({
            kind: 'committed',
            value: { kind: 'failed' },
          })
          expect(operation.mock.calls[0]).toMatchObject([
            id(1),
            {
              data: {
                state: 'failed',
                failure: { reason: 'processor-unavailable' },
                processingCounts: { ready: 1, unfinished: 1 },
              },
            },
          ])
          expect(part.mock.calls[0]).toMatchObject([
            `${id(1)}/p0002`,
            { data: { state: 'not-started' } },
          ])
          expect(base).not.toHaveBeenCalled()
          return
        }
        if (scenario === 'unknown part write') {
          part.mockImplementationOnce(async (key, value) => {
            await putPart(key, value)
            throw Object.assign(new Error('Fixture lost part acknowledgement'), {
              code: 'unknown-state',
            })
          })
          await expect(submit()).rejects.toMatchObject({ outcome: { kind: 'storage-unavailable' } })
          await expect(submit()).rejects.toMatchObject({ outcome: { kind: 'storage-unavailable' } })
          expect(part).toHaveBeenCalledTimes(1)
          expect(base).not.toHaveBeenCalled()
          expect(operation).not.toHaveBeenCalled()
          return
        }
        if (scenario === 'acknowledged stop') {
          const stopBuild = bindStopKnowledgeBase(
            { ...records, within: queue.within.bind(queue) },
            () => {},
            executors.retire,
          )
          const entered = Promise.withResolvers<undefined>()
          const release = Promise.withResolvers<undefined>()
          operation.mockImplementationOnce(async (key, value) => {
            entered.resolve(undefined)
            await release.promise
            await putOperation(key, value)
          })
          const stopping = stopBuild(address, {
            sessionId: agent.session.id,
            signal: queue.signal,
            admitProfile: () => Promise.resolve(),
            requireLive() {},
          })
          await entered.promise
          const queued = currentPortion()
          release.resolve(undefined)
          await expect(stopping).resolves.toMatchObject({ kind: 'result' })
          await expect(queued).resolves.toMatchObject({
            kind: 'operation-state-conflict',
            state: 'stopped',
          })
          await expect(submit()).resolves.toMatchObject({
            kind: 'operation-state-conflict',
            state: 'stopped',
          })
          await expect(currentPortion()).resolves.toEqual({ kind: 'unverified' })
          expect(part).not.toHaveBeenCalled()
          expect(base).not.toHaveBeenCalled()
          return
        }
        if (scenario === 'rejected base write') {
          base.mockRejectedValueOnce(new Error('Fixture rejected base write before dispatch'))
          await expect(submit()).rejects.toMatchObject({ outcome: { kind: 'write-failed' } })
          expect(records.read(courseId).builds[0]?.parts.map(({ state }) => state)).toEqual([
            'read',
            'read',
          ])
          expect(operation).not.toHaveBeenCalled()
          await expect(submit()).resolves.toMatchObject({
            kind: 'committed',
            value: { kind: 'published' },
          })
          expect(part).toHaveBeenCalledTimes(1)
          expect(base).toHaveBeenCalledTimes(2)
          expect(operation).toHaveBeenCalledTimes(1)
          return
        }
        if (scenario.endsWith('lost after the part acknowledgement')) {
          await loseAuthorityAfterPart()
          return
        }
        for (let replay = 0; replay < 2; replay++)
          await expect(submit()).resolves.toMatchObject({
            kind: 'committed',
            value: { kind: 'published' },
          })
        expect(part).toHaveBeenCalledTimes(1)
        expect(base).toHaveBeenCalledTimes(1)
        expect(operation).toHaveBeenCalledTimes(1)
        expect(part.mock.calls[0]).toMatchObject([`${id(1)}/p0002`, { data: { state: 'read' } }])
        expect(base.mock.calls[0]).toMatchObject([
          `${courseId}/1`,
          {
            data: {
              sources: [{ version, resultNumber: 1, fragmentCount: 65, indexedCount: 65 }],
            },
          },
        ])
        expect(operation.mock.calls[0]).toMatchObject([id(1), { data: { state: 'done' } }])
        expect(part).toHaveBeenCalledBefore(base)
        expect(base).toHaveBeenCalledBefore(operation)
        executors.retire(build.operation)
        await expect(submit()).resolves.toEqual({ kind: 'unverified' })
      }
      await verifyDecision()
    } finally {
      await queue.dispose()
    }
  })
})

/**
 * Exercise the existing native observer with a differing recipe, not an alternative store.
 * @param agent Mounted caller.
 * @param home Original authorized workspace.
 * @param turn Original committed turn.
 * @param signal Opening lifetime.
 * @param base Original acknowledged base.
 * @param work Live prepared Learn portion.
 */
async function verifyAdapterProgression(
  agent: Agent,
  home: string,
  turn: Parameters<ReturnType<typeof localSearchPreviews>['capture']>[1],
  signal: AbortSignal,
  base: Parameters<typeof buildBasis>[0],
  work: Parameters<ReturnType<typeof localSearchPreviews>['install']>[0],
) {
  const ready = { kind: 'ready' } as const
  const testRequest = {
    method: 'PUT',
    path: '/verify-owned-index',
    body: { proof: 'setup' },
  } as const
  const pending = { kind: 'pending', request: testRequest, observe: () => ready } as const
  const authenticated = {
    method: 'PUT',
    path: '/confirm-index-endpoint',
    body: { proof: 'owner' },
  } as const
  const anonymous = {
    method: 'POST',
    path: '/request-index-challenge',
    body: { proof: 'challenge' },
  } as const
  const authenticatedStep = {
    kind: 'pending',
    access: 'authenticated',
    request: authenticated,
    observe: () => ready,
  } as const
  const adapter = {
    ...qdrantVectorStore(),
    qualify: () =>
      ({
        kind: 'pending',
        access: 'anonymous',
        request: anonymous,
        observe: (reply: Parameters<VectorStore['observeCount']>[0]) =>
          reply?.kind === 'response' && reply.status === 200 ? ready : authenticatedStep,
      }) as const,
    prepareIndex: () => pending,
  }
  const observer = localSearchPreviews(signal, adapter)
  const basis = { courseId, generation: 1, ...buildBasis(base), model: base.model }
  const caller = { agent, signal, parent: undefined, toolStep: undefined } as Parameters<
    typeof observer.capture
  >[0]
  observer.prepare({
    session: agent.session,
    workspace: home,
    turn,
    basis,
    previewId: id(101),
    authorized: () => true,
    boundWorkspace: () => true,
  })
  const capture = (
    method: 'GET' | 'PUT' | 'POST',
    path: string,
    port: number,
    header?: string,
    body?: object,
  ) =>
    observer.capture(
      caller,
      turn,
      home,
      { method, path, port, header, body, bodyFile: undefined, timeoutMs: 65_000 },
      () => true,
    )
  const settle = async (
    step: Awaited<ReturnType<typeof capture>>,
    status: number,
    body: object,
  ) => {
    assert(step?.accept)
    await step.accept({ kind: 'response', status, body }, signal)
  }
  await settle(await capture('GET', '/v1/models', 19081), 401, {})
  await settle(await capture('GET', '/v1/models', 19081, 'model.headers'), 200, {
    data: [{ id: base.model.modelName }],
  })
  const embedding = (input: string) => ({
    model: base.model.modelName,
    input: [input],
    encoding_format: 'float',
  })
  await settle(
    await capture(
      'POST',
      '/v1/embeddings',
      19081,
      'model.headers',
      embedding('DSH Learn local embedding control.'),
    ),
    200,
    {
      model: base.model.modelName,
      data: [{ index: 0, embedding: Array.from({ length: 2560 }, () => 1) }],
    },
  )
  expect(await capture('GET', anonymous.path, 19082)).toBeUndefined()
  expect(
    await capture(anonymous.method, anonymous.path, 19081, undefined, anonymous.body),
  ).toBeUndefined()
  await settle(
    await capture(anonymous.method, anonymous.path, 19082, undefined, anonymous.body),
    200,
    {},
  )
  expect(observer.qualifiedPair(agent.session, turn, home, () => true)).toBeUndefined()
  await settle(
    await capture(anonymous.method, anonymous.path, 19082, undefined, anonymous.body),
    401,
    {},
  )
  expect(
    await capture(
      authenticated.method,
      authenticated.path,
      19083,
      'store.headers',
      authenticated.body,
    ),
  ).toBeUndefined()
  await settle(
    await capture(
      authenticated.method,
      authenticated.path,
      19082,
      'store.headers',
      authenticated.body,
    ),
    200,
    {},
  )
  assert(observer.install(work))
  const input = work.handoff.passages[0]?.text
  assert(input)
  const captureEmbedding = () =>
    capture('POST', '/v1/embeddings', 19081, 'model.headers', embedding(input))
  expect(await captureEmbedding()).toBeUndefined()
  expect(
    await capture(testRequest.method, testRequest.path, 19082, 'other.headers', testRequest.body),
  ).toBeUndefined()
  await settle(
    await capture(testRequest.method, testRequest.path, 19082, 'store.headers', testRequest.body),
    200,
    {},
  )
  expect((await captureEmbedding())?.before).toBeTypeOf('function')
}

// A guarded decision uses the established executor, not a second stop latch.
test('fences exact current execution and denies its late dispatch after an acknowledged stop', async () => {
  await mounted(async (_ctx, agent, sibling, _home, store) => {
    await seed(store, agent.session.id, { state: 'stopped' })
    const operation = await seed(store, agent.session.id, { number: 2 })
    const queue = new CourseWriteQueue()
    try {
      const active = queue.signal
      const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
      let deleting = false
      const records = bindKnowledgeBaseRecords(store, writer, {
        canChange: () => true,
        pending: () => (deleting ? { lastFailure: null } : undefined),
      })
      const build = records.read(courseId).builds.find((row) => row.operation.operationId === id(2))
      assert(build)
      const ports = { ...records, within: queue.within.bind(queue) }
      const settled = () => {}
      const executors = bindBuildExecutors(ports, settled, active)
      expect(executors.deletionQuiescent(courseId)).toBe(false)
      const executor = new AbortController()
      const turn = { identity: executor.signal, live: () => !executor.signal.aborted }
      let validBasis = true
      await executors.admit(build, turn, active, () => validBasis)
      const address = { courseId, operationId: operation.operationId }
      const admission = executors.capture(address, turn, id(102))
      assert(admission)
      const dispatch = vi.fn(() => Promise.resolve('acknowledged'))
      const competing = { ...turn, identity: new AbortController().signal }
      expect(executors.capture(address, competing, id(102))).toBeUndefined()
      expect(executors.capture({ ...address, operationId: id(1) }, turn, id(102))).toBeUndefined()
      const conflict = { kind: 'operation-state-conflict', operationId: id(2), state: 'running' }
      expect(await executors.commit(address, competing, admission, dispatch, active)).toEqual(
        conflict,
      )
      expect(
        await executors.commit({ ...address, courseId: id(90) }, turn, admission, dispatch, active),
      ).toEqual({ kind: 'course-not-found', courseId: id(90) })
      expect(
        await executors.commit(
          { ...address, operationId: id(90) },
          turn,
          admission,
          dispatch,
          active,
        ),
      ).toEqual({ kind: 'entity-not-found', entity: 'operation', id: id(90) })
      validBasis = false
      expect(await executors.commit(address, turn, admission, dispatch, active)).toEqual(conflict)
      expect(dispatch).not.toHaveBeenCalled()
      validBasis = true
      expect(await executors.commit(address, turn, admission, dispatch, active)).toEqual({
        kind: 'committed',
        value: 'acknowledged',
      })
      const stopBuild = bindStopKnowledgeBase(ports, settled, executors.retire)
      const caller = {
        sessionId: sibling.session.id,
        signal: active,
        admitProfile: async () => {},
        requireLive() {},
      }
      expect(await stopBuild(address, { ...caller, signal: AbortSignal.abort() })).toEqual({
        kind: 'ABORTED',
      })
      expect(await stopBuild({ courseId, operationId: id(1) }, caller)).toMatchObject({
        kind: 'result',
        answer: { operation: { state: 'stopped' } },
      })
      expect(await executors.commit(address, turn, admission, dispatch, active)).toEqual({
        kind: 'committed',
        value: 'acknowledged',
      })
      deleting = true
      expect(executors.deletionQuiescent(courseId)).toBe(false)
      expect(await stopBuild(address, caller)).toEqual({
        kind: 'course-deleting',
        courseId,
        lastFailure: null,
      })
      deleting = false
      const operations = store.table('operations')
      const put = operations.put.bind(operations)
      const dispatched = Promise.withResolvers<undefined>()
      const ack = Promise.withResolvers<undefined>()
      using intercepted = vi
        .spyOn(operations, 'put')
        .mockImplementationOnce(async (recordKey, value) => {
          dispatched.resolve(undefined)
          await ack.promise
          await put(recordKey, value)
        })
      const stopPending = stopBuild(address, caller)
      await dispatched.promise
      try {
        expect(executor.signal.aborted).toBe(false)
        executor.abort()
      } finally {
        ack.resolve(undefined)
      }
      const stopped = await stopPending
      expect(stopped).toMatchObject({ kind: 'result', answer: { operation: { state: 'stopped' } } })
      expect(await executors.commit(address, turn, admission, dispatch, active)).toEqual({
        ...conflict,
        state: 'stopped',
      })
      expect(dispatch).toHaveBeenCalledTimes(2)
      expect(intercepted).toHaveBeenCalledTimes(1)
      deleting = true
      expect(executors.deletionQuiescent(courseId)).toBe(true)
    } finally {
      await queue.dispose()
    }
  })
})

// A fresh explicit resume does not lend its authority to an earlier result in the same turn.
test('requires the original admission for a late continuation after a same-turn resume', async () => {
  await mounted(async (_ctx, agent, sibling, _home, store) => {
    await seed(store, agent.session.id)
    const queue = new CourseWriteQueue()
    try {
      const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
      const records = bindKnowledgeBaseRecords(store, writer, {
        canChange: () => true,
        pending: () => undefined,
      })
      const ports = { ...records, within: queue.within.bind(queue) }
      const settled = () => {}
      const executors = bindBuildExecutors(ports, settled, queue.signal)
      const identity = new AbortController().signal
      const turn = { identity, live: () => true }
      const [original] = records.read(courseId).builds
      assert(original)
      await executors.admit(original, turn, queue.signal, () => true)
      const address = { courseId, operationId: id(1) }
      const admission = executors.capture(address, turn, id(101))
      assert(admission)
      const dispatch = vi.fn(() => Promise.resolve('acknowledged'))
      const late = () => executors.commit(address, turn, admission, dispatch, queue.signal)
      const stopBuild = bindStopKnowledgeBase(ports, settled, executors.retire)
      expect(
        await stopBuild(address, {
          sessionId: sibling.session.id,
          signal: queue.signal,
          admitProfile: async () => {},
          requireLive() {},
        }),
      ).toMatchObject({ kind: 'result', answer: { operation: { state: 'stopped' } } })
      // Supply the separately confirmed 06 resume at the service boundary; no producer is needed.
      const [stopped] = records.read(courseId).builds
      assert(stopped)
      const start = stopped.operation.starts.at(-1)
      assert(start)
      const resumed: BuildOperation = {
        ...stopped.operation,
        state: 'running',
        stopReason: null,
        starts: [...stopped.operation.starts, { ...start, previewId: id(105) }],
      }
      await queue.within(
        courseId,
        async (signal) => {
          await records.decide(resumed, signal)
          await executors.admit({ ...stopped, operation: resumed }, turn, queue.signal, () => true)
        },
        queue.signal,
      )
      expect(await late()).toEqual({
        kind: 'operation-state-conflict',
        operationId: id(1),
        state: 'running',
      })
      expect(dispatch).not.toHaveBeenCalled()
      expect(executors.capture(address, turn, id(101))).toBeUndefined()
      const current = executors.capture(address, turn, id(105))
      assert(current)
      expect(await executors.commit(address, turn, current, dispatch, queue.signal)).toEqual({
        kind: 'committed',
        value: 'acknowledged',
      })
    } finally {
      await queue.dispose()
    }
  })
})

// A retained receipt is not a license to publish when either failure mode leaves a dead owner.
test.for(['definite', 'unknown'] as const)(
  'refuses a previously captured dispatch when an executor-loss stop is %s',
  async (failure) => {
    await mounted(async (_ctx, agent, sibling, _home, store) => {
      await seed(store, agent.session.id)
      const queue = new CourseWriteQueue()
      try {
        const writer = createRecordWriter(
          store,
          createGenerationFence({ kind: 'current' }),
          () => [],
        )
        const records = bindKnowledgeBaseRecords(store, writer, {
          canChange: () => true,
          pending: () => undefined,
        })
        const ports = { ...records, within: queue.within.bind(queue) }
        const settled = () => {}
        const executors = bindBuildExecutors(ports, settled, queue.signal)
        const controller = new AbortController()
        const turn = { identity: controller.signal, live: () => !controller.signal.aborted }
        const [build] = records.read(courseId).builds
        assert(build)
        const address = { courseId, operationId: id(1) }
        await executors.admit(build, turn, queue.signal, () => true)
        const admission = executors.capture(address, turn, id(101))
        assert(admission)
        const table = store.table('operations')
        const put = table.put.bind(table)
        using write = vi.spyOn(table, 'put').mockImplementationOnce(async (key, value) => {
          if (failure === 'unknown') await put(key, value)
          throw Object.assign(new Error('Fixture stop acknowledgement failed'), {
            code: failure === 'unknown' ? 'unknown-state' : 'ERR_SQLITE_ERROR',
          })
        })
        controller.abort()
        const publish = vi.fn(() => Promise.resolve('late'))
        const late = executors.commit(address, turn, admission, publish, queue.signal)
        if (failure === 'unknown') {
          await expect(late).rejects.toMatchObject({ outcome: { kind: 'storage-unavailable' } })
        } else {
          await expect(late).resolves.toEqual({
            kind: 'operation-state-conflict',
            operationId: id(1),
            state: 'running',
          })
        }
        expect(publish).not.toHaveBeenCalled()
        expect(executors.capture(address, turn, id(101))).toBeUndefined()
        expect(executors.readable(courseId)).toBe(false)
        expect(write).toHaveBeenCalledTimes(1)
        if (failure === 'definite') {
          const stopBuild = bindStopKnowledgeBase(ports, settled, executors.retire)
          expect(
            await stopBuild(address, {
              sessionId: sibling.session.id,
              signal: queue.signal,
              admitProfile: async () => {},
              requireLive() {},
            }),
          ).toMatchObject({ answer: { operation: { state: 'stopped', stopReason: 'learner' } } })
          expect(executors.readable(courseId)).toBe(true)
        }
      } finally {
        await queue.dispose()
      }
    })
  },
)

// An unverified turn at the deciding ACK cannot regain the authority it never qualified for.
test('does not reanimate an unverified admission when the native turn becomes readable again', async () => {
  await mounted(async (_ctx, agent, _sibling, _home, store) => {
    await seed(store, agent.session.id)
    const queue = new CourseWriteQueue()
    try {
      const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
      const records = bindKnowledgeBaseRecords(store, writer, {
        canChange: () => true,
        pending: () => undefined,
      })
      const executors = bindBuildExecutors(
        { ...records, within: queue.within.bind(queue) },
        () => {},
        queue.signal,
      )
      const [build] = records.read(courseId).builds
      assert(build)
      const identity = new AbortController().signal
      let turnVerified = false
      const turn = { identity, live: () => turnVerified }
      using stop = vi
        .spyOn(store.table('operations'), 'put')
        .mockRejectedValueOnce(new Error('Fixture stop write refused'))
      await executors.admit(build, turn, queue.signal, () => true)
      expect(stop).toHaveBeenCalledTimes(1)
      turnVerified = true
      expect(executors.readable(courseId)).toBe(false)
      const address = { courseId, operationId: id(1) }
      expect(executors.capture(address, turn, id(101))).toBeUndefined()
    } finally {
      await queue.dispose()
    }
  })
})

// Failure changes which earlier decision the real course order lets executor loss supersede.
test.for(['deletion', 'publication'] as const)(
  'does not rewrite an executor lost after %s won',
  async (first) => {
    await mounted(async (_ctx, agent, _sibling, _home, store) => {
      await seed(store, agent.session.id)
      const queue = new CourseWriteQueue()
      try {
        const writer = createRecordWriter(
          store,
          createGenerationFence({ kind: 'current' }),
          () => [],
        )
        let deleting = false
        const records = bindKnowledgeBaseRecords(store, writer, {
          canChange: () => true,
          pending: () => (deleting ? { lastFailure: null } : undefined),
        })
        const [build] = records.read(courseId).builds
        assert(build)
        const executions = bindBuildExecutors(
          { ...records, within: queue.within.bind(queue) },
          () => {},
          queue.signal,
        )
        const executor = new AbortController()
        const turn = { identity: executor.signal, live: () => !executor.signal.aborted }
        await executions.admit(build, turn, queue.signal, () => true)
        const address = { courseId, operationId: id(1) }
        const admission = executions.capture(address, turn, id(101))
        assert(admission)
        if (first === 'deletion') deleting = true
        else await seed(store, agent.session.id, { state: 'done' })
        using decide = vi.spyOn(store.table('operations'), 'put')
        executor.abort()
        expect(executions.readable(courseId)).toBe(false)
        const dispatch = vi.fn(() => Promise.resolve('late'))
        expect(await executions.commit(address, turn, admission, dispatch, queue.signal)).toEqual(
          first === 'deletion'
            ? { kind: 'course-deleting', courseId, lastFailure: null }
            : { kind: 'operation-state-conflict', operationId: id(1), state: 'done' },
        )
        expect(dispatch).not.toHaveBeenCalled()
        expect(decide).not.toHaveBeenCalled()
      } finally {
        await queue.dispose()
      }
    })
  },
)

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
      ...emptyList,
      total: 4,
      offset: 40,
    })
    expect(valueOf(await read(ctx, sibling, { courseId, moduleId: stepId })).answer).toEqual(
      emptyList,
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
    const failed = await read(ctx, sibling, { courseId, operationId: id(3) })
    expect(valueOf(failed).answer).toMatchObject({
      details: {
        state: 'failed',
        allowedActions: ['resume'],
        failure: {
          reason: 'storage-error',
          detail:
            'The knowledge-base build did not finish. Unfinished parts for semantic search: 1.',
          stepIds: [],
        },
      },
    })
    expect(rendered(failed)).not.toContain('private-storage-diagnostic')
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

type Questions = NonNullable<
  Parameters<typeof prepareCourseDeletionQuestion<Agent>>[0]['userQuestions']
>
const approveDeletion: Questions['ask'] = ({ questions: [main] }) => {
  assert(main)
  return Promise.resolve({ answers: [{ id: main.id, selected: ['Удалить курс'] }] })
}
const addressed = (ctx: Context, agent: Agent) =>
  call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
const discard = (ctx: Context, agent: Agent) =>
  call(ctx, agent, 'learn_discard', { kind: 'course', courseId })

// Move the exact native deletion ahead of the addressed read, without replacing either slot.
test('admits course authority after a prior queued deletion decision', async () => {
  const within = Object.getOwnPropertyDescriptors(CourseWriteQueue.prototype).within.value
  assert(within)
  using queue = vi.spyOn(CourseWriteQueue.prototype, 'within')
  const entered = Promise.withResolvers<undefined>()
  const proceed = Promise.withResolvers<undefined>()
  const readQueued = Promise.withResolvers<undefined>()
  let slot: 'deletion' | 'read' | undefined
  queue.mockImplementation(function (this: CourseWriteQueue, id, work, signal) {
    if (id !== courseId) return within.call(this, id, work, signal)
    const next = slot
    slot = undefined
    if (next === 'read') readQueued.resolve(undefined)
    return within.call(
      this,
      id,
      async (active) => {
        if (next === 'deletion') {
          entered.resolve(undefined)
          await proceed.promise
        }
        return work(active)
      },
      signal,
    )
  })
  await mounted(async (ctx, agent, sibling, _home, store) => {
    await seed(store, agent.session.id, { state: 'stopped' })
    expect(valueOf(await addressed(ctx, agent)).answer).toMatchObject({
      operations: [{ operationId: id(1) }],
    })
    ctx.provide('userQuestions', { ask: approveDeletion } satisfies Questions)
    slot = 'deletion'
    const deleted = discard(ctx, agent)
    await Promise.race([
      entered.promise,
      deleted.then(() => assert.fail('Deletion did not enter the course queue')),
    ])
    slot = 'read'
    const result = addressed(ctx, sibling)
    try {
      await Promise.race([
        readQueued.promise,
        result.then(() => assert.fail('Read bypassed the course queue')),
      ])
    } finally {
      proceed.resolve(undefined)
    }
    expect(valueOf(await deleted).answer).toMatchObject({ result: 'applied' })
    const refused = await result
    expect(refused.isError).toBe(true)
    expect(refused).not.toHaveProperty('value')
    expect(rendered(refused)).not.toContain(id(1))
  })
})

// Exercise the ordinary addressed cursor, not the dedicated build-operation detail variant.
test('refuses operation-bearing course continuation after confirmed deletion', async () => {
  await mounted(async (ctx, agent, _sibling, _home, store) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    const courses = store.table('courses')
    const course = courses.get(courseId)
    assert(course && typeof course === 'object' && 'data' in course)
    assert(course.data && typeof course.data === 'object')
    await courses.put(courseId, {
      ...course,
      data: { ...course.data, title: `A${'\u2028'.repeat(198)}Z` },
    })
    for (let number = 1; number <= 32; number++) {
      await seed(store, agent.session.id, { number, state: 'stopped' })
    }
    const first = valueOf(await addressed(ctx, agent))
    assert('nextCursor' in first && typeof first.nextCursor === 'string')
    const more = { view: 'more', cursor: first.nextCursor }
    const next = await call(ctx, agent, 'learn_course_read', more)
    expect(valueOf(next).answer).toHaveProperty('fragment')
    expect(rendered(next)).toContain(id(32))
    ctx.provide('userQuestions', { ask: approveDeletion } satisfies Questions)
    expect(valueOf(await discard(ctx, agent)).answer).toMatchObject({ result: 'applied' })
    const refused = await call(ctx, agent, 'learn_course_read', more)
    expect(refused.isError).toBe(true)
    expect(refused).not.toHaveProperty('value')
    expect(rendered(refused)).not.toContain(id(32))
  })
})

// Snapshot assembly can finish while current conversation metadata is still outstanding.
test.each(['deletion', 'rename'] as const)(
  'withholds addressed operations when a course %s confirms during conversation lookup',
  async (change) => {
    await mounted(async (ctx, agent, sibling, _home, store) => {
      ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
      ctx.provide('userQuestions', { ask: approveDeletion } satisfies Questions)
      await seed(store, agent.session.id, { state: 'stopped' })
      valueOf(await addressed(ctx, agent))
      valueOf(
        await call(ctx, agent, 'learn_course_write', {
          kind: 'link-conversation',
          role: 'additional',
          courseId,
        }),
      )
      const query = ctx.get('sessionQuery') as {
        listSessions(): Promise<{ header: Agent['session']['header'] }[]>
      }
      const lookup = Promise.withResolvers<Awaited<ReturnType<typeof query.listSessions>>>()
      const called = Promise.withResolvers<undefined>()
      using profile = vi.spyOn(query, 'listSessions').mockImplementationOnce(() => {
        called.resolve(undefined)
        return lookup.promise
      })
      const reply = addressed(ctx, sibling)
      try {
        await Promise.race([
          called.promise,
          reply.then(() => assert.fail('Read bypassed native chat metadata')),
        ])
        if (change === 'deletion') {
          expect(valueOf(await discard(ctx, agent)).answer).toMatchObject({ result: 'applied' })
        } else {
          const updated = await call(ctx, agent, 'learn_course_write', {
            kind: 'update',
            courseId,
            title: 'Confirmed rename',
          })
          expect(valueOf(updated).answer).toMatchObject({ texts: { title: 'Confirmed rename' } })
        }
      } finally {
        lookup.resolve([{ header: agent.session.header }, { header: sibling.session.header }])
      }
      const result = await reply
      expect(profile).toHaveBeenCalled()
      expect(result.isError).toBe(true)
      expect(result).not.toHaveProperty('value')
      expect(rendered(result)).not.toContain(id(1))
    })
  },
)

// Failure changes the ordinary answer owner: a character limit must leave whole operation rows.
test('bounds an oversized operation list with a usable next offset, not a snapshot', async () => {
  await mounted(async (ctx, agent, _sibling, _home, store) => {
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    const title = `A${'\u2028'.repeat(198)}Z`
    const courses = store.table('courses')
    const course = courses.get(courseId)
    assert(course && typeof course === 'object' && 'data' in course)
    assert(course.data && typeof course.data === 'object')
    await courses.put(courseId, { ...course, data: { ...course.data, title } })
    const expected = []
    for (let number = 1; number <= 32; number++) {
      await seed(store, agent.session.id, { number, state: 'stopped' })
      if (number > 1) expected.push({ operationId: id(number), title, state: 'stopped' })
    }

    const request = { courseId, offset: 1, limit: 50 }
    const result = await read(ctx, agent, request)
    const { answer, nextCursor } = valueOf(result)
    expect(nextCursor).toBeNull()
    assert(answer && typeof answer === 'object' && 'items' in answer && 'nextOffset' in answer)
    assert(Array.isArray(answer.items) && typeof answer.nextOffset === 'number')
    const count = answer.items.length
    expect(count).toBeGreaterThan(0)
    expect(count).toBeLessThan(31)
    expect(answer).toMatchObject({
      total: 32,
      offset: 1,
      limit: 50,
      hasMore: true,
      nextOffset: 1 + count,
      details: null,
      items: expected.slice(0, count),
    })
    expect(rendered(result).length).toBeLessThanOrEqual(40_000)
    expect(rendered(result)).toContain(`use offset ${String(answer.nextOffset)}`)

    const rest = await read(ctx, agent, { ...request, offset: answer.nextOffset })
    expect(valueOf(rest)).toMatchObject({
      nextCursor: null,
      answer: { total: 32, hasMore: false, items: expected.slice(count) },
    })
  })
})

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

/**
 * Change facts after the typed operation's preflight, before the native adapter emits bytes.
 * @param ctx The native profile used for the pending session lookup.
 * @param agent The real fixture chat to admit before the change.
 * @param dispatch The public native tool invocation under test.
 * @param change The late withdrawal or acknowledged deletion.
 * @returns The native invocation outcome after the release boundary.
 */
async function afterProfile<T>(
  ctx: Context,
  agent: Agent,
  dispatch: () => Promise<T>,
  change: () => void | Promise<void>,
) {
  const query = ctx.get('sessionQuery') as {
    listSessions(): Promise<{ header: Agent['session']['header'] }[]>
  }
  const reached = Promise.withResolvers<undefined>()
  const ownership = Promise.withResolvers<Awaited<ReturnType<typeof query.listSessions>>>()
  using profile = vi.spyOn(query, 'listSessions')
  profile.mockImplementationOnce(() => {
    reached.resolve(undefined)
    return ownership.promise
  })
  const result = dispatch()
  await reached.promise
  ownership.resolve([{ header: agent.session.header }])
  // Let native facts, profile admission, then the typed operation's preflight resume.
  // The Host still has to hand its deferred release back to the native answer adapter.
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
  await change()
  return await result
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
    const withdrawn = await afterProfile(ctx, agent, () => read(ctx, agent, request), withdraw)
    expect(withdrawn).toMatchObject(code('dsh-learn/confirmation-unavailable'))

    const deleting = await afterProfile(
      ctx,
      sibling,
      () => read(ctx, sibling, request),
      () => markDeleting(store),
    )
    expect(deleting).toMatchObject(code('dsh-learn/course-deleting'))
  })
})

// The native response must continue the original operation page through the ordinary course cursor.
test('continues a bounded operation detail only in the originating course conversation', async () => {
  await mounted(async (ctx, agent, sibling, _home, store, withdraw) => {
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

    // Recapturing the current history would fail: replay only checks release authority.
    await store.table('operations').put(id(1), { v: 1, owner: courseId, data: {} })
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
    const deleting = await afterProfile(
      ctx,
      agent,
      () => call(ctx, agent, 'learn_course_read', more),
      () => markDeleting(store),
    )
    expect(deleting).toMatchObject(code('dsh-learn/course-deleting'))
    const withdrawn = await afterProfile(
      ctx,
      agent,
      () => call(ctx, agent, 'learn_course_read', more),
      withdraw,
    )
    expect(withdrawn).toMatchObject(code('dsh-learn/confirmation-unavailable'))
  })
})
