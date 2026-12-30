import { expect, test, vi } from 'vitest'

import {
  type LastPlaceRead,
  type LastPlaceRepository,
  LastPlaceService,
  type SaveLastPlacePorts,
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
  const entered = Promise.withResolvers<undefined>()
  const ack = Promise.withResolvers<{ kind: 'confirmed' }>()
  const manager: TransactionManager = {
    within(prepare, supplied) {
      expect(supplied).toBe(signal)
      expect(prepare()).toStrictEqual({ value, preserveAt })
      entered.resolve(undefined)
      return ack.promise
    },
  }
  const repository: LastPlaceRepository = { read: () => ({ kind: 'missing' }) }
  const service = new LastPlaceService(repository, manager)
  const settled = vi.fn()
  const saving = service.replace(value, preserveAt, signal).finally(settled)
  await entered.promise
  await new Promise<void>((resolve) => setImmediate(resolve))
  expect(settled).not.toHaveBeenCalled()
  ack.resolve({ kind: 'confirmed' })
  await expect(saving).resolves.toStrictEqual({ kind: 'confirmed' })
  await expect(new LastPlaceService(repository, cancelled).replace(value)).resolves.toStrictEqual({
    kind: 'cancelled',
  })
})

test.each(['confirmed', 'rejected'] as const)(
  'admits a repeat opening inside the course scope and waits for a %s acknowledgement',
  async (acknowledgement) => {
    const { courseId, stepId } = value
    const order: string[] = []
    const entered = Promise.withResolvers<undefined>()
    const ack = Promise.withResolvers<{ kind: 'confirmed' }>()
    const repository: LastPlaceRepository = {
      read(id) {
        expect(id).toBe(courseId)
        order.push('prior')
        return { kind: 'readable', value }
      },
    }
    const service = new LastPlaceService(repository, {
      within(prepare) {
        order.push('write')
        expect(prepare()).toStrictEqual({
          value: { courseId, stepId, openedAt: '2026-01-02T03:04:05.001Z' },
          preserveAt: undefined,
        })
        entered.resolve(undefined)
        return ack.promise
      },
    })
    const save = service.bindSave(
      {
        within(id, run) {
          expect(id).toBe(courseId)
          order.push('admitted')
          return run(new AbortController().signal)
        },
      },
      {
        subject(request) {
          expect(request).toStrictEqual({ courseId, stepId })
          order.push('subject')
          return Promise.resolve({
            kind: 'current',
            diagnostic: () => false,
          })
        },
        requireChange: () => {},
        now: () => '2026-01-02T03:04:04.000Z',
      },
    )
    const saving = save({ courseId, stepId })
    const settled = vi.fn()
    void saving.then(settled, settled)
    await entered.promise
    expect(order).toStrictEqual(['admitted', 'subject', 'prior', 'write'])
    await new Promise<void>((resolve) => setImmediate(resolve))
    expect(settled).not.toHaveBeenCalled()
    if (acknowledgement === 'rejected') {
      const failure = new Error('Deciding write rejected')
      ack.reject(failure)
      await expect(saving).rejects.toBe(failure)
    } else {
      ack.resolve({ kind: 'confirmed' })
      await expect(saving).resolves.toStrictEqual({
        kind: 'saved',
        value: { courseId, stepId, openedAt: '2026-01-02T03:04:05.001Z' },
      })
    }
    expect(order).toStrictEqual(['admitted', 'subject', 'prior', 'write'])
  },
)

const withinCourse: Parameters<LastPlaceService['bindSave']>[0] = {
  within: (_id, run) => run(new AbortController().signal),
}
const request = { courseId, stepId: value.stepId }
const current = { kind: 'current', diagnostic: () => false } as const
const closed = { kind: 'storage-unavailable', reason: 'not-open' } as const

test.each([
  { kind: 'course-not-found', courseId },
  { kind: 'course-deleting', courseId, cleanupFailed: true },
  { kind: 'module-not-prepared', courseId, moduleId: 'unfinished-module' },
  { kind: 'entity-not-found', entity: 'step', id: value.stepId },
] as const)('leaves the place untouched on $kind', async (refusal) => {
  const read = vi.fn<LastPlaceRepository['read']>()
  const within = vi.fn<TransactionManager['within']>()
  const save = new LastPlaceService({ read }, { within }).bindSave(withinCourse, {
    subject: () => Promise.resolve(refusal),
    requireChange: () => {},
    now: () => value.openedAt,
  })
  await expect(save(request)).resolves.toStrictEqual(refusal)
  expect(read).not.toHaveBeenCalled()
  expect(within).not.toHaveBeenCalled()
})

test.each([
  {
    prior: { kind: 'missing' },
    diagnostic: true,
    refusal: { kind: 'diagnostic-required', courseId },
  },
  {
    prior: { kind: 'missing' },
    diagnostic: 'record-damaged',
    refusal: {
      kind: 'content-unavailable',
      entity: 'course',
      id: courseId,
      reason: 'record-damaged',
    },
  },
  {
    prior: { kind: 'record-newer', version: 2, message: 'Update' },
    diagnostic: false,
    refusal: {
      kind: 'content-unavailable',
      entity: 'course',
      id: courseId,
      reason: 'record-newer',
    },
  },
  { prior: { kind: 'unavailable', reason: 'not-open' }, diagnostic: false, refusal: closed },
] as const)(
  'refuses $refusal.kind without entering the deciding write',
  async ({ prior, diagnostic, refusal }) => {
    const read = vi.fn<LastPlaceRepository['read']>().mockReturnValue(prior)
    const within = vi.fn<TransactionManager['within']>()
    const save = new LastPlaceService({ read }, { within }).bindSave(withinCourse, {
      subject: () => Promise.resolve({ kind: 'current', diagnostic: () => diagnostic }),
      requireChange: () => {},
      now: () => value.openedAt,
    })
    await expect(save(request)).resolves.toStrictEqual(refusal)
    if (diagnostic) expect(read).not.toHaveBeenCalled()
    expect(within).not.toHaveBeenCalled()
  },
)

test('validates the typed address before admission and preserves a damaged place only on replacement', async () => {
  const subject = vi.fn<SaveLastPlacePorts['subject']>().mockResolvedValue(current)
  const service = new LastPlaceService(
    { read: () => ({ kind: 'record-damaged' }) },
    {
      within(prepare) {
        expect(prepare()).toStrictEqual({ value, preserveAt: '2026-01-02T03:04:05.000Z' })
        return Promise.resolve({ kind: 'confirmed' })
      },
    },
  )
  const save = service.bindSave(withinCourse, {
    subject,
    requireChange: () => {},
    now: () => value.openedAt,
  })
  await expect(save({ courseId: 'invalid', stepId: 'invalid' })).resolves.toStrictEqual({
    kind: 'invalid-input',
    issues: [
      { path: 'courseId', reason: 'format', limit: null },
      { path: 'stepId', reason: 'format', limit: null },
    ],
  })
  expect(subject).not.toHaveBeenCalled()
  await expect(save(request)).resolves.toStrictEqual({ kind: 'saved', value })
})

// Failure changes last-place.ts: cancellation at either scope is not a deciding acknowledgement.
test('a cancelled write or closed course queue cannot confirm the opening', async () => {
  const subject = vi.fn<SaveLastPlacePorts['subject']>().mockResolvedValue(current)
  const service = new LastPlaceService({ read: () => ({ kind: 'missing' }) }, cancelled)
  const ports = { subject, requireChange: () => {}, now: () => value.openedAt }
  await expect(service.bindSave(withinCourse, ports)(request)).resolves.toStrictEqual(closed)
  expect(subject).toHaveBeenCalledExactlyOnceWith(request, expect.any(AbortSignal))
  subject.mockClear()

  const stopped = service.bindSave({ within: () => Promise.resolve(undefined) }, ports)
  await expect(stopped(request)).resolves.toStrictEqual(closed)
  const reason = new Error('Caller left before course admission')
  await expect(stopped(request, AbortSignal.abort(reason))).rejects.toBe(reason)
  expect(subject).not.toHaveBeenCalled()
})
