import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { recoverCourseChanges } from '../../packages/learn/src/host/authoring/storage/recover-course-changes.ts'
import { bindCourseRecords } from '../../packages/learn/src/host/library/index.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const otherId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const stepId = '3043967c-6282-4e16-a52d-bf04cc036bcc'
const createdAt = '2026-01-02T03:04:05.000Z'
const current = { kind: 'current' } as const
const course = {
  v: 1,
  owner: courseId,
  data: {
    courseId,
    title: 'Geometry',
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
    changeNumber: 2,
    createdAt,
    creationKey: 'fixture-course',
    deletion: null,
  },
}
const change = (id: string, changeNumber: number) => ({
  v: 1,
  owner: id,
  data: {
    courseId: id,
    changeNumber,
    planVersion: 7,
    compositions: [],
    removedModuleIds: [],
    rulesBefore: null,
    rulesAfter: null,
    regradedSubmissionIds: [],
    acceptedMaterials: [],
    infoChanges: [],
    basis: { kind: 'direct-request', sessionId: 'fixture-session' },
    createdAt,
  },
})

const versionKeys = [
  ['plan_versions', `${courseId}/7`],
  ['compositions', `${courseId}/${stepId}/8`],
  ['step_contents', `${courseId}/${stepId}/9/0`],
] as const

async function temporaryPath(onTestFinished: (cleanup: () => Promise<void>) => void) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-changes-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  return join(root, 'fixture.sqlite')
}

test('removes only readable future changes and retains version keys across reopen', async ({
  onTestFinished,
}) => {
  const path = await temporaryPath(onTestFinished)
  await withNativeStore(path, async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put(courseId, course)
    for (const number of [1, 2, 3, 5])
      await store
        .table('course_changes')
        .put(`${courseId}/${String(number)}`, change(courseId, number))
    await store.table('course_changes').put(`${otherId}/3`, change(otherId, 3))
    for (const [table, key] of versionKeys) await store.table(table).put(key, null)
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(true)
    expect(store.table('course_changes').get(`${courseId}/3`)).toBeUndefined()
    expect(store.table('course_changes').get(`${courseId}/5`)).toBeUndefined()
    await store.close()

    const reopened = await facility.open(nativeDomain)
    await expect(recoverCourseChanges(reopened, current, courseId)).resolves.toBe(true)
    expect([...reopened.table('course_changes').entries()]).toEqual([
      [`${courseId}/1`, change(courseId, 1)],
      [`${courseId}/2`, change(courseId, 2)],
      [`${otherId}/3`, change(otherId, 3)],
    ])
    expect(reopened.table('courses').get(courseId)).toEqual(course)
    for (const [table, key] of versionKeys) expect(reopened.table(table).get(key)).toBeNull()
    await reopened.close()
  })
})

test('preserves damaged change rows and blocks only when their number is out of force', async ({
  onTestFinished,
}) => {
  await withNativeStore(await temporaryPath(onTestFinished), async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put(courseId, course)
    const changes = store.table('course_changes')
    const damaged = { v: 1, owner: courseId, data: 'unreadable-change' }
    await changes.put(`${courseId}/1`, damaged)
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(true)
    await changes.put(`${courseId}/3`, damaged)
    await changes.put(`${courseId}/4`, change(courseId, 4))
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(false)
    expect(changes.get(`${courseId}/1`)).toEqual(damaged)
    expect(changes.get(`${courseId}/3`)).toEqual(damaged)
    expect(changes.get(`${courseId}/4`)).toBeUndefined()
    expect(store.table('set_aside_records').size).toBe(0)
    await store.close()
  })
})

test('requires a readable authoritative course at the exact course key', async ({
  onTestFinished,
}) => {
  await withNativeStore(await temporaryPath(onTestFinished), async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put(otherId, {
      ...course,
      owner: otherId,
      data: { ...course.data, courseId: otherId },
    })
    const pending = change(courseId, 3)
    await store.table('course_changes').put(`${courseId}/3`, pending)
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(false)
    await store
      .table('courses')
      .put(courseId, { ...course, data: { ...course.data, courseId: otherId } })
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(false)
    expect(store.table('course_changes').get(`${courseId}/3`)).toEqual(pending)
    await store.close()
  })
})

test('blocks unknown generation, newer course rows and unknown scope without losing the prior view', async ({
  onTestFinished,
}) => {
  await withNativeStore(await temporaryPath(onTestFinished), async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put(courseId, course)
    const pending = change(courseId, 3)
    const changes = store.table('course_changes')
    await changes.put(`${courseId}/3`, pending)
    await expect(recoverCourseChanges(store, { kind: 'missing' }, courseId)).resolves.toBe(false)
    expect(changes.get(`${courseId}/3`)).toEqual(pending)

    const places = store.table('last_places')
    const newer = { v: 2, owner: courseId, data: null }
    await places.put(courseId, newer)
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(false)
    expect(places.get(courseId)).toEqual(newer)
    expect(changes.get(`${courseId}/3`)).toEqual(pending)
    await places.delete(courseId)

    await changes.put(`${otherId}/unscoped`, null)
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(false)
    expect(changes.get(`${otherId}/unscoped`)).toBeNull()
    expect(changes.get(`${courseId}/3`)).toEqual(pending)
    expect(bindCourseRecords(store, () => {}).read(courseId)).toEqual({
      kind: 'readable',
      owner: courseId,
      data: course.data,
    })
    await store.close()
  })
})

const preserved = {
  v: 1,
  owner: courseId,
  data: {
    setAsideId: stepId,
    table: 'last_places',
    key: courseId,
    raw: 'damaged last place',
    problem: 'damaged',
    at: createdAt,
  },
}

test.for([
  { caseName: 'readable preservation', key: stepId, row: preserved, safe: true },
  {
    caseName: 'newer preservation for this course',
    key: stepId,
    row: { v: 2, owner: courseId, data: null },
    safe: false,
  },
  {
    caseName: 'newer preservation for a different course',
    key: stepId,
    row: { v: 2, owner: otherId, data: null },
    safe: true,
  },
  { caseName: 'unreadable preservation owner', key: stepId, row: null, safe: false },
  {
    caseName: 'conflicting preservation owner',
    key: stepId,
    row: { ...preserved, owner: otherId },
    safe: false,
  },
  {
    caseName: 'unrecognized preservation key',
    key: 'not-a-preservation-id',
    row: { v: 2, owner: otherId, data: null },
    safe: false,
  },
])(
  'fences recovery with $caseName without changing native evidence',
  async ({ key, row, safe }, { onTestFinished }) => {
    await withNativeStore(await temporaryPath(onTestFinished), async (facility) => {
      const store = await facility.open(nativeDomain)
      const pending = change(courseId, 3)
      const unrelated = change(otherId, 4)
      const damagedStep = `${otherId}/${stepId}/9/0`
      await store.table('courses').put(courseId, course)
      await store.table('course_changes').put(`${courseId}/3`, pending)
      await store.table('course_changes').put(`${otherId}/4`, unrelated)
      await store.table('step_contents').put(damagedStep, null)
      await store.table('set_aside_records').put(key, row)

      await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(safe)
      await store.close()

      const reopened = await facility.open(nativeDomain)
      expect(reopened.table('course_changes').get(`${courseId}/3`)).toEqual(
        safe ? undefined : pending,
      )
      expect(reopened.table('course_changes').get(`${otherId}/4`)).toEqual(unrelated)
      expect(reopened.table('step_contents').get(damagedStep)).toBeNull()
      expect([...reopened.table('set_aside_records').entries()]).toEqual([[key, row]])
      expect(reopened.table('courses').get(courseId)).toEqual(course)
      await reopened.close()
    })
  },
)

test('requires a positive native delete acknowledgement without losing the previous view', async ({
  onTestFinished,
}) => {
  await withNativeStore(await temporaryPath(onTestFinished), async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put(courseId, course)
    const pending = change(courseId, 3)
    const changes = store.table('course_changes')
    await changes.put(`${courseId}/3`, pending)
    // Use the fixture's existing native SQLite connection, not a second store.
    assert('unit' in store)
    const { db } = store.unit as { db: { exec(sql: string): void } }
    db.exec('PRAGMA query_only = ON')
    try {
      await expect(recoverCourseChanges(store, current, courseId)).rejects.toMatchObject({
        outcome: { kind: 'write-failed', reason: 'backend-error' },
      })
      expect(changes.get(`${courseId}/3`)).toEqual(pending)
      expect(bindCourseRecords(store, () => {}).read(courseId)).toEqual({
        kind: 'readable',
        owner: courseId,
        data: course.data,
      })
    } finally {
      db.exec('PRAGMA query_only = OFF')
    }

    // An earlier native queue slot removes the key after recovery sees it in the snapshot.
    const earlier = changes.delete(`${courseId}/3`)
    expect(changes.get(`${courseId}/3`)).toEqual(pending)
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(false)
    await expect(earlier).resolves.toBe(true)
    await store.close()
  })
})
