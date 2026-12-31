import assert from 'node:assert/strict'

import { expect, test, vi } from 'vitest'

import type {
  BuildPart,
  KnowledgeBaseBuild,
} from '../../../packages/learn/src/host/materials/model/knowledge-base.ts'
import { prepareLocalPortion } from '../../../packages/learn/src/host/materials/model/local-portion.ts'
import {
  exactRemaining,
  inspectReconciliation,
} from '../../../packages/learn/src/host/materials/service/reconcile-knowledge-base.ts'
import { prepareIndexedSearch } from '../../../packages/learn/src/host/materials/service/resolve-indexed-hits.ts'
import type {
  ReadEligibleMaterials,
  SearchSource,
} from '../../../packages/learn/src/host/materials/service/search-materials.ts'
import { readMaterialSearch } from '../../../packages/learn/src/host/materials/tools/material-search.ts'
import { bindBaseRetirement } from '../../../packages/learn/src/host/materials/tools/native-base-retirement.ts'
import { bindIndexedMaterialSearch } from '../../../packages/learn/src/host/materials/tools/native-indexed-search.ts'
import { reusedPassages } from '../../../packages/learn/src/host/materials/tools/native-reconciled-portion.ts'
import { qdrantVectorStore } from '../../../packages/learn/src/host/materials/tools/qdrant-vector-store.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'

const at = '2026-01-01T10:00:00.000Z'
const vectorStore = qdrantVectorStore()
const exactReference: typeof vectorStore = {
  ...vectorStore,
  rank: (partition, excluded, vector) =>
    vectorStore.rank(partition, excluded, vector, 'require-exact'),
}
const locator = { kind: 'page', label: 'Page 2', start: 2, end: 2 } as const
const model = { processorId: 'local-embedding', location: 'local', modelName: 'release-1' } as const
const source: SearchSource = {
  title: 'Notebook',
  version: { materialId: 'notebook', materialVersion: 1 },
  resultNumber: 3,
  fragmentCount: 2,
  fragments: [
    {
      locator,
      position: 0,
      text: 'Read passage.',
      fragmentKind: 'verbatim',
      processingKind: null,
      recognised: false,
      checkOriginal: false,
      imageId: null,
    },
    {
      locator,
      position: 1,
      text: 'Visible structure.',
      fragmentKind: 'derived',
      processingKind: null,
      recognised: false,
      checkOriginal: false,
      imageId: null,
    },
  ],
}
const snapshot = { sources: [source], gaps: [] }

/**
 * @param baseNumber The known base order for the same course.
 * @param operationState The acknowledged operation represented by this fixture.
 * @param secondState Whether the second planned range is confirmed.
 * @returns Joined records; no filtering or scoring is delegated to the fixture.
 */
function build(
  baseNumber: number,
  operationState: KnowledgeBaseBuild['operation']['state'],
  secondState: BuildPart['state'],
): KnowledgeBaseBuild {
  const courseId = 'course'
  const operationId = `operation-${String(baseNumber)}`
  const searchModel = { ...model, modelName: `release-${String(baseNumber)}` }
  return {
    base: {
      courseId,
      baseNumber,
      model: searchModel,
      operationId,
      sources: [
        {
          version: source.version,
          resultNumber: 3,
          fragmentCount: 2,
          indexedCount: secondState === 'read' ? 2 : 1,
        },
      ],
      completedAt: operationState === 'done' ? at : null,
      updatedAt: at,
    },
    operation: {
      kind: 'knowledge-base',
      courseId,
      operationId,
      baseNumber,
      state: operationState,
      subject: {
        kind: 'knowledge-base',
        model: searchModel,
        materials: [source.version],
        scope: 'Notebook',
      },
      starts: [],
      stopReason: null,
      failure: null,
      executorSessionId: null,
      lessons: [],
      processingCounts: { ready: 1, unfinished: 1, outcomeUnknown: 0, total: 2 },
      repairs: [],
      actualCost: null,
      outcome: null,
      closure: null,
      createdAt: at,
      updatedAt: at,
      finishedAt: null,
    },
    parts: ([0, 1] as const).map((position) => ({
      operationId,
      partId: `portion-${String(position)}`,
      courseId,
      version: source.version,
      locator,
      fragmentRange: { resultNumber: 3, first: position, last: position },
      processingKind: 'search-data',
      processorId: model.processorId,
      state: position === 0 ? 'read' : secondState,
      unreadReason: null,
      sends: [],
      repeatConfirmationId: null,
      contentFileId: null,
      imageFileIds: [],
      innerGaps: [],
      cost: null,
      updatedAt: at,
    })),
  }
}

const retirementPath = '/collections/dsh_learn__course__1'
const retirementRefusal = { kind: 'storage-unavailable', reason: 'read-failed' } as const
type Retirement = ReturnType<typeof bindBaseRetirement>
type Capture = Extract<NonNullable<ReturnType<Retirement['capture']>>, { claim(): boolean }>
type Eligible = Awaited<ReturnType<ReadEligibleMaterials>>

/** @returns The existing protocol ports with controlled saved input, queue and store observations. */
function retirementFixture() {
  const queue = new CourseWriteQueue()
  const session = {}
  const turn = new AbortController().signal
  const first = build(1, 'done', 'read')
  const last = build(2, 'done', 'read')
  const history = { builds: [first, last], lastBaseNumber: 2 }
  const checked = vi.fn<Extract<Eligible, { kind: 'readable' }>['checkCurrent']>()
  const pinned = vi.fn(() => Promise.resolve(source))
  const withoutReader = {
    kind: 'readable' as const,
    value: snapshot,
    checkCurrent: checked,
    previewBasis: { generation: 1, isCurrent: () => true },
  }
  const readable = { ...withoutReader, readPinned: pinned }
  const eligible = vi.fn<ReadEligibleMaterials>(() => Promise.resolve(readable))
  const recordRetirement = vi.fn<Parameters<typeof bindBaseRetirement>[0]['recordRetirement']>(
    (_base, receipt) => {
      first.base.retirement = receipt
      return Promise.resolve(true)
    },
  )
  const port = bindBaseRetirement(
    {
      read: () => history,
      eligible,
      recordRetirement,
      within: queue.within.bind(queue),
      hasRetirement: () => false,
    },
    vectorStore,
  )
  const pair = {
    workspace: '/fixture',
    courseId: 'course',
    model: last.base.model,
    current: vi.fn(() => true),
    matchesModel: () => true,
    matchesStore: () => true,
  }
  const prepare = () => port.prepare(session, turn, pair, 'course', turn)
  const present = async () => {
    const offer = await prepare()
    if (offer?.release()) return offer.command
  }
  const capture = (method: string, path: string, body?: unknown) => {
    const hook = port.capture(
      session,
      turn,
      '/fixture',
      {
        method,
        path,
        body,
        port: 19082,
        header: './store.headers',
        bodyFile: undefined,
        timeoutMs: 65_000,
      },
      () => true,
    )
    if (hook && 'claim' in hook) return hook
  }
  const settle = async (call: Capture, body: unknown) => {
    assert(call.claim())
    try {
      await call.accept?.({ kind: 'response', body, status: 200 }, turn)
    } finally {
      call.release()
    }
  }
  return {
    queue,
    turn,
    first,
    last,
    history,
    checked,
    pinned,
    readable,
    withoutReader,
    eligible,
    recordRetirement,
    pair,
    prepare,
    present,
    capture,
    settle,
  }
}

test.for([
  'scope unavailable',
  'no pinned reader',
  'unfinished portion',
  'no settled portion',
  'invalid saved order',
  'revoked source',
  'foreign lease',
  'revoked lease',
] as const)('does not offer retirement with %s', async (failure) => {
  const f = retirementFixture()
  const changes = {
    'scope unavailable': () => f.eligible.mockResolvedValue(retirementRefusal),
    'no pinned reader': () => {
      f.eligible.mockResolvedValue(f.withoutReader)
    },
    'unfinished portion': () => {
      f.first.parts.forEach((part) => {
        part.state = 'processing'
      })
    },
    'no settled portion': () => {
      f.first.parts.forEach((part) => {
        part.state = 'not-started'
      })
    },
    'invalid saved order': () =>
      f.pinned.mockResolvedValue({ ...source, fragments: [...source.fragments].reverse() }),
    'revoked source': () => f.checked.mockReturnValue(retirementRefusal),
    'foreign lease': () => {
      f.pair.courseId = 'other'
    },
    'revoked lease': () => f.pair.current.mockReturnValue(false),
  }
  changes[failure]()
  expect(await f.prepare()).toBeUndefined()
  expect(f.recordRetirement).not.toHaveBeenCalled()
})

test('collection parsing refuses aliases and out-of-range ordinals', () => {
  expect(vectorStore.indexPath('/collections/dsh_learn__course__0')).toBeUndefined()
  expect(vectorStore.indexPath('/collections/dsh_learn__course__01')).toBeUndefined()
})

test('requires a distinct completed successor before offering an old collection', async () => {
  const f = retirementFixture()
  f.last.base.model = f.first.base.model
  f.pair.model = f.first.base.model
  expect(await f.prepare()).toBeUndefined()
  expect(f.eligible).not.toHaveBeenCalled()
})

test('does not release a retirement frame after the lease or exact record is revoked', async () => {
  const f = retirementFixture()
  const live = await f.prepare()
  expect(live?.command).toHaveProperty('path', `${retirementPath}/points`)
  f.last.base = { ...f.last.base, updatedAt: '2026-03-04T00:00:00.000Z' }
  expect(live?.release()).toBe(false)
  const next = await f.prepare()
  f.pair.current.mockReturnValue(false)
  expect(next?.release()).toBe(false)
  expect(f.capture('POST', `${retirementPath}/points`)).toBeUndefined()
})

test('keeps only the same armed proof across concurrent searches and revokes before its queued write', async () => {
  const f = retirementFixture()
  const available = Promise.withResolvers<Eligible>()
  f.eligible.mockImplementationOnce(() => available.promise)
  const first = f.prepare().then((offer) => {
    assert(offer)
    assert(offer.release())
    return offer.command
  })
  const second = f.prepare()
  available.resolve(f.readable)
  const command = await first
  expect((await second)?.command).toEqual(command)
  const read = f.capture('POST', `${retirementPath}/points`, command.body)
  const concurrent = f.capture('POST', `${retirementPath}/points`, command.body)
  assert(read && concurrent)
  expect(read.claim()).toBe(true)
  expect(concurrent.claim()).toBe(false)
  const returned = f.first.parts.flatMap((part) => {
    const portion = prepareLocalPortion(f.first.base, part, source)
    assert(portion)
    return portion.passages.map(({ point }) => point)
  })
  await read.accept?.({ kind: 'response', status: 200, body: { result: returned } }, f.turn)
  read.release()
  expect(concurrent.claim()).toBe(false)
  const count = f.capture('POST', `${retirementPath}/points/count`, { exact: true })
  assert(count)
  await f.settle(count, { result: { count: 2 } })
  const deletion = f.capture('DELETE', retirementPath)
  assert(deletion)
  expect(deletion.current()).toBe(true)
  const release = Promise.withResolvers<undefined>()
  const occupying = f.queue.within('course', () => release.promise)
  const before = deletion.before?.(f.turn)
  f.pair.current.mockReturnValue(false)
  release.resolve(undefined)
  await occupying
  expect(await before).toBe(false)
  expect(f.recordRetirement).not.toHaveBeenCalled()
})

test('rejects duplicate or wrong point provenance before count or DELETE', async () => {
  const f = retirementFixture()
  const command = await f.present()
  const read = f.capture('POST', `${retirementPath}/points`, command?.body)
  assert(read)
  const [part] = f.first.parts
  assert(part)
  const [first] = prepareLocalPortion(f.first.base, part, source)?.passages ?? []
  assert(first)
  await f.settle(read, { result: [first.point, first.point] })
  expect(await f.prepare()).toBeUndefined()
  expect(f.capture('DELETE', retirementPath)?.accept).toBeUndefined()
  expect(f.recordRetirement).not.toHaveBeenCalled()
})

test.for(['unavailable', 'readable'] as const)(
  'revokes retirement when the lease expires while saved evidence is %s',
  async (outcome) => {
    const f = retirementFixture()
    f.eligible.mockImplementationOnce(() => {
      f.pair.current.mockReturnValue(false)
      return Promise.resolve(outcome === 'readable' ? f.readable : retirementRefusal)
    })
    expect(await f.prepare()).toBeUndefined()
    expect(f.recordRetirement).not.toHaveBeenCalled()
    f.pair.current.mockReturnValue(true)
    expect(await f.present()).toHaveProperty('path', `${retirementPath}/points`)
  },
)

test('a later answering ordinal does not inherit the previous deferral', async () => {
  const f = retirementFixture()
  f.eligible.mockResolvedValueOnce(retirementRefusal)
  expect(await f.prepare()).toBeUndefined()
  const newer = build(3, 'done', 'read')
  f.history.builds.push(newer)
  f.pair.model = newer.base.model
  expect(await f.present()).toHaveProperty('path', `${retirementPath}/points`)
})

test('a declined attempt ACK cannot dispatch DELETE or expose another handoff in that turn', async () => {
  const f = retirementFixture()
  const command = await f.present()
  const read = f.capture('POST', `${retirementPath}/points`, command?.body)
  assert(read)
  const returned = f.first.parts.flatMap((part) => {
    const portion = prepareLocalPortion(f.first.base, part, source)
    assert(portion)
    return portion.passages.map(({ point }) => point)
  })
  await f.settle(read, { result: returned })
  const count = f.capture('POST', `${retirementPath}/points/count`, { exact: true })
  assert(count)
  await f.settle(count, { result: { count: 2 } })
  f.recordRetirement.mockResolvedValueOnce(false)
  const deletion = f.capture('DELETE', retirementPath)
  assert(deletion)
  expect(await deletion.before?.(f.turn)).toBe(false)
  expect(await f.prepare()).toBeUndefined()
  expect(f.first.base.retirement).toBeUndefined()
})

test('does not ask for a total count until every point window has independently returned', async () => {
  const f = retirementFixture()
  const [lead, rest] = source.fragments
  assert(lead && rest)
  const large = { ...source, fragments: [{ ...lead, text: 'z'.repeat(22_401) }, rest] }
  f.pinned.mockResolvedValue(large)
  const handoff = await f.present()
  expect(handoff).toMatchObject({
    path: `${retirementPath}/points`,
    body: { ids: expect.any(Array) as unknown },
  })
  const capture = f.capture('POST', `${retirementPath}/points`, handoff?.body)
  assert(capture)
  await f.settle(capture, { result: [] })
  const next = await f.present()
  expect(next?.path).toBe(`${retirementPath}/points`)
  expect(next?.body).not.toEqual(handoff?.body)
  expect(f.recordRetirement).not.toHaveBeenCalled()
})

test('uses the newest completed base alone until a newer base is completely published', () => {
  const first = build(1, 'done', 'read')
  const running = build(2, 'running', 'processing')
  const current = prepareIndexedSearch(
    { builds: [first, running], lastBaseNumber: 2 },
    snapshot,
    'verbatim',
  )
  expect(current.view(false)).toMatchObject({
    state: 'outdated',
    model: { modelName: 'release-1' },
    operationId: 'operation-2',
    sources: [],
  })
  expect(current.indexed).toMatchObject({
    ranking: {
      address: { courseId: 'course', baseNumber: 1 },
      candidates: [{ portion: { resultNumber: 3, first: 0, last: 0 } }],
    },
  })
  const newer = build(2, 'done', 'read')
  const switched = prepareIndexedSearch(
    { builds: [newer, first], lastBaseNumber: 2 },
    snapshot,
    'derived',
  )
  expect(switched.view(false)).toMatchObject({ state: 'ready', operationId: null, reason: null })
  expect(switched.indexed).toMatchObject({
    ranking: {
      address: { courseId: 'course', baseNumber: 2 },
      candidates: [{ portion: { resultNumber: 3, first: 1, last: 1 } }],
    },
  })
})

test('leaves a stopped portion unindexed and refuses saved content from another result', () => {
  const stopped = build(1, 'stopped', 'processing')
  const history = { builds: [stopped], lastBaseNumber: 1 }
  const partial = prepareIndexedSearch(history, snapshot, undefined)
  expect(partial.view(false)).toMatchObject({
    state: 'partly-ready',
    operationId: 'operation-1',
    sources: [{ title: 'Notebook', indexedCount: 1, fragmentCount: 2 }],
  })
  expect(partial.indexed?.ranking.candidates).toMatchObject([
    {
      portion: {
        versionKey: 'notebook/1',
        resultNumber: 3,
        batchId: 'operation-1/portion-0',
        first: 0,
        last: 0,
      },
    },
  ])
  expect(Object.keys(partial.indexed?.ranking.candidates[0] ?? {}).sort()).toEqual([
    'point',
    'portion',
  ])
  expect(partial.indexed).not.toHaveProperty('scopes')
  const changed = prepareIndexedSearch(
    history,
    { sources: [{ ...source, resultNumber: 4 }], gaps: [] },
    undefined,
  )
  expect(changed.indexed).toBeUndefined()
  expect(changed.view(false)).toMatchObject({
    state: 'none',
    sources: [{ title: 'Notebook', indexedCount: 0, fragmentCount: 2 }],
  })
})

const verified = {
  kind: 'readable',
  value: snapshot,
  checkCurrent: () => undefined,
  previewBasis: { generation: 1, isCurrent: () => true },
} as const

test.for(['running', 'stopped', 'failed'] as const)(
  'prepares coverage only with the earlier exact model while the replacement is %s',
  (state) => {
    const earlier = build(1, 'done', 'read')
    let active = build(2, state, 'read')
    const search = bindIndexedMaterialSearch(
      () => ({
        builds: [earlier, active],
        lastBaseNumber: 2,
      }),
      vectorStore,
    )
    const lookup = (model: typeof earlier.base.model, saved = verified) =>
      search.prepare(
        { kind: 'valid', scope: { courseId: 'course' }, limit: 5, query: 'example' },
        saved,
        {
          session: {},
          turn: { identity: new AbortController().signal, live: () => true },
          pair: {
            workspace: 'local',
            courseId: 'course',
            model,
            current: () => true,
            matchesModel: () => true,
            matchesStore: () => true,
          },
        },
        () => undefined,
      )
    const replacement = { ...model, modelName: 'release-2' }
    expect(lookup(model)).toMatchObject({ localMeaning: { collection: 'dsh_learn__course__1' } })
    expect(lookup(replacement)).not.toHaveProperty('localMeaning')
    const currentResult = {
      ...verified,
      value: { ...snapshot, sources: [{ ...source, resultNumber: 4 }] },
    }
    const changed = lookup(model, currentResult)
    expect(changed).not.toHaveProperty('localMeaning')
    expect(changed.base.reason).toBe(
      'В прежней базе нет подтверждённых фрагментов действующих версий. Использован поиск по словам.',
    )
    active = build(2, 'done', 'read')
    expect(lookup(replacement)).toMatchObject({
      localMeaning: { collection: 'dsh_learn__course__2' },
    })
    expect(lookup(model)).not.toHaveProperty('localMeaning')
  },
)

test('keeps exact payload alternatives and plans cleanup without embedding current text again', async () => {
  const before = build(1, 'done', 'read')
  const after = build(1, 'done', 'read')
  const olderSource = { ...source, resultNumber: 2 }
  const caption: SearchSource = {
    ...source,
    version: { materialId: 'caption', materialVersion: 1 },
    fragmentCount: 1,
    fragments: source.fragments.slice(0, 1),
  }
  const initialPins = [olderSource, caption].map(({ version, resultNumber, fragmentCount }) => ({
    version,
    resultNumber,
    fragmentCount,
    indexedCount: fragmentCount,
  }))
  const [first, second] = before.parts
  assert(first && second)
  const captionPart = { ...first, partId: 'portion-2', version: caption.version }
  before.base.sources = initialPins
  before.parts = [
    ...before.parts.map((part) => ({
      ...part,
      fragmentRange: { ...part.fragmentRange, resultNumber: 2 },
    })),
    captionPart,
  ]
  const repaired = 'repair-1'
  after.operation.operationId = repaired
  after.base.operationId = repaired
  after.parts = after.parts.map((part) => ({ ...part, operationId: repaired }))
  const history = { builds: [before, after], lastBaseNumber: 1 }
  const calls: object[] = []
  let generationCurrent = true
  let scopeReadable = true
  const readSnapshot = {
    ...verified,
    previewBasis: { generation: 1, isCurrent: () => generationCurrent },
    checkCurrent: () =>
      scopeReadable ? undefined : ({ kind: 'storage-unavailable', reason: 'read-failed' } as const),
    readPinned: (
      pin: { version: SearchSource['version']; resultNumber: number },
      _signal: AbortSignal,
      purpose?: 'cleanup',
    ) => {
      calls.push({ ...pin, purpose })
      return Promise.resolve(purpose === 'cleanup' ? caption : olderSource)
    },
  }
  const signal = new AbortController().signal
  expect(
    await inspectReconciliation(
      history,
      readSnapshot,
      { ...model, modelName: 'release-2' },
      signal,
    ),
  ).toBeUndefined()
  expect(calls).toEqual([])
  const repair = await inspectReconciliation(history, readSnapshot, model, signal)
  assert(repair)
  const firstId = '889c38a6-b53a-87e5-8b1e-35a7d456aaef'
  expect(repair.lookup.expected.get(firstId)).toMatchObject([
    { resultNumber: 2, position: 0, batchId: 'operation-1/portion-0' },
    { resultNumber: 3, position: 0, batchId: 'repair-1/portion-0' },
  ])
  expect(calls).toMatchObject([
    { version: { materialId: 'notebook' }, resultNumber: 2, purpose: undefined },
    { version: { materialId: 'caption' }, resultNumber: 3, purpose: 'cleanup' },
  ])
  expectReconciliationDiscardScope(history, repair.lookup, readSnapshot, signal)
  const removed = prepareLocalPortion(before.base, captionPart, caption)?.passages[0]?.point
  const current = after.parts.flatMap(
    (part) => prepareLocalPortion(after.base, part, source)?.passages ?? [],
  )
  assert(removed && current.length === 2)
  const observed = new Map(current.map(({ point }) => [point.id, point.payload]))
  observed.set(removed.id, removed.payload)
  const plan = repair.plan(observed, () => true)
  expect(plan.slots).toEqual([
    { version: { materialId: 'notebook', materialVersion: 1 }, first: 0, last: 0 },
  ])
  expect(plan.retained.map(({ id }) => id)).toEqual([
    firstId,
    'ace07e7c-1f52-833c-8af6-254272d890fb',
  ])
  expect(plan.obsolete).toMatchObject([{ payload: { materialId: 'caption', resultNumber: 3 } }])
  expect(plan.cleanupCurrent()).toBe(true)
  scopeReadable = false
  expect(plan.cleanupCurrent()).toBe(false)
  scopeReadable = true
  generationCurrent = false
  expect(plan.cleanupCurrent()).toBe(false)
  expect(exactRemaining([{ ...second, state: 'not-started' }], plan)).toBe(false)
  const [firstPassage] = current
  assert(firstPassage)
  const mismatched = new Map([[firstId, { ...firstPassage.point.payload, textStart: 1 }]])
  // An ID alone does not grant authorization to reuse a vector at a different text span.
  expect(reusedPassages([firstPassage], mismatched)).toMatchObject({
    reused: [],
    remaining: [{ text: 'Read passage.' }],
  })
})

/**
 * @param history The acknowledged same-slot operation history.
 * @param lookup Exact current and historical point IDs retained in the preview.
 * @param snapshot The verified material snapshot.
 * @param signal The native turn identity.
 */
function expectReconciliationDiscardScope(
  history: Parameters<ReturnType<typeof bindIndexedMaterialSearch>['reconcile']>[3],
  lookup: Parameters<ReturnType<typeof bindIndexedMaterialSearch>['reconcile']>[0],
  snapshot: Parameters<ReturnType<typeof bindIndexedMaterialSearch>['reconcile']>[1],
  signal: AbortSignal,
) {
  const search = bindIndexedMaterialSearch(() => history, vectorStore)
  const turn = { identity: signal, live: () => true }
  const session = {}
  const scope = {
    session,
    turn,
    pair: {
      workspace: 'local',
      courseId: 'course',
      model,
      current: () => true,
      matchesStore: () => true,
      matchesModel: () => true,
    },
  }
  const matchingRead = () =>
    search.capture(
      session,
      turn,
      'local',
      {
        method: 'POST',
        path: '/collections/dsh_learn__course__1/points',
        body: { ids: [...lookup.expected.keys()], with_payload: true, with_vector: false },
        bodyFile: undefined,
        port: 8080,
        header: 'fixture',
        timeoutMs: 65_000,
      },
      () => true,
    )
  expect(search.reconcile(lookup, snapshot, scope, history)).toHaveProperty('handoff')
  search.discardReconciliation(session, turn, 'another-course')
  expect(matchingRead()).toBeDefined()
  search.discardReconciliation(session, turn, 'course')
  expect(matchingRead()).toBeUndefined()
}

test('observes exact owned point IDs before reporting actual coverage', () => {
  const recorded = build(1, 'done', 'read')
  const search = bindIndexedMaterialSearch(
    () => ({ builds: [recorded], lastBaseNumber: 1 }),
    vectorStore,
  )
  const scope = {
    session: {},
    turn: { identity: new AbortController().signal, live: () => true },
    pair: {
      workspace: 'local',
      courseId: 'course',
      model,
      current: () => true,
      matchesModel: () => true,
      matchesStore: () => true,
    },
  }
  const request = { kind: 'valid', scope: { courseId: 'course' }, limit: 5, query: 'Read' } as const
  const lookup = {
    ids: ['889c38a6-b53a-87e5-8b1e-35a7d456aaef', 'ace07e7c-1f52-833c-8af6-254272d890fb'],
    with_payload: true,
    with_vector: false,
  }
  const observe = () => search.prepare(request, verified, scope, () => undefined)
  expect(observe()).toMatchObject({
    base: { state: 'none' },
    localMeaning: { collection: 'dsh_learn__course__1', coverageBody: lookup },
  })
  const command = search.capture(
    scope.session,
    scope.turn,
    'local',
    {
      method: 'POST',
      path: '/collections/dsh_learn__course__1/points',
      body: lookup,
      bodyFile: undefined,
      port: 8080,
      header: 'fixture',
      timeoutMs: 65_000,
    },
    () => true,
  )
  assert(command)
  command.accept({
    kind: 'response',
    status: 200,
    body: {
      result: [
        {
          id: '889c38a6-b53a-87e5-8b1e-35a7d456aaef',
          payload: {
            courseId: 'course',
            baseNumber: 1,
            materialId: 'notebook',
            materialVersion: 1,
            versionKey: 'notebook/1',
            resultNumber: 3,
            position: 0,
            fragmentKey: 'efff70005ab33046d8d1d9e71f4616fea0adeeb3034c274d848b54b017845136',
            fragmentKind: 'verbatim',
            processingKind: null,
            textChecksum: 'sha256:91cecbb6c962db4af6c4257770dd64ad4d1a260c300e0479c36c19986577c72b',
            batchId: 'operation-1/portion-0',
            textStart: 0,
            textEnd: 13,
            batchSize: 1,
          },
        },
      ],
    },
  })
  for (const [batchId, count] of [
    ['operation-1/portion-0', 1],
    ['operation-1/portion-1', 0],
  ] as const) {
    const countBody = {
      exact: true,
      filter: { must: [{ key: 'batchId', match: { value: batchId } }] },
    }
    expect(observe()).toMatchObject({ localMeaning: { countBody } })
    const counted = search.capture(
      scope.session,
      scope.turn,
      'local',
      {
        method: 'POST',
        path: '/collections/dsh_learn__course__1/points/count',
        body: countBody,
        bodyFile: undefined,
        port: 8080,
        header: 'fixture',
        timeoutMs: 65_000,
      },
      () => true,
    )
    assert(counted)
    counted.accept({ kind: 'response', status: 200, body: { result: { count } } })
  }
  expect(observe()).toMatchObject({
    base: { state: 'partly-ready', sources: [{ indexedCount: 1, fragmentCount: 2 }] },
    localMeaning: { collection: 'dsh_learn__course__1', verifyVectors: true },
  })
})

test.each(['course', 'model'] as const)(
  'does not prepare a query from a different qualified %s',
  (mismatch) => {
    const search = bindIndexedMaterialSearch(
      () => ({
        builds: [build(1, 'done', 'read')],
        lastBaseNumber: 1,
      }),
      vectorStore,
    )
    const observation = search.prepare(
      { kind: 'valid', scope: { courseId: 'course' }, limit: 5, query: 'Read' },
      verified,
      {
        session: {},
        turn: { identity: new AbortController().signal, live: () => true },
        pair: {
          workspace: 'local',
          courseId: mismatch === 'course' ? 'different-course' : 'course',
          model: mismatch === 'model' ? { ...model, modelName: 'release-2' } : model,
          current: () => true,
          matchesModel: () => true,
          matchesStore: () => true,
        },
      },
      () => undefined,
    )
    expect(observation).toMatchObject({ base: { state: 'none' } })
    expect(observation).not.toHaveProperty('localMeaning')
  },
)

test.each([
  [120, true],
  [300, false],
] as const)('bounds a handoff for %i ranges independently of words', async (count, fits) => {
  const parts = Array.from({ length: count }, (_, position) => ({
    must: [
      { key: 'versionKey', match: { value: '01900000-0000-7000-8000-000000000001/1' } },
      { key: 'resultNumber', match: { value: 3 } },
      {
        key: 'batchId',
        match: { value: `01900000-0000-7000-8000-000000000010/${String(position)}` },
      },
      { key: 'position', range: { gte: position, lte: position } },
    ],
  }))
  const base = prepareIndexedSearch({ builds: [], lastBaseNumber: 0 }, snapshot, undefined).view(
    true,
  )
  const fragments = Array.from({ length: 20 }, (_, position) => ({
    locator,
    position,
    text: `Read ${'x'.repeat(1_200)}`,
    fragmentKind: 'verbatim' as const,
    processingKind: null,
    recognised: false,
    checkOriginal: false,
    imageId: null,
  }))
  const framed = await readMaterialSearch(
    () =>
      Promise.resolve({
        ...verified,
        value: { ...snapshot, sources: [{ ...source, fragmentCount: 20, fragments }] },
      }),
    { view: 'search', courseId: 'course', query: 'Read' },
    new AbortController().signal,
    () => {},
    () => ({
      base,
      localMeaning: {
        collection: 'dsh_learn__course__1',
        groupBody: {
          group_by: 'fragmentKey',
          group_size: 1,
          limit: 20,
          with_payload: true,
          with_vector: false,
          params: { exact: true },
          filter: { must: [{ should: parts }] },
        },
      },
    }),
  )
  expect(framed.answer.nextOffset).toBeNull()
  expect(framed.answer.fragments.length).toBeGreaterThan(0)
  expect(framed.text.length).toBeLessThanOrEqual(40_000)
  expect(framed.text.includes('localMeaning')).toBe(fits)
})

/**
 * @param texts Whole saved passages, in original source order.
 * @param limit The independently requested maximum result count.
 * @param unindexed One independent word-search source when available.
 * @param store The planner mode under test; the exact reference uses the same adapter.
 * @param verify Whether to finish compatibility inspection and embedding before returning.
 * @returns One controlled exact query and its visible native search continuation.
 */
async function rankWindowFixture(
  texts: string[],
  limit: number,
  unindexed?: SearchSource,
  store = exactReference,
  verify = true,
) {
  const starting = build(1, 'done', 'read')
  const [first] = starting.parts
  const [fragment] = source.fragments
  assert(first && fragment)
  const fragments = texts.map((text, position) => ({
    ...fragment,
    position,
    text,
  }))
  const saved = { ...source, fragmentCount: texts.length, indexedCount: texts.length, fragments }
  const base = { ...starting.base, sources: [saved] }
  const last = texts.length - 1
  const part = { ...first, fragmentRange: { resultNumber: 3, first: 0, last } }
  const indexed = bindIndexedMaterialSearch(
    () => ({
      builds: [{ ...starting, base, parts: [part] }],
      lastBaseNumber: 1,
    }),
    store,
  )
  const signal = new AbortController().signal
  const scope = {
    session: {},
    turn: { identity: signal, live: () => true },
    pair: {
      workspace: 'local',
      courseId: 'course',
      model,
      current: () => true,
      matchesStore: () => true,
      matchesModel: () => true,
    },
  }
  const search = (active = scope) =>
    readMaterialSearch(
      () =>
        Promise.resolve({
          ...verified,
          value: { sources: unindexed ? [saved, unindexed] : [saved], gaps: [] },
        }),
      { view: 'search', courseId: 'course', query: 'example', limit },
      signal,
      () => {},
      (input, content, cutoff) => indexed.prepare(input, content, active, cutoff),
    )
  const capture = (path: string, request: object | undefined, bodyFile?: string) =>
    indexed.capture(
      scope.session,
      scope.turn,
      'local',
      {
        method: request === undefined ? 'GET' : 'POST',
        path,
        body: request,
        bodyFile,
        port: 8080,
        header: 'fixture',
        timeoutMs: 65_000,
      },
      () => true,
    )
  const dispatch = (path: string, request: object | undefined, body: object) => {
    const observation = capture(path, request)
    assert(observation)
    observation.accept({ kind: 'response', status: 200, body })
  }
  const points = prepareLocalPortion(base, part, saved)?.passages
  assert(points)
  const group = (position: number, score: number) => {
    const entry = points.find(({ point }) => point.payload.position === position)
    assert(entry)
    return { id: entry.point.payload.fragmentKey, hits: [{ ...entry.point, score }] }
  }
  for (let offset = 0; offset < points.length; offset += 32) {
    await search()
    const window = points.slice(offset, offset + 32).map(({ point }) => point)
    dispatch(
      '/collections/dsh_learn__course__1/points',
      { ids: window.map(({ id }) => id), with_payload: true, with_vector: false },
      { result: window },
    )
  }
  dispatch(
    '/collections/dsh_learn__course__1/points/count',
    {
      exact: true,
      filter: { must: [{ key: 'batchId', match: { value: 'operation-1/portion-0' } }] },
    },
    { result: { count: points.length } },
  )
  const vectorsPath = '/collections/dsh_learn__course__1'
  const geometry = {
    result: { config: { params: { vectors: { size: 2560, distance: 'Cosine' } } } },
  }
  const vector = Array.from({ length: 2560 }, () => 0.125)
  const embed = () => {
    dispatch(
      '/v1/embeddings',
      {
        model: 'release-1',
        input: [
          'Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:example',
        ],
        encoding_format: 'float',
      },
      { model: 'release-1', data: [{ index: 0, embedding: vector }] },
    )
  }
  if (verify) {
    dispatch(vectorsPath, undefined, geometry)
    embed()
  }
  const request = {
    query: vector,
    group_by: 'fragmentKey',
    group_size: 1,
    limit: 50,
    with_payload: true,
    with_vector: false,
    params: { exact: true, quantization: { ignore: true } },
    filter: {
      must: [
        { key: 'courseId', match: { value: 'course' } },
        { key: 'baseNumber', match: { value: 1 } },
        {
          should: [
            {
              must: [
                { key: 'versionKey', match: { value: 'notebook/1' } },
                { key: 'resultNumber', match: { value: 3 } },
                { key: 'batchId', match: { value: 'operation-1/portion-0' } },
                { key: 'position', range: { gte: 0, lte: last } },
              ],
            },
          ],
        },
        { has_id: points.map(({ point }) => point.id) },
      ],
    },
  }
  const path = '/collections/dsh_learn__course__1/points/query/groups'
  return { capture, dispatch, group, path, request, search, scope, vectorsPath }
}

test('requires a bodyless vector inspection and refuses missing geometry', async () => {
  const f = await rankWindowFixture(['one'], 1, undefined, vectorStore, false)
  expect(f.capture(f.vectorsPath, undefined, 'foreign.json')).toBeUndefined()
  expect((await f.search()).text).toContain('"verifyVectors":true')
  f.dispatch(f.vectorsPath, undefined, { result: {} })
  expect((await f.search()).answer).toMatchObject({ searchMode: 'words', fragments: [] })
})

test.each(['duplicate group', 'wrong group key'] as const)(
  'rechecks then rejects a %s in a full window',
  async (damage) => {
    const f = await rankWindowFixture(['one', 'two'], 2, undefined, vectorStore)
    const first = f.group(0, 0.9)
    const second = f.group(1, 0.8)
    const bad =
      damage === 'duplicate group'
        ? { ...second, id: first.id }
        : { ...first, id: 'foreign-fragment' }
    const request = { ...f.request, limit: 2 }
    const response = { result: { groups: [first, bad] } }
    f.dispatch(
      f.path,
      { ...request, params: { exact: false, hnsw_ef: 128, quantization: { ignore: true } } },
      response,
    )
    expect((await f.search()).text).toContain('"exact":true')
    f.dispatch(f.path, request, response)
    expect((await f.search()).answer).toMatchObject({ searchMode: 'words' })
  },
)

test('does not reuse captured coverage across native turns or a revoked pair', async () => {
  for (const change of ['turn', 'pair'] as const) {
    const f = await rankWindowFixture(['one'], 1, undefined, vectorStore, false)
    expect((await f.search()).text).toContain('"verifyVectors":true')
    const scope =
      change === 'turn'
        ? { ...f.scope, turn: { ...f.scope.turn, identity: new AbortController().signal } }
        : { ...f.scope, pair: { ...f.scope.pair, current: () => false } }
    const result = await f.search(scope)
    expect(result.text).not.toContain('"verifyVectors":true')
    expect(result.text).toContain('"coverageBody"')
  }
})

test('requires a provable exact retry for a nonexhaustive split rank window', async () => {
  // An adapter with an independent partition limit can supply only a bounded window even on retry.
  const adapter = {
    ...vectorStore,
    partitions: (basis: Parameters<typeof vectorStore.partitions>[0]) => [
      ...vectorStore.partitions({ ...basis, candidates: basis.candidates.slice(0, 60) }),
      ...vectorStore.partitions({ ...basis, candidates: basis.candidates.slice(60) }),
    ],
    rank: (
      partition: Parameters<typeof vectorStore.rank>[0],
      excluded: string[],
      vector?: number[],
    ) => vectorStore.rank(partition, excluded, vector, 'planned'),
  }
  const f = await rankWindowFixture(
    Array.from({ length: 61 }, (_, index) => `Passage ${String(index)}`),
    5,
    undefined,
    adapter,
  )
  const frame = (await f.search()).text.split('\n')[6]
  assert(frame)
  const { localMeaning } = JSON.parse(frame) as { localMeaning: { groupBody: object } }
  const request = { ...localMeaning.groupBody, query: f.request.query }
  f.dispatch(f.path, request, {
    result: { groups: Array.from({ length: 50 }, (_, index) => f.group(index, 1 - index / 100)) },
  })
  expect(f.capture(f.path, request)).toBeUndefined()
  expect((await f.search()).answer).toMatchObject({ searchMode: 'words' })
})

test('labels a full planner window as bounded even with a high fitting score', async () => {
  const texts = Array.from({ length: 60 }, (_, index) => `Passage ${String(index)}.`)
  const { dispatch, group, path, request, search } = await rankWindowFixture(
    texts,
    5,
    undefined,
    vectorStore,
  )
  const planned = {
    ...request,
    params: { exact: false, hnsw_ef: 128, quantization: { ignore: true } },
  }
  const groups = Array.from({ length: 50 }, (_, index) => group(index + 10, 1 - index * 0.01))
  dispatch(path, planned, { result: { groups } })
  const result = await search()
  expect(result.answer).toMatchObject({
    searchMode: 'meaning',
    fragments: [10, 11, 12, 13, 14].map((position) => ({ position })),
  })
  expect(result.text).toContain('bounded planner ranking, not an exact cutoff')
})

test('requires an exact repeat when the bounded label displaces the fifth whole hit', async () => {
  const texts = Array.from({ length: 60 }, (_, index) => {
    const fill = index < 50 ? '\u0007'.repeat(1272) : 'short'
    return `Passage ${String(index)} ${fill}`
  })
  const { dispatch, group, path, request, search } = await rankWindowFixture(
    texts,
    5,
    undefined,
    vectorStore,
  )
  const groups = Array.from({ length: 50 }, (_, index) => group(index, 1 - index * 0.01))
  dispatch(
    path,
    { ...request, params: { exact: false, hnsw_ef: 128, quantization: { ignore: true } } },
    { result: { groups } },
  )
  expect((await search()).text).toContain('"exact":true')
  const exact = [0, 1, 2, 3, 50, ...Array.from({ length: 45 }, (_, index) => index + 5)].map(
    (position, index) => group(position, 1 - index * 0.01),
  )
  dispatch(path, request, { result: { groups: exact } })
  expect((await search()).answer.fragments.map(({ position, text }) => [position, text])).toEqual(
    [0, 1, 2, 3, 50].map((position) => [position, texts[position]]),
  )
})

test.each(['short', 'tie'] as const)(
  'restarts a %s planner window in exact mode without excluding sampled groups',
  async (kind) => {
    const texts = Array.from({ length: 60 }, (_, index) => `Passage ${String(index)}.`)
    const { dispatch, group, path, request, search } = await rankWindowFixture(
      texts,
      5,
      undefined,
      vectorStore,
    )
    const groups = Array.from({ length: kind === 'short' ? 5 : 50 }, (_, index) =>
      group(index + 10, 0.5),
    )
    dispatch(
      path,
      { ...request, params: { exact: false, hnsw_ef: 128, quantization: { ignore: true } } },
      { result: { groups } },
    )
    const continuation = await search()
    expect(continuation.text).toContain('"exact":true')
    expect(continuation.text).not.toContain('"embedding"')
    expect(continuation.text).not.toContain('"must_not"')
    const exact = Array.from({ length: 50 }, (_, index) => group(index, 1 - index * 0.01))
    dispatch(path, request, { result: { groups: exact } })
    const { answer, text } = await search()
    expect(answer).toMatchObject({
      searchMode: 'meaning',
      fragments: [0, 1, 2, 3, 4].map((position) => ({ position })),
    })
    expect(text).not.toContain('bounded planner ranking')
  },
)

test.each([5, 50])('fills %i whole hits and breaks ties at the fitting cutoff', async (limit) => {
  const texts = Array.from({ length: 55 }, (_, position) =>
    position === 0 ? 'x'.repeat(40_000) : 'The same short passage.',
  )
  const { dispatch, group, path, request, search } = await rankWindowFixture(texts, limit)
  const firstWindow = [
    group(0, 1),
    group(1, 0.9),
    group(2, 0.8),
    group(3, 0.7),
    group(4, 0.6),
    ...Array.from({ length: 45 }, (_, index) => group(54 - index, 0.5)),
  ]
  dispatch(path, request, { result: { groups: firstWindow } })
  expect((await search()).text).toContain('localMeaning')
  const excluded = [...firstWindow.slice(0, 5), ...firstWindow.slice(5).reverse()].map(
    ({ id }) => id,
  )
  dispatch(
    path,
    {
      ...request,
      limit: 5,
      filter: { ...request.filter, must_not: [{ key: 'fragmentKey', match: { any: excluded } }] },
    },
    {
      result: {
        groups: [group(9, 0.5), group(8, 0.5), group(7, 0.5), group(6, 0.5), group(5, 0.5)],
      },
    },
  )
  const { answer, text } = await search()
  expect(answer.searchMode).toBe('meaning')
  expect(answer.fragments.map(({ position, text }) => [position, text])).toEqual(
    Array.from({ length: limit }, (_, index) => [index + 1, 'The same short passage.']),
  )
  expect(text).toContain('some whole hits did not fit')
})

test.each(['strict', 'tied'] as const)(
  'handles a %s frontier after the eight exact group windows',
  async (ranking) => {
    const whole = 'x'.repeat(1_000)
    const texts = Array.from({ length: 75 }, () => whole)
    const [fragment] = source.fragments
    assert(fragment)
    const unindexed: SearchSource = {
      ...source,
      version: { materialId: 'unindexed', materialVersion: 1 },
      fragmentCount: 1,
      fragments: [{ ...fragment, text: 'An example.' }],
    }
    const { dispatch, group, path, request, search } = await rankWindowFixture(texts, 50, unindexed)
    const excluded: string[] = []
    for (let window = 0; window < 8; window++) {
      // Seven short replies leave a full last reply, with four groups still unchecked.
      const groups = Array.from({ length: window === 7 ? 50 : 3 }, (_, index) => {
        const position = window * 3 + index
        return group(position, ranking === 'strict' ? 1 - position / 1_000 : 0.5)
      })
      const scoped =
        window === 0
          ? request
          : {
              ...request,
              filter: {
                ...request.filter,
                must_not: [{ key: 'fragmentKey', match: { any: [...excluded] } }],
              },
            }
      dispatch(path, scoped, { result: { groups } })
      excluded.push(...groups.map(({ id }) => id))
    }
    const { answer, text } = await search()
    if (ranking === 'tied') {
      expect(answer.searchMode).toBe('words')
      expect(text).not.toContain('lower-ranked meaning groups were not checked')
      return
    }
    expect(answer.searchMode).toBe('meaning')
    const semantic = answer.fragments.filter(({ foundBy }) => foundBy === 'meaning')
    expect(semantic.length).toBeGreaterThanOrEqual(28)
    expect(answer.fragments.length).toBeLessThan(50)
    for (const [position, fragment] of semantic.entries())
      expect(fragment).toMatchObject({ position, text: whole, foundBy: 'meaning' })
    expect(answer.fragments.at(-1)).toMatchObject({ text: 'An example.', foundBy: 'words' })
    expect(text.length).toBeLessThanOrEqual(40_000)
    expect(answer.nextOffset).toBeNull()
    expect(text).toContain('lower-ranked meaning groups were not checked')
  },
)
