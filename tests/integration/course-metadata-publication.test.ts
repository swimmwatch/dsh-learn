import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { ChangeCourse } from '../../packages/learn/src/host/authoring/service/change-course.ts'
import { bindCourseChanges } from '../../packages/learn/src/host/authoring/storage/course-inventory.ts'
import { createCoursePublication } from '../../packages/learn/src/host/authoring/storage/course-publication.ts'
import { recoverCourseChanges } from '../../packages/learn/src/host/authoring/storage/recover-course-changes.ts'
import { bindCourseRecords } from '../../packages/learn/src/host/library/index.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { type Context, withNativeStore } from './fixtures/native-store.ts'

type Store = Parameters<typeof recoverCourseChanges>[0]
const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const otherId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const createdAt = '2026-01-02T03:04:05.000Z'
const sessionId = 'fixture-session'
const generation = { kind: 'current' } as const
const courseRow = (id: string, title: string, changeNumber: number) => ({
  v: 1,
  owner: id,
  data: {
    courseId: id,
    title,
    shortDescription: null,
    description: null,
    iconFileId: null,
    origin: { kind: 'created' },
    state: 'draft',
    currentPlanVersion: null,
    currentCompositions: [],
    preferences: null,
    mainSessionId: null,
    lastPackageVersion: 0,
    rules: null,
    changeNumber,
    createdAt,
    creationKey: 'fixture-course',
    deletion: null,
  },
})
const changeRow = (id: string, changeNumber: number, title: string) => ({
  v: 1,
  owner: id,
  data: {
    courseId: id,
    changeNumber,
    planVersion: null,
    compositions: [],
    removedModuleIds: [],
    rulesBefore: null,
    rulesAfter: null,
    regradedSubmissionIds: [],
    acceptedMaterials: [],
    infoChanges: [{ field: 'title', value: title }],
    basis: { kind: 'direct-request', sessionId },
    createdAt,
  },
})
const before = courseRow(courseId, 'Geometry', 1)
const prior = changeRow(courseId, 1, 'Geometry')
const other = courseRow(otherId, 'Algebra', 1)
const rename = { courseId, title: 'Topology', expectedBasis: 1, sessionId, createdAt }

async function temporaryDatabase(onTestFinished: (cleanup: () => Promise<void>) => void) {
  const directory = await mkdtemp(join(tmpdir(), 'dsh-learn-publication-'))
  onTestFinished(() => rm(directory, { recursive: true, force: true }))
  return async (exercise: (store: Store, context: Context) => void | Promise<void>) => {
    await withNativeStore(join(directory, 'fixture.sqlite'), async (facility, context) => {
      const store = await facility.open(nativeDomain)
      try {
        await exercise(store, context)
      } finally {
        await store.close()
      }
    })
  }
}

async function seed(store: Store) {
  await store.table('courses').put(courseId, before)
  await store.table('courses').put(otherId, other)
  await store.table('course_changes').put(`${courseId}/1`, prior)
}

function publication(store: Store, mayChange = true) {
  const ignore = () => {}
  const writer = createRecordWriter(store, createGenerationFence(generation), (id) => [
    bindCourseRecords(store, ignore).course(id),
    bindCourseChanges(store, ignore).course(id),
  ])
  return createCoursePublication(writer, { canChangeCourse: () => mayChange }, () => true)
}

test('publishes the deciding course after its change and keeps history on SQLite reopen', async ({
  onTestFinished,
}) => {
  const open = await temporaryDatabase(onTestFinished)
  await open(async (store, context) => {
    await seed(store)
    const order: string[] = []
    const unsubscribe = context.on('domain/changed', ({ table }) => {
      order.push(table)
    })
    const queue = new CourseWriteQueue()
    try {
      const service = new ChangeCourse(publication(store), queue, (id, number) => {
        order.push(`confirmed ${id}/${String(number)}`)
      })
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'confirmed', changeNumber: 2 })
      expect(order).toEqual(['course_changes', 'courses', `confirmed ${courseId}/2`])
    } finally {
      unsubscribe()
      await queue.dispose()
    }
  })
  await open((store) => {
    expect(store.table('courses').get(courseId)).toEqual(courseRow(courseId, 'Topology', 2))
    expect(store.table('courses').get(otherId)).toEqual(other)
    expect(store.table('course_changes').get(`${courseId}/1`)).toEqual(prior)
    expect(store.table('course_changes').get(`${courseId}/2`)).toEqual(
      changeRow(courseId, 2, 'Topology'),
    )
  })
})

test('refuses a higher interrupted change across a number gap until numbered recovery', async ({
  onTestFinished,
}) => {
  const open = await temporaryDatabase(onTestFinished)
  const interrupted = changeRow(courseId, 3, 'Interrupted title')
  const unrelated = changeRow(otherId, 4, 'Unrelated title')
  await open(async (store) => {
    await seed(store)
    const changes = store.table('course_changes')
    const notices: number[] = []
    const queue = new CourseWriteQueue()
    const service = new ChangeCourse(publication(store), queue, (_, number) => {
      notices.push(number)
    })
    try {
      await changes.put(`${courseId}/3`, interrupted)
      await changes.put(`${otherId}/4`, unrelated)
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'interrupted-number' })
      expect(store.table('courses').get(courseId)).toEqual(before)
      expect(changes.get(`${courseId}/2`)).toBeUndefined()
      expect(changes.get(`${courseId}/3`)).toEqual(interrupted)
      expect(notices).toEqual([])

      await changes.put(`${courseId}/03`, interrupted)
      await expect(service.rename(rename)).rejects.toMatchObject({
        outcome: { kind: 'storage-unavailable', reason: 'not-open' },
      })
      expect(changes.get(`${courseId}/03`)).toEqual(interrupted)
      expect(notices).toEqual([])
      await changes.delete(`${courseId}/03`)

      const plans = store.table('plan_versions')
      const malformedPlanKey = `${courseId}/01`
      await plans.put(malformedPlanKey, { v: 1, owner: courseId, data: null })
      await expect(recoverCourseChanges(store, generation, courseId)).resolves.toBe(false)
      expect(changes.get(`${courseId}/3`)).toEqual(interrupted)
      expect(store.table('courses').get(courseId)).toEqual(before)
      await plans.delete(malformedPlanKey)

      await expect(recoverCourseChanges(store, generation, courseId)).resolves.toBe(true)
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'confirmed', changeNumber: 2 })
      expect(notices).toEqual([2])
    } finally {
      await queue.dispose()
    }
  })
  await open((store) => {
    const changes = store.table('course_changes')
    expect(store.table('courses').get(courseId)).toEqual(courseRow(courseId, 'Topology', 2))
    expect(changes.get(`${courseId}/1`)).toEqual(prior)
    expect(changes.get(`${courseId}/2`)).toEqual(changeRow(courseId, 2, 'Topology'))
    expect(changes.get(`${courseId}/3`)).toBeUndefined()
    expect(changes.get(`${otherId}/4`)).toEqual(unrelated)
    expect(store.table('courses').get(otherId)).toEqual(other)
  })
})

test('refuses stale and interrupted renames and reuses a number only after recovery', async ({
  onTestFinished,
}) => {
  const open = await temporaryDatabase(onTestFinished)
  const pending = changeRow(courseId, 2, 'Interrupted title')
  await open(async (store) => {
    const changes = store.table('course_changes')
    const confirmed: number[] = []
    const queue = new CourseWriteQueue()
    const service = new ChangeCourse(publication(store), queue, (_, number) => {
      confirmed.push(number)
    })
    try {
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'unavailable' })
      await expect(service.rename({ ...rename, courseId: 'invalid' })).resolves.toEqual({
        kind: 'unavailable',
      })
      await store.table('courses').put(courseId, null)
      await expect(service.rename(rename)).rejects.toMatchObject({
        outcome: { kind: 'content-unavailable', reason: 'record-damaged' },
      })
      await seed(store)
      const blocked = new ChangeCourse(publication(store, false), queue, () => {})
      await expect(blocked.rename(rename)).resolves.toEqual({ kind: 'unavailable' })
      await expect(service.rename({ ...rename, expectedBasis: 0 })).resolves.toEqual({
        kind: 'course-changed',
      })
      expect(changes.get(`${courseId}/2`)).toBeUndefined()
      await changes.put(`${courseId}/2`, pending)
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'interrupted-number' })
      expect(confirmed).toEqual([])
    } finally {
      await queue.dispose()
    }
  })
  await open(async (store) => {
    const changes = store.table('course_changes')
    expect(store.table('courses').get(courseId)).toEqual(before)
    expect(changes.get(`${courseId}/1`)).toEqual(prior)
    expect(changes.get(`${courseId}/2`)).toEqual(pending)
    await expect(recoverCourseChanges(store, generation, courseId)).resolves.toBe(true)
    expect(changes.get(`${courseId}/2`)).toBeUndefined()
    const queue = new CourseWriteQueue()
    try {
      const service = new ChangeCourse(publication(store), queue, () => {})
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'confirmed', changeNumber: 2 })
    } finally {
      await queue.dispose()
    }
  })
})
