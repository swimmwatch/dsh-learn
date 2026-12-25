import { expect, test } from 'vitest'

import { parsePlanVersionRecord } from '../../../packages/learn/src/host/authoring/index.ts'

const courseId = '3f0e5c1a-3d91-4dae-a379-03eae506908a'
const material = { materialId: '913caaf3-3be5-4c9e-b9a8-c2e38c06d5c6', materialVersion: 2 }
const source = {
  ...material,
  resultNumber: 3,
  locator: { kind: 'page', label: 'Pages 1–3', start: 1, end: 3 },
  fragmentKind: 'verbatim',
}
const firstModule = {
  moduleId: 'c0d0e64f-d85a-4463-9bc5-fa266db90e1b',
  title: 'Patterns',
  learnerActions: ['Identify a pattern'],
  topics: ['Repetition'],
  prerequisites: [],
  sources: [source],
  fromModelKnowledge: false,
  expectedPractice: 'Name a pattern',
  workload: { minHours: 0.5, maxHours: 1.5 },
  weightPercent: 40,
  maxPoints: 0,
  execution: { required: false, languages: [] },
}
const secondModule = {
  ...firstModule,
  moduleId: 'f58d0eeb-babf-4e31-8607-521fab44aa92',
  title: 'Apply patterns',
  sources: [],
  fromModelKnowledge: true,
  weightPercent: 60,
  maxPoints: 8,
  execution: { required: true, languages: ['C++'] },
}
const plan = {
  courseId,
  planVersion: 1,
  modules: [firstModule, secondModule],
  materials: [material],
  rules: { passThreshold: 8, attemptLimit: null, countingRule: 'best' },
  courseTexts: {
    title: 'Patterns',
    shortDescription: null,
    description: { about: '', outcomes: '', audience: '', prerequisites: '', learningFlow: '' },
  },
  summary: {
    learnerWords: 'Synthetic goal',
    observations: '',
    assumptions: '',
    unverified: '',
    planImpact: '',
  },
  limitations: ['One format'],
  coverage: [
    { materialId: material.materialId, topic: 'Repetition', included: true, reason: 'Goal' },
  ],
  withoutFullBase: true,
  createdAt: '2026-03-21T11:00:00.000Z',
}
const key = `${courseId}/1`

test('preserves the full course-owned plan and its versioned sources', () => {
  expect(parsePlanVersionRecord(key, plan)).toStrictEqual(plan)
})

test.each([
  ['no modules', { modules: [] }],
  [
    'duplicate module IDs',
    { modules: [firstModule, { ...secondModule, moduleId: firstModule.moduleId }] },
  ],
  [
    'weights not summing to 100',
    { modules: [firstModule, { ...secondModule, weightPercent: 59 }] },
  ],
  [
    'fractional weight',
    {
      modules: [
        { ...firstModule, weightPercent: 39.5 },
        { ...secondModule, weightPercent: 60.5 },
      ],
    },
  ],
  ['zero total points', { modules: [firstModule, { ...secondModule, maxPoints: 0 }] }],
  ['fractional maximum', { modules: [firstModule, { ...secondModule, maxPoints: 8.5 }] }],
  ['threshold above the total', { rules: { ...plan.rules, passThreshold: 9 } }],
])('rejects a plan with %s', (_description, fields) => {
  expect(parsePlanVersionRecord(key, { ...plan, ...fields })).toBeUndefined()
})

test.each([
  ['no source or model knowledge', { sources: [] }],
  ['reversed workload', { workload: { minHours: 2, maxHours: 1 } }],
  ['negative workload', { workload: { minHours: -1, maxHours: 1 } }],
  ['required execution without languages', { execution: { required: true, languages: [] } }],
  ['languages for unrequired execution', { execution: { required: false, languages: ['C++'] } }],
])('rejects a module with %s', (_description, fields) => {
  const modules = [{ ...firstModule, ...fields }, secondModule]
  expect(parsePlanVersionRecord(key, { ...plan, modules })).toBeUndefined()
})

function planWithLocator(locator: Record<string, unknown>, fields: Record<string, unknown> = {}) {
  const sources = [{ ...source, ...fields, locator }]
  return { ...plan, modules: [{ ...firstModule, sources }, secondModule] }
}

test.each([
  ['page', 1, 1],
  ['section', 1, 2],
  ['step', 2, 2],
  ['time', 0, 0.5],
  ['whole', null, null],
  ['unknown', null, null],
])('preserves a %s source locator', (kind, start, end) => {
  const snapshot = planWithLocator(
    { kind, label: 'Location', start, end },
    { resultNumber: null, fragmentKind: 'derived' },
  )
  expect(parsePlanVersionRecord(key, snapshot)).toStrictEqual(snapshot)
})

test.each([
  ['reversed pages', { kind: 'page', start: 3, end: 1 }],
  ['zero section', { kind: 'section', start: 0, end: 2 }],
  ['fractional step', { kind: 'step', start: 1.5, end: 2 }],
  ['missing bound', { kind: 'page', start: null, end: 2 }],
  ['empty time interval', { kind: 'time', start: 1, end: 1 }],
  ['negative time', { kind: 'time', start: -1, end: 1 }],
  ['bounds for whole material', { kind: 'whole', start: 1, end: 2 }],
  ['one bound for unknown location', { kind: 'unknown', start: null, end: 2 }],
])('rejects a locator with %s', (_description, fields) => {
  expect(
    parsePlanVersionRecord(key, planWithLocator({ ...source.locator, ...fields })),
  ).toBeUndefined()
})

test('rejects a later plan proposed without the full knowledge base', () => {
  const snapshot = { ...plan, planVersion: 2, withoutFullBase: true }
  expect(parsePlanVersionRecord(`${courseId}/2`, snapshot)).toBeUndefined()
})

test('preserves a later snapshot with explicit null proposals', () => {
  const snapshot = {
    ...plan,
    planVersion: 2,
    courseTexts: null,
    summary: null,
    withoutFullBase: false,
  }
  expect(parsePlanVersionRecord(`${courseId}/2`, snapshot)).toStrictEqual(snapshot)
})

test.each([
  '5633f003-4e51-46aa-9eb3-67aebda90979/1',
  `${courseId}/2`,
  `${courseId}/01`,
  `${key}/extra`,
])('rejects a mismatched or noncanonical key %s', (otherKey) => {
  expect(parsePlanVersionRecord(otherKey, plan)).toBeUndefined()
})

test.each([
  ['missing summary', { ...plan, summary: undefined }],
  ['foreign course field', { ...plan, currentPlanVersion: 1 }],
  ['string version', { ...plan, planVersion: '1' }],
  ['foreign module field', { ...plan, modules: [{ ...firstModule, courseId }, secondModule] }],
  [
    'missing course description field',
    { ...plan, courseTexts: { ...plan.courseTexts, description: { about: '' } } },
  ],
  ['extra coverage field', { ...plan, coverage: [{ ...plan.coverage[0], materialVersion: 2 }] }],
  ['extra locator field', planWithLocator({ ...source.locator, courseId })],
  ['foreign source field', planWithLocator(source.locator, { courseId })],
  ['unsupported fragment kind', planWithLocator(source.locator, { fragmentKind: 'excerpt' })],
  ['string result number', planWithLocator(source.locator, { resultNumber: '3' })],
])('rejects a snapshot with %s', (_description, snapshot) => {
  expect(parsePlanVersionRecord(key, snapshot)).toBeUndefined()
})
