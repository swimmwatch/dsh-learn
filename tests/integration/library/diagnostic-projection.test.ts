import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { readPlanVersion } from '../../../packages/learn/src/host/authoring/index.ts'
import { bindCourseDeletionCleanup } from '../../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts'
import { bindCourseDeletionStatus } from '../../../packages/learn/src/host/authoring/storage/course-deletion-status.ts'
import { inspectPublicationInventory } from '../../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import {
  bindCourseSnapshots,
  bindDiagnosticHistorySnapshot,
  courseRecordContract,
  createLibraryService,
  projectCourseListItem,
  projectDiagnosticView,
  readDiagnosticHistory,
} from '../../../packages/learn/src/host/library/index.ts'
import { parseDiagnosticRecord } from '../../../packages/learn/src/host/library/storage/diagnostic-record.ts'
import { readModuleComposition } from '../../../packages/learn/src/host/reading/index.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../../packages/learn/src/host/storage/generation-fence.ts'
import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordWriter } from '../../../packages/learn/src/host/storage/record-writer.ts'
import { isUnknownWriteFailure } from '../../../packages/learn/src/host/storage/store-write-errors.ts'
import { publication } from '../../fixtures/storage/course-crash-profile.ts'
import { withNativeStore } from '../fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const diagnosticId = '51673b19-052a-4b6a-9c25-000000000001'
const otherId = '51673b19-052a-4b6a-9c25-000000000002'
const { plan, createdAt, preferences } = publication('Installed geometry', '', 0)
const course = {
  courseId,
  title: 'Installed geometry',
  shortDescription: null,
  description: null,
  iconFileId: null,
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
  currentCompositions: [],
  preferences,
  mainSessionId: null,
  lastPackageVersion: 0,
  rules: plan.rules,
  changeNumber: 1,
  createdAt,
  creationKey: 'fixture-installed',
  deletion: null,
}
const planData = { ...plan, courseId, planVersion: 1, createdAt, rules: plan.rules }
const row = (data: unknown, owner = courseId, v = 1) => ({ v, owner, data })
const authorities = { plan: readPlanVersion, composition: readModuleComposition }
const premise = {
  premiseId: 'angles',
  statement: 'Understands angles',
  outcome: 'unverified',
  doubtful: false,
  interpretation: null,
}
const question = {
  questionId: 'first',
  premiseId: 'angles',
  text: 'What is an acute angle?',
  answer: { text: 'не знаю', outcome: 'do-not-know', answeredAt: createdAt },
  clarifications: [],
}
const finished = {
  diagnosticId,
  courseId,
  kind: 'required',
  state: 'finished',
  startedAt: createdAt,
  finishedAt: createdAt,
  usedObservations: [],
  premises: [premise],
  questions: [question],
}
const finishedWithAnswer = (
  text: string,
  clarifications: { text: string; addedAt: string }[] = [],
) => ({
  ...finished,
  questions: [{ ...question, answer: { ...question.answer, text }, clarifications }],
})

/**
 * Vary raw diagnostic rows without changing the course or plan shape. Trace which tables
 * were queried and prohibit mutation so a projection cannot silently repair its inputs.
 * @param diagnostics - Raw diagnostic rows, including unreadable cases.
 * @param courseIds - Courses for which the fixture exposes plan authority.
 * @param putCourse - Optional controlled response to a deciding course put.
 * @returns The read seam, its trace and the mutable diagnostic input rows.
 */
function substitute(
  diagnostics: Iterable<[string, unknown]> = [],
  courseIds = [courseId],
  putCourse?: () => Promise<void>,
) {
  const rows = new Map(diagnostics)
  const courses = new Map(courseIds.map((id) => [id, row({ ...course, courseId: id }, id)]))
  const tables = new Map<string, Map<string, unknown>>([
    ['courses', courses],
    [
      'plan_versions',
      new Map(courseIds.map((id) => [`${id}/1`, row({ ...planData, courseId: id }, id)])),
    ],
    ['diagnostics', rows],
  ])
  const accesses: string[] = []
  const unexpectedMutation = () => {
    throw new Error('The diagnostic snapshot must not mutate storage')
  }
  const store = {
    table(name: keyof typeof nativeDomain.tables) {
      accesses.push(name)
      const entries = tables.get(name) ?? new Map<string, unknown>()
      return {
        get: (key: string) => entries.get(key),
        entries: () => entries.entries(),
        keys: () => entries.keys(),
        size: entries.size,
        put: name === 'courses' && putCourse ? putCourse : unexpectedMutation,
        delete: unexpectedMutation,
        deleteMany: unexpectedMutation,
        update: unexpectedMutation,
      }
    },
  }
  return { store, accesses, rows, courses }
}

// A failure changes library/storage/course-list.ts (snapshot) or library/model.ts (item).
test('keeps an installed course with no diagnostic in the library without continuation', async () => {
  const { store, accesses } = substitute()
  const { readCourseListSnapshot, readCourseSnapshot } = bindCourseSnapshots(
    store,
    () => {},
    authorities,
  )
  const snapshot = await readCourseListSnapshot()
  expect(snapshot).toMatchObject({ kind: 'snapshot', unreadable: [] })
  if (snapshot.kind !== 'snapshot') throw new Error('Expected the profile snapshot')
  const [facts] = snapshot.courses
  if (facts?.state !== 'active' || facts.progressPercent === null)
    throw new Error('Expected the installed course')
  expect(facts).toHaveProperty('awaitingDiagnostic', true)
  expect(projectCourseListItem(facts)).toMatchObject({
    courseId,
    section: 'in-progress',
    metrics: { score: 0, progressPercent: 0 },
    awaitingDiagnostic: true,
    canContinue: false,
  })
  const library = createLibraryService(readCourseListSnapshot, readCourseSnapshot)
  await expect(library.getCourse({ courseId })).resolves.toMatchObject({
    kind: 'view',
    view: {
      courseId,
      description: null,
      awaitingDiagnostic: true,
      canContinue: false,
      metrics: { maxScore: 1, preparedMaxScore: 0, passThreshold: 1, thresholdReachable: false },
      counts: { modules: 1, preparedModules: 0, preparedLessons: 0, preparedSteps: 0 },
      topics: [{ title: 'Installed geometry', readiness: 'not-prepared', caption: 'not-prepared' }],
    },
  })
  expect(accesses).not.toContain('step_contents')
  expect(accesses).not.toContain('course_files')
})

// A failure changes storage/native-domain.ts, library/storage/{diagnostic-record,course-list}.ts.
test('reads finished required diagnosis with a do-not-know answer through the native store', async ({
  onTestFinished,
}) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-learn-library-diagnostic-'))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  await withNativeStore(join(home, 'courses.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    try {
      await store.table('courses').put(courseId, row(course))
      await store.table('plan_versions').put(`${courseId}/1`, row(planData))
      await store.table('diagnostics').put(diagnosticId, row(finished))
      const accessed: string[] = []
      const snapshot = await bindCourseSnapshots(
        {
          table(name) {
            accessed.push(name)
            return store.table(name)
          },
        },
        () => {},
        authorities,
      ).readCourseListSnapshot()
      expect(snapshot).toMatchObject({ kind: 'snapshot', unreadable: [] })
      if (snapshot.kind !== 'snapshot') throw new Error('Expected the profile snapshot')
      const [facts] = snapshot.courses
      if (facts?.state !== 'active' || facts.progressPercent === null)
        throw new Error('Expected the installed course')
      expect(projectCourseListItem(facts)).toMatchObject({
        courseId,
        awaitingDiagnostic: false,
        canContinue: true,
        metrics: { score: 0, progressPercent: 0 },
      })
      expect(accessed).toStrictEqual(['courses', 'plan_versions', 'diagnostics'])
    } finally {
      await store.close()
    }
  })
})

// Failure changes library/{storage/diagnostic-history-snapshot,service/read-diagnostic-history}.ts.
test('reads diagnostic history from the native store in resume order', async ({
  onTestFinished,
}) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-learn-diagnostic-history-'))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  await withNativeStore(join(home, 'courses.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const startedAt = '2026-02-02T00:00:00.000Z'
    const open = {
      ...finished,
      diagnosticId: otherId,
      state: 'in-progress',
      startedAt,
      finishedAt: null,
      premises: [{ ...premise, outcome: null }],
      questions: [
        {
          ...question,
          answer: { ...question.answer, text: '  Я не знаю.  ', answeredAt: startedAt },
        },
        { ...question, questionId: 'third', text: '  Следующий?  ', answer: null },
        { ...question, questionId: 'second', text: 'И ещё?', answer: null },
      ],
    }
    try {
      await store.table('courses').put(courseId, row(course))
      await store.table('diagnostics').put(diagnosticId, row(finished))
      await store.table('diagnostics').put(otherId, row(open))
      const snapshot = bindDiagnosticHistorySnapshot(
        store,
        () => {},
        () => undefined,
      )
      const result = readDiagnosticHistory(snapshot, courseId)
      expect(result).toMatchObject({
        kind: 'history',
        history: {
          diagnostics: [
            {
              diagnosticId: '51673b19-052a-4b6a-9c25-000000000002',
              kind: 'required',
              state: 'in-progress',
              unansweredQuestionIds: ['third', 'second'],
              blocksPlan: true,
              questions: [
                { questionId: 'first', answer: { text: '  Я не знаю.  ' } },
                { questionId: 'third', text: '  Следующий?  ' },
                { questionId: 'second', text: 'И ещё?' },
              ],
            },
            {
              diagnosticId: '51673b19-052a-4b6a-9c25-000000000001',
              state: 'finished',
              unansweredQuestionIds: [],
              blocksPlan: false,
            },
          ],
          pastObservations: [],
          totalPastObservations: 0,
        },
      })
      if (result.kind !== 'history') throw new Error('Expected diagnostic history')
      expect(result.history.diagnostics[0]).not.toHaveProperty('courseId')
    } finally {
      await store.close()
    }
  })
})

// Failure changes library/service/read-diagnostic-history.ts: stable order in the addressed history.
test('orders tied starts by diagnostic ID and legacy records without a start last', () => {
  const legacyId = '51673b19-052a-4b6a-9c25-000000000003'
  const laterId = '51673b19-052a-4b6a-9c25-00000000000a'
  const startedAt = '2026-02-02T00:00:00.000Z'
  const later = { ...finished, startedAt, finishedAt: startedAt }
  const { store } = substitute([
    [laterId, row({ ...later, diagnosticId: laterId })],
    [
      legacyId,
      row({
        ...finished,
        diagnosticId: legacyId,
        state: 'not-started',
        startedAt: null,
        finishedAt: null,
        premises: [],
        questions: [],
      }),
    ],
    [diagnosticId, row(finished)],
    [otherId, row({ ...later, diagnosticId: otherId })],
  ])
  const snapshot = bindDiagnosticHistorySnapshot(
    store,
    () => {},
    () => undefined,
  )
  const result = readDiagnosticHistory(snapshot, courseId)
  if (result.kind !== 'history') throw new Error('Expected diagnostic history')
  expect(
    result.history.diagnostics.map(({ diagnosticId, startedAt }) => [diagnosticId, startedAt]),
  ).toStrictEqual([
    [otherId, '2026-02-02T00:00:00.000Z'],
    [laterId, '2026-02-02T00:00:00.000Z'],
    [diagnosticId, '2026-01-02T03:04:05.000Z'],
    [legacyId, null],
  ])
})

// Failure changes library/service/read-diagnostic-history.ts, also used for acknowledged writes.
test('projects a finished optional diagnostic without hiding its unanswered question', () => {
  const diagnostic = parseDiagnosticRecord(diagnosticId, {
    ...finished,
    kind: 'optional',
    questions: [{ ...question, answer: null }],
  })
  if (!diagnostic) throw new Error('Expected a valid finished optional diagnostic')
  expect(projectDiagnosticView(diagnostic)).toMatchObject({
    kind: 'optional',
    state: 'finished',
    unansweredQuestionIds: ['first'],
    blocksPlan: false,
  })
})

// Failure changes library/{storage/diagnostic-history-snapshot,service/read-diagnostic-history}.ts.
test('caps finished observations from other live courses without changing saved use', () => {
  const bulk = '51673b19-052a-4b6a-9c25-000000000003'
  const peer = '51673b19-052a-4b6a-9c25-000000000004'
  const deleted = '51673b19-052a-4b6a-9c25-000000000005'
  const foreign = '51673b19-052a-4b6a-9c25-000000000006'
  const peerDiagnostic = '51673b19-052a-4b6a-9c25-000000000000'
  const saved = {
    source:
      'Circles (51673b19-052a-4b6a-9c25-000000000004) · 51673b19-052a-4b6a-9c25-000000000000/first',
    description: 'What is an acute angle?\nне знаю',
    observedAt: '2026-01-02T03:04:05.000Z',
  }
  const tied = Array.from({ length: 100 }, (_, index) => ({
    ...question,
    questionId: `q${String(index + 1)}`,
    text: `Question ${String(index + 1)}`,
  }))
  const answeredAt = '2026-01-03T03:04:05.000Z'
  const latest = { ...question, answer: { ...question.answer, answeredAt } }
  const from = (id: string, owner: string, overrides: object = {}) =>
    row({ ...finished, diagnosticId: id, courseId: owner, ...overrides }, owner)
  const { store, courses, accesses } = substitute(
    [
      [
        diagnosticId,
        from(diagnosticId, bulk, { questions: [...tied, latest], finishedAt: answeredAt }),
      ],
      [
        peerDiagnostic,
        from(peerDiagnostic, peer, {
          kind: 'optional',
          questions: [
            {
              ...question,
              clarifications: [{ text: 'Not the original answer', addedAt: answeredAt }],
            },
            { ...question, questionId: 'unanswered', answer: null },
          ],
        }),
      ],
      [
        bulk,
        from(bulk, bulk, {
          state: 'in-progress',
          finishedAt: null,
          premises: [{ ...premise, outcome: null }],
          questions: [question, { ...question, questionId: 'second', answer: null }],
        }),
      ],
      [deleted, from(deleted, deleted)],
      [foreign, from(foreign, foreign)],
      [
        otherId,
        from(otherId, courseId, {
          kind: 'optional',
          state: 'in-progress',
          finishedAt: null,
          usedObservations: [saved],
        }),
      ],
    ],
    [courseId, bulk, peer, deleted],
  )
  courses.set(peer, row({ ...course, courseId: peer, title: 'Circles' }, peer))
  courses.set(
    deleted,
    row(
      {
        ...course,
        courseId: deleted,
        state: 'deleting',
        deletion: { confirmedAt: createdAt, sessionIds: [], lastFailure: null },
      },
      deleted,
    ),
  )
  const snapshot = bindDiagnosticHistorySnapshot(
    store,
    () => {},
    () => undefined,
  )
  const result = readDiagnosticHistory(snapshot, courseId)
  if (result.kind !== 'history') throw new Error('Expected diagnostic history')
  const { pastObservations } = result.history
  expect(result.history.totalPastObservations).toBe(102)
  expect(pastObservations).toHaveLength(100)
  expect(pastObservations.map(({ description }) => description)).toStrictEqual([
    'What is an acute angle?\nне знаю',
    'What is an acute angle?\nне знаю',
    ...Array.from({ length: 98 }, (_, index) => `Question ${String(index + 1)}\nне знаю`),
  ])
  expect(pastObservations[0]).toStrictEqual({
    source:
      'Installed geometry (51673b19-052a-4b6a-9c25-000000000003) · 51673b19-052a-4b6a-9c25-000000000001/first',
    description: 'What is an acute angle?\nне знаю',
    observedAt: '2026-01-03T03:04:05.000Z',
  })
  expect(pastObservations[1]).toStrictEqual(saved)
  expect(accesses).toStrictEqual(['courses', 'diagnostics'])

  courses.delete(peer)
  expect(readDiagnosticHistory(snapshot, courseId)).toMatchObject({
    kind: 'history',
    history: {
      totalPastObservations: 101,
      diagnostics: [{ kind: 'optional', blocksPlan: false, usedObservations: [saved] }],
    },
  })
})

// Failures change the classification and authority rules in library/storage/diagnostic-history-snapshot.ts.
test('distinguishes known absence, deletion and unreadable diagnostics', () => {
  const { store, courses, rows } = substitute([], [courseId, otherId])
  const draft = {
    ...course,
    state: 'draft',
    currentPlanVersion: null,
    preferences: null,
    rules: null,
  }
  courses.set(courseId, row(draft))
  const pending = new Set<string>()
  const snapshot = bindDiagnosticHistorySnapshot(
    store,
    () => {},
    (id) => (pending.has(id) ? { lastFailure: 'file-cleanup' } : undefined),
  )
  expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
    kind: 'history',
    history: { diagnostics: [], pastObservations: [], totalPastObservations: 0 },
  })
  rows.set(diagnosticId, row('opaque replacement', courseId, 2))
  expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
    kind: 'content-unavailable',
    entity: 'diagnostic',
    id: diagnosticId,
    reason: 'record-newer',
  })
  rows.set(diagnosticId, row(null, otherId))
  expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
    kind: 'content-unavailable',
    entity: 'diagnostic',
    id: diagnosticId,
    reason: 'record-damaged',
  })
  pending.add(otherId)
  expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
    kind: 'history',
    history: { diagnostics: [], pastObservations: [], totalPastObservations: 0 },
  })
  pending.add(courseId)
  expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
    kind: 'course-deleting',
    courseId,
    lastFailure: 'file-cleanup',
  })
  pending.clear()
  courses.set(
    courseId,
    row({
      ...draft,
      state: 'deleting',
      deletion: { confirmedAt: createdAt, sessionIds: [], lastFailure: null },
    }),
  )
  expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
    kind: 'course-deleting',
    courseId,
    lastFailure: null,
  })
  courses.set(courseId, row(null))
  expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
    kind: 'content-unavailable',
    entity: 'course',
    id: courseId,
    reason: 'record-damaged',
  })
  courses.delete(courseId)
  expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
    kind: 'course-not-found',
    courseId,
  })
  expect([...rows]).toStrictEqual([[diagnosticId, { v: 1, owner: otherId, data: null }]])
})

// Failure changes library/storage/diagnostic-history-snapshot.ts: only settled past authority can contribute.
test('excludes a pending ordinary put but does not hide an unknown ordinary deletion', async () => {
  const acknowledgement = Promise.withResolvers<undefined>()
  const fixture = substitute(
    [[diagnosticId, row({ ...finished, courseId: otherId }, otherId)]],
    [courseId, otherId],
    () => acknowledgement.promise,
  )
  // The native registry binds every table to an unknown-valued schema.
  const store = fixture.store as Parameters<typeof createRecordWriter>[0]
  const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
  const cleanup = bindCourseDeletionCleanup(
    store,
    new CourseWriteQueue(),
    () => [],
    () => true,
  )
  const status = bindCourseDeletionStatus(cleanup)
  const snapshot = bindDiagnosticHistorySnapshot(store, () => {}, status.readPending)
  expect(readDiagnosticHistory(snapshot, courseId)).toMatchObject({
    kind: 'history',
    history: { totalPastObservations: 1 },
  })

  const write = writer
    .write({
      table: 'courses',
      key: otherId,
      courseId: otherId,
      value: row(
        {
          ...course,
          courseId: otherId,
          state: 'deleting',
          deletion: { confirmedAt: createdAt, sessionIds: [], lastFailure: null },
        },
        otherId,
        courseRecordContract.version,
      ),
      contract: courseRecordContract,
    })
    .catch((error: unknown) => {
      if (!isUnknownWriteFailure(error)) throw error
      status.noteUnknownDecision(otherId)
    })
  try {
    expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
      kind: 'history',
      history: { diagnostics: [], pastObservations: [], totalPastObservations: 0 },
    })
  } finally {
    acknowledgement.reject(
      Object.assign(new Error('Fixture lost acknowledgement'), { code: 'unknown-state' }),
    )
    await write
  }
  expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
})

// Failure changes library/storage/diagnostic-history-snapshot.ts: unassignable is not absent.
test.each([
  ['not-a-diagnostic-id', row(finished), '[invalid-key]', 'record-damaged'],
  [diagnosticId, row(null, `${courseId}/${otherId}`, 2), diagnosticId, 'record-newer'],
])(
  'preserves unreadable history that cannot be assigned to a course (%s)',
  (key, raw, id, reason) => {
    const { store, rows } = substitute([[key, raw]])
    const snapshot = bindDiagnosticHistorySnapshot(
      store,
      () => {},
      () => undefined,
    )
    expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
      kind: 'content-unavailable',
      entity: 'diagnostic',
      id,
      reason,
    })
    expect([...rows]).toStrictEqual([[key, raw]])
  },
)

// Failure changes library/storage/diagnostic-history-snapshot.ts, not storage's error classifier.
test('classifies a failed snapshot instead of reporting empty observations', () => {
  const notOpen = bindDiagnosticHistorySnapshot(
    undefined,
    () => {},
    () => undefined,
  )
  expect(readDiagnosticHistory(notOpen, courseId)).toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
  const failed = {
    table() {
      throw new Error('test-only backend detail')
    },
  }
  const snapshot = bindDiagnosticHistorySnapshot(
    failed,
    () => {},
    () => undefined,
  )
  expect(readDiagnosticHistory(snapshot, courseId)).toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
})

// Failure changes library/storage/diagnostic-history-snapshot.ts: don't mask application faults.
test('does not translate an unexpected deletion-status fault into a storage outcome', () => {
  const { store } = substitute()
  const fault = new Error('Fixture deletion status invariant failed')
  const snapshot = bindDiagnosticHistorySnapshot(
    store,
    () => {},
    () => {
      throw fault
    },
  )
  expect(() => readDiagnosticHistory(snapshot, courseId)).toThrow(fault)
})

// A failure changes library/storage/diagnostic-record.ts (local record identity and shape).
test('preserves bounded local premise and question IDs without coercion', () => {
  const premiseId = 'a'.repeat(64)
  const data = {
    ...finished,
    premises: [{ ...premise, premiseId }],
    questions: [{ ...question, premiseId, questionId: 'q'.repeat(64) }],
  }
  expect(parseDiagnosticRecord(diagnosticId, data)).toStrictEqual(data)
  expect(
    parseDiagnosticRecord(diagnosticId, {
      ...data,
      questions: [{ ...question, premiseId, questionId: 'q'.repeat(65) }],
    }),
  ).toBeUndefined()
})

// Failure changes library/storage/diagnostic-record.ts: valid answers keep their exact text.
test.each([
  ['one character', '?'],
  ['2,000 code points', ` ${'🌱'.repeat(1998)} `],
])('preserves a required answer of %s without coercion', (_label, text) => {
  const data = finishedWithAnswer(text)
  expect(parseDiagnosticRecord(diagnosticId, data)).toStrictEqual(data)
})

// These cases change library/storage/{diagnostic-record,course-list}.ts, not the native medium.
test.each([
  ['finished required without startedAt', { ...finished, startedAt: null }],
  ['finished without finishedAt', { ...finished, finishedAt: null }],
  ['unfinished with finishedAt', { ...finished, state: 'in-progress' }],
  ['finished with an empty required answer', finishedWithAnswer('')],
  ['finished with a blank required answer', finishedWithAnswer(' \t\n')],
  ['finished with an oversized required answer', finishedWithAnswer('🌱'.repeat(2001))],
  [
    'finished with nonblank text outside the initial reply date',
    finishedWithAnswer(' '.repeat(2000), [
      { text: ' ', addedAt: createdAt },
      { text: 'Да.', addedAt: '2027-01-02T03:20:00.001Z' },
    ]),
  ],
  [
    'finished with an empty continuation in a whitespace-led answer',
    finishedWithAnswer(' '.repeat(2000), [
      { text: '', addedAt: createdAt },
      { text: 'Да.', addedAt: createdAt },
    ]),
  ],
  [
    'finished with an oversized continuation in a whitespace-led answer',
    finishedWithAnswer(' '.repeat(2000), [{ text: '😊'.repeat(2001), addedAt: createdAt }]),
  ],
  [
    'finished with an unnecessary whitespace-only primary fragment',
    finishedWithAnswer(' ', [{ text: 'Да.', addedAt: createdAt }]),
  ],
  [
    'in-progress required without an unanswered question',
    { ...finished, state: 'in-progress', finishedAt: null },
  ],
  [
    'in-progress required without any question',
    { ...finished, state: 'in-progress', finishedAt: null, questions: [] },
  ],
  [
    'required with an unanswered question',
    { ...finished, questions: [{ ...question, answer: null }] },
  ],
  ['finished required without any question', { ...finished, questions: [], premises: [] }],
  [
    'finished without a premise outcome',
    { ...finished, premises: [{ ...premise, outcome: null }] },
  ],
  ['duplicate questions', { ...finished, questions: [question, question] }],
  ['duplicate premises', { ...finished, premises: [premise, premise] }],
  [
    'question with an unknown premise',
    { ...finished, questions: [{ ...question, premiseId: 'other' }] },
  ],
  [
    'do-not-know reported as observed',
    { ...finished, premises: [{ ...premise, outcome: 'observed' }] },
  ],
  [
    'resolved but not marked observed',
    {
      ...finished,
      questions: [{ ...question, answer: { ...question.answer, outcome: 'with-error' } }],
    },
  ],
  [
    'doubtful but marked observed',
    {
      ...finished,
      premises: [{ ...premise, doubtful: true, outcome: 'observed' }],
      questions: [{ ...question, answer: { ...question.answer, outcome: 'correct' } }],
    },
  ],
  ['unexpected score', { ...finished, score: 100 }],
  [
    'wrong answer timestamp type',
    { ...finished, questions: [{ ...question, answer: { ...question.answer, answeredAt: 0 } }] },
  ],
  ['incorrect diagnostic key', { ...finished, diagnosticId: otherId }],
])('keeps a diagnostic that is %s distinct from absence', async (_label, data) => {
  const raw = row(data)
  const { store, rows } = substitute([[diagnosticId, raw]])
  const problems: unknown[] = []
  const snapshot = await bindCourseSnapshots(
    store,
    (detail) => problems.push(detail),
    authorities,
  ).readCourseListSnapshot()
  expect(snapshot).toStrictEqual({
    kind: 'snapshot',
    courses: [],
    unreadable: [{ courseId, title: 'Installed geometry', problem: 'damaged' }],
  })
  expect(problems).toStrictEqual([{ table: 'diagnostics', key: diagnosticId, problem: 'damaged' }])
  expect(rows.get(diagnosticId)).toStrictEqual(raw)
})

// A failure changes library/storage/{diagnostic-record,course-list}.ts.
test.each([
  [
    'finished optional',
    row({ ...finished, kind: 'optional', questions: [{ ...question, answer: null }] }),
  ],
  [
    'unfinished required',
    row({
      ...finished,
      state: 'in-progress',
      finishedAt: null,
      premises: [{ ...premise, outcome: null }],
      questions: [question, { ...question, questionId: 'second', answer: null }],
    }),
  ],
  [
    'not started',
    row({ ...finished, state: 'not-started', startedAt: null, finishedAt: null, questions: [] }),
  ],
  ['foreign course', row({ ...finished, courseId: otherId }, otherId)],
  ['diagnostic without an owner', { v: 1, data: finished }],
])('does not use a %s diagnostic to open the installed course', async (_label, raw) => {
  const { store } = substitute([[diagnosticId, raw]])
  const snapshot = await bindCourseSnapshots(store, () => {}, authorities).readCourseListSnapshot()
  expect(snapshot).toMatchObject({
    kind: 'snapshot',
    courses: [{ courseId, awaitingDiagnostic: true }],
    unreadable: [],
  })
})

// A failure changes library/storage/course-list.ts (dependency projection).
test('preserves a newer diagnostic and exposes an upgrade problem when completion is unknown', async () => {
  const newer = row('opaque replacement', courseId, 2)
  const damaged = row(null)
  const { store, rows } = substitute([
    [diagnosticId, newer],
    [otherId, damaged],
  ])
  const { readCourseListSnapshot: read, readCourseSnapshot } = bindCourseSnapshots(
    store,
    () => {},
    authorities,
  )
  expect(await read()).toStrictEqual({
    kind: 'snapshot',
    courses: [],
    unreadable: [{ courseId, title: 'Installed geometry', problem: 'newer-version' }],
  })
  expect([...rows]).toStrictEqual([
    [diagnosticId, newer],
    [otherId, damaged],
  ])
  expect(await readCourseSnapshot(courseId)).toStrictEqual({
    kind: 'unreadable',
    problem: 'newer-version',
  })

  rows.set(otherId, row({ ...finished, diagnosticId: otherId }))
  expect(await read()).toMatchObject({
    kind: 'snapshot',
    courses: [{ courseId, awaitingDiagnostic: false }],
    unreadable: [],
  })
  expect(rows.get(diagnosticId)).toStrictEqual(newer)
  expect(await readCourseSnapshot(courseId)).toMatchObject({
    kind: 'active',
    course: { awaitingDiagnostic: false },
  })
  rows.delete(diagnosticId)
  rows.set(diagnosticId, newer)
  expect(await read()).toMatchObject({
    kind: 'snapshot',
    courses: [{ courseId, awaitingDiagnostic: false }],
    unreadable: [],
  })
})

// A failure changes library/storage/course-list.ts (one scan and course-bound dependency).
test('reads diagnostics once and keeps an unrelated installed course usable', async () => {
  const { store, accesses } = substitute([[diagnosticId, row(null)]], [courseId, otherId])
  const { readCourseListSnapshot, readCourseSnapshot } = bindCourseSnapshots(
    store,
    () => {},
    authorities,
  )
  const snapshot = await readCourseListSnapshot()
  expect(snapshot).toMatchObject({
    kind: 'snapshot',
    courses: [{ courseId: otherId, awaitingDiagnostic: true }],
    unreadable: [{ courseId, problem: 'damaged' }],
  })
  expect(accesses.filter((name) => name === 'diagnostics')).toStrictEqual(['diagnostics'])
  expect(await readCourseSnapshot(otherId)).toMatchObject({
    kind: 'active',
    course: { awaitingDiagnostic: true },
  })
})

// A failure changes authoring/storage/publication-inventory.ts (fence input) or
// library/storage/diagnostic-record.ts (ownership), not the existing generation fence.
test.each([
  ['unproved owner', { v: 1, data: finished }, 'unknown-ownership'],
  ['conflicting owner', row({ ...finished, diagnosticId: courseId }, otherId), 'unknown-ownership'],
  ['newer diagnostic with a known owner', row(null, courseId, 2), 'unreadable-course-record'],
])('uses %s to fence the existing write and cleanup scope', (_label, raw, block) => {
  // This storage key happens to equal the course ID; it still names only a diagnostic.
  const { store } = substitute([[courseId, raw]])
  // The native registry binds every table to an unknown-valued schema.
  const inventory = inspectPublicationInventory(
    store as Parameters<typeof inspectPublicationInventory>[0],
  )
  const { scope } = inventory.course(courseId)
  const fence = createGenerationFence({ kind: 'current' })
  expect(
    scope.find(({ table }) => table === 'diagnostics')?.unreadableProfileRecords,
  ).toStrictEqual(block === 'unknown-ownership' ? [courseId] : [])
  expect(fence.canMutate(true, courseId, scope)).toBe(false)
  expect(fence.cleanupBlock(scope)).toBe(block)
})
