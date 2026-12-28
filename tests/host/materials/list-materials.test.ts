import { expect, test } from 'vitest'

import type { PublishedCourseStore } from '../../../packages/learn/src/host/library/index.ts'
import { listMaterials } from '../../../packages/learn/src/host/materials/service/list-materials.ts'
import { bindMaterialListSnapshot } from '../../../packages/learn/src/host/materials/storage/material-list-snapshot.ts'
import type { MaterialGapView, MaterialView } from '../../../packages/learn/src/host/types.ts'

const courseId = '5912e4ad-b52a-4a46-801f-cb8efb599b7a'
const request = { view: 'list', courseId } as const

const at = '2026-12-27T00:00:00.000Z'
const earlier = '2026-12-26T00:00:00.000Z'
const version = {
  materialVersion: 1,
  state: 'current',
  origin: { address: '', readAt: at },
  copyState: 'full',
  noCopyReason: null,
  volume: null,
  completeness: 'partial',
} as const

const item = (materialId: string, fields: Partial<MaterialView> = {}): MaterialView => ({
  materialId,
  title: 'Source metadata',
  kind: 'file',
  addedBy: 'learner',
  purpose: 'basis',
  state: 'candidate',
  completeness: 'partial',
  gaps: [],
  checkOriginalPlaces: [],
  gapsDecided: true,
  currentVersion: 1,
  versions: [version],
  packageTransfer: 'undecided',
  packagedState: null,
  transcriptOf: null,
  addedAt: at,
  ...fields,
})

const locator = { kind: 'page', label: 'Page two', start: 2, end: 2 } as const
const gap = (materialId: string, decision: MaterialGapView['decision']): MaterialGapView => ({
  ref: { materialId, materialVersion: 1, resultNumber: 1, gapId: 'gap-1' },
  locator,
  reason: 'no-recognition',
  remedy: null,
  decision,
})

test('defaults to a course-scoped metadata page even when the course is empty', async () => {
  const result = await listMaterials((id) => {
    expect(id).toBe('5912e4ad-b52a-4a46-801f-cb8efb599b7a')
    return { kind: 'readable', courseId, items: [] }
  }, request)
  expect(result).toEqual({
    kind: 'page',
    page: {
      items: [],
      total: 0,
      offset: 0,
      limit: 20,
      hasMore: false,
      knowledgeBase: {
        state: 'none',
        model: null,
        sources: [],
        operationId: null,
        expectedSeconds: null,
        reason: null,
      },
    },
  })
})

test('combines equality filters before stable decision ordering and pagination', async () => {
  const items = [
    item('tie-b', { gaps: [gap('tie-b', null)], gapsDecided: false }),
    item('later-proposal', { versions: [{ ...version, state: 'proposed' }] }),
    item('first-ordinary', {
      addedAt: earlier,
      gaps: [gap('first-ordinary', 'replace')],
      gapsDecided: false,
    }),
    item('earliest-needed', {
      addedAt: earlier,
      gaps: [gap('earliest-needed', null)],
      gapsDecided: false,
    }),
    item('tie-a', { gaps: [gap('tie-a', null)], gapsDecided: false }),
    item('full', { completeness: 'full' }),
    item('agent', { addedBy: 'agent' }),
    item('approved', { state: 'approved' }),
    item('excluded', {
      state: 'excluded',
      gaps: [gap('excluded', null)],
      versions: [{ ...version, state: 'proposed' }],
      gapsDecided: false,
    }),
  ]
  const read = () => ({ kind: 'readable', courseId, items }) as const
  const filters = {
    ...request,
    state: 'candidate',
    completeness: 'partial',
    addedBy: 'learner',
  } as const
  const result = await listMaterials(read, { ...filters, limit: 3 })
  expect(result.kind).toBe('page')
  if (result.kind !== 'page') throw new Error('Expected a material page')
  expect(result.page.items.map(({ materialId }) => materialId)).toEqual([
    'earliest-needed',
    'later-proposal',
    'tie-a',
  ])
  expect(result.page).toMatchObject({ total: 5, hasMore: true, offset: 0, limit: 3 })

  const tail = await listMaterials(read, { ...filters, offset: 3, limit: 100 })
  expect(tail.kind).toBe('page')
  if (tail.kind !== 'page') throw new Error('Expected a material page')
  expect(tail.page.items.map(({ materialId }) => materialId)).toEqual(['tie-b', 'first-ordinary'])
  expect(tail.page).toMatchObject({ total: 5, hasMore: false, offset: 3, limit: 100 })

  expect(await listMaterials(read, { ...filters, offset: 17 })).toMatchObject({
    page: { total: 5, items: [], hasMore: false },
  })
  const unfiltered = await listMaterials(read, request)
  if (unfiltered.kind !== 'page') throw new Error('Expected a material page')
  expect(unfiltered.page.items.slice(0, 4).map(({ materialId }) => materialId)).toEqual([
    'earliest-needed',
    'later-proposal',
    'tie-a',
    'tie-b',
  ])
})

test.each([
  [{ courseId: 'not-an-id' }, 'request.courseId', 'format', null],
  [{ offset: -1 }, 'request.offset', 'too-small', 0],
  [{ offset: 1.5 }, 'request.offset', 'format', null],
  [{ limit: 0 }, 'request.limit', 'too-small', 1],
  [{ limit: 1.5 }, 'request.limit', 'format', null],
  [{ limit: 101 }, 'request.limit', 'too-large', 100],
] as const)(
  'rejects invalid page inputs before reading: %j',
  async (input, path, reason, limit) => {
    const unexpected = () => {
      throw new Error('Invalid requests must not consult storage')
    }
    expect(await listMaterials(unexpected, { ...request, ...input })).toEqual({
      kind: 'invalid-input',
      issues: [{ path, reason, limit }],
    })
  },
)

test('preserves refusals and rejects even an empty snapshot for a different course', async () => {
  expect(await listMaterials(() => ({ kind: 'unreadable', reason: 'missing' }), request)).toEqual({
    kind: 'course-not-found',
    courseId: '5912e4ad-b52a-4a46-801f-cb8efb599b7a',
  })
  expect(
    await listMaterials(() => ({ kind: 'storage-unavailable', reason: 'not-open' }), request),
  ).toEqual({ kind: 'storage-unavailable', reason: 'not-open' })
  expect(
    await listMaterials(() => ({ kind: 'unreadable', reason: 'record-newer' }), request),
  ).toEqual({ kind: 'storage-unavailable', reason: 'read-failed' })
  expect(
    await listMaterials(() => ({ kind: 'readable', courseId: 'foreign', items: [] }), request),
  ).toEqual({ kind: 'storage-unavailable', reason: 'read-failed' })
})

const materialId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const fileId = '99eae968-32ae-4d02-9d51-e69eb476b329'
const key = `${courseId}/${materialId}`
const checksum = `sha256:${'a'.repeat(64)}`
const storedAddress = 'https://example.invalid/private-source?access=synthetic'
const row = (data: object) => ({ v: 1, owner: courseId, data })

const course = {
  courseId,
  title: 'Draft',
  shortDescription: null,
  description: null,
  iconFileId: null,
  origin: { kind: 'created' },
  state: 'draft',
  currentPlanVersion: null,
  currentCompositions: [],
  preferences: null,
  mainSessionId: null,
  lastPackageVersion: 0,
  rules: null,
  changeNumber: 0,
  createdAt: at,
  creationKey: 'fixture-course',
  deletion: null,
}
const material = {
  courseId,
  materialId,
  title: 'Stored title',
  kind: 'file',
  addedBy: 'learner',
  purpose: 'basis',
  storedState: 'candidate',
  packageTransfer: 'allowed',
  packagedState: null,
  sourceLocation: '/private-fixture/source.txt',
  transcriptOf: null,
  firstReadVersion: 1,
  acceptedVersions: [],
  addedAt: earlier,
}
const storedVersion = (materialVersion: number, overrides: object = {}) => ({
  courseId,
  materialId,
  materialVersion,
  origin: { address: storedAddress, readAt: at },
  checksum,
  copyState: 'partial',
  copyFileIds: [fileId],
  noCopyReason: 'The copy is incomplete.',
  volume: null,
  storedState: 'received',
  erasedResultNumber: null,
  createdAt: at,
  ...overrides,
})
const latestGap = {
  gapId: 'narrowed',
  locator,
  reason: 'no-recognition',
  processingKind: 'documents',
  remedy: null,
}
const nextGap = {
  ...latestGap,
  gapId: 'new-page',
  locator: { ...locator, label: 'Page seven', start: 7, end: 7 },
}
const storedResult = (materialVersion: number, resultNumber: number) => ({
  courseId,
  materialId,
  materialVersion,
  resultNumber,
  operationId: null,
  contentFileId: fileId,
  text: { kind: 'inline', text: 'Private fixture excerpt' },
  imageFileIds: [],
  manifest: { processors: [], settings: '', coveredParts: [], transcriptFrom: null },
  gaps: [latestGap, nextGap],
  includedPartCount: 1,
  createdAt: at,
})

type TestRows = Partial<Record<Parameters<PublishedCourseStore['table']>[0], Map<string, unknown>>>
const storeFor = (rows: TestRows): PublishedCourseStore => ({
  table(name) {
    const table = rows[name]
    if (!table) throw new Error('Unexpected non-metadata table')
    return table
  },
})

const draftStore = (overrides: TestRows = {}) =>
  storeFor({
    courses: new Map([[courseId, row(course)]]),
    materials: new Map([[key, row(material)]]),
    material_versions: new Map(),
    processing_results: new Map(),
    ...overrides,
  })

test('projects latest ordered gaps and copy metadata without content or confirmation fields', async () => {
  const videoId = 'c0d0e35d-6390-4617-9620-48b328448a38'
  const store = draftStore({
    materials: new Map([
      [key, row({ ...material, transcriptOf: { materialId: videoId, materialVersion: 3 } })],
    ]),
    material_versions: new Map([
      [`${key}/1`, row(storedVersion(1))],
      [`${key}/2`, row(storedVersion(2))],
    ]),
    processing_results: new Map([
      [`${key}/1/1`, row({ ...storedResult(1, 1), gaps: [nextGap] })],
      [`${key}/2/1`, row({ ...storedResult(2, 1), gaps: [] })],
      [`${key}/1/2`, row(storedResult(1, 2))],
    ]),
  })
  const wide = {
    ref: { materialId, materialVersion: 1, resultNumber: 1, gapId: 'older' },
    locator: { ...locator, start: 1, end: 4 },
  }
  const read = bindMaterialListSnapshot(store, (opening, id) => {
    expect(opening).toBe(store)
    expect(id).toBe(courseId)
    return [
      { choice: 'replace', gaps: [wide], confirmationId: 'Archive only' },
      { choice: 'continue', gaps: [wide], confirmationId: 'Confirmation only' },
    ]
  })
  const result = await listMaterials(read, request)
  if (result.kind !== 'page') throw new Error('Expected projected material metadata')
  expect(result.page.items[0]).toMatchObject({
    title: 'Stored title',
    state: 'candidate',
    packageTransfer: 'allowed',
    currentVersion: 1,
    completeness: 'partial',
    gapsDecided: false,
    checkOriginalPlaces: [],
    transcriptOf: { materialId: 'c0d0e35d-6390-4617-9620-48b328448a38', materialVersion: 3 },
    versions: [
      { materialVersion: 2, state: 'proposed', completeness: 'full' },
      { materialVersion: 1, state: 'current', completeness: 'partial' },
    ],
  })
  expect(result.page.items[0]?.gaps).toEqual([
    {
      ...gap(materialId, 'continue'),
      ref: { materialId, materialVersion: 1, resultNumber: 2, gapId: 'narrowed' },
    },
    {
      ...gap(materialId, null),
      locator: nextGap.locator,
      ref: { materialId, materialVersion: 1, resultNumber: 2, gapId: 'new-page' },
    },
  ])
  expect(result.page.items[0]?.versions[1]).toEqual({
    materialVersion: 1,
    state: 'current',
    completeness: 'partial',
    origin: { address: '', readAt: at },
    copyState: 'partial',
    noCopyReason: 'The copy is incomplete.',
    volume: null,
  })
  const wire = JSON.stringify(result)
  for (const privateValue of [
    checksum,
    storedAddress,
    material.sourceLocation,
    'Private fixture excerpt',
    'Confirmation only',
    fileId,
  ]) {
    expect(wire).not.toContain(privateValue)
  }
})

test.each([
  ['continue', true],
  ['replace', false],
  ['postpone', false],
] as const)(
  'shows latest %s without assuming it clears the gap gate',
  async (choice, gapsDecided) => {
    const store = draftStore({
      material_versions: new Map([
        [`${key}/1`, row(storedVersion(1, { storedState: 'erased', erasedResultNumber: 1 }))],
        [`${key}/2`, row(storedVersion(2))],
      ]),
      processing_results: new Map([
        [`${key}/1/1`, row(storedResult(1, 1))],
        [`${key}/2/2`, row({ ...storedResult(2, 2), gaps: [nextGap] })],
      ]),
    })
    const gaps = [
      {
        ref: { materialId, materialVersion: 2, resultNumber: 1, gapId: 'old-gap' },
        locator: { ...locator, start: 5, end: 9 },
      },
    ]
    const read = bindMaterialListSnapshot(store, () => [
      { choice: 'continue', gaps },
      { choice, gaps },
    ])
    expect(await listMaterials(read, { ...request, completeness: 'none' })).toMatchObject({
      kind: 'page',
      page: {
        total: 1,
        items: [
          {
            currentVersion: null,
            completeness: 'none',
            gapsDecided,
            gaps: [
              { ref: { materialVersion: 2, resultNumber: 2, gapId: 'new-page' }, decision: choice },
            ],
            versions: [
              { state: 'proposed', completeness: 'partial' },
              { state: 'erased', completeness: 'none' },
            ],
          },
        ],
      },
    })
  },
)

test('refuses unreadable metadata and decision evidence instead of returning filtered absence', async () => {
  const damaged = draftStore({
    materials: new Map([[key, row({ ...material, courseId: fileId })]]),
  })
  let decisionReads = 0
  const result = await listMaterials(
    bindMaterialListSnapshot(damaged, () => {
      decisionReads++
      return []
    }),
    { ...request, state: 'excluded' },
  )
  expect(result).toEqual({ kind: 'storage-unavailable', reason: 'read-failed' })
  expect(decisionReads).toBe(0)
  const refused = bindMaterialListSnapshot(draftStore({ materials: new Map() }), () => {
    throw new Error('Private fixture error from decision store')
  })
  expect(await listMaterials(refused, request)).toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
})

test('the list binding distinguishes a closed store from a genuinely missing course', () => {
  const unexpected = () => {
    throw new Error('A missing authority cannot admit a decision lookup')
  }
  expect(bindMaterialListSnapshot(undefined, unexpected)(courseId)).toEqual({
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
  const store = draftStore({ courses: new Map() })
  expect(bindMaterialListSnapshot(store, unexpected)(courseId)).toEqual({
    kind: 'unreadable',
    reason: 'missing',
  })
})

test.each<[string, Map<string, unknown>]>([
  ['selected version is absent', new Map()],
  ['live selected version lacks a result', new Map([[`${key}/1`, row(storedVersion(1))]])],
])('refuses a dangling authority when the %s', async (_label, versions) => {
  const read = bindMaterialListSnapshot(draftStore({ material_versions: versions }), () => [])
  expect(await listMaterials(read, { ...request, state: 'excluded' })).toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
})

test('uses effective accepted versions and does not promote a future acceptance', async () => {
  const store = draftStore({
    materials: new Map([
      [
        key,
        row({
          ...material,
          acceptedVersions: [
            { materialVersion: 2, changeNumber: 0 },
            { materialVersion: 3, changeNumber: 1 },
          ],
        }),
      ],
    ]),
    material_versions: new Map(
      [1, 2, 3].map((n) => [`${key}/${String(n)}`, row(storedVersion(n))]),
    ),
    processing_results: new Map(
      [1, 2, 3].map((n) => [`${key}/${String(n)}/1`, row({ ...storedResult(n, 1), gaps: [] })]),
    ),
  })
  const read = bindMaterialListSnapshot(store, () => [])
  expect(await listMaterials(read, { ...request, completeness: 'full' })).toMatchObject({
    kind: 'page',
    page: {
      total: 1,
      items: [
        {
          currentVersion: 2,
          versions: [
            { materialVersion: 3, state: 'proposed' },
            { materialVersion: 2, state: 'current' },
            { materialVersion: 1, state: 'previous' },
          ],
          gapsDecided: true,
        },
      ],
    },
  })
})
