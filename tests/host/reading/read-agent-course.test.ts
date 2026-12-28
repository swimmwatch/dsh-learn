import { expect, test } from 'vitest'

import {
  type AgentCourseReadFailure,
  type AgentCourseRequest,
  type AgentCourseSnapshot,
  projectModuleView,
  readAgentCourse,
} from '../../../packages/learn/src/host/reading/index.ts'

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

test('reads the ordered foundational gaps of a draft without exposing hidden fields', async () => {
  const course = { ...draft, creationKey: 'Private creation correlation' }
  await expect(
    run({
      kind: 'snapshot',
      course,
      draftFacts: null,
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
      missingForPlan: ['goal', 'explanation-language'],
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
    metrics: null,
    modules: [{ moduleId, title: 'Angles', weightPercent: 100, maxPoints: 8, prepared: true }],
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
