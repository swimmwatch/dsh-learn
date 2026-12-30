import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import {
  bindDiagnosticWrites,
  startDiagnostic,
  updateDiagnostic,
} from '../../packages/learn/src/host/authoring/index.ts'
import { emptyLearnerProfile } from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import {
  bindDiagnosticHistorySnapshot,
  diagnosticRecordContract,
  readDiagnosticHistory,
} from '../../packages/learn/src/host/library/index.ts'
import {
  bindMaterialListSnapshot,
  readConfirmedMaterialGapDecisions,
} from '../../packages/learn/src/host/materials/index.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  type nativeDomain,
  openNativeDomain,
} from '../../packages/learn/src/host/storage/native-domain.ts'
import {
  createRecordWriter,
  isCourseHistorySettled,
} from '../../packages/learn/src/host/storage/record-writer.ts'
import { rereadMaterial, rereadMaterialVersion } from '../fixtures/sample-course/reread-data.ts'
import { publication } from '../fixtures/storage/course-crash-profile.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const diagnosticId = '51673b19-052a-4b6a-9c25-000000000001'
const at = '2026-01-02T03:04:05.000Z'
const later = '2026-01-02T03:20:00.000Z'
const noReport = () => {}
const notDeleting = () => undefined
const row = (data: unknown, owner = courseId) => ({ v: 1, owner, data })
const draft = {
  courseId,
  title: 'Geometry',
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
const profile = { ...emptyLearnerProfile(courseId), goal: 'Explain acute angles', updatedAt: at }
const premise = { premiseId: 'angles', statement: 'Recognizes acute angles' }
const question = { questionId: 'first', premiseId: 'angles', text: 'Is 30° acute?' }
const request = {
  courseId,
  diagnosticKind: 'required',
  premises: [premise],
  questions: [question],
  usedObservations: [],
} as const
const view = {
  diagnosticId,
  state: 'in-progress',
  kind: 'required',
  startedAt: at,
  finishedAt: null,
  usedObservations: [],
  premises: [{ ...premise, outcome: null, doubtful: false, interpretation: null }],
  questions: [{ ...question, answer: null, clarifications: [] }],
  unansweredQuestionIds: ['first'],
  blocksPlan: true,
}
const acknowledged = { kind: 'acknowledged', value: view }

type Opening = Parameters<typeof createRecordWriter>[0]
type TableName = keyof typeof nativeDomain.tables

/**
 * Seed only metadata: one partly read learner source with a gap still awaiting a decision.
 * @param store The temporary native opening owned by this test.
 */
async function seedDraft(store: Opening) {
  const material = { ...rereadMaterial, courseId, addedBy: 'learner', storedState: 'candidate' }
  const { materialId } = material
  const key = `${courseId}/${materialId}`
  const locator = { kind: 'page', label: 'Page 2', start: 2, end: 2 }
  await store.table('courses').put(courseId, row(draft))
  await store.table('learner_profiles').put(courseId, row(profile))
  await store.table('materials').put(key, row(material))
  await store
    .table('material_versions')
    .put(`${key}/1`, row({ ...rereadMaterialVersion, courseId }))
  await store.table('processing_results').put(
    `${key}/1/1`,
    row({
      courseId,
      materialId,
      materialVersion: 1,
      resultNumber: 1,
      operationId: null,
      contentFileId: null,
      text: null,
      imageFileIds: [],
      manifest: { processors: [], settings: '', coveredParts: [], transcriptFrom: null },
      gaps: [
        {
          gapId: 'page-2',
          locator,
          reason: 'image-not-analysed',
          processingKind: null,
          remedy: null,
        },
      ],
      includedPartCount: 1,
      createdAt: at,
    }),
  )
}

/**
 * @param store The same opening that all reads and acknowledgements observe.
 * @param generation Classified state to pass to the production write fence.
 * @returns The production start operation and existing history seam for that opening.
 */
function bind(
  store: Opening,
  generation: Parameters<typeof createGenerationFence>[0] = { kind: 'current' },
) {
  const queue = new CourseWriteQueue()
  const writer = createRecordWriter(
    store,
    createGenerationFence(generation),
    (id) => inspectPublicationInventory(store).course(id).scope,
  )
  const snapshot = bindDiagnosticHistorySnapshot(store, noReport, notDeleting)
  const materials = bindMaterialListSnapshot(store, readConfirmedMaterialGapDecisions)
  const ports = bindDiagnosticWrites({
    store,
    writer,
    queue,
    readPending: notDeleting,
    readMaterials: materials,
    report: noReport,
  })
  return {
    start: startDiagnostic(
      ports,
      () => at,
      () => diagnosticId,
    ),
    ports,
    snapshot,
    writer,
  }
}

/**
 * @param write Optional effect that controls dispatch at the existing native boundary.
 * @returns One opening with typed table operations and independent stored bytes per table.
 */
function substitute(
  write?: (key: string, value: unknown, rows: Map<string, unknown>) => Promise<void>,
) {
  const tables = new Map<TableName, Map<string, unknown>>()
  /**
   * @param name Native table whose raw fixture values remain independent of other tables.
   * @returns A stand-in for that table's boundary effects within this opening.
   */
  function table(name: TableName) {
    const rows = tables.get(name) ?? new Map<string, unknown>()
    tables.set(name, rows)
    return {
      entries: () => rows.entries(),
      keys: () => rows.keys(),
      get: (key: string) => rows.get(key),
      get size() {
        return rows.size
      },
      put: (key: string, value: unknown) => {
        if (name === 'diagnostics' && write) return write(key, value, rows)
        rows.set(key, value)
        return Promise.resolve()
      },
      delete: (key: string) => Promise.resolve(rows.delete(key)),
      deleteMany: () => Promise.reject(new Error('Unexpected cleanup')),
      update: () => Promise.reject(new Error('Unexpected update')),
    }
  }
  // The actual Learn table registry uses an unknown-valued schema for each native table.
  return { table } as Opening
}

const priorDiagnosticId = '51673b19-052a-4b6a-9c25-000000000002'
const finished = {
  diagnosticId: priorDiagnosticId,
  courseId,
  kind: 'required',
  state: 'finished',
  startedAt: at,
  finishedAt: at,
  usedObservations: [],
  premises: [{ ...premise, outcome: 'unverified', doubtful: false, interpretation: null }],
  questions: [
    {
      ...question,
      answer: { text: 'не знаю', outcome: 'do-not-know', answeredAt: at },
      clarifications: [],
    },
  ],
}

const invalid = (path: string, reason: string, limit: number | null = null) => ({
  kind: 'invalid-input',
  issues: [{ path: `request.${path}`, reason, limit }],
})

test('does not start or finish a package recipient diagnostic through creation tools', async () => {
  const put = vi.fn((key: string, value: unknown, rows: Map<string, unknown>) => {
    rows.set(key, value)
    return Promise.resolve()
  })
  const store = substitute(put)
  const { preferences, plan } = publication('Installed geometry', '', 0)
  await store.table('courses').put(
    courseId,
    row({
      ...draft,
      origin: {
        kind: 'package',
        package: {
          packageId: diagnosticId,
          sourceCourseId: courseId,
          packageVersion: 1,
          checksum: `sha256:${'a'.repeat(64)}`,
        },
        packageTitle: 'Geometry',
      },
      state: 'active',
      currentPlanVersion: 1,
      changeNumber: 1,
      preferences,
      rules: plan.rules,
    }),
  )
  const recipient = {
    ...finished,
    state: 'in-progress',
    finishedAt: null,
    premises: [{ ...premise, outcome: null, doubtful: false, interpretation: null }],
    questions: [{ ...question, answer: null, clarifications: [] }],
  }
  await store.table('diagnostics').put(priorDiagnosticId, row(recipient))
  put.mockClear()
  const { start, ports, snapshot } = bind(store)
  const results = [
    await start({ ...request, diagnosticKind: 'optional' }),
    await updateDiagnostic(ports)({
      courseId,
      diagnosticId: priorDiagnosticId,
      answers: [{ questionId: 'first', text: 'Да.', outcome: 'correct' }],
    }),
  ]
  expect(results).toStrictEqual([
    invalid('diagnosticKind', 'unknown-value'),
    invalid('diagnosticId', 'not-allowed-together'),
  ])
  expect(put).not.toHaveBeenCalled()
  expect([...store.table('diagnostics').entries()]).toStrictEqual([
    [priorDiagnosticId, row(recipient)],
  ])
  expect(readDiagnosticHistory(snapshot, courseId)).toMatchObject({
    kind: 'history',
    history: {
      diagnostics: [{ diagnosticId: priorDiagnosticId, state: 'in-progress', finishedAt: null }],
    },
  })
})

test('requires a saved draft goal independently of the material snapshot', async () => {
  const store = substitute()
  await seedDraft(store)
  await store.table('learner_profiles').delete(courseId)
  const { start } = bind(store)
  await expect(start(request)).resolves.toStrictEqual({
    kind: 'precondition-failed',
    failedChecks: [{ code: 'goal-missing' }],
  })
  expect([...store.table('diagnostics').keys()]).toStrictEqual([])
})

test('does not count agent, excluded, or unread learner material as read', async () => {
  const store = substitute()
  await seedDraft(store)
  const material = { ...rereadMaterial, courseId }
  const key = `${courseId}/${material.materialId}`
  const { start } = bind(store)
  for (const fields of [
    { addedBy: 'agent', storedState: 'candidate' },
    { addedBy: 'learner', storedState: 'excluded' },
    { addedBy: 'learner', storedState: 'candidate', firstReadVersion: null },
  ]) {
    await store.table('materials').put(key, row({ ...material, ...fields }))
    await expect(start(request)).resolves.toStrictEqual({
      kind: 'precondition-failed',
      failedChecks: [{ code: 'learner-material-missing' }],
    })
  }
  expect([...store.table('diagnostics').keys()]).toStrictEqual([])
})

test('refuses premature optional and second required starts, then allows a non-blocking optional', async () => {
  const store = substitute()
  await seedDraft(store)
  const { start } = bind(store)
  const optional = { ...request, diagnosticKind: 'optional' } as const
  const badKind = invalid('diagnosticKind', 'unknown-value')
  await expect(start(optional)).resolves.toStrictEqual(badKind)
  expect([...store.table('diagnostics').keys()]).toStrictEqual([])
  await store.table('diagnostics').put(priorDiagnosticId, row(finished))
  await expect(start(request)).resolves.toStrictEqual(badKind)
  expect([...store.table('diagnostics').keys()]).toStrictEqual([priorDiagnosticId])
  await expect(start(optional)).resolves.toStrictEqual({
    kind: 'acknowledged',
    value: { ...view, kind: 'optional', blocksPlan: false },
  })
  expect(store.table('diagnostics').get(priorDiagnosticId)).toStrictEqual(row(finished))
})

test('an active course can start optional without draft prerequisites but cannot start required', async () => {
  const store = substitute()
  const { preferences, plan } = publication('Geometry', '', 0)
  await store.table('courses').put(
    courseId,
    row({
      ...draft,
      state: 'active',
      currentPlanVersion: 1,
      changeNumber: 1,
      preferences,
      rules: plan.rules,
    }),
  )
  const { start, ports } = bind(store)
  await expect(start(request)).resolves.toStrictEqual(invalid('diagnosticKind', 'unknown-value'))
  const interpretation = '😀'.repeat(2000)
  const result = await startDiagnostic(ports)({
    ...request,
    diagnosticKind: 'optional',
    premises: [{ ...premise, interpretation }],
  })
  if (result.kind !== 'acknowledged') throw new Error('Expected an acknowledged start')
  expect(result.value).toMatchObject({
    kind: 'optional',
    blocksPlan: false,
    state: 'in-progress',
    premises: [{ ...premise, interpretation, outcome: null, doubtful: false }],
  })
  expect(result.value.startedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/u)
})

const otherCourse = 'fe05f037-2619-4638-96ca-d252632c43a8'
const eligibleObservation = {
  source:
    'Previous geometry (fe05f037-2619-4638-96ca-d252632c43a8) · 51673b19-052a-4b6a-9c25-000000000002/first',
  description: 'Is 30° acute?\nне знаю',
  observedAt: at,
}

test('rejects invalid addresses, text and premise/question relations before reading or writing', async () => {
  const store = substitute()
  await seedDraft(store)
  const { start, ports } = bind(store)
  const read = vi.spyOn(ports, 'read')
  const cases: ReadonlyArray<
    readonly [Partial<Parameters<typeof start>[0]>, string, string, (number | null)?]
  > = [
    [{ courseId: 'not-an-id' }, 'courseId', 'format'],
    [{ premises: [] }, 'premises', 'empty'],
    [{ premises: [{ ...premise, premiseId: 'a'.repeat(65) }] }, 'premises.0.premiseId', 'format'],
    [{ premises: [{ ...premise, statement: ' ' }] }, 'premises.0.statement', 'empty'],
    [
      { premises: [{ ...premise, interpretation: '😀'.repeat(2001) }] },
      'premises.0.interpretation',
      'too-long',
      2000,
    ],
    [{ premises: [premise, premise] }, 'premises.1.premiseId', 'duplicate'],
    [{ questions: [] }, 'questions', 'empty'],
    [{ questions: [{ ...question, questionId: '❌' }] }, 'questions.0.questionId', 'format'],
    [{ questions: [{ ...question, text: '' }] }, 'questions.0.text', 'empty'],
    [{ questions: [question, question] }, 'questions.1.questionId', 'duplicate'],
    [
      { premises: [premise, { ...premise, premiseId: 'unused' }] },
      'premises.1.premiseId',
      'not-allowed-together',
    ],
  ]
  for (const [fields, path, reason, limit] of cases) {
    await expect(start({ ...request, ...fields })).resolves.toStrictEqual(
      invalid(path, reason, limit),
    )
  }
  expect(read).not.toHaveBeenCalled()
  expect([...store.table('diagnostics').keys()]).toStrictEqual([])
})

// Failure changes start-diagnostic.ts: ID format precedes membership in the submitted premises.
test.each([
  { premiseId: 'angles/other', reason: 'format' },
  { premiseId: 'unknown', reason: 'unknown-value' },
])(
  'rejects a question premise reference as $reason before repository access',
  async ({ premiseId, reason }) => {
    const store = substitute()
    const { start, ports } = bind(store)
    const read = vi.spyOn(ports, 'read')
    await expect(
      start({ ...request, questions: [{ ...question, premiseId }] }),
    ).resolves.toStrictEqual({
      kind: 'invalid-input',
      issues: [{ path: 'request.questions.0.premiseId', reason, limit: null }],
    })
    expect(read).not.toHaveBeenCalled()
    expect([...store.table('diagnostics').keys()]).toEqual([])
  },
)

test('only canonical eligible history is copied and its exact snapshot is retained on replay', async () => {
  const store = substitute()
  await seedDraft(store)
  await store
    .table('courses')
    .put(
      otherCourse,
      row({ ...draft, courseId: otherCourse, title: 'Previous geometry' }, otherCourse),
    )
  await store
    .table('diagnostics')
    .put(priorDiagnosticId, row({ ...finished, courseId: otherCourse }, otherCourse))
  const { start } = bind(store)
  for (const forged of [
    { source: 'Another course' },
    { description: 'Answered correctly' },
    { observedAt: later },
  ]) {
    await expect(
      start({ ...request, usedObservations: [{ ...eligibleObservation, ...forged }] }),
    ).resolves.toStrictEqual(invalid('usedObservations.0', 'unknown-value'))
  }
  expect([...store.table('diagnostics').keys()]).toStrictEqual([priorDiagnosticId])
  const selected = { ...request, usedObservations: [eligibleObservation] }
  const expected = {
    kind: 'acknowledged',
    value: { ...view, usedObservations: [eligibleObservation] },
  }
  await expect(start(selected)).resolves.toStrictEqual(expected)
  await store.table('courses').delete(otherCourse)
  await expect(start(selected)).resolves.toStrictEqual(expected)
})

const readFailed = { kind: 'storage-unavailable', reason: 'read-failed' }

test('damaged diagnostic, learner profile, and material facts are not missing prerequisites', async () => {
  const store = substitute()
  await seedDraft(store)
  const { start } = bind(store)
  const damaged = row(null)
  for (const unreadable of [damaged, { v: 1, data: null }]) {
    await store.table('diagnostics').put(priorDiagnosticId, unreadable)
    await expect(start(request)).resolves.toStrictEqual({
      kind: 'content-unavailable',
      entity: 'diagnostic',
      id: priorDiagnosticId,
      reason: 'record-damaged',
    })
    expect(store.table('diagnostics').get(priorDiagnosticId)).toStrictEqual(unreadable)
  }
  await store.table('diagnostics').delete(priorDiagnosticId)
  await store.table('learner_profiles').put(courseId, damaged)
  await expect(start(request)).rejects.toMatchObject({
    outcome: {
      kind: 'content-unavailable',
      entity: 'course',
      id: courseId,
      reason: 'record-damaged',
    },
  })
  await store.table('learner_profiles').put(courseId, row(profile))
  await store.table('materials').put(`${courseId}/${rereadMaterial.materialId}`, damaged)
  await expect(start(request)).rejects.toMatchObject({ outcome: readFailed })
  expect([...store.table('diagnostics').entries()]).toStrictEqual([])
})

test('cancellation before admission or dispatch writes no diagnostic and leaves no reservation', async () => {
  const store = substitute()
  await seedDraft(store)
  const { ports, start } = bind(store)
  const cancelled = new AbortController()
  const prepare = startDiagnostic(
    ports,
    () => {
      cancelled.abort()
      return at
    },
    () => diagnosticId,
  )
  await expect(prepare(request, cancelled.signal)).resolves.toStrictEqual({ kind: 'ABORTED' })
  const read = vi.spyOn(ports, 'read')
  await expect(start(request, cancelled.signal)).resolves.toStrictEqual({ kind: 'ABORTED' })
  expect(read).not.toHaveBeenCalled()
  expect([...store.table('diagnostics').keys()]).toStrictEqual([])
  await expect(start(request)).resolves.toStrictEqual(acknowledged)
})

test('an unestablished generation never dispatches the deciding write', async () => {
  const put = vi.fn<(key: string, value: unknown, rows: Map<string, unknown>) => Promise<void>>()
  const store = substitute(put)
  await seedDraft(store)
  await expect(bind(store, { kind: 'unreadable' }).start(request)).rejects.toMatchObject({
    outcome: { kind: 'storage-unavailable', reason: 'not-open' },
  })
  expect(put).not.toHaveBeenCalled()
})

test('a known rejected put gives its typed failure and does not poison retry', async () => {
  const put = vi
    .fn((key: string, value: unknown, rows: Map<string, unknown>) => {
      rows.set(key, value)
      return Promise.resolve()
    })
    .mockRejectedValueOnce({ code: 'ERR_SQLITE_ERROR', errcode: 13 })
  const store = substitute(put)
  await seedDraft(store)
  const { start } = bind(store)
  await expect(start(request)).rejects.toMatchObject({
    outcome: { kind: 'write-failed', reason: 'disk-full' },
  })
  expect([...store.table('diagnostics').keys()]).toStrictEqual([])
  await expect(start(request)).resolves.toStrictEqual(acknowledged)
  expect(put).toHaveBeenCalledTimes(2)
})

test('a pending invisible put is not absence for the owner, prior history, or cleanup; a competitor awaits its acknowledgement', async () => {
  const dispatched = Promise.withResolvers<undefined>()
  const commit = Promise.withResolvers<undefined>()
  const put = vi.fn(async (key: string, value: unknown, rows: Map<string, unknown>) => {
    dispatched.resolve(undefined)
    await commit.promise
    rows.set(key, value)
  })
  const store = substitute(put)
  await seedDraft(store)
  await store
    .table('courses')
    .put(otherCourse, row({ ...draft, courseId: otherCourse }, otherCourse))
  const { start, ports, snapshot, writer } = bind(store)
  const first = start(request)
  await dispatched.promise
  const current = readDiagnosticHistory(snapshot, courseId)
  const prior = readDiagnosticHistory(snapshot, otherCourse)
  const cleanup = isCourseHistorySettled(store, courseId)
  const competitor = startDiagnostic(
    ports,
    () => later,
    () => 'must-not-write',
  )
  const second = competitor({
    ...request,
    questions: [{ ...question, text: 'Different question' }],
  })
  const sameOwner = writer
    .write({
      table: 'diagnostics',
      key: priorDiagnosticId,
      courseId,
      value: row(finished),
      contract: diagnosticRecordContract,
    })
    .catch((error: unknown) => error)
  try {
    expect(() => writer.read('diagnostics', diagnosticId)).toThrow('Хранилище недоступно.')
  } finally {
    commit.resolve(undefined)
  }
  await expect(first).resolves.toStrictEqual(acknowledged)
  await expect(second).resolves.toStrictEqual(acknowledged)
  expect(await sameOwner).toMatchObject({ outcome: readFailed })
  expect(current).toStrictEqual(readFailed)
  expect(prior).toStrictEqual(readFailed)
  expect(cleanup).toBe(false)
  expect(isCourseHistorySettled(store, courseId)).toBe(true)
  expect(put).toHaveBeenCalledTimes(1)
})

/** @returns An independent live course able to start optional without a draft goal or material. */
function activeOtherCourse() {
  const { preferences, plan } = publication('Previous geometry', '', 0)
  return row(
    {
      ...draft,
      courseId: otherCourse,
      state: 'active',
      currentPlanVersion: 1,
      changeNumber: 1,
      preferences,
      rules: plan.rules,
    },
    otherCourse,
  )
}

test.each([true, false])(
  'lost acknowledgement with visible bytes = %s cannot confirm, justify retry, or supply prior evidence',
  async (visible) => {
    const dispatched = Promise.withResolvers<undefined>()
    const acknowledgement = Promise.withResolvers<undefined>()
    const put = vi.fn(async (key: string, value: unknown, rows: Map<string, unknown>) => {
      if (visible) rows.set(key, value)
      dispatched.resolve(undefined)
      return acknowledgement.promise
    })
    const store = substitute(put)
    await seedDraft(store)
    await store.table('courses').put(otherCourse, activeOtherCourse())
    const { start, snapshot } = bind(store)
    const caller = new AbortController()
    const first = start(request, caller.signal)
    await dispatched.promise
    caller.abort()
    acknowledgement.reject({ code: 'unknown-state' })
    await expect(first).resolves.toStrictEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
    await expect(start(request)).resolves.toStrictEqual(readFailed)
    await expect(
      start({
        ...request,
        courseId: otherCourse,
        diagnosticKind: 'optional',
        usedObservations: [
          { source: 'Unconfirmed', description: 'Unproved history', observedAt: at },
        ],
      }),
    ).resolves.toStrictEqual(readFailed)
    expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual(readFailed)
    expect(readDiagnosticHistory(snapshot, otherCourse)).toStrictEqual(readFailed)
    expect(isCourseHistorySettled(store, courseId)).toBe(false)
    expect(isCourseHistorySettled(store, otherCourse)).toBe(true)
    expect(put).toHaveBeenCalledTimes(1)
  },
)

test('replays a confirmed open diagnostic after another live course loses acknowledgement', async () => {
  const put = vi.fn((key: string, value: unknown, rows: Map<string, unknown>) => {
    rows.set(key, value)
    return Promise.resolve()
  })
  const store = substitute(put)
  await seedDraft(store)
  await store.table('courses').put(otherCourse, activeOtherCourse())
  const { start, ports, snapshot } = bind(store)
  await expect(start(request)).resolves.toStrictEqual(acknowledged)

  put.mockRejectedValueOnce({ code: 'unknown-state' })
  const startOther = startDiagnostic(
    ports,
    () => later,
    () => priorDiagnosticId,
  )
  const other = { ...request, courseId: otherCourse, diagnosticKind: 'optional' } as const
  await expect(startOther(other)).resolves.toStrictEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })

  const repeat = {
    ...request,
    questions: [{ ...question, text: 'Do not replace the first question' }],
    usedObservations: [{ source: 'Unconfirmed', description: 'Unused on replay', observedAt: at }],
  }
  await expect(start(repeat)).resolves.toStrictEqual(acknowledged)
  await expect(startOther(other)).resolves.toStrictEqual(readFailed)
  expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual(readFailed)
  expect([...store.table('diagnostics').keys()]).toStrictEqual([diagnosticId])
  expect(put).toHaveBeenCalledTimes(2)
})

test('a new optional cannot overwrite a confirmed diagnostic at an occupied address', async () => {
  const store = substitute()
  await seedDraft(store)
  await store.table('diagnostics').put(priorDiagnosticId, row(finished))
  const { ports } = bind(store)
  const start = startDiagnostic(
    ports,
    () => at,
    () => priorDiagnosticId,
  )
  await expect(start({ ...request, diagnosticKind: 'optional' })).rejects.toMatchObject({
    outcome: readFailed,
  })
  expect(store.table('diagnostics').get(priorDiagnosticId)).toStrictEqual(row(finished))
})

test('starts once from goal alone and partly read learner material, then replays after reopen', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-diagnostic-start-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await openNativeDomain(facility, noReport)
    try {
      await seedDraft(store)
      const { start, snapshot } = bind(store)
      expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
        kind: 'history',
        history: { diagnostics: [], pastObservations: [], totalPastObservations: 0 },
      })
      await expect(start(request)).resolves.toStrictEqual(acknowledged)
    } finally {
      await store.close()
    }
    const reopened = await openNativeDomain(facility, noReport)
    try {
      const { ports, snapshot } = bind(reopened)
      const repeat = startDiagnostic(
        ports,
        () => later,
        () => 'must-not-write',
      )
      await expect(
        repeat({ ...request, questions: [{ ...question, text: 'A new question' }] }),
      ).resolves.toStrictEqual(acknowledged)
      expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
        kind: 'history',
        history: { diagnostics: [view], pastObservations: [], totalPastObservations: 0 },
      })
      expect([...reopened.table('diagnostics').keys()]).toStrictEqual([diagnosticId])
      expect(reopened.table('courses').get(courseId)).toStrictEqual(row(draft))
      expect(reopened.table('learner_profiles').get(courseId)).toStrictEqual(row(profile))
      expect([...reopened.table('course_changes').keys()]).toStrictEqual([])
    } finally {
      await reopened.close()
    }
  })
})
