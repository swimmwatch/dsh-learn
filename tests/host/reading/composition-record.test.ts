import { expect, test } from 'vitest'

import { parseModuleCompositionRecord } from '../../../packages/learn/src/host/reading/storage/composition-record.ts'

const courseId = '3f0e5c1a-3d91-4dae-a379-03eae506908a'
const moduleId = 'c0d0e64f-d85a-4463-9bc5-fa266db90e1b'
const step = {
  stepId: 'cb5f4506-8ca1-401b-bd84-06e166fbcb73',
  stepVersion: 4,
  presentationRevision: 0,
  checkVersion: null,
  learnerActions: [2, 0],
}
const lesson = {
  lessonId: '924ae1c2-56fe-4277-9eec-8bf6c5a873ab',
  title: 'Patterns',
  steps: [step],
}
const anotherStep = { ...step, stepId: '051755e3-1faf-4442-adcf-32438a82d420', checkVersion: 3 }
const anotherLesson = {
  ...lesson,
  lessonId: 'f58d0eeb-babf-4e31-8607-521fab44aa92',
  title: 'Examples',
  steps: [anotherStep, { ...step, stepId: 'ff979a85-abdf-4246-9558-810f657ea9fa' }],
}
const key = `${courseId}/${moduleId}/2`
const composition = {
  courseId,
  moduleId,
  compositionNumber: 2,
  planVersion: 5,
  lessons: [lesson, anotherLesson],
  reason: 'proposed-change',
  operationId: null,
  createdAt: '2026-12-24T10:15:30.001Z',
}

test('preserves ordered lessons and exact content and check references', () => {
  expect(parseModuleCompositionRecord(key, composition)).toStrictEqual(composition)
  expect(parseModuleCompositionRecord(`${courseId}/${moduleId}/5`, composition)).toBeUndefined()
})

test('requires an operation ID for first preparation', () => {
  const firstPreparation = { ...composition, reason: 'first-preparation' }
  expect(parseModuleCompositionRecord(key, firstPreparation)).toBeUndefined()
  const withOperation = { ...firstPreparation, operationId: '913caaf3-3be5-4c9e-b9a8-c2e38c06d5c6' }
  expect(parseModuleCompositionRecord(key, withOperation)).toStrictEqual(withOperation)
})

test.each([
  ['empty lesson list', []],
  ['empty step list', [{ ...lesson, steps: [] }]],
  ['duplicate lesson ID', [lesson, { ...anotherLesson, lessonId: lesson.lessonId }]],
  ['duplicate step ID in one lesson', [{ ...lesson, steps: [step, { ...step, stepVersion: 5 }] }]],
  ['duplicate step ID across lessons', [lesson, { ...anotherLesson, steps: [step] }]],
  ['foreign lesson field', [{ ...lesson, moduleId }]],
])('rejects a composition with %s', (_description, lessons) => {
  expect(parseModuleCompositionRecord(key, { ...composition, lessons })).toBeUndefined()
})
