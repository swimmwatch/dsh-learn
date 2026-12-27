import { expect, test } from 'vitest'

import {
  type AgentCourseListRead,
  listAgentCourses,
} from '../../../packages/learn/src/host/library/index.ts'

const createdAt = '2026-01-02T03:04:05.000Z'
const later = '2026-02-02T03:04:05.000Z'
const latest = '2026-03-02T03:04:05.000Z'
const snapshot = {
  kind: 'snapshot',
  courses: [],
  unreadable: [],
  unreadableProfileRecords: [],
  pendingDeletionCourseIds: new Set<string>(),
} satisfies AgentCourseListRead

const active = {
  state: 'active',
  courseId: 'active',
  title: 'Geometry',
  createdAt,
  lastActivityAt: later,
  shortDescription: null,
  origin: 'created',
  modules: [],
  score: 0,
  passThreshold: 1,
  progressPercent: 0,
  awaitingDiagnostic: false,
} as const

function prepareRead(overrides: Partial<Extract<AgentCourseListRead, { kind: 'snapshot' }>>) {
  return () => Promise.resolve({ ...snapshot, ...overrides })
}

test('finds a profile draft by title without borrowing the panel page defaults', async () => {
  const result = await listAgentCourses(
    prepareRead({
      courses: [{ courseId: 'draft', state: 'draft', title: 'Geometry', createdAt }],
    }),
    { search: '  oMET  ' },
    'en',
  )

  expect(result).toStrictEqual({
    kind: 'page',
    page: {
      items: [
        {
          courseId: 'draft',
          state: 'draft',
          title: 'Geometry',
          createdAt,
          lastActivityAt: null,
          metrics: null,
          activeOperation: null,
          preparedModules: 0,
          totalModules: 0,
        },
      ],
      offset: 0,
      limit: 20,
      hasMore: false,
      total: 1,
      unreadable: [],
      unreadableProfileRecords: [],
    },
  })
})

test('pages through study activity first, then newest creation, without clamping the offset', async () => {
  const read = prepareRead({
    courses: [
      { ...active, courseId: 'c', lastActivityAt: null, createdAt: later },
      { ...active, courseId: 'b' },
      { ...active, courseId: 'a', lastActivityAt: latest },
      { state: 'draft', courseId: 'd', title: 'Geometry', createdAt: latest },
      { ...active, courseId: 'aa' },
    ],
  })
  const page = await listAgentCourses(read, { limit: 3 }, 'en')
  if (page.kind !== 'page') throw new Error('Expected the first agent page')
  expect(page.page.items.map(({ courseId }) => courseId)).toStrictEqual(['a', 'aa', 'b'])
  expect(page.page).toMatchObject({ offset: 0, limit: 3, total: 5, hasMore: true })
  const next = await listAgentCourses(read, { offset: 3, limit: 3 }, 'en')
  if (next.kind !== 'page') throw new Error('Expected the last agent page')
  expect(next.page.items.map(({ courseId }) => courseId)).toStrictEqual(['d', 'c'])
  expect(next.page).toMatchObject({ offset: 3, limit: 3, total: 5, hasMore: false })
  await expect(listAgentCourses(read, { offset: 99 }, 'en')).resolves.toMatchObject({
    kind: 'page',
    page: { items: [], offset: 99, total: 5, hasMore: false },
  })
})

test('keeps damaged, newer and unowned rows distinct while excluding confirmed deletion', async () => {
  const read = prepareRead({
    courses: [active, { ...active, courseId: 'pending' }, { state: 'deleting', courseId: 'gone' }],
    unreadable: [
      { courseId: 'pending-damaged', title: null, problem: 'damaged' },
      { courseId: 'unrelated-damaged', title: 'Broken', problem: 'damaged' },
      { courseId: 'preserve-newer', title: null, problem: 'newer-version' },
    ],
    unreadableProfileRecords: [
      { table: 'learner_profiles', key: '[invalid-key]', problem: 'damaged' },
    ],
    pendingDeletionCourseIds: new Set(['pending', 'pending-damaged', 'preserve-newer']),
  })
  const result = await listAgentCourses(read, {}, 'en')
  if (result.kind !== 'page') throw new Error('Expected the agent page')
  expect(result.page.items.map(({ courseId }) => courseId)).toStrictEqual(['active'])
  expect(result.page).toMatchObject({
    total: 1,
    unreadable: [
      { courseId: 'unrelated-damaged', title: 'Broken', problem: 'damaged' },
      { courseId: 'preserve-newer', title: null, problem: 'newer-version' },
    ],
    unreadableProfileRecords: [
      { table: 'learner_profiles', key: '[invalid-key]', problem: 'damaged' },
    ],
  })
})

test('uses DSH language collation before the course ID tie-break and filters by exact state', async () => {
  const read = prepareRead({
    courses: [
      { state: 'draft', courseId: 'c', title: 'Ämne', createdAt },
      { state: 'draft', courseId: 'b', title: 'Zebra', createdAt },
      { state: 'draft', courseId: 'a', title: 'Zebra', createdAt },
      { ...active, title: 'Astronomi' },
    ],
  })
  const result = await listAgentCourses(read, { sort: 'title', state: 'draft' }, 'sv')
  if (result.kind !== 'page') throw new Error('Expected the filtered agent page')
  expect(result.page.items.map(({ courseId }) => courseId)).toStrictEqual(['a', 'b', 'c'])
  expect(result.page.total).toBe(3)
})

test('passes through a profile store failure without inventing an empty result', async () => {
  const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' } as const
  await expect(
    listAgentCourses(() => Promise.resolve(unavailable), {}, 'en'),
  ).resolves.toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
})

test('matches case without switching Cyrillic letters in a course title', async () => {
  const read = prepareRead({
    courses: [
      { ...active, courseId: 'everything', title: 'Всё о геометрии' },
      { ...active, courseId: 'all', title: 'Все формы' },
    ],
  })
  const result = await listAgentCourses(read, { state: 'active', search: ' ВСЁ ' }, 'ru')
  if (result.kind !== 'page') throw new Error('Expected the literal title match')
  expect(result.page.items.map(({ courseId }) => courseId)).toStrictEqual(['everything'])
  expect(result.page.total).toBe(1)
})
