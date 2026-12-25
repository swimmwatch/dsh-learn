import { expect, test } from 'vitest'

import { parseLastPlaceRecord } from '../../../packages/learn/src/host/reading/storage/last-place-record.ts'

const lastPlace = {
  courseId: '3f0e5c1a-3d91-4dae-a379-03eae506908a',
  stepId: 'cb5f4506-8ca1-401b-bd84-06e166fbcb73',
  openedAt: '2026-12-24T10:15:30.001Z',
}

test('preserves the full last place for its course key', () => {
  expect(parseLastPlaceRecord(lastPlace.courseId, lastPlace)).toStrictEqual(lastPlace)
})

test('rejects a last place stored under a different course key', () => {
  expect(parseLastPlaceRecord('924ae1c2-56fe-4277-9eec-8bf6c5a873ab', lastPlace)).toBeUndefined()
})

test.each([
  ['a missing course', { stepId: lastPlace.stepId, openedAt: lastPlace.openedAt }],
  ['a missing step', { courseId: lastPlace.courseId, openedAt: lastPlace.openedAt }],
  ['a missing opening time', { courseId: lastPlace.courseId, stepId: lastPlace.stepId }],
  ['foreign fields', { courseId: lastPlace.courseId, sessionId: lastPlace.stepId }],
  ['an extra field', { ...lastPlace, sessionId: lastPlace.stepId }],
  ['a non-object value', null],
  ['a numeric opening time', { ...lastPlace, openedAt: 1798107330001 }],
  ['an invalid step ID', { ...lastPlace, stepId: 'chapter-1' }],
  ['an uppercase step ID', { ...lastPlace, stepId: 'CB5F4506-8CA1-401B-BD84-06E166FBCB73' }],
  ['an impossible calendar date', { ...lastPlace, openedAt: '2026-02-29T10:15:30.001Z' }],
  ['a time without milliseconds', { ...lastPlace, openedAt: '2026-12-24T10:15:30Z' }],
  ['a time with an offset', { ...lastPlace, openedAt: '2026-12-24T10:15:30.001+00:00' }],
])('rejects %s', (_description, value) => {
  expect(parseLastPlaceRecord(lastPlace.courseId, value)).toBeUndefined()
})

test('rejects an invalid course ID even when it matches the key', () => {
  expect(parseLastPlaceRecord('course', { ...lastPlace, courseId: 'course' })).toBeUndefined()
})
