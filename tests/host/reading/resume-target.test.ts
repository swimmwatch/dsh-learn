import { expect, test } from 'vitest'

import { resolveResumeTarget } from '../../../packages/learn/src/host/reading/model/resume-target.ts'

// Failure changes the confirmed target resolver, not the library ordering or progress rules.
test('diagnostic waiting leads to the program rather than a material read', () => {
  expect(resolveResumeTarget({ awaitingDiagnostic: true })).toEqual({
    kind: 'program',
    reason: 'awaiting-diagnostic',
  })
})

const modules = [
  { moduleId: 'unprepared', lessons: null },
  { moduleId: 'module-one', lessons: [{ lessonId: 'first', steps: [{ stepId: 'start' }] }] },
  {
    moduleId: 'module-two',
    lessons: [
      { lessonId: 'second', steps: [{ stepId: 'second-start' }] },
      { lessonId: 'moved-lesson', steps: [{ stepId: 'saved', completed: true }] },
    ],
  },
]

test.each([
  [[], undefined, { kind: 'program', reason: 'nothing-prepared' }],
  [modules, undefined, { kind: 'step', stepId: 'start', reason: 'first-step' }],
  [
    modules,
    { kind: 'current', stepId: 'saved' },
    { kind: 'step', stepId: 'saved', reason: 'last-place' },
  ],
  [
    modules,
    { kind: 'removed', ancestors: { moduleId: 'gone', lessonId: 'moved-lesson' } },
    { kind: 'step', stepId: 'saved', reason: 'step-removed' },
  ],
  [
    modules,
    { kind: 'removed', ancestors: { moduleId: 'module-two', lessonId: 'gone' } },
    { kind: 'step', stepId: 'second-start', reason: 'lesson-removed' },
  ],
  [
    modules,
    { kind: 'removed', ancestors: { moduleId: 'gone', lessonId: 'gone' } },
    { kind: 'program', reason: 'module-removed' },
  ],
  [modules, { kind: 'removed' }, { kind: 'step', stepId: 'start', reason: 'first-step' }],
  [
    modules,
    { kind: 'removed', ancestors: { moduleId: 'unprepared', lessonId: 'gone' } },
    { kind: 'module-not-prepared', courseId: 'course-a', moduleId: 'unprepared' },
  ],
] as const)('uses only supplied publication facts (%#)', (current, saved, expected) => {
  expect(
    resolveResumeTarget({
      awaitingDiagnostic: false,
      courseId: 'course-a',
      modules: current,
      saved,
    }),
  ).toEqual(expected)
})
