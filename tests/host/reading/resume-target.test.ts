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
  [[], undefined, undefined, { kind: 'program', reason: 'nothing-prepared' }],
  [modules, undefined, undefined, { kind: 'step', stepId: 'start', reason: 'first-step' }],
  [modules, 'saved', undefined, { kind: 'step', stepId: 'saved', reason: 'last-place' }],
  [
    modules,
    'gone',
    { moduleId: 'gone', lessonId: 'moved-lesson' },
    { kind: 'step', stepId: 'saved', reason: 'step-removed' },
  ],
  [
    modules,
    'gone',
    { moduleId: 'module-two', lessonId: 'gone' },
    { kind: 'step', stepId: 'second-start', reason: 'lesson-removed' },
  ],
  [
    modules,
    'gone',
    { moduleId: 'gone', lessonId: 'gone' },
    { kind: 'program', reason: 'module-removed' },
  ],
  [modules, 'unproved', undefined, { kind: 'step', stepId: 'start', reason: 'first-step' }],
  [
    modules,
    'gone',
    { moduleId: 'unprepared', lessonId: 'gone' },
    { kind: 'step', stepId: 'start', reason: 'first-step' },
  ],
] as const)(
  'uses only supplied publication facts (%#)',
  (current, savedStepId, prior, expected) => {
    expect(
      resolveResumeTarget({
        awaitingDiagnostic: false,
        modules: current,
        savedStepId,
        ancestors: () => prior,
      }),
    ).toEqual(expected)
  },
)
