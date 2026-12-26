import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import {
  bindAgentCourseSnapshot,
  readAgentCourse,
} from '../../packages/learn/src/host/reading/index.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { publication } from '../fixtures/storage/course-crash-profile.ts'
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

type SnapshotInputs = Parameters<typeof bindAgentCourseSnapshot>
const planKey = `${courseId}/2`
const compositionKey = `${courseId}/${moduleId}/1`
const storeFixture = (
  tables: Partial<
    Record<'courses' | 'plan_versions' | 'compositions' | 'last_places', Map<string, unknown>>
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
    () => [],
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
  await expect(read(unpreparedId)).resolves.toMatchObject({
    kind: 'course',
    view: {
      module: {
        moduleId: unpreparedId,
        readiness: 'not-prepared',
        caption: 'not-prepared',
        lessons: [],
      },
    },
  })
  await expect(read(id(20))).resolves.toEqual({
    kind: 'entity-not-found',
    entity: 'module',
    id: id(20),
  })
})

test('distinguishes missing, deleting, damaged and newer course authority', () => {
  const read = (raw?: unknown, pending?: { lastFailure: string | null }) =>
    bindAgentCourseSnapshot(
      storeFixture({ courses: new Map(raw === undefined ? [] : [[courseId, raw]]) }),
      () => [],
      () => pending,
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
      () => [],
    )({ courseId }, 'fixture-chat')
  const failure = { kind: 'content-unavailable', entity: 'course', id: courseId }
  expect(read(undefined, new Map())).toEqual({ ...failure, reason: 'record-damaged' })
  expect(read(row({}, 99), new Map())).toEqual({ ...failure, reason: 'record-newer' })
  expect(
    read(row(plan), new Map([[compositionKey, row({ ...composition, planVersion: 3 })]])),
  ).toEqual({ ...failure, reason: 'record-damaged' })
  expect(read(row(plan), new Map([[nextCompositionKey, row({}, 99)]]))).toEqual({
    ...failure,
    reason: 'record-newer',
  })
})

test('excludes acknowledged-deleting courses from shared conversation metadata', () => {
  const otherId = id(51)
  const mixedLinks: ReturnType<SnapshotInputs[1]> = [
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
    () => mixedLinks,
    (id) => (id === otherId ? { lastFailure: null } : undefined),
  )
  expect(read({ courseId }, 'fixture-chat')).toMatchObject({
    kind: 'snapshot',
    callingConversationMainElsewhere: false,
    links: [{ sessionId: 'fixture-chat', otherCourseTitles: [] }],
    unreadable: [
      { table: 'last_places', key: courseId, problem: 'newer-version' },
      { table: 'conversation_links', key: 'damaged-link', problem: 'damaged' },
    ],
  })
})

test('projects the addressed plan and composition from one acknowledged temporary store', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-detail-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    try {
      await store.table('courses').put(courseId, row(course))
      await store.table('plan_versions').put(`${courseId}/2`, row(plan))
      await store.table('compositions').put(`${courseId}/${moduleId}/1`, row(composition))
      const readSnapshot = bindAgentCourseSnapshot(
        {
          table(name) {
            expect(['courses', 'plan_versions', 'compositions', 'last_places']).toContain(name)
            return store.table(name)
          },
        },
        () => [],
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
    } finally {
      await store.close()
    }
  })
})
