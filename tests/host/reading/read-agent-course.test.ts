import { expect, test } from 'vitest'

import {
  type AgentCourseReadFailure,
  type AgentCourseRequest,
  type AgentCourseSnapshot,
  projectModuleView,
  readAgentCourse,
} from '../../../packages/learn/src/host/reading/index.ts'
import type { MaterialView } from '../../../packages/learn/src/host/types.ts'

const courseId = '51673b19-052a-4b6a-9c25-000000000001'
const sessionId = 'fixture-chat'
const request: AgentCourseRequest = { courseId }
const context = { sessionId, chatModelProvider: 'Fixture provider' }
const draft = {
  courseId,
  title: 'Geometry',
  shortDescription: null,
  description: null,
  state: 'draft',
  origin: { kind: 'created' },
  preferences: null,
  rules: null,
  currentPlanVersion: null,
  mainSessionId: null,
  changeNumber: 3,
} as const

const run = (snapshot: AgentCourseSnapshot) =>
  readAgentCourse(request, context, {
    readSnapshot: () => snapshot,
    readConversations: () => Promise.reject(new Error('Unexpected metadata lookup')),
  })

function draftWithMaterials(
  draftMaterials: AgentCourseSnapshot['draftMaterials'],
  draftDiagnostic: AgentCourseSnapshot['draftDiagnostic'] = { kind: 'missing' },
) {
  return run({
    kind: 'snapshot',
    course: draft,
    draftFacts: { hasGoalAndScope: true, hasExplanationLanguage: false },
    draftMaterials,
    draftDiagnostic,
    metrics: null,
    modules: [],
    selectedLessons: [],
    links: [],
    callingConversationMainElsewhere: false,
    unreadable: [],
  })
}

test('places the missing learner material after existing draft needs without exposing hidden fields', async () => {
  const course = { ...draft, creationKey: 'Private creation correlation' }
  await expect(
    run({
      kind: 'snapshot',
      course,
      draftFacts: null,
      draftMaterials: { kind: 'readable', items: [] },
      draftDiagnostic: { kind: 'missing' },
      metrics: null,
      modules: [],
      selectedLessons: [],
      links: [],
      callingConversationMainElsewhere: true,
      unreadable: [],
    }),
  ).resolves.toEqual({
    kind: 'course',
    view: {
      courseId,
      texts: { title: 'Geometry', shortDescription: null, description: null },
      state: 'draft',
      origin: { kind: 'created' },
      preferences: null,
      rules: null,
      metrics: null,
      modules: [],
      module: null,
      missingForPlan: ['goal', 'explanation-language', 'materials', 'diagnostic'],
      currentPlanVersion: null,
      proposals: [],
      operations: [],
      queue: { items: [], removed: [] },
      moduleDrafts: [],
      conversations: [],
      totalConversations: 0,
      needsOwnConversation: true,
      recipientOnboarding: null,
      recipientQuestions: [],
      unreadable: [],
      chatModelProvider: 'Fixture provider',
      changeNumber: 3,
    },
  })
})

const partial: MaterialView = {
  materialId: '51673b19-052a-4b6a-9c25-000000000005',
  title: 'Geometry notes',
  kind: 'file',
  addedBy: 'learner',
  purpose: 'basis',
  state: 'candidate',
  completeness: 'partial',
  gaps: [
    {
      ref: {
        materialId: '51673b19-052a-4b6a-9c25-000000000005',
        materialVersion: 1,
        resultNumber: 1,
        gapId: 'page-2',
      },
      locator: { kind: 'page', start: 2, end: 2, label: 'Page 2' },
      reason: 'image-not-analysed',
      remedy: 'Supply the caption',
      decision: null,
    },
  ],
  checkOriginalPlaces: [],
  gapsDecided: false,
  currentVersion: 1,
  versions: [
    {
      materialVersion: 1,
      state: 'current',
      origin: { address: 'notes.pdf', readAt: '2026-01-01T00:00:00.000Z' },
      copyState: 'full',
      noCopyReason: null,
      volume: null,
      completeness: 'partial',
    },
  ],
  packageTransfer: 'undecided',
  packagedState: null,
  transcriptOf: null,
  addedAt: '2026-01-01T00:00:00.000Z',
}

const continuedPartial: MaterialView = {
  ...partial,
  gaps: partial.gaps.map((gap) => ({ ...gap, decision: 'continue' })),
  gapsDecided: true,
}

const whollyUnread: MaterialView = {
  ...partial,
  currentVersion: null,
  completeness: 'none',
  versions: partial.versions.map((version) => ({
    ...version,
    state: 'received',
    completeness: 'none',
  })),
}

test.each([
  [
    'only an agent candidate with unresolved gaps',
    { ...partial, addedBy: 'agent' },
    ['explanation-language', 'materials', 'gap-decision', 'diagnostic'],
  ],
  [
    'only a wholly unread learner candidate',
    whollyUnread,
    ['explanation-language', 'materials', 'gap-decision', 'diagnostic'],
  ],
  [
    'only a wholly unread learner candidate with continued gaps',
    { ...whollyUnread, gaps: continuedPartial.gaps, gapsDecided: true },
    ['explanation-language', 'materials', 'diagnostic'],
  ],
  [
    'only an excluded learner source',
    { ...partial, state: 'excluded' },
    ['explanation-language', 'materials', 'diagnostic'],
  ],
  [
    'only a recorded fact check',
    { ...partial, state: 'recorded', purpose: 'fact-check' },
    ['explanation-language', 'materials', 'diagnostic'],
  ],
  [
    'a readable learner candidate with an unresolved gap',
    partial,
    ['explanation-language', 'gap-decision', 'diagnostic'],
  ],
  [
    'a readable learner candidate with continued gaps',
    continuedPartial,
    ['explanation-language', 'diagnostic'],
  ],
] satisfies [string, MaterialView, string[]][])(
  'projects readiness for %s',
  async (_label, material, needs) => {
    await expect(
      draftWithMaterials({ kind: 'readable', items: [material] }),
    ).resolves.toMatchObject({
      kind: 'course',
      view: { missingForPlan: needs, unreadable: [] },
    })
  },
)

test.each([
  ['missing', 'damaged'],
  ['record-damaged', 'damaged'],
  ['record-newer', 'newer-version'],
] as const)(
  'leaves material needs unknown for an unreadable snapshot: %s',
  async (reason, problem) => {
    await expect(draftWithMaterials({ kind: 'unreadable', reason })).resolves.toMatchObject({
      kind: 'course',
      view: {
        missingForPlan: ['explanation-language', 'diagnostic'],
        unreadable: [{ table: 'materials', key: courseId, problem }],
      },
    })
  },
)

test('preserves independent readiness reasons and metadata when both sources are unreadable', async () => {
  const diagnosticId = '51673b19-052a-4b6a-9c25-000000000006'
  await expect(
    draftWithMaterials(
      { kind: 'unreadable', reason: 'record-newer' },
      {
        kind: 'unreadable',
        record: { table: 'diagnostics', key: diagnosticId, problem: 'damaged' },
      },
    ),
  ).resolves.toMatchObject({
    kind: 'course',
    view: {
      missingForPlan: ['explanation-language'],
      unreadable: [
        { table: 'materials', key: courseId, problem: 'newer-version' },
        { table: 'diagnostics', key: diagnosticId, problem: 'damaged' },
      ],
    },
  })
})

const moduleId = '51673b19-052a-4b6a-9c25-000000000002'
const lessonId = '51673b19-052a-4b6a-9c25-000000000003'
const stepId = '51673b19-052a-4b6a-9c25-000000000004'

test('exposes the shared module view for an unprepared module in program order', () => {
  expect(
    projectModuleView(
      { moduleId, title: 'Angles', weightPercent: 40, maxPoints: 6, prepared: false },
      1,
      [],
    ),
  ).toEqual({
    moduleId,
    number: '2',
    title: 'Angles',
    weightPercent: 40,
    maxPoints: 6,
    readiness: 'not-prepared',
    caption: 'not-prepared',
    progressPercent: 0,
    score: 0,
    completed: false,
    lessons: [],
  })
})

test('returns typed read failures without consulting native conversation metadata', async () => {
  const failure: AgentCourseReadFailure = { kind: 'storage-unavailable', reason: 'read-failed' }
  await expect(
    readAgentCourse(request, context, {
      readSnapshot: () => failure,
      readConversations: () => Promise.reject(new Error('Unexpected metadata lookup')),
    }),
  ).resolves.toEqual({ kind: 'storage-unavailable', reason: 'read-failed' })
})

test('projects one selected module and looks up only the requested conversation page', async () => {
  const snapshot: AgentCourseSnapshot = {
    kind: 'snapshot',
    course: {
      ...draft,
      state: 'active',
      currentPlanVersion: 1,
      mainSessionId: 'older-main',
      preferences: {
        language: 'en',
        detail: null,
        readingLanguages: [],
        exampleContext: null,
        formatLimits: null,
      },
      rules: { passThreshold: 4, attemptLimit: null, countingRule: 'best' },
    },
    draftFacts: null,
    draftMaterials: { kind: 'unreadable', reason: 'record-newer' },
    draftDiagnostic: null,
    metrics: null,
    modules: [
      {
        moduleId,
        title: 'Angles',
        weightPercent: 100,
        maxPoints: 8,
        prepared: true,
        progressPercent: 0,
        completed: false,
      },
    ],
    selectedLessons: [{ lessonId, title: 'Triangles', steps: [{ stepId }] }],
    links: [
      ...Array.from({ length: 10 }, (_, index) => ({
        sessionId: `additional-${String(index)}`,
        linkedAt: `2026-01-${String(index === 8 ? 10 : index + 1).padStart(2, '0')}T00:00:00.000Z`,
        otherCourseTitles: [],
      })),
      { sessionId: 'older-main', linkedAt: '2025-01-01T00:00:00.000Z', otherCourseTitles: [] },
    ],
    callingConversationMainElsewhere: false,
    unreadable: [{ table: 'last_places', key: courseId, problem: 'damaged' }],
  }
  const signal = new AbortController().signal
  const result = await readAgentCourse(
    { courseId, moduleId, conversationsOffset: 10 },
    context,
    {
      readSnapshot: () => snapshot,
      readConversations(ids, receivedSignal) {
        expect(ids).toEqual(['additional-0'])
        expect(receivedSignal).toBe(signal)
        return Promise.resolve(new Map())
      },
    },
    signal,
  )
  expect(result).toMatchObject({
    kind: 'course',
    view: {
      missingForPlan: [],
      modules: [{ moduleId, number: '1', title: 'Angles', readiness: 'prepared', maxPoints: 8 }],
      module: {
        moduleId,
        progressPercent: 0,
        score: 0,
        completed: false,
        lessons: [
          {
            lessonId,
            number: '1.1',
            totalSteps: 1,
            maxPoints: 0,
            steps: [{ stepId, position: 1, kind: 'text', exerciseType: null, completed: false }],
          },
        ],
      },
      conversations: [
        { sessionId: 'additional-0', title: null, available: false, role: 'additional' },
      ],
      totalConversations: 11,
      unreadable: [{ table: 'last_places', key: courseId, problem: 'damaged' }],
    },
  })
  if (result.kind === 'course') expect(result.view.modules[0]).not.toHaveProperty('lessons')

  const firstPage = await readAgentCourse(
    { courseId },
    { ...context, chatModelProvider: null },
    {
      readSnapshot(address, caller) {
        expect(address).toEqual({ courseId })
        expect(caller).toBe('fixture-chat')
        return snapshot
      },
      readConversations(ids) {
        expect(ids).toEqual([
          'older-main',
          'additional-8',
          'additional-9',
          'additional-7',
          'additional-6',
          'additional-5',
          'additional-4',
          'additional-3',
          'additional-2',
          'additional-1',
        ])
        return Promise.resolve(new Map([['older-main', { title: 'From DSH', available: true }]]))
      },
    },
  )
  expect(firstPage).toMatchObject({
    kind: 'course',
    view: {
      module: null,
      chatModelProvider: null,
      needsOwnConversation: false,
      changeNumber: 3,
    },
  })
  if (firstPage.kind === 'course') {
    expect(firstPage.view.conversations).toHaveLength(10)
    expect(firstPage.view.conversations[0]).toEqual({
      sessionId: 'older-main',
      role: 'main',
      title: 'From DSH',
      available: true,
      linkedAt: '2025-01-01T00:00:00.000Z',
      otherCourseTitles: [],
    })
  }

  await expect(
    readAgentCourse({ courseId, conversationsOffset: 50 }, context, {
      readSnapshot: () => snapshot,
      readConversations: () => Promise.reject(new Error('Unexpected metadata lookup')),
    }),
  ).resolves.toMatchObject({ kind: 'course', view: { conversations: [], totalConversations: 11 } })
})
