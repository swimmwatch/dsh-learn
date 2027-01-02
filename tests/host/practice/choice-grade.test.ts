import { expect, test } from 'vitest'

import { gradeChoice } from '../../../packages/learn/src/host/practice/model/choice-grade.ts'

const multipleExact = {
  kind: 'multiple-choice',
  shownIds: ['A', 'B', 'C'],
  correctIds: ['A', 'B'],
  maxPoints: 2,
  grading: { kind: 'exact' },
} as const

const multiplePerPart = {
  ...multipleExact,
  grading: { kind: 'per-part', pointsPerPart: 1 },
} as const

const singleExact = {
  kind: 'single-choice',
  shownIds: ['A', 'B'],
  correctIds: ['A'],
  maxPoints: 3,
  grading: { kind: 'exact' },
} as const

test('awards the maximum for a correct single choice', () => {
  expect(
    gradeChoice({ ...singleExact, answer: { kind: 'single-choice', optionIds: ['A'] } }),
  ).toEqual({
    kind: 'graded',
    verdict: 'correct',
    assessedBy: 'formal',
    success: true,
    points: 3,
    correctParts: null,
    message: null,
  })
})

test.each([
  { optionIds: ['B'], maxPoints: 3, points: 0, success: false, verdict: 'incorrect' },
  { optionIds: ['A'], maxPoints: 0, points: 0, success: true, verdict: 'correct' },
  { optionIds: ['B'], maxPoints: 0, points: 0, success: false, verdict: 'incorrect' },
])('grades valid single choice $optionIds at maximum $maxPoints', (row) => {
  expect(
    gradeChoice({
      ...singleExact,
      maxPoints: row.maxPoints,
      answer: { kind: 'single-choice', optionIds: row.optionIds },
    }),
  ).toEqual({
    kind: 'graded',
    verdict: row.verdict,
    assessedBy: 'formal',
    success: row.success,
    points: row.points,
    correctParts: null,
    message: null,
  })
})

test('refuses an empty answer of a different kind as a format error', () => {
  expect(
    gradeChoice({ ...singleExact, answer: { kind: 'multiple-choice', optionIds: [] } }),
  ).toEqual({
    kind: 'rejected',
    reason: 'answer-format',
    issues: [{ path: 'answer.kind', reason: 'format', limit: null }],
  })
})

test.each([singleExact, multipleExact])('refuses an empty $kind answer', (input) => {
  expect(gradeChoice({ ...input, answer: { kind: input.kind, optionIds: [] } })).toEqual({
    kind: 'rejected',
    reason: 'answer-empty',
    issues: [{ path: 'answer.optionIds', reason: 'empty', limit: null }],
  })
})

test('refuses more than one selected ID for single choice', () => {
  expect(
    gradeChoice({ ...singleExact, answer: { kind: 'single-choice', optionIds: ['A', 'B'] } }),
  ).toEqual({
    kind: 'rejected',
    reason: 'answer-format',
    issues: [{ path: 'answer.optionIds', reason: 'too-large', limit: 1 }],
  })
})

test('refuses an unshown single choice even if the private key contains it', () => {
  expect(
    gradeChoice({
      ...singleExact,
      correctIds: ['A', 'hidden'],
      answer: { kind: 'single-choice', optionIds: ['hidden'] },
    }),
  ).toEqual({
    kind: 'rejected',
    reason: 'answer-format',
    issues: [{ path: 'answer.optionIds.0', reason: 'unknown-value', limit: null }],
  })
})

test('refuses multiple choice with duplicate and unshown IDs and identifies both fields', () => {
  expect(
    gradeChoice({
      ...multipleExact,
      answer: { kind: 'multiple-choice', optionIds: ['A', 'A', 'not-shown'] },
    }),
  ).toEqual({
    kind: 'rejected',
    reason: 'answer-format',
    issues: [
      { path: 'answer.optionIds.1', reason: 'duplicate', limit: null },
      { path: 'answer.optionIds.2', reason: 'unknown-value', limit: null },
    ],
  })
})

test.each([
  { optionIds: ['A'], points: 0, success: false, verdict: 'incorrect' },
  { optionIds: ['B'], points: 0, success: false, verdict: 'incorrect' },
  { optionIds: ['C'], points: 0, success: false, verdict: 'incorrect' },
  { optionIds: ['A', 'B'], points: 2, success: true, verdict: 'correct' },
  { optionIds: ['A', 'C'], points: 0, success: false, verdict: 'incorrect' },
  { optionIds: ['B', 'C'], points: 0, success: false, verdict: 'incorrect' },
  { optionIds: ['A', 'B', 'C'], points: 0, success: false, verdict: 'incorrect' },
])('grades exact selection $optionIds with points only for set equality', (row) => {
  expect(
    gradeChoice({
      ...multipleExact,
      answer: { kind: 'multiple-choice', optionIds: row.optionIds },
    }),
  ).toEqual({
    kind: 'graded',
    verdict: row.verdict,
    assessedBy: 'formal',
    success: row.success,
    points: row.points,
    correctParts: null,
    message: null,
  })
})

test('accepts the exact shown subset in a different order with hidden correct IDs', () => {
  expect(
    gradeChoice({
      ...multipleExact,
      shownIds: ['C', 'A', 'B'],
      correctIds: ['hidden', 'A', 'B'],
      answer: { kind: 'multiple-choice', optionIds: ['B', 'A'] },
    }),
  ).toEqual({
    kind: 'graded',
    verdict: 'correct',
    assessedBy: 'formal',
    success: true,
    points: 2,
    correctParts: null,
    message: null,
  })
})

test('refuses empty multiple choice under per-part grading', () => {
  expect(
    gradeChoice({ ...multiplePerPart, answer: { kind: 'multiple-choice', optionIds: [] } }),
  ).toEqual({
    kind: 'rejected',
    reason: 'answer-empty',
    issues: [{ path: 'answer.optionIds', reason: 'empty', limit: null }],
  })
})

test.each([
  {
    optionIds: ['A'],
    points: 1,
    verdict: 'partial',
    success: false,
    correct: 1,
    message: 'верно 1 из 2',
  },
  {
    optionIds: ['B'],
    points: 1,
    verdict: 'partial',
    success: false,
    correct: 1,
    message: 'верно 1 из 2',
  },
  {
    optionIds: ['C'],
    points: 0,
    verdict: 'incorrect',
    success: false,
    correct: 0,
    message: 'верно 0 из 2, есть лишний вариант',
  },
  {
    optionIds: ['A', 'B'],
    points: 2,
    verdict: 'correct',
    success: true,
    correct: 2,
    message: 'верно 2 из 2',
  },
  {
    optionIds: ['A', 'C'],
    points: 0,
    verdict: 'incorrect',
    success: false,
    correct: 1,
    message: 'верно 1 из 2, есть лишний вариант',
  },
  {
    optionIds: ['B', 'C'],
    points: 0,
    verdict: 'incorrect',
    success: false,
    correct: 1,
    message: 'верно 1 из 2, есть лишний вариант',
  },
  {
    optionIds: ['A', 'B', 'C'],
    points: 0,
    verdict: 'incorrect',
    success: false,
    correct: 2,
    message: 'верно 2 из 2, есть лишний вариант',
  },
])('grades per-part selection $optionIds without returning any option IDs', (row) => {
  expect(
    gradeChoice({
      ...multiplePerPart,
      answer: { kind: 'multiple-choice', optionIds: row.optionIds },
    }),
  ).toEqual({
    kind: 'graded',
    verdict: row.verdict,
    assessedBy: 'formal',
    success: row.success,
    points: row.points,
    correctParts: { correct: row.correct, total: 2 },
    message: row.message,
  })
})

test('uses the declared points per part and ignores order and unshown key IDs', () => {
  expect(
    gradeChoice({
      ...multiplePerPart,
      shownIds: ['C', 'B', 'A', 'D'],
      correctIds: ['hidden', 'D', 'B', 'A'],
      maxPoints: 9,
      grading: { kind: 'per-part', pointsPerPart: 3 },
      answer: { kind: 'multiple-choice', optionIds: ['B', 'A'] },
    }),
  ).toEqual({
    kind: 'graded',
    verdict: 'partial',
    assessedBy: 'formal',
    success: false,
    points: 6,
    correctParts: { correct: 2, total: 3 },
    message: 'верно 2 из 3',
  })
})
