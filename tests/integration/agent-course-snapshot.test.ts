import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { readPlanVersion } from '../../packages/learn/src/host/authoring/index.ts'
import {
  bindCourseAgentRecords,
  emptyLearnerProfile,
} from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { bindDraftLearnerFacts } from '../../packages/learn/src/host/authoring/storage/draft-learner-facts.ts'
import { bindLearnerContext } from '../../packages/learn/src/host/authoring/storage/learner-context-record.ts'
import {
  bindAgentCourseListSnapshot,
  bindCourseSnapshots,
  type DiagnosticRecord,
  diagnosticRecordContract,
} from '../../packages/learn/src/host/library/index.ts'
import * as Materials from '../../packages/learn/src/host/materials/index.ts'
import {
  bindAgentCourseSnapshot,
  readAgentCourse,
  readModuleComposition,
} from '../../packages/learn/src/host/reading/index.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { publication } from '../fixtures/storage/course-crash-profile.ts'
import { call, mounted, rendered, valueOf } from './fixtures/material-chat.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const id = (number: number) => `51673b19-052a-4b6a-9c25-${String(number).padStart(12, '0')}`
const courseId = id(1)
const moduleId = id(2)
const unpreparedId = id(3)
const lessonId = id(4)
const stepId = id(5)
const fixture = publication('Fixture only', 'Private text sentinel', 0)
const { createdAt, preferences } = fixture
const rules = { ...fixture.plan.rules, passThreshold: 7 }
const course = {
  courseId,
  title: 'Geometry',
  shortDescription: null,
  description: null,
  iconFileId: null,
  origin: { kind: 'created' },
  state: 'active',
  currentPlanVersion: 2,
  currentCompositions: [{ moduleId, compositionNumber: 1 }],
  preferences,
  mainSessionId: null,
  lastPackageVersion: 0,
  rules,
  changeNumber: 17,
  createdAt,
  creationKey: 'Private creation sentinel',
  deletion: null,
}
const draft = {
  ...course,
  state: 'draft',
  currentPlanVersion: null,
  currentCompositions: [],
  preferences: null,
  rules: null,
}
const plan = {
  ...fixture.plan,
  courseId,
  planVersion: 2,
  createdAt,
  rules,
  modules: [
    { ...fixture.plan.modules[0], moduleId, title: 'Angles', weightPercent: 40, maxPoints: 6 },
    {
      ...fixture.plan.modules[0],
      moduleId: unpreparedId,
      title: 'Areas',
      weightPercent: 60,
      maxPoints: 12,
    },
  ],
}
const composition = {
  courseId,
  moduleId,
  compositionNumber: 1,
  planVersion: 1,
  createdAt,
  lessons: [
    {
      lessonId,
      title: 'Triangles',
      steps: [
        { stepId, stepVersion: 1, presentationRevision: 0, checkVersion: null, learnerActions: [] },
      ],
    },
  ],
  reason: 'proposed-change',
  operationId: null,
}
const row = (data: unknown, v = 1, owner = courseId) => ({ v, owner, data })

// An unexpected failure during build readback is not proof of empty or unreadable inventory.
test('masks an unexpected build readback failure without returning course data', async () => {
  const bindMaterials = Materials.bindMaterialOperations
  const observation = vi.fn<Parameters<typeof bindMaterials>[0]['localSearchObservation']>()
  using binding = vi
    .spyOn(Materials, 'bindMaterialOperations')
    .mockImplementation((ports) => bindMaterials({ ...ports, localSearchObservation: observation }))
  await mounted(async (ctx, agent, _sibling, home, store) => {
    await store.table('courses').put(courseId, row(draft))
    ctx.provide('workingDirectory', { get: () => home, host: () => undefined })
    const read = () => call(ctx, agent, 'learn_course_read', { view: 'course', courseId })
    expect(valueOf(await read()).answer).toMatchObject({ state: 'draft', operations: [] })
    valueOf(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'chat-text', text: 'Readable sample.' },
        title: 'Source',
        addedBy: 'agent',
        purpose: 'basis',
      }),
    )
    const privateText = 'Private observation lookup diagnostic'
    observation.mockImplementationOnce(() => {
      throw new Error(privateText)
    })
    const failed = await read()
    expect(failed).toMatchObject({
      isError: true,
      error: { info: { code: 'TOOL_OUTCOME_UNKNOWN' } },
    })
    expect(failed).not.toHaveProperty('value')
    expect(rendered(failed)).not.toContain(privateText)
    expect(binding).toHaveBeenCalledOnce()
    expect(observation).toHaveBeenCalledOnce()
  })
})

// The mounted reads must agree with the confirmed admission, not infer a build from a preview.
test('projects an admitted draft build and removes the plan wait on an addressed stop', async () => {
  await mounted(async (ctx, agent, sibling, home, store) => {
    await store.table('courses').put(courseId, row(draft))
    const workspace = vi.fn(() => home)
    ctx.provide('workingDirectory', { get: workspace, host: () => undefined })
    ctx.provide('workspaceRegistry', { archivedSessionIds: [] })
    const observed: { evidence?: object } = {}
    let opening: unknown
    ctx.provide('dshLearnLocalSearchObservation', {
      read(scope: { opening: unknown }) {
        opening = scope.opening
        return observed.evidence
      },
    })
    const readCourse = async (caller = agent) =>
      valueOf(await call(ctx, caller, 'learn_course_read', { view: 'course', courseId })).answer
    const list = async () =>
      valueOf(await call(ctx, agent, 'learn_material_read', { view: 'list', courseId, offset: 20 }))
        .answer
    expect(await readCourse()).toMatchObject({ state: 'draft', operations: [] })
    const renamed = await call(ctx, agent, 'learn_course_write', {
      kind: 'update',
      courseId,
      title: 'Renamed draft',
    })
    expect(valueOf(renamed).answer).toMatchObject({
      texts: { title: 'Renamed draft' },
      operations: [],
    })
    const { answer: added } = valueOf(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'chat-text', text: 'Readable sample.' },
        title: 'Source',
        addedBy: 'agent',
        purpose: 'basis',
      }),
    )
    assert(added && typeof added === 'object' && 'materialId' in added)
    const preview = () => call(ctx, agent, 'learn_preview', { view: 'knowledge-base', courseId })
    expect(valueOf(await preview()).answer).toMatchObject({
      failedChecks: [{ code: 'processor-not-ready' }],
    })
    const withoutWait = ['goal', 'explanation-language', 'materials', 'diagnostic']
    expect(await readCourse()).toMatchObject({ missingForPlan: withoutWait, operations: [] })
    observed.evidence = {
      session: agent.session,
      workspace: home,
      opening,
      observedAt: performance.now(),
      basis: {
        courseId,
        generation: 1,
        model: {
          processorId: 'qwen-embedding',
          location: 'local',
          modelName: 'Qwen3-Embedding-4B-Q4_K_M/1',
        },
        sources: [
          {
            version: { materialId: added.materialId, materialVersion: 1 },
            resultNumber: 1,
            fragmentCount: 1,
          },
        ],
      },
      modelVerified: true,
      storeVerified: true,
    }
    expect(await readCourse()).toMatchObject({
      missingForPlan: ['goal', 'explanation-language', 'materials', 'knowledge-base', 'diagnostic'],
      operations: [],
    })
    // Both samples initially match; a workspace switch before release withholds the wait.
    workspace
      .mockReturnValueOnce(home)
      .mockReturnValueOnce(home)
      .mockReturnValueOnce(join(home, 'elsewhere'))
    expect(await readCourse()).toMatchObject({ missingForPlan: withoutWait, operations: [] })
    expect(await readCourse(sibling)).toMatchObject({ missingForPlan: withoutWait, operations: [] })
    const qualified = await preview()
    const ready = valueOf(qualified).answer
    expect(ready).toMatchObject({ failedChecks: [], expectedSeconds: null })
    expect(rendered(qualified)).toContain(
      'admit the first build in the current course-creation flow',
    )
    assert(ready && typeof ready === 'object' && 'previewId' in ready)
    const { answer: started } = valueOf(
      await call(ctx, agent, 'learn_work_start', {
        kind: 'knowledge-base',
        courseId,
        previewId: ready.previewId,
      }),
    )
    assert(started && typeof started === 'object' && 'operation' in started)
    const { operation } = started
    assert(operation && typeof operation === 'object' && 'operationId' in operation)
    const { operationId } = operation
    expect(await readCourse(sibling)).toMatchObject({
      missingForPlan: ['goal', 'explanation-language', 'materials', 'knowledge-base', 'diagnostic'],
      operations: [
        {
          operationId,
          state: 'running',
          executor: 'other-conversation',
          partCounts: { ready: 0, unfinished: 1, total: 1 },
        },
      ],
    })
    expect(await list()).toMatchObject({
      items: [],
      total: 1,
      knowledgeBase: {
        state: 'building',
        operationId,
        expectedSeconds: null,
        sources: [
          {
            version: { materialId: added.materialId, materialVersion: 1 },
            title: 'Source',
            indexedCount: 0,
            fragmentCount: 1,
          },
        ],
      },
    })
    valueOf(await call(ctx, sibling, 'learn_stop', { kind: 'operation', courseId, operationId }))
    expect(await readCourse()).toMatchObject({
      missingForPlan: withoutWait,
      operations: [
        { operationId, state: 'stopped', stopReason: 'learner', allowedActions: ['resume'] },
      ],
    })
    expect(await list()).toMatchObject({ knowledgeBase: { state: 'none', operationId } })
    valueOf(
      await call(ctx, agent, 'learn_material_write', {
        kind: 'add',
        courseId,
        source: { kind: 'chat-text', text: 'Readable late input.' },
        title: 'Late source',
        addedBy: 'agent',
        purpose: 'basis',
      }),
    )
    expect(await readCourse()).toMatchObject({
      missingForPlan: withoutWait,
      operations: [{ operationId, state: 'stopped' }],
    })
    const words = await call(ctx, agent, 'learn_material_read', {
      view: 'search',
      courseId,
      query: 'late',
    })
    expect(valueOf(words).answer).toMatchObject({
      searchMode: 'words',
      fragments: [{ text: 'Readable late input.', foundBy: 'words' }],
    })
    expect([...store.table('operations').entries()]).toHaveLength(1)
    assert(typeof operationId === 'string')
    await store.table('operations').put(operationId, row({ courseId, operationId }))
    expect(await readCourse()).toMatchObject({
      missingForPlan: withoutWait,
      operations: [],
      unreadable: [{ table: 'operations', key: '[knowledge-base-inventory]', problem: 'damaged' }],
    })
  })
})

const profile = { ...emptyLearnerProfile(courseId), updatedAt: createdAt }
const completeProfile = { ...profile, goal: 'Private learner goal', scope: 'Private learner scope' }
const sharedLanguage = row(
  {
    facts: [{ key: 'explanation-language', language: 'ja', updatedAt: createdAt }],
    updatedAt: createdAt,
  },
  1,
  '',
)

const unexpectedDraftFacts = () => {
  throw new Error('Draft facts were read before admission or for an active course')
}
const emptyDraftFacts = () =>
  ({ kind: 'facts', hasGoalAndScope: false, hasExplanationLanguage: false }) as const
const activeOnly = {
  readLinks: () => [],
  readDraftFacts: unexpectedDraftFacts,
  readDraftMaterials: unexpectedDraftFacts,
}
const withEmptyDraft = { readLinks: () => [], readDraftFacts: emptyDraftFacts }
const current = createGenerationFence({ kind: 'current' })
const ignoreDiagnostic = () => {}
const diagnosticId = id(7)
const openDiagnostic: DiagnosticRecord = {
  courseId,
  diagnosticId,
  kind: 'required',
  state: 'in-progress',
  startedAt: createdAt,
  finishedAt: null,
  usedObservations: [],
  premises: [
    {
      premiseId: 'angles',
      statement: 'Private premise',
      outcome: null,
      doubtful: false,
      interpretation: null,
    },
  ],
  questions: [
    {
      questionId: 'acute',
      premiseId: 'angles',
      text: 'Private question',
      answer: null,
      clarifications: [],
    },
  ],
}
const finishedDiagnostic: DiagnosticRecord = {
  ...openDiagnostic,
  state: 'finished',
  finishedAt: createdAt,
  premises: openDiagnostic.premises.map((premise) => ({ ...premise, outcome: 'unverified' })),
  questions: openDiagnostic.questions.map((question) => ({
    ...question,
    answer: { text: 'Private learner answer', outcome: 'do-not-know', answeredAt: createdAt },
  })),
}

function sharedContextOpening(records: Map<string, unknown>) {
  const rows = {
    get: (key: string) => records.get(key),
    entries: () => records.entries(),
    put: vi.fn((key: string, value: unknown) => {
      records.set(key, value)
      return Promise.resolve()
    }),
  }
  return { store: { table: () => rows }, rows }
}

type SnapshotInputs = Parameters<typeof bindAgentCourseSnapshot>
const planKey = `${courseId}/2`
const compositionKey = `${courseId}/${moduleId}/1`
const storeFixture = (
  tables: Partial<
    Record<
      | 'courses'
      | 'plan_versions'
      | 'compositions'
      | 'last_places'
      | 'course_changes'
      | 'diagnostics'
      | 'studied_marks'
      | 'set_aside_records',
      Map<string, unknown>
    >
  > = {},
): NonNullable<SnapshotInputs[0]> => ({
  table(name) {
    return tables[name] ?? new Map<string, unknown>()
  },
})

test('only expands a requested current module, including an unprepared one', async () => {
  const snapshot = bindAgentCourseSnapshot(
    storeFixture({
      courses: new Map([[courseId, row(course)]]),
      plan_versions: new Map([[planKey, row(plan)]]),
      compositions: new Map([[compositionKey, row(composition)]]),
    }),
    activeOnly,
  )
  const read = (moduleId?: string) =>
    readAgentCourse(
      moduleId === undefined ? { courseId } : { courseId, moduleId },
      { sessionId: 'fixture-chat', chatModelProvider: null },
      {
        readSnapshot: snapshot,
        readConversations: () => Promise.reject(new Error('Unexpected metadata read')),
      },
    )
  await expect(read()).resolves.toMatchObject({ kind: 'course', view: { module: null } })
  const addressed = await read(unpreparedId)
  if (addressed.kind !== 'course') throw new Error(`Expected a course, got ${addressed.kind}`)
  expect(addressed.view.module).toStrictEqual({
    moduleId: unpreparedId,
    number: '2',
    title: 'Areas',
    weightPercent: 60,
    maxPoints: 12,
    readiness: 'not-prepared',
    caption: 'not-prepared',
    progressPercent: 0,
    score: 0,
    completed: false,
    lessons: [],
  })
  await expect(read(id(20))).resolves.toEqual({
    kind: 'entity-not-found',
    entity: 'module',
    id: id(20),
  })
})

test('reports course authority before any newer dependent record', () => {
  const read = (raw?: unknown, pending?: { lastFailure: string | null }) =>
    bindAgentCourseSnapshot(
      storeFixture({
        courses: new Map(raw === undefined ? [] : [[courseId, raw]]),
        plan_versions: new Map([[planKey, row({}, 99)]]),
      }),
      { ...activeOnly, readPendingDeletion: () => pending },
    )({ courseId }, 'fixture-chat')
  expect(read()).toEqual({ kind: 'course-not-found', courseId })
  expect(read(undefined, { lastFailure: 'cleanup-delayed' })).toEqual({
    kind: 'course-deleting',
    courseId,
    lastFailure: 'cleanup-delayed',
  })
  expect(
    read(
      row({
        ...course,
        state: 'deleting',
        deletion: { confirmedAt: createdAt, sessionIds: [], lastFailure: null },
      }),
    ),
  ).toEqual({ kind: 'course-deleting', courseId, lastFailure: null })
  expect(read(row(course, 1, id(50)))).toEqual({
    kind: 'content-unavailable',
    entity: 'course',
    id: courseId,
    reason: 'record-damaged',
  })
  expect(read(row(course, 1, id(50)), { lastFailure: null })).toEqual({
    kind: 'course-deleting',
    courseId,
    lastFailure: null,
  })
  expect(read(row({}, 99))).toEqual({
    kind: 'content-unavailable',
    entity: 'course',
    id: courseId,
    reason: 'record-newer',
  })
})

test('does not render a partial program from damaged or newer current pointers', () => {
  const nextCompositionKey = `${courseId}/${unpreparedId}/1`
  const withTwoPointers = {
    ...course,
    currentCompositions: [
      ...course.currentCompositions,
      { moduleId: unpreparedId, compositionNumber: 1 },
    ],
  }
  const read = (rawPlan: unknown, compositions: Map<string, unknown>) =>
    bindAgentCourseSnapshot(
      storeFixture({
        courses: new Map([[courseId, row(withTwoPointers)]]),
        plan_versions: new Map([[planKey, rawPlan]]),
        compositions,
      }),
      activeOnly,
    )({ courseId }, 'fixture-chat')
  const failure = { kind: 'content-unavailable', entity: 'course', id: courseId }
  expect(read(undefined, new Map())).toEqual({ ...failure, reason: 'record-damaged' })
  expect(read(row({}, 99), new Map())).toEqual({ ...failure, reason: 'record-newer' })
  expect(
    read(row(plan), new Map([[compositionKey, row({ ...composition, planVersion: 3 })]])),
  ).toEqual({ ...failure, reason: 'record-damaged' })
  expect(
    read(
      row({
        ...plan,
        modules: plan.modules.map((item) =>
          item.moduleId === unpreparedId ? { ...item, moduleId: id(20) } : item,
        ),
      }),
      new Map([[compositionKey, row(composition)]]),
    ),
  ).toEqual({ ...failure, reason: 'record-damaged' })
  expect(
    read(
      row(plan),
      new Map([
        [compositionKey, row(composition)],
        [nextCompositionKey, row({ ...composition, moduleId: unpreparedId })],
      ]),
    ),
  ).toEqual({ ...failure, reason: 'record-damaged' })
  expect(
    read(
      row(plan),
      new Map([
        [compositionKey, row(composition)],
        [
          nextCompositionKey,
          row({
            ...composition,
            moduleId: unpreparedId,
            lessons: composition.lessons.map((lesson) => ({ ...lesson, lessonId: id(20) })),
          }),
        ],
      ]),
    ),
  ).toEqual({ ...failure, reason: 'record-damaged' })
})

test.each([
  ['damaged plan', undefined, undefined, { table: 'plan_versions', key: planKey }],
  ['missing composition', row(plan), undefined, { table: 'compositions', key: compositionKey }],
  [
    'pointer outside the plan',
    row({
      ...plan,
      modules: plan.modules.map((module) =>
        module.moduleId === unpreparedId ? { ...module, moduleId: id(20) } : module,
      ),
    }),
    row(composition),
    { table: 'courses', key: courseId },
  ],
] as const)(
  'keeps the panel’s first failure and the Agent’s newer diagnosis with a %s',
  async (_label, rawPlan, rawFirstComposition, panelFailure) => {
    const newerKey = `${courseId}/${unpreparedId}/1`
    const compositions = new Map<string, unknown>()
    if (rawFirstComposition !== undefined) compositions.set(compositionKey, rawFirstComposition)
    compositions.set(newerKey, row({}, 99))
    const store = storeFixture({
      courses: new Map([
        [
          courseId,
          row({
            ...course,
            currentCompositions: [
              ...course.currentCompositions,
              { moduleId: unpreparedId, compositionNumber: 1 },
            ],
          }),
        ],
      ]),
      plan_versions: new Map([[planKey, rawPlan]]),
      compositions,
    })
    const panelReports: unknown[] = []
    const agentReports: unknown[] = []
    const panel = bindCourseSnapshots(store, (detail) => panelReports.push(detail), {
      plan: readPlanVersion,
      composition: readModuleComposition,
    })
    const list = bindAgentCourseListSnapshot(store, (detail) => agentReports.push(detail), {
      plan: readPlanVersion,
      composition: readModuleComposition,
      agentRecords: bindCourseAgentRecords,
      pendingDeletionCourseIds: () => new Set<string>(),
    })
    const detail = bindAgentCourseSnapshot(store, activeOnly)
    await expect(panel.readCourseSnapshot(courseId)).resolves.toStrictEqual({
      kind: 'unreadable',
      problem: 'damaged',
    })
    expect(panelReports).toStrictEqual([{ ...panelFailure, problem: 'damaged' }])
    await expect(list()).resolves.toMatchObject({
      courses: [],
      unreadable: [{ courseId, problem: 'newer-version' }],
    })
    expect(agentReports).toStrictEqual([
      { table: 'compositions', key: newerKey, problem: 'newer-version' },
    ])
    expect(detail({ courseId }, 'fixture-chat')).toStrictEqual({
      kind: 'content-unavailable',
      entity: 'course',
      id: courseId,
      reason: 'record-newer',
    })
  },
)

test.each([
  [row(composition), 'damaged', 'record-damaged'],
  [row({}, 99), 'newer-version', 'record-newer'],
] as const)(
  'checks the active course threshold without changing panel or agent precedence (%s)',
  async (storedComposition, agentProblem, agentReason) => {
    const store = storeFixture({
      courses: new Map([[courseId, row({ ...course, rules: { ...rules, passThreshold: 19 } })]]),
      plan_versions: new Map([[planKey, row(plan)]]),
      compositions: new Map([[compositionKey, storedComposition]]),
    })
    const readers = { plan: readPlanVersion, composition: readModuleComposition }
    const panel = bindCourseSnapshots(store, () => {}, readers)
    const list = bindAgentCourseListSnapshot(store, () => {}, {
      ...readers,
      agentRecords: bindCourseAgentRecords,
      pendingDeletionCourseIds: () => new Set(),
    })
    const detail = bindAgentCourseSnapshot(store, activeOnly)
    await expect(panel.readCourseSnapshot(courseId)).resolves.toEqual({
      kind: 'unreadable',
      problem: 'damaged',
    })
    await expect(list()).resolves.toMatchObject({
      courses: [],
      unreadable: [{ courseId, problem: agentProblem }],
    })
    expect(detail({ courseId }, 'fixture-chat')).toEqual({
      kind: 'content-unavailable',
      entity: 'course',
      id: courseId,
      reason: agentReason,
    })
  },
)

test('declines unsupported exercise metadata only when that module is expanded', () => {
  const withCheck = {
    ...composition,
    lessons: composition.lessons.map((lesson) => ({
      ...lesson,
      steps: lesson.steps.map((step) => ({ ...step, checkVersion: 1 })),
    })),
  }
  const read = bindAgentCourseSnapshot(
    storeFixture({
      courses: new Map([[courseId, row(course)]]),
      plan_versions: new Map([[planKey, row(plan)]]),
      compositions: new Map([[compositionKey, row(withCheck)]]),
    }),
    activeOnly,
  )
  expect(read({ courseId }, 'fixture-chat')).toMatchObject({
    kind: 'snapshot',
    selectedLessons: [],
  })
  expect(read({ courseId, moduleId }, 'fixture-chat')).toEqual({
    kind: 'content-unavailable',
    entity: 'course',
    id: courseId,
    reason: 'unreadable',
  })
})

test('reads drafts without a plan and does not treat an unavailable store as empty', () => {
  const request = { courseId }
  const read = bindAgentCourseSnapshot(
    storeFixture({ courses: new Map([[courseId, row(draft)]]) }),
    withEmptyDraft,
  )
  expect(read(request, 'fixture-chat')).toMatchObject({
    kind: 'snapshot',
    metrics: null,
    modules: [],
  })
  expect(read({ ...request, moduleId }, 'fixture-chat')).toEqual({
    kind: 'entity-not-found',
    entity: 'module',
    id: moduleId,
  })
  const draftFacts = vi.fn(emptyDraftFacts)
  const pendingIds = [courseId]
  const unconfirmed = bindAgentCourseSnapshot(
    storeFixture({ courses: new Map([[courseId, row(draft)]]) }),
    {
      ...withEmptyDraft,
      captureUnconfirmedCourseIds: () => pendingIds,
      readDraftFacts: draftFacts,
    },
  )
  expect(unconfirmed(request, 'fixture-chat')).toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  expect(draftFacts).not.toHaveBeenCalled()
  // A settled diagnostic snapshot cannot settle an independent possible main reservation.
  pendingIds[0] = id(6)
  expect(unconfirmed(request, 'fixture-chat')).toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  expect(draftFacts).toHaveBeenCalledWith(courseId)
  expect(bindAgentCourseSnapshot(undefined, activeOnly)(request, 'fixture-chat')).toEqual({
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
  const broken = bindAgentCourseSnapshot(
    {
      table() {
        throw new Error('Private failure')
      },
    },
    activeOnly,
  )
  expect(broken(request, 'fixture-chat')).toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
})

test('uses captured learner, material and diagnostic facts when they change during conversation lookup', async () => {
  let hasExplanationLanguage = false
  const diagnostics = new Map<string, unknown>()
  const readSnapshot = bindAgentCourseSnapshot(
    storeFixture({ courses: new Map([[courseId, row(draft)]]), diagnostics }),
    {
      readLinks: () => [
        [
          'linked-chat',
          {
            kind: 'readable',
            owner: courseId,
            data: { courseId, sessionId: 'fixture-chat', linkedAt: createdAt },
          },
        ],
      ],
      readDraftFacts: () => ({ kind: 'facts', hasGoalAndScope: true, hasExplanationLanguage }),
      readDraftMaterials(id: string) {
        expect(id).toBe(courseId)
        return hasExplanationLanguage
          ? { kind: 'unreadable', reason: 'record-newer' }
          : { kind: 'readable', items: [] }
      },
    },
  )
  const read = () =>
    readAgentCourse(
      { courseId },
      { sessionId: 'fixture-chat', chatModelProvider: 'Fixture provider' },
      {
        readSnapshot,
        async readConversations() {
          await Promise.resolve()
          diagnostics.set(
            diagnosticId,
            row(hasExplanationLanguage ? finishedDiagnostic : openDiagnostic),
          )
          hasExplanationLanguage = true
          return new Map([['fixture-chat', { title: 'Geometry chat', available: true }]])
        },
      },
    )
  await expect(read()).resolves.toMatchObject({
    kind: 'course',
    view: {
      missingForPlan: ['explanation-language', 'materials', 'diagnostic'],
      unreadable: [],
      conversations: [{ title: 'Geometry chat' }],
    },
  })
  await expect(read()).resolves.toMatchObject({
    kind: 'course',
    view: {
      missingForPlan: ['diagnostic'],
      unreadable: [{ table: 'materials', key: courseId, problem: 'newer-version' }],
    },
  })
  await expect(read()).resolves.toMatchObject({
    kind: 'course',
    view: {
      missingForPlan: [],
      unreadable: [{ table: 'materials', key: courseId, problem: 'newer-version' }],
    },
  })
})

test.each([
  ['absent', undefined],
  ['open', openDiagnostic],
  ['finished', finishedDiagnostic],
] as const)(
  'an unverified required result stays complete when optional evidence is %s',
  async (_label, optional) => {
    const optionalId = id(8)
    const diagnostics = new Map([[diagnosticId, row(finishedDiagnostic)]])
    if (optional)
      diagnostics.set(optionalId, row({ ...optional, diagnosticId: optionalId, kind: 'optional' }))
    const readSnapshot = bindAgentCourseSnapshot(
      storeFixture({ courses: new Map([[courseId, row(draft)]]), diagnostics }),
      withEmptyDraft,
    )
    await expect(
      readAgentCourse(
        { courseId },
        { sessionId: 'fixture-chat', chatModelProvider: null },
        { readSnapshot, readConversations: () => Promise.reject(new Error('Unexpected metadata')) },
      ),
    ).resolves.toMatchObject({
      kind: 'course',
      view: { missingForPlan: ['goal', 'explanation-language'], unreadable: [] },
    })
  },
)

test.each([
  [
    'only optional with another course unreadable',
    new Map([
      [diagnosticId, row({ ...finishedDiagnostic, kind: 'optional' })],
      [id(8), row(null, 99, id(9))],
    ]),
    ['diagnostic'],
    [],
  ],
  [
    'a newer owned diagnostic',
    new Map([[diagnosticId, row(finishedDiagnostic, 99)]]),
    [],
    [{ table: 'diagnostics', key: diagnosticId, problem: 'newer-version' }],
  ],
  [
    'a diagnostic without a proved owner alongside finished required evidence',
    new Map([
      [diagnosticId, row(finishedDiagnostic)],
      ['Private invalid slot', row(null)],
    ]),
    [],
    [{ table: 'diagnostics', key: '[invalid-key]', problem: 'damaged' }],
  ],
] as const)(
  'projects a draft with %s and no other plan prerequisites',
  async (_label, diagnostics, needs, unreadable) => {
    const readSnapshot = bindAgentCourseSnapshot(
      storeFixture({ courses: new Map([[courseId, row(draft)]]), diagnostics }),
      {
        ...withEmptyDraft,
        readDraftFacts: () => ({
          kind: 'facts',
          hasGoalAndScope: true,
          hasExplanationLanguage: true,
        }),
      },
    )
    const result = await readAgentCourse(
      { courseId },
      { sessionId: 'fixture-chat', chatModelProvider: null },
      { readSnapshot, readConversations: () => Promise.reject(new Error('Unexpected metadata')) },
    )
    expect(result).toMatchObject({ kind: 'course', view: { missingForPlan: needs, unreadable } })
    expect(JSON.stringify(result)).not.toContain('Private')
  },
)

test.for(['required', 'optional'] as const)(
  'projects %s writes before acknowledgement and after an unknown result',
  async (kind, { onTestFinished }) => {
    const key = kind === 'required' ? diagnosticId : id(8)
    const root = await mkdtemp(join(tmpdir(), 'dsh-learn-diagnostic-readiness-'))
    onTestFinished(() => rm(root, { recursive: true, force: true }))
    await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
      const store = await facility.open(nativeDomain)
      try {
        await store.table('courses').put(courseId, row(draft))
        if (kind === 'optional')
          await store.table('diagnostics').put(diagnosticId, row(finishedDiagnostic))
        let materialUnavailable = false
        const readSnapshot = bindAgentCourseSnapshot(store, {
          ...withEmptyDraft,
          readDraftMaterials: () =>
            materialUnavailable
              ? { kind: 'unreadable', reason: 'record-newer' }
              : { kind: 'readable', items: [] },
        })
        const read = () =>
          readAgentCourse(
            { courseId },
            { sessionId: 'fixture-chat', chatModelProvider: null },
            {
              readSnapshot,
              readConversations: () => Promise.reject(new Error('Unexpected metadata')),
            },
          )
        const writer = createRecordWriter(store, current, () => [])
        const table = store.table('diagnostics')
        const put = table.put.bind(table)
        const acknowledgement = Promise.withResolvers<undefined>()
        const dispatched = Promise.withResolvers<undefined>()
        const publish = Promise.withResolvers<undefined>()
        const visible = Promise.withResolvers<undefined>()
        const controlled = vi.spyOn(table, 'put').mockImplementationOnce(async (address, value) => {
          dispatched.resolve(undefined)
          await publish.promise
          await put(address, value)
          visible.resolve(undefined)
          await acknowledgement.promise
        })
        onTestFinished(() => {
          controlled.mockRestore()
        })
        const writing = writer.write({
          table: 'diagnostics',
          key,
          courseId,
          contract: diagnosticRecordContract,
          value: row({ ...finishedDiagnostic, diagnosticId: key, kind }),
        })
        const unreadable =
          kind === 'required'
            ? [{ table: 'diagnostics', key: '[diagnostic-inventory]', problem: 'damaged' }]
            : []
        const expected = {
          kind: 'course',
          view: { missingForPlan: ['goal', 'explanation-language', 'materials'], unreadable },
        }
        await Promise.race([dispatched.promise, writing])
        try {
          await expect(read()).resolves.toMatchObject(expected)
          publish.resolve(undefined)
          await Promise.race([visible.promise, writing])
          await expect(read()).resolves.toMatchObject(expected)
        } finally {
          publish.resolve(undefined)
          await Promise.race([visible.promise, writing])
          acknowledgement.reject(
            Object.assign(new Error('Fixture acknowledgement lost'), { code: 'unknown-state' }),
          )
          await expect(writing).rejects.toHaveProperty('outcome', {
            kind: 'storage-unavailable',
            reason: 'read-failed',
          })
        }
        materialUnavailable = true
        await expect(read()).resolves.toMatchObject({
          kind: 'course',
          view: {
            missingForPlan: ['goal', 'explanation-language'],
            unreadable: [
              { table: 'materials', key: courseId, problem: 'newer-version' },
              ...unreadable,
            ],
          },
        })
      } finally {
        await store.close()
      }
    })
  },
)

test.each([
  {
    label: 'own language despite exclusion, without a goal',
    saved: row({
      ...completeProfile,
      goal: ' ',
      ownPreferences: { ...profile.ownPreferences, language: 'en-GB' },
      excludedFacts: ['explanation-language'],
    }),
    shared: undefined,
    needs: ['goal', 'diagnostic'],
  },
  {
    label: 'excluded shared language and missing scope',
    saved: row({ ...completeProfile, scope: null, excludedFacts: ['explanation-language'] }),
    shared: sharedLanguage,
    needs: ['goal', 'explanation-language', 'diagnostic'],
  },
  {
    label: 'applicable shared language and absent course profile',
    saved: undefined,
    shared: sharedLanguage,
    needs: ['goal', 'diagnostic'],
  },
  {
    label: 'absent shared context',
    saved: row(completeProfile),
    needs: ['explanation-language', 'diagnostic'],
  },
  {
    label: 'readable shared context without a language',
    saved: row(completeProfile),
    shared: row({ facts: [], updatedAt: createdAt }, 1, ''),
    needs: ['explanation-language', 'diagnostic'],
  },
  {
    label: 'unreadable newer shared context',
    saved: row(completeProfile),
    shared: { ...sharedLanguage, v: 99 },
    needs: ['explanation-language', 'diagnostic'],
    sharedProblem: [{ table: 'learner_context', key: 'profile', problem: 'newer-version' }],
  },
  {
    label: 'canonical shared language contradicted by a second slot',
    saved: row(completeProfile),
    shared: sharedLanguage,
    foreign: sharedLanguage,
    needs: ['explanation-language', 'diagnostic'],
    sharedProblem: [{ table: 'learner_context', key: '[invalid-key]', problem: 'damaged' }],
  },
  {
    label: 'unreadable course profile cannot establish shared applicability',
    saved: row({ ...completeProfile, updatedAt: 'invalid' }),
    shared: sharedLanguage,
    needs: ['goal', 'explanation-language', 'diagnostic'],
    unreadable: [{ table: 'learner_profiles', key: courseId, problem: 'damaged' }],
  },
])('reads draft needs with $label', async (specimen) => {
  const profiles = new Map(specimen.saved === undefined ? [] : [[courseId, specimen.saved]])
  const shared = new Map(specimen.shared === undefined ? [] : [['profile', specimen.shared]])
  if ('foreign' in specimen) shared.set('Private foreign slot', specimen.foreign)
  const reported: unknown[] = []
  const { store, rows } = sharedContextOpening(shared)
  const context = bindLearnerContext(store, current, (diagnostic) => reported.push(diagnostic))
  const readSnapshot = bindAgentCourseSnapshot(
    storeFixture({ courses: new Map([[courseId, row(draft)]]) }),
    { ...withEmptyDraft, readDraftFacts: bindDraftLearnerFacts(profiles, context.read) },
  )
  await expect(
    readAgentCourse(
      { courseId },
      { sessionId: 'fixture-chat', chatModelProvider: 'en' },
      { readSnapshot, readConversations: () => Promise.reject(new Error('Unexpected metadata')) },
    ),
  ).resolves.toMatchObject({
    kind: 'course',
    view: { missingForPlan: specimen.needs, unreadable: specimen.unreadable ?? [] },
  })
  expect(reported).toEqual(specimen.sharedProblem ?? [])
  expect(rows.put).not.toHaveBeenCalled()
})

test('draft detail cannot consume shared language while its authority is pending or unresolved', async () => {
  const profiles = new Map([[courseId, row(completeProfile)]])
  const shared = new Map<string, unknown>()
  const { store, rows } = sharedContextOpening(shared)
  const reader = bindLearnerContext(store, current, ignoreDiagnostic)
  const writer = bindLearnerContext(store, current, ignoreDiagnostic)
  const readSnapshot = bindAgentCourseSnapshot(
    storeFixture({ courses: new Map([[courseId, row(draft)]]) }),
    { ...withEmptyDraft, readDraftFacts: bindDraftLearnerFacts(profiles, reader.read) },
  )
  const read = () =>
    readAgentCourse(
      { courseId },
      { sessionId: 'fixture-chat', chatModelProvider: null },
      { readSnapshot, readConversations: () => Promise.reject(new Error('Unexpected metadata')) },
    )
  await expect(read()).resolves.toMatchObject({
    kind: 'course',
    view: { missingForPlan: ['explanation-language', 'diagnostic'] },
  })
  const acknowledgement = Promise.withResolvers<undefined>()
  rows.put.mockImplementationOnce((key, value) => {
    shared.set(key, value)
    return acknowledgement.promise
  })
  const writing = writer.write(sharedLanguage.data, { signal: new AbortController().signal })
  const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' }
  try {
    await expect(read()).resolves.toStrictEqual(unavailable)
  } finally {
    acknowledgement.reject(
      Object.assign(new Error('Private native diagnostic'), {
        code: 'unknown-state',
      }),
    )
    await expect(writing).rejects.toHaveProperty('outcome', unavailable)
  }
  await expect(read()).resolves.toStrictEqual(unavailable)
})

test('keeps main-link diagnostics separate from readable last place and shared titles', () => {
  const mainKey = `${courseId}/bQA` // Canonical key for native session ID "m".
  const peer = id(52)
  const sibling = id(53)
  const unknown = id(54)
  const last_places = new Map([[courseId, row({ courseId, stepId, openedAt: createdAt })]])
  const courses = new Map([
    [courseId, row({ ...draft, mainSessionId: 'm' })],
    [peer, row({ ...draft, courseId: peer, mainSessionId: 'm', title: 'Geometry' }, 1, peer)],
    [sibling, row({ ...draft, courseId: sibling, title: 'Algebra' }, 1, sibling)],
  ])
  const link = (owner: string) => ({
    kind: 'readable' as const,
    owner,
    data: { courseId: owner, sessionId: 'm', linkedAt: createdAt },
  })
  const course_changes = new Map([
    [`${courseId}/1`, row({}, 99)],
    [`${courseId}/2`, row({})],
    [`${peer}/1`, row({}, 99, peer)],
    [`${courseId}/private-sentinel`, row({})],
    [
      `${courseId}/3`,
      row({
        courseId,
        changeNumber: 3,
        planVersion: null,
        compositions: [],
        removedModuleIds: [],
        rulesBefore: null,
        rulesAfter: null,
        regradedSubmissionIds: [],
        acceptedMaterials: [],
        infoChanges: [{ field: 'title', value: 'Private history sentinel' }],
        basis: { kind: 'direct-request', sessionId: 'private-history-chat' },
        createdAt,
      }),
    ],
  ])
  const call = (links: ReturnType<SnapshotInputs[1]['readLinks']>) =>
    bindAgentCourseSnapshot(storeFixture({ courses, last_places, course_changes }), {
      ...withEmptyDraft,
      readLinks: () => links,
    })({ courseId }, 'm')
  const changeIssues = [
    { table: 'course_changes', key: `${courseId}/1`, problem: 'newer-version' },
    { table: 'course_changes', key: `${courseId}/2`, problem: 'damaged' },
  ]
  expect(call([])).toMatchObject({
    kind: 'snapshot',
    links: [],
    unreadable: [
      ...changeIssues,
      { table: 'conversation_links', key: '[redacted-key]', problem: 'damaged' },
    ],
  })
  expect(
    call([
      [mainKey, link(courseId)],
      ['peer-link', link(peer)],
      ['sibling-link', link(sibling)],
      ['stale-link', link(unknown)],
    ]),
  ).toMatchObject({
    kind: 'snapshot',
    unreadable: changeIssues,
    links: [{ sessionId: 'm', otherCourseTitles: ['Algebra', 'Geometry'] }],
  })
  courses.set(courseId, row(draft))
  expect(call([])).toMatchObject({ kind: 'snapshot', callingConversationMainElsewhere: true })
})

test('excludes acknowledged-deleting courses from shared conversation metadata', () => {
  const otherId = id(51)
  const mixedLinks: ReturnType<SnapshotInputs[1]['readLinks']> = [
    [
      'public-link',
      {
        kind: 'readable',
        owner: courseId,
        data: { courseId, sessionId: 'fixture-chat', linkedAt: createdAt },
      },
    ],
    [
      'deleting-link',
      {
        kind: 'readable',
        owner: otherId,
        data: { courseId: otherId, sessionId: 'fixture-chat', linkedAt: createdAt },
      },
    ],
    ['damaged-link', { kind: 'unreadable', owner: courseId, problem: 'damaged' }],
    ['foreign-link', { kind: 'unreadable', owner: otherId, problem: 'newer-version', version: 99 }],
  ]
  const read = bindAgentCourseSnapshot(
    storeFixture({
      courses: new Map([
        [courseId, row(course)],
        [
          otherId,
          row(
            {
              ...course,
              courseId: otherId,
              title: 'Deleting course',
              mainSessionId: 'fixture-chat',
            },
            1,
            otherId,
          ),
        ],
      ]),
      plan_versions: new Map([[planKey, row(plan)]]),
      compositions: new Map([[compositionKey, row(composition)]]),
      last_places: new Map([[courseId, row({}, 99)]]),
    }),
    {
      ...activeOnly,
      readLinks: () => mixedLinks,
      readPendingDeletion: (id) => (id === otherId ? { lastFailure: null } : undefined),
    },
  )
  expect(read({ courseId }, 'fixture-chat')).toMatchObject({
    kind: 'snapshot',
    callingConversationMainElsewhere: false,
    links: [{ sessionId: 'fixture-chat', otherCourseTitles: [] }],
    unreadable: [
      { table: 'last_places', key: courseId, problem: 'newer-version' },
      { table: 'conversation_links', key: '[invalid-key]', problem: 'damaged' },
    ],
  })
})

test('projects addressed active and draft detail from one acknowledged temporary store', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-detail-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    try {
      const draftId = id(6)
      await store.table('courses').put(courseId, row(course))
      await store.table('plan_versions').put(`${courseId}/2`, row(plan))
      await store.table('compositions').put(`${courseId}/${moduleId}/1`, row(composition))
      await store.table('courses').put(draftId, row({ ...draft, courseId: draftId }, 1, draftId))
      const profile = {
        ...emptyLearnerProfile(draftId),
        goal: 'Private learner goal',
        scope: 'Private learner scope',
        updatedAt: createdAt,
      }
      await store.table('learner_profiles').put(draftId, row(profile, 1, draftId))
      await store.table('learner_context').put('profile', sharedLanguage)
      const context = bindLearnerContext(store, current, () => {})
      using diagnosticReads = vi.spyOn(store.table('diagnostics'), 'entries')
      const readSnapshot = bindAgentCourseSnapshot(
        {
          table(name) {
            expect([
              'courses',
              'plan_versions',
              'compositions',
              'last_places',
              'course_changes',
              'diagnostics',
              'studied_marks',
              'set_aside_records',
            ]).toContain(name)
            return store.table(name)
          },
        },
        {
          readLinks: () => [],
          readDraftFacts: bindDraftLearnerFacts(store.table('learner_profiles'), context.read),
        },
      )
      const result = await readAgentCourse(
        { courseId, moduleId },
        { sessionId: 'fixture-chat', chatModelProvider: null },
        {
          readSnapshot,
          readConversations: () => Promise.reject(new Error('Unexpected metadata read')),
        },
      )
      expect(result).toMatchObject({
        kind: 'course',
        view: {
          changeNumber: 17,
          currentPlanVersion: 2,
          unreadable: [],
          missingForPlan: [],
          metrics: {
            score: 0,
            progressPercent: 0,
            maxScore: 18,
            preparedMaxScore: 6,
            passThreshold: 7,
            passed: false,
            thresholdReachable: false,
          },
          modules: [
            { title: 'Angles', readiness: 'prepared' },
            { title: 'Areas', readiness: 'not-prepared' },
          ],
          module: {
            title: 'Angles',
            lessons: [{ title: 'Triangles', steps: [{ stepId, kind: 'text' }] }],
          },
        },
      })
      expect(JSON.stringify(result)).not.toContain('Private')
      expect(diagnosticReads).not.toHaveBeenCalled()

      const draftResult = await readAgentCourse(
        { courseId: draftId },
        { sessionId: 'fixture-chat', chatModelProvider: null },
        {
          readSnapshot,
          readConversations: () => Promise.reject(new Error('Unexpected metadata read')),
        },
      )
      expect(draftResult).toMatchObject({
        kind: 'course',
        view: { preferences: null, rules: null, missingForPlan: ['diagnostic'], unreadable: [] },
      })
      expect(JSON.stringify(draftResult)).not.toMatch(/Private|"ja"/u)
      expect(diagnosticReads).toHaveBeenCalledOnce()
      expect(store.table('learner_profiles').get(draftId)).toEqual(row(profile, 1, draftId))
      expect(store.table('learner_context').get('profile')).toEqual(sharedLanguage)
    } finally {
      await store.close()
    }
  })
})
