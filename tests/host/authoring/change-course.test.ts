import { expect, test } from 'vitest'

import { ChangeCourse } from '../../../packages/learn/src/host/authoring/service/change-course.ts'
import type { CoursePublication } from '../../../packages/learn/src/host/authoring/service/course-publication-port.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'

const request = {
  courseId: 'math',
  title: 'Geometry',
  sessionId: 'session',
  createdAt: '2026-01-02T03:04:05.000Z',
}

function fixture() {
  const numbers = new Map<string, number>()
  const candidates = new Set<string>()
  const writes: string[] = []
  const queue = new CourseWriteQueue()
  const repository: CoursePublication = {
    eligible: () => true,
    read: (id) => ({
      changeNumber: numbers.get(id) ?? 0,
      state: 'active',
      writeTitle: (_title, number) => {
        writes.push(`course:${id}:${String(number)}`)
        numbers.set(id, number)
        return Promise.resolve(true)
      },
    }),
    freeNumber: (id, number) => !candidates.has(`${id}:${String(number)}`),
    writeChange: ({ courseId }, number) => {
      candidates.add(`${courseId}:${String(number)}`)
      writes.push(`change:${courseId}:${String(number)}`)
      return Promise.resolve(true)
    },
  }
  return { repository, writes, queue }
}

test('serializes one course, checks a fresh basis, and does not block another course', async () => {
  const { repository, writes, queue } = fixture()
  const held = Promise.withResolvers<undefined>()
  const reached = Promise.withResolvers<undefined>()
  const write = repository.writeChange.bind(repository)
  repository.writeChange = async (input, number, signal) => {
    if (input.courseId === 'math' && number === 1) {
      reached.resolve(undefined)
      await held.promise
    }
    return write(input, number, signal)
  }
  const service = new ChangeCourse(repository, queue, () => {})
  const first = service.rename(request)
  await reached.promise
  const stale = service.rename({ ...request, expectedBasis: 0 })
  const unbased = service.rename(request)
  await expect(service.rename({ ...request, courseId: 'other' })).resolves.toEqual({
    kind: 'confirmed',
    changeNumber: 1,
  })
  held.resolve(undefined)
  await expect(first).resolves.toEqual({ kind: 'confirmed', changeNumber: 1 })
  await expect(stale).resolves.toEqual({ kind: 'course-changed' })
  await expect(unbased).resolves.toEqual({ kind: 'confirmed', changeNumber: 2 })
  expect(writes).toEqual([
    'change:other:1',
    'course:other:1',
    'change:math:1',
    'course:math:1',
    'change:math:2',
    'course:math:2',
  ])
})

test('cancels a queued request and stops between acknowledged writes', async () => {
  const { repository, writes, queue } = fixture()
  const reached = Promise.withResolvers<undefined>()
  const held = Promise.withResolvers<undefined>()
  const running = new AbortController()
  const queued = new AbortController()
  const write = repository.writeChange.bind(repository)
  repository.writeChange = async (input, number, signal) => {
    await write(input, number, signal)
    reached.resolve(undefined)
    await held.promise
    return true
  }
  const announcements: number[] = []
  const service = new ChangeCourse(repository, queue, (_, number) => {
    announcements.push(number)
  })
  const first = service.rename(request, running.signal)
  await reached.promise
  const second = service.rename(request, queued.signal)
  running.abort()
  queued.abort()
  held.resolve(undefined)
  await expect(first).resolves.toEqual({ kind: 'cancelled' })
  await expect(second).resolves.toEqual({ kind: 'cancelled' })
  expect(announcements).toEqual([])
  await expect(service.rename(request)).resolves.toEqual({ kind: 'interrupted-number' })
  expect(writes).toEqual(['change:math:1'])
})

test('waits for the deciding acknowledgement on disposal and releases before notifying', async () => {
  const { repository, queue } = fixture()
  const reached = Promise.withResolvers<undefined>()
  const ack = Promise.withResolvers<boolean>()
  const read = repository.read.bind(repository)
  repository.read = (id) => {
    const course = read(id)
    if (!course) return
    return {
      ...course,
      writeTitle() {
        reached.resolve(undefined)
        return ack.promise
      },
    }
  }
  const notices: number[] = []
  const service = new ChangeCourse(repository, queue, async (_, number) => {
    await queue.dispose()
    notices.push(number)
    throw new Error('Observer failed')
  })
  const first = service.rename(request)
  await reached.promise
  const queued = service.rename(request)
  const disposed = queue.dispose()
  expect(notices).toEqual([])
  ack.resolve(true)
  await disposed
  await expect(first).resolves.toEqual({ kind: 'confirmed', changeNumber: 1 })
  await expect(queued).resolves.toEqual({ kind: 'cancelled' })
  await expect(service.rename(request)).resolves.toEqual({ kind: 'cancelled' })
  expect(notices).toEqual([1])
})

test('refuses unsafe state and releases after an ordinary write failure', async () => {
  const { repository, writes, queue } = fixture()
  const service = new ChangeCourse(repository, queue, () => {})
  repository.eligible = () => false
  await expect(service.rename(request)).resolves.toEqual({ kind: 'unavailable' })
  repository.eligible = () => true
  repository.freeNumber = () => false
  await expect(service.rename(request)).resolves.toEqual({ kind: 'interrupted-number' })
  expect(writes).toEqual([])
  repository.freeNumber = () => true
  const write = repository.writeChange.bind(repository)
  repository.writeChange = () => Promise.reject(new Error('Write failed'))
  await expect(service.rename(request)).rejects.toThrow('Write failed')
  repository.writeChange = write
  await expect(service.rename(request)).resolves.toEqual({ kind: 'confirmed', changeNumber: 1 })
})

test('does not dispatch on blank title, exhausted numbering, or abort during fresh checks', async () => {
  const { repository, writes, queue } = fixture()
  const service = new ChangeCourse(repository, queue, () => {})
  await expect(service.rename({ ...request, title: '  ' })).resolves.toEqual({
    kind: 'invalid-title',
  })
  const read = repository.read.bind(repository)
  repository.read = (id) => {
    const course = read(id)
    if (course) return { ...course, changeNumber: Number.MAX_SAFE_INTEGER }
  }
  await expect(service.rename(request)).resolves.toEqual({ kind: 'unavailable' })
  repository.read = read
  const operation = new AbortController()
  repository.freeNumber = () => {
    operation.abort()
    return true
  }
  await expect(service.rename(request, operation.signal)).resolves.toEqual({ kind: 'cancelled' })
  expect(writes).toEqual([])
})
