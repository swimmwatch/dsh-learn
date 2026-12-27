import { expect, test } from 'vitest'

import { parseCourseChangeRecord } from '../../../packages/learn/src/host/authoring/storage/course-change-record.ts'
import { bindCourseChanges } from '../../../packages/learn/src/host/authoring/storage/course-inventory.ts'

const courseId = 'c0d0e64f-d85a-4463-9bc5-fa266db90e1b'
const otherId = 'a4ad7cc2-b5ef-4f66-87de-0e22c14d1911'
const key = `${courseId}/2`
const emptyChange = {
  courseId,
  changeNumber: 2,
  planVersion: null,
  compositions: [],
  removedModuleIds: [],
  rulesBefore: null,
  rulesAfter: null,
  regradedSubmissionIds: [],
  acceptedMaterials: [],
  infoChanges: [],
  basis: { kind: 'direct-request', sessionId: 'session-1' },
  createdAt: '2026-12-24T10:15:30.001Z',
}
const rules = { passThreshold: 10, attemptLimit: null, countingRule: 'best' }
const pointer = { moduleId: otherId, compositionNumber: 1 }
const change = {
  ...emptyChange,
  planVersion: 3,
  compositions: [pointer],
  removedModuleIds: ['2e099cee-c4a9-4131-9e05-355e930cb719'],
  rulesBefore: { ...rules, attemptLimit: 2 },
  rulesAfter: rules,
  regradedSubmissionIds: [otherId],
  acceptedMaterials: [{ materialId: otherId, materialVersion: 1 }],
  infoChanges: [{ field: 'title', value: 'Geometry' }],
}

test.each([
  { planVersion: 3 },
  { compositions: [pointer] },
  { removedModuleIds: [otherId] },
  { rulesAfter: rules },
  { rulesBefore: rules, rulesAfter: { ...rules, passThreshold: 11 } },
  { rulesBefore: rules, rulesAfter: { ...rules, attemptLimit: 2 } },
  { rulesBefore: rules, rulesAfter: { ...rules, countingRule: 'last' } },
  { planVersion: 3, rulesBefore: rules, rulesAfter: { ...rules } },
  { regradedSubmissionIds: [otherId] },
  { acceptedMaterials: change.acceptedMaterials },
  { infoChanges: change.infoChanges },
])('accepts a change limited to %j', (update) => {
  const value = { ...emptyChange, ...update }
  expect(parseCourseChangeRecord(key, value)).toEqual(value)
})

test.each([
  emptyChange,
  {
    ...emptyChange,
    rulesBefore: rules,
    rulesAfter: { countingRule: 'best', attemptLimit: null, passThreshold: 10 },
  },
  { ...change, rulesAfter: null },
  { ...change, removedModuleIds: [pointer.moduleId] },
  { ...change, infoChanges: [...change.infoChanges, { field: 'title', value: 'Algebra' }] },
])('rejects a change with inconsistent contents: %#', (value) => {
  expect(parseCourseChangeRecord(key, value)).toBeUndefined()
})

const preferences = {
  language: 'en-US',
  detail: null,
  readingLanguages: ['ru'],
  exampleContext: null,
  formatLimits: { impossible: ['video'], inconvenient: [] },
}
const infoChanges = [
  { field: 'title', value: 'Functions' },
  { field: 'short-description', value: null },
  { field: 'description', value: null },
  { field: 'icon', value: otherId },
  { field: 'preferences', value: preferences },
]

test.each([
  { kind: 'confirmation', confirmationId: otherId, proposalId: courseId },
  { kind: 'preparation-request', operationId: otherId },
  { kind: 'direct-request', sessionId: 'native-session' },
  { kind: 'package-install', operationId: otherId },
])('accepts $kind with all course information variants', (basis) => {
  const value = { ...change, basis, infoChanges }
  expect(parseCourseChangeRecord(key, value)).toEqual(value)
})

test.each(Object.keys(change))('rejects a change record missing %s', (field) => {
  const incomplete = Object.fromEntries(Object.entries(change).filter(([name]) => name !== field))
  expect(parseCourseChangeRecord(key, incomplete)).toBeUndefined()
})

test.each([
  { courseId: otherId },
  { changeNumber: 3 },
  { planVersion: '3' },
  { compositions: [{ ...pointer, changeNumber: 2 }] },
  { acceptedMaterials: [{ materialId: otherId, materialVersion: 0 }] },
  { basis: { kind: 'confirmation', confirmationId: otherId } },
  { basis: { kind: 'direct-request', sessionId: 'session', operationId: otherId } },
  { basis: { kind: 'preparation-request', operationId: 'invalid' } },
  { basis: { kind: 'package-install', operationId: otherId, packageId: otherId } },
  { infoChanges: [{ field: 'title', value: null }] },
  { infoChanges: [{ field: 'description', value: { about: 'incomplete' } }] },
  { infoChanges: [{ field: 'short-description', value: null, oldValue: 'forbidden' }] },
  { infoChanges: [{ field: 'preferences', value: { ...preferences, extra: true } }] },
  { owner: courseId },
])('rejects a foreign or invalid change field: %j', (override) => {
  expect(parseCourseChangeRecord(key, { ...change, ...override })).toBeUndefined()
})

test('classifies course change rows by exact key, owner, version and payload', () => {
  const row = { v: 1, owner: courseId, data: change }
  const alias = `${courseId}/02`
  const uppercase = `${courseId.toUpperCase()}/2`
  const rows = new Map<string, unknown>([
    [key, row],
    [`${courseId}/3`, { ...row, owner: otherId, data: { ...change, changeNumber: 3 } }],
    [`${courseId}/4`, { ...row, v: 2, data: null }],
    [`${courseId}/5`, { ...row, data: change }],
    [`${courseId}/6`, { ...row, data: { ...change, changeNumber: 6 }, extra: true }],
    [alias, row],
    [uppercase, row],
  ])
  const reader = bindCourseChanges({ table: () => rows }, () => {})

  expect(reader.read(key)).toEqual({ kind: 'readable', owner: courseId, data: change })
  expect(reader.read(`${courseId}/1`)).toEqual({ kind: 'missing' })
  expect(reader.read(`${courseId}/4`)).toEqual({
    kind: 'unreadable',
    owner: courseId,
    problem: 'newer-version',
    version: 2,
  })
  for (const damaged of [`${courseId}/3`, `${courseId}/5`, `${courseId}/6`]) {
    expect(reader.read(damaged)).toEqual({
      kind: 'unreadable',
      owner: courseId,
      problem: 'damaged',
    })
  }
  for (const invalidKey of [alias, uppercase]) {
    expect(reader.read(invalidKey)).toEqual({ kind: 'unreadable', owner: null, problem: 'damaged' })
  }
})
