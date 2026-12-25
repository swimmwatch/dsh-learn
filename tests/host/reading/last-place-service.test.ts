import { expect, test } from 'vitest'

import {
  type LastPlaceRead,
  type LastPlaceRepository,
  LastPlaceService,
  type TransactionManager,
} from '../../../packages/learn/src/host/reading/service/last-place.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const value = {
  courseId,
  stepId: 'c0d0e35d-6390-4617-9620-48b328448a38',
  openedAt: '2026-01-02T03:04:05.000Z',
}

const cancelled: TransactionManager = { within: () => Promise.resolve({ kind: 'cancelled' }) }

test('reads the requested course and returns the last place unchanged', () => {
  const repository: LastPlaceRepository = {
    read(requested) {
      expect(requested).toBe(courseId)
      return { kind: 'readable', value }
    },
  }
  expect(new LastPlaceService(repository, cancelled).read(courseId)).toStrictEqual({
    kind: 'readable',
    value,
  })
})

const unsuccessful: LastPlaceRead[] = [
  { kind: 'missing' },
  { kind: 'record-damaged' },
  { kind: 'record-newer', version: 2, message: 'Обновите DSH Learn до последней версии.' },
  { kind: 'unavailable', reason: 'not-open' },
]

test.each(unsuccessful)('preserves the $kind repository outcome', (outcome) => {
  const repository: LastPlaceRepository = { read: () => outcome }
  expect(new LastPlaceService(repository, cancelled).read(courseId)).toStrictEqual(outcome)
})

test('prepares one whole replacement and waits for the injected scope outcome', async () => {
  const { signal } = new AbortController()
  const preserveAt = '2026-01-03T03:04:05.000Z'
  const ack = Promise.withResolvers<{ kind: 'confirmed' }>()
  const manager: TransactionManager = {
    within(prepare, supplied) {
      expect(supplied).toBe(signal)
      expect(prepare()).toStrictEqual({ value, preserveAt })
      return ack.promise
    },
  }
  const repository: LastPlaceRepository = { read: () => ({ kind: 'missing' }) }
  const service = new LastPlaceService(repository, manager)
  const saving = service.replace(value, preserveAt, signal)
  expect(await Promise.race([saving, Promise.resolve('pending')])).toBe('pending')
  ack.resolve({ kind: 'confirmed' })
  await expect(saving).resolves.toStrictEqual({ kind: 'confirmed' })
  await expect(new LastPlaceService(repository, cancelled).replace(value)).resolves.toStrictEqual({
    kind: 'cancelled',
  })
})
