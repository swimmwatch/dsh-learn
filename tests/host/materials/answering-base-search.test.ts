import { expect, test } from 'vitest'

import type {
  BuildPart,
  KnowledgeBaseBuild,
} from '../../../packages/learn/src/host/materials/model/knowledge-base.ts'
import { prepareIndexedSearch } from '../../../packages/learn/src/host/materials/service/resolve-indexed-hits.ts'
import type { SearchSource } from '../../../packages/learn/src/host/materials/service/search-materials.ts'
import { readMaterialSearch } from '../../../packages/learn/src/host/materials/tools/material-search.ts'
import { bindIndexedMaterialSearch } from '../../../packages/learn/src/host/materials/tools/native-indexed-search.ts'

const at = '2026-01-01T10:00:00.000Z'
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
  expect(current.indexed).toMatchObject({ collection: 'dsh_learn__course__1', count: 1 })
  const newer = build(2, 'done', 'read')
  const switched = prepareIndexedSearch(
    { builds: [newer, first], lastBaseNumber: 2 },
    snapshot,
    'derived',
  )
  expect(switched.view(false)).toMatchObject({ state: 'ready', operationId: null, reason: null })
  expect(switched.indexed).toMatchObject({ collection: 'dsh_learn__course__2', count: 1 })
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
  expect(partial.indexed?.filter.must).toContainEqual({
    should: [
      {
        must: [
          { key: 'versionKey', match: { value: 'notebook/1' } },
          { key: 'resultNumber', match: { value: 3 } },
          { key: 'batchId', match: { value: 'operation-1/portion-0' } },
          { key: 'position', range: { gte: 0, lte: 0 } },
        ],
      },
    ],
  })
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

test.each(['course', 'model'] as const)(
  'does not prepare a query from a different qualified %s',
  (mismatch) => {
    const search = bindIndexedMaterialSearch(() => ({
      builds: [build(1, 'done', 'read')],
      lastBaseNumber: 1,
    }))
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
    )
    expect(observation).toMatchObject({ base: { state: 'ready' } })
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
