import { expect, test } from 'vitest'

import {
  type CourseListFacts,
  createLibraryService as createLibrary,
} from '../../../packages/learn/src/host/library/index.ts'
import type { ListCoursesRequest } from '../../../packages/learn/src/host/types.ts'

const createLibraryService = (readList: Parameters<typeof createLibrary>[0]) =>
  createLibrary(readList, () => {
    throw new Error('The list must not request an addressed read')
  })

// Failure here changes the unavailable-snapshot handling in library/service.ts.
test.each(['not-open', 'read-failed'] as const)(
  'reports unavailable storage: %s',
  async (reason) => {
    const library = createLibraryService(() =>
      Promise.resolve({ kind: 'storage-unavailable', reason }),
    )

    expect(await library.listCourses({})).toEqual({ kind: 'storage-unavailable', reason })
  },
)

type ActiveCourse = Extract<CourseListFacts, { state: 'active' }>
const course = (courseId: string, facts: Partial<ActiveCourse> = {}): ActiveCourse => ({
  state: 'active',
  courseId,
  title: 'Geometry',
  shortDescription: null,
  createdAt: '2026-03-01T04:00:00.000Z',
  lastActivityAt: null,
  origin: 'created',
  modules: [{ maxPoints: 12, prepared: { lessons: 1, steps: 2 } }],
  score: 0,
  passThreshold: 7,
  progressPercent: 0,
  awaitingDiagnostic: false,
  ...facts,
})

// Failure here changes active selection, the snapshot read or page projection in library/service.ts.
test('projects only active courses from one snapshot with canonical defaults', async () => {
  let reads = 0
  const library = createLibraryService(() => {
    reads++
    return Promise.resolve({
      kind: 'snapshot',
      courses: [
        course('one', { origin: 'package', awaitingDiagnostic: true }),
        { state: 'draft', courseId: 'draft' },
        { state: 'deleting', courseId: 'deleting' },
      ],
      unreadable: [{ courseId: 'broken', title: null, problem: 'damaged' }],
    })
  })

  expect(await library.listCourses({})).toEqual({
    kind: 'page',
    page: {
      items: [
        {
          courseId: 'one',
          title: 'Geometry',
          shortDescription: null,
          icon: null,
          createdAt: '2026-03-01T04:00:00.000Z',
          lastActivityAt: null,
          currentLesson: null,
          section: 'in-progress',
          metrics: {
            score: 0,
            passThreshold: 7,
            maxScore: 12,
            preparedMaxScore: 12,
            progressPercent: 0,
            passed: false,
            thresholdReachable: true,
          },
          counts: { modules: 1, preparedModules: 1, preparedLessons: 1, preparedSteps: 2 },
          awaitingDiagnostic: true,
          canContinue: false,
        },
      ],
      total: 1,
      offset: 0,
      limit: 5,
      hasMore: false,
      unreadable: [{ courseId: 'broken', title: null, problem: 'damaged' }],
    },
  })
  expect(reads).toBe(1)
})

// Failure here changes typed value validation before the repository call in library/service.ts.
test.each([
  {
    label: 'all fields together',
    request: { offset: -1, limit: 0, search: 'e\u0301'.repeat(101) },
    issues: [
      { path: 'offset', reason: 'too-small', limit: 0 },
      { path: 'limit', reason: 'too-small', limit: 1 },
      { path: 'search', reason: 'too-long', limit: 200 },
    ],
  },
  {
    label: 'fractional numbers',
    request: { offset: 1.5, limit: 2.5 },
    issues: [
      { path: 'offset', reason: 'not-integer', limit: null },
      { path: 'limit', reason: 'not-integer', limit: null },
    ],
  },
  {
    label: 'limit above the maximum',
    request: { limit: 51 },
    issues: [{ path: 'limit', reason: 'too-large', limit: 50 }],
  },
])('rejects invalid typed values before reading: $label', async ({ request, issues }) => {
  let reads = 0
  const library = createLibraryService(() => {
    reads++
    return Promise.resolve({ kind: 'storage-unavailable', reason: 'not-open' })
  })

  expect(await library.listCourses(request)).toEqual({ kind: 'invalid-input', issues })
  expect(reads).toBe(0)
})

const unreadable = [
  { courseId: 'damaged', title: 'Ёлка', problem: 'damaged' },
  { courseId: 'newer', title: null, problem: 'newer-version' },
] as const

const withCourses = (courses: readonly CourseListFacts[]) =>
  createLibraryService(() => Promise.resolve({ kind: 'snapshot', courses, unreadable }))

async function pageFor(
  library: ReturnType<typeof createLibraryService>,
  request: ListCoursesRequest,
) {
  const result = await library.listCourses(request)
  if (result.kind !== 'page') throw new Error(`Expected a page, got ${result.kind}`)
  return result.page
}

const title = 'Е\u0308лка  Cafe\u0301 100%.*'
const activeAt = '2026-03-02T04:00:00.000Z'
const searchLibrary = withCourses([
  course('match', { title, lastActivityAt: activeAt, progressPercent: 100 }),
  course('at-threshold', { title, lastActivityAt: activeAt, score: 7 }),
  course('no-activity', { title }),
  course('single-space', { title: 'Ёлка café 100%.*', lastActivityAt: activeAt }),
  course('no-punctuation', { title: 'ёлка  café 100Xzz', lastActivityAt: activeAt }),
  course('missing-percent', { title: 'ёлка  café 100X.*', lastActivityAt: activeAt }),
  course('missing-period', { title: 'ёлка  café 100%X*', lastActivityAt: activeAt }),
  course('missing-star', { title: 'ёлка  café 100%.X', lastActivityAt: activeAt }),
  course('description-only', {
    title: 'Botany',
    shortDescription: title,
    lastActivityAt: activeAt,
  }),
])

// Failure here changes allowlisted filter composition or title normalization in library/service.ts.
test.each<{ request: ListCoursesRequest; ids: string[] }>([
  {
    request: { section: 'in-progress', hasActivity: true, search: ' \tелКА  CAFÉ 100%.* \n' },
    ids: ['match'],
  },
  { request: { section: 'completed', search: 'ЁЛКА  CAFE\u0301 100%.*' }, ids: ['at-threshold'] },
  { request: { hasActivity: false, search: ' \t \n' }, ids: ['no-activity'] },
  { request: { search: 'not found' }, ids: [] },
])(
  'combines only the requested title, section and activity filters: $request',
  async ({ request, ids }) => {
    const page = await pageFor(searchLibrary, request)
    expect(page.items.map(({ courseId }) => courseId)).toEqual(ids)
    expect(page.total).toBe(ids.length)
    expect(page.unreadable).toEqual([
      { courseId: 'damaged', title: 'Ёлка', problem: 'damaged' },
      { courseId: 'newer', title: null, problem: 'newer-version' },
    ])
  },
)

// Failure here changes the search-length and title matching rules in library/service.ts.
test('allows 200 Unicode code points in a title query after trimming', async () => {
  const text = '🌱'.repeat(200)
  const library = withCourses([course('plants', { title: text })])
  const page = await pageFor(library, { search: ` ${text} ` })
  expect(page.items.map(({ courseId }) => courseId)).toEqual(['plants'])
})

const later = '2026-03-08T04:00:00.002Z'
const earlier = '2026-03-08T04:00:00.001Z'
const orderLibrary = withCourses([
  course('b', { lastActivityAt: earlier }),
  course('passed-latest', { score: 7, lastActivityAt: later }),
  course('new-unstarted', { createdAt: later }),
  course('passed-older', { score: 8, createdAt: earlier, lastActivityAt: activeAt }),
  course('a', { lastActivityAt: earlier }),
  course('old-unstarted'),
])

// Failure here changes library ordering (section, latest date and courseId ties) in library/service.ts.
test('orders the library by section, then latest of creation and activity, then courseId', async () => {
  const page = await pageFor(orderLibrary, {})
  expect(page.items.map(({ courseId }) => courseId)).toEqual([
    'new-unstarted',
    'a',
    'b',
    'old-unstarted',
    'passed-latest',
  ])
})

// Failure here changes activity ordering and null/identifier ties in library/service.ts.
test('orders by actual activity with null last and no section grouping', async () => {
  const page = await pageFor(orderLibrary, { sort: '-lastActivityAt' })
  expect(page.items.map(({ courseId }) => courseId)).toEqual([
    'passed-latest',
    'a',
    'b',
    'passed-older',
    'new-unstarted',
  ])
})

const pagedCourses = Array.from({ length: 11 }, (_, i) => course(String(i).padStart(2, '0')))

// Failure here changes last-page recovery and unreadable propagation in library/service.ts.
test('reopens the last valid page when the eleventh course leaves the library', async () => {
  let courses = pagedCourses
  const library = createLibraryService(() =>
    Promise.resolve({ kind: 'snapshot', courses, unreadable }),
  )
  const request = { offset: 10 }
  const before = await pageFor(library, request)
  expect(before).toMatchObject({ total: 11, offset: 10, limit: 5, hasMore: false })
  expect(before.items.map(({ courseId }) => courseId)).toEqual(['10'])

  courses = pagedCourses.slice(0, -1)
  const after = await pageFor(library, request)
  expect(after).toMatchObject({ total: 10, offset: 5, limit: 5, hasMore: false })
  expect(after.items.map(({ courseId }) => courseId)).toEqual(['05', '06', '07', '08', '09'])
  expect(after.unreadable).toEqual([
    { courseId: 'damaged', title: 'Ёлка', problem: 'damaged' },
    { courseId: 'newer', title: null, problem: 'newer-version' },
  ])
  expect(await pageFor(library, { offset: 200 })).toEqual(after)
})

// Failure here changes the requested paging bounds and page metadata in library/service.ts.
test('preserves an in-range offset and reports that more results follow', async () => {
  const page = await pageFor(withCourses(pagedCourses), { offset: 3, limit: 1 })
  expect(page).toMatchObject({ total: 11, offset: 3, limit: 1, hasMore: true })
  expect(page.items.map(({ courseId }) => courseId)).toEqual(['03'])
})

// Failure here changes empty-page canonicalization in library/service.ts.
test('returns offset zero and the exact unreadable rows when there are no matches', async () => {
  expect(await pageFor(withCourses([]), { offset: 80, limit: 50 })).toEqual({
    items: [],
    total: 0,
    offset: 0,
    limit: 50,
    hasMore: false,
    unreadable: [
      { courseId: 'damaged', title: 'Ёлка', problem: 'damaged' },
      { courseId: 'newer', title: null, problem: 'newer-version' },
    ],
  })
})
