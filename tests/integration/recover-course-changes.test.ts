import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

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

const pendingKey = `${courseId}/3`
const damagedChange = { v: 1, owner: courseId, data: { ['__proto__']: { content: 'original' } } }

test.for([
  { reason: 'claims another owner', row: { ...damagedChange, owner: otherId } },
  { reason: 'declares a newer version', row: { ...damagedChange, v: 2, extra: true } },
])('does not clear a damaged row that $reason', async ({ row }, { onTestFinished }) => {
  await withNativeStore(await temporaryPath(onTestFinished), async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put(courseId, course)
    const changes = store.table('course_changes')
    const anotherKey = `${courseId}/4`
    await changes.put(anotherKey, change(courseId, 4))
    await changes.put(pendingKey, row)
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(false)
    assert.deepStrictEqual(changes.get(pendingKey), row)
    expect(changes.get(anotherKey)).toEqual(change(courseId, 4))
    expect(store.table('set_aside_records').size).toBe(0)
    await store.close()
  })
})

test('preserves the exact damaged change before deleting its above-number key', async ({
  onTestFinished,
}) => {
  await withNativeStore(await temporaryPath(onTestFinished), async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put(courseId, course)
    const changes = store.table('course_changes')
    const damaged = { v: 1, owner: courseId, data: 'unreadable-change' }
    await changes.put(`${courseId}/1`, damaged)
    await changes.put(`${courseId}/2`, null)
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(true)
    await changes.put(pendingKey, damagedChange)
    const saved = store.table('set_aside_records')
    const put = saved.put.bind(saved)
    const persisted = Promise.withResolvers<undefined>()
    const acknowledge = Promise.withResolvers<undefined>()
    vi.spyOn(saved, 'put').mockImplementationOnce(async (...args) => {
      await put(...args)
      persisted.resolve(undefined)
      await acknowledge.promise
    })
    const remove = vi.spyOn(changes, 'delete')
    const recovering = recoverCourseChanges(store, current, courseId)
    try {
      expect(await Promise.race([persisted.promise, recovering])).toBeUndefined()
      expect(remove).not.toHaveBeenCalled()
      expect(changes.get(pendingKey)).toEqual(damagedChange)
    } finally {
      acknowledge.resolve(undefined)
      await recovering
    }
    await expect(recovering).resolves.toBe(true)
    expect(remove).toHaveBeenCalledTimes(1)
    expect(remove).toHaveBeenCalledWith(pendingKey)
    expect(changes.get(`${courseId}/1`)).toEqual(damaged)
    expect(changes.get(`${courseId}/2`)).toBeNull()
    expect(changes.get(pendingKey)).toBeUndefined()
    const [[id, envelope] = []] = saved.entries()
    expect(id).toEqual(expect.any(String))
    assert.deepStrictEqual(envelope, {
      v: 2,
      owner: courseId,
      data: {
        setAsideId: id,
        table: 'course_changes',
        key: pendingKey,
        raw: damagedChange,
        problem: 'damaged',
        at: (envelope as { data: { at: string } }).data.at,
      },
    })
    expect(saved.size).toBe(1)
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
    await changes.delete(`${otherId}/unscoped`)

    const choices = store.table('practice_choice')
    const choice = { v: 1, owner: '', data: { choice: 'enabled', updatedAt: createdAt } }
    for (const [key, row] of [
      [otherId, choice],
      ['profile', { ...choice, owner: otherId }],
      ['profile', { ...choice, v: 2 }],
    ] as const) {
      await choices.put(key, row)
      await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(false)
      expect(changes.get(`${courseId}/3`)).toEqual(pending)
      expect(choices.get(key)).toStrictEqual(row)
      await choices.delete(key)
    }
    await choices.put('profile', choice)
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(true)
    expect(changes.get(`${courseId}/3`)).toBeUndefined()
    expect(choices.get('profile')).toStrictEqual(choice)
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

test('reuses acknowledged exact recovery evidence after reopening without rewriting older rows', async ({
  onTestFinished,
}) => {
  await withNativeStore(await temporaryPath(onTestFinished), async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put(courseId, course)
    const changes = store.table('course_changes')
    await changes.put(pendingKey, damagedChange)
    const preservation = store.table('set_aside_records')
    await preservation.put(stepId, preserved)
    const data = {
      ...preserved.data,
      setAsideId: otherId,
      table: 'course_changes',
      key: pendingKey,
      raw: damagedChange,
    }
    await preservation.put(otherId, { ...preserved, data })
    await preservation.put(courseId, {
      ...preserved,
      v: 2,
      data: { ...data, setAsideId: courseId, key: 'invalid-source' },
    })
    vi.spyOn(changes, 'delete').mockRejectedValueOnce(new Error('Fixture delete refusal'))
    await expect(recoverCourseChanges(store, current, courseId)).rejects.toMatchObject({
      outcome: { kind: 'write-failed', reason: 'backend-error' },
    })
    const before = new Map(preservation.entries())
    expect(before.size).toBe(4)
    await store.close()

    const reopened = await facility.open(nativeDomain)
    assert.deepStrictEqual(reopened.table('course_changes').get(pendingKey), damagedChange)
    await expect(recoverCourseChanges(reopened, current, courseId)).resolves.toBe(true)
    expect(reopened.table('course_changes').get(pendingKey)).toBeUndefined()
    assert.deepStrictEqual(new Map(reopened.table('set_aside_records').entries()), before)
    expect(before.get(stepId)).toEqual(preserved)
    await reopened.close()
  })
})

test.for([
  { unknown: false, outcome: { kind: 'write-failed', reason: 'backend-error' } },
  { unknown: true, outcome: { kind: 'storage-unavailable', reason: 'read-failed' } },
])(
  'never dispatches delete without preservation acknowledgement ($unknown)',
  async ({ unknown, outcome }, { onTestFinished }) => {
    await withNativeStore(await temporaryPath(onTestFinished), async (facility) => {
      const store = await facility.open(nativeDomain)
      await store.table('courses').put(courseId, course)
      const changes = store.table('course_changes')
      await changes.put(pendingKey, damagedChange)
      const different = {
        ...preserved,
        v: 2,
        data: {
          ...preserved.data,
          table: 'course_changes',
          key: pendingKey,
          raw: { ...damagedChange, data: { ['__proto__']: { content: 'different' } } },
        },
      }
      await store.table('set_aside_records').put(stepId, different)
      const peers = createRequire(import.meta.resolve('@deepseek-ai/dsh-storage-domain'))
      const { StorageError } = peers('@deepseek-ai/dsh-storage') as {
        StorageError: new (code: 'unknown-state', message: string) => Error
      }
      assert('unit' in store)
      const unit = store.unit as { putRecord(...args: unknown[]): Promise<void> }
      vi.spyOn(unit, 'putRecord').mockRejectedValueOnce(
        unknown
          ? new StorageError('unknown-state', 'Fixture ambiguity')
          : new Error('Fixture refusal'),
      )
      const remove = vi.spyOn(changes, 'delete')
      await expect(recoverCourseChanges(store, current, courseId)).rejects.toMatchObject({
        outcome,
      })
      expect(remove).not.toHaveBeenCalled()
      await store.close()

      const reopened = await facility.open(nativeDomain)
      assert.deepStrictEqual(reopened.table('course_changes').get(pendingKey), damagedChange)
      assert.deepStrictEqual(
        [...reopened.table('set_aside_records').entries()],
        [[stepId, different]],
      )
      await reopened.close()
    })
  },
)

const futurePreservation = nativeDomain.tables.set_aside_records.recordVersion + 1

test.for([
  { caseName: 'readable preservation', key: stepId, row: preserved, safe: true },
  {
    caseName: 'newer preservation for this course',
    key: stepId,
    row: { v: futurePreservation, owner: courseId, data: null },
    safe: false,
  },
  {
    caseName: 'newer preservation for a different course',
    key: stepId,
    row: { v: futurePreservation, owner: otherId, data: null },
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
    row: { v: futurePreservation, owner: otherId, data: null },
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
    await changes.put(pendingKey, pending)
    const nativeDelete = changes.delete.bind(changes)
    const failure = Object.assign(new Error('Fixture numbered delete rejection'), {
      code: 'ERR_SQLITE_ERROR',
      errcode: 8,
    })
    const remove = vi.spyOn(changes, 'delete').mockImplementation((key) => {
      if (key === pendingKey) return Promise.reject(failure)
      return nativeDelete(key)
    })
    try {
      await expect(recoverCourseChanges(store, current, courseId)).rejects.toMatchObject({
        outcome: { kind: 'write-failed', reason: 'backend-error' },
      })
      expect(remove).toHaveBeenCalledExactlyOnceWith(pendingKey)
      expect(changes.get(pendingKey)).toEqual(pending)
      expect(bindCourseRecords(store, () => {}).read(courseId)).toEqual({
        kind: 'readable',
        owner: courseId,
        data: course.data,
      })
    } finally {
      remove.mockRestore()
    }

    // An earlier native queue slot removes the key after recovery sees it in the snapshot.
    const earlier = changes.delete(pendingKey)
    expect(changes.get(pendingKey)).toEqual(pending)
    await expect(recoverCourseChanges(store, current, courseId)).resolves.toBe(false)
    await expect(earlier).resolves.toBe(true)
    await store.close()
  })
})
