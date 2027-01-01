import { expect, test } from 'vitest'

import {
  type CourseListFacts,
  projectCourseListItem,
  sectionFor,
} from '../../../packages/learn/src/host/library/index.ts'

const course = {
  state: 'active',
  courseId: '51673b19-052a-4b6a-9c25-000000000001',
  title: 'Geometry',
  shortDescription: null,
  createdAt: '2026-01-02T03:04:05.000Z',
  origin: 'created',
  lastActivityAt: null,
  modules: [{ maxPoints: 12, prepared: { lessons: 1, steps: 2 } }],
  score: 0,
  passThreshold: 7,
  progressPercent: 0,
  awaitingDiagnostic: false,
} satisfies Extract<CourseListFacts, { state: 'active' }>

test.each([
  { score: 6, progressPercent: 100, section: 'in-progress', passed: false, canContinue: true },
  { score: 7, progressPercent: 30, section: 'completed', passed: true, canContinue: true },
  { score: 8, progressPercent: 0, section: 'completed', passed: true, canContinue: true },
  { score: 8, progressPercent: 100, section: 'completed', passed: true, canContinue: false },
])(
  'uses score $score and threshold rather than $progressPercent% progress for the section',
  (value) => {
    const { score, progressPercent, section, passed, canContinue } = value
    const facts = { ...course, score, progressPercent }
    expect(sectionFor(facts)).toBe(section)
    expect(projectCourseListItem(facts)).toMatchObject({
      section,
      metrics: { score, progressPercent, passThreshold: 7, passed, thresholdReachable: true },
      canContinue,
    })
  },
)

test('recomputes a lost pass without resetting points or material progress', () => {
  const changedThreshold = { ...course, score: 7, passThreshold: 8, progressPercent: 35 }
  expect(projectCourseListItem(changedThreshold)).toMatchObject({
    section: 'in-progress',
    metrics: { score: 7, progressPercent: 35, passThreshold: 8, passed: false },
  })
})

// A failure changes library/model.ts; a passing score is not a diagnostic outcome.
test('does not use a passing score as a substitute for the diagnostic', () => {
  expect(
    projectCourseListItem({ ...course, origin: 'package', score: 9, awaitingDiagnostic: true }),
  ).toMatchObject({
    metrics: { passed: true },
    awaitingDiagnostic: true,
    canContinue: false,
  })
})

// Failure changes model.ts: a caption is not a second result or a continuation rule.
test('preserves a confirmed opening and completed lesson independently of material and points', () => {
  const lesson = { moduleId: 'module', lessonId: 'lesson', number: '2.1', title: 'Angles' }
  expect(
    projectCourseListItem({
      ...course,
      score: 8,
      progressPercent: 35,
      lastActivityAt: '2026-03-04T05:06:07.008Z',
      currentLesson: { lesson, completedSteps: 2, totalSteps: 2, nextLessonTitle: 'Triangles' },
    }),
  ).toMatchObject({
    createdAt: '2026-01-02T03:04:05.000Z',
    lastActivityAt: '2026-03-04T05:06:07.008Z',
    currentLesson: {
      lesson: { moduleId: 'module', lessonId: 'lesson', number: '2.1', title: 'Angles' },
      completedSteps: 2,
      totalSteps: 2,
      nextLessonTitle: 'Triangles',
    },
    section: 'completed',
    metrics: { score: 8, maxScore: 12, progressPercent: 35, passed: true },
    canContinue: true,
  })
})
