import { expect, test } from 'vitest'

import { selectShownChoiceIds } from '../../../packages/learn/src/host/practice/model/choice-variant.ts'

const exact = { kind: 'exact' } as const

const fixedSingle = {
  kind: 'single-choice',
  optionIds: ['d', 'a', 'c', 'b'],
  correctIds: ['c'],
  shownCount: null,
  shuffled: false,
  grading: exact,
} as const

test('shows every authored option in meaningful order by default', () => {
  expect(selectShownChoiceIds(fixedSingle, [])).toEqual(['d', 'a', 'c', 'b'])
})

test('includes the single correct ID in a restricted subset and preserves authored order', () => {
  expect(selectShownChoiceIds({ ...fixedSingle, shownCount: 2 }, [0, 0.9, 0.3])).toEqual(['c', 'b'])
})

test('never shows an all-wrong subset for exact multiple choice', () => {
  const input = {
    ...fixedSingle,
    kind: 'multiple-choice',
    correctIds: ['c', 'd'],
    shownCount: 2,
  } as const
  expect(selectShownChoiceIds(input, [0.9, 0.9, 0.9])).toEqual(['a', 'c'])
})

test('allows more than one correct option in an exact multiple-choice subset', () => {
  const input = {
    ...fixedSingle,
    kind: 'multiple-choice',
    correctIds: ['a', 'c'],
    shownCount: 3,
  } as const
  expect(selectShownChoiceIds(input, [0.9, 0.9, 0.9])).toEqual(['a', 'c', 'b'])
})

test('keeps exactly the declared number of correct parts in a restricted subset', () => {
  const shownIds = selectShownChoiceIds(
    {
      ...fixedSingle,
      kind: 'multiple-choice',
      correctIds: ['a', 'b', 'c'],
      shownCount: 3,
      grading: { kind: 'per-part', maxPoints: 4, pointsPerPart: 2 },
    },
    [0.9, 0.9, 0.9],
  )
  expect(shownIds).toEqual(['d', 'a', 'b'])
})

test('shuffles a chosen subset independently of the key and authored order', () => {
  const shuffled = {
    ...fixedSingle,
    kind: 'multiple-choice',
    correctIds: ['a', 'b'],
    shownCount: 3,
    shuffled: true,
    grading: { kind: 'per-part', maxPoints: 4, pointsPerPart: 2 },
  } as const
  const entropy = [0.9, 0.9, 0.9, 0, 0.5]
  expect(selectShownChoiceIds(shuffled, entropy)).toEqual(['b', 'c', 'a'])
  expect(
    selectShownChoiceIds(
      { ...shuffled, optionIds: ['a', 'b', 'd', 'c'], correctIds: ['a', 'c'] },
      entropy,
    ),
  ).toEqual(['b', 'c', 'a'])
})

test('shuffles all options when no subset is configured', () => {
  const input = { ...fixedSingle, shuffled: true }
  expect(selectShownChoiceIds(input, [0, 0.9, 0.3])).toEqual(['b', 'd', 'c', 'a'])
  expect(selectShownChoiceIds(input, [0.9, 0.9, 0.9])).toEqual(['a', 'b', 'c', 'd'])
})

const perPart = { kind: 'per-part', maxPoints: 4, pointsPerPart: 2 } as const

const multiple = { ...fixedSingle, kind: 'multiple-choice', correctIds: ['a', 'c'] } as const

test.each([
  ['explicit count of one', { ...fixedSingle, shownCount: 1 }],
  ['default count with a singleton authored list', { ...fixedSingle, optionIds: ['c'] }],
] as const)('rejects fewer than two shown options: %s', (_label, input) => {
  expect(() => selectShownChoiceIds(input, [0.5, 0.5, 0.5])).toThrow('Invalid shown choice count')
})

test.each([
  ['oversized shown count', { ...fixedSingle, shownCount: 5 }],
  ['zero shown count', { ...fixedSingle, shownCount: 0 }],
  ['fractional shown count', { ...fixedSingle, shownCount: 1.5 }],
  ['duplicate authored ID', { ...fixedSingle, optionIds: ['a', 'a', 'c'] }],
  ['foreign correct ID', { ...multiple, correctIds: ['a', 'foreign'] }],
  ['duplicate correct ID', { ...multiple, correctIds: ['a', 'a'] }],
  ['missing correct ID', { ...multiple, correctIds: [] }],
  ['more than one correct ID for single choice', { ...fixedSingle, correctIds: ['a', 'c'] }],
  ['per-part scoring for single choice', { ...fixedSingle, grading: perPart }],
  [
    'insufficient correct options',
    { ...multiple, correctIds: ['a'], shownCount: 3, grading: perPart },
  ],
  [
    'insufficient wrong options',
    { ...multiple, correctIds: ['a', 'b', 'c', 'd'], shownCount: 3, grading: perPart },
  ],
  [
    'more required parts than shown options',
    {
      ...multiple,
      correctIds: ['a', 'b', 'c'],
      shownCount: 2,
      grading: { ...perPart, maxPoints: 6 },
    },
  ],
  [
    'all shown with too many correct options',
    { ...multiple, correctIds: ['a', 'b', 'c'], grading: perPart },
  ],
  ['non-integral part count', { ...multiple, grading: { ...perPart, maxPoints: 3 } }],
  ['zero points per part', { ...multiple, grading: { ...perPart, pointsPerPart: 0 } }],
  ['fractional points per part', { ...multiple, grading: { ...perPart, pointsPerPart: 2.5 } }],
  ['zero required parts', { ...multiple, grading: { ...perPart, maxPoints: 0 } }],
] as const)('rejects invalid choice configuration: %s', (_label, input) => {
  expect(() => selectShownChoiceIds(input, [0.5, 0.5, 0.5])).toThrow(RangeError)
})

test.each([
  ['missing', []],
  ['negative', [-0.1]],
  ['upper bound', [1]],
  ['not a number', [NaN]],
] as const)('rejects unusable entropy: %s', (_label, entropy) => {
  expect(() => selectShownChoiceIds({ ...fixedSingle, shuffled: true }, entropy)).toThrow(
    RangeError,
  )
})
