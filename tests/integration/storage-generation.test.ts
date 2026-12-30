import assert from 'node:assert/strict'
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { parseConfirmationRecord } from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { bindCourseDeletionInventory } from '../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts'
import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import { apply } from '../../packages/learn/src/host/index.ts'
import { parseCourseRecord } from '../../packages/learn/src/host/library/storage/course-record.ts'
import {
  gapDecisionContract,
  parseGapDecisionRecord,
} from '../../packages/learn/src/host/materials/storage/gap-decision-record.ts'
import { parseLastPlaceRecord } from '../../packages/learn/src/host/reading/storage/last-place-record.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { generationHistory } from '../../packages/learn/src/host/storage/generation-history.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { acquireProfileStore } from '../../packages/learn/src/host/storage/profile-store-lock.ts'
import { createRecordReader } from '../../packages/learn/src/host/storage/record-reader.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { preservation } from '../../packages/learn/src/host/storage/set-aside-record.ts'
import type { StoreReadiness } from '../../packages/learn/src/host/storage/store-readiness.ts'
import {
  initializeStoreState,
  readStoreGeneration,
} from '../../packages/learn/src/host/storage/store-state.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const stampMetadata = {
  pluginVersion: '1.0.0',
  updatedAt: '2026-01-02T03:04:05.000Z',
}
// Pin the persisted generation independently of the writer's default.
const current = { ...stampMetadata, generation: 14 }
const currentRow = { v: 1, owner: '', data: current }

test('classifies persisted generation stamps without initialization', () => {
  const stamp = (generation: number, pluginVersion = '1.0.0') => ({
    v: 1,
    owner: '',
    data: { generation, pluginVersion, updatedAt: stampMetadata.updatedAt },
  })
  expect(readStoreGeneration(stamp(6))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(7))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(8))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(9))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(10))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(11))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(12))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(13))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(14))).toStrictEqual({ kind: 'current' })
  expect(readStoreGeneration(stamp(15, '2.0.0'))).toStrictEqual({
    kind: 'newer',
    pluginVersion: '2.0.0',
  })
})

test('stamps confirmed locked creation before any product write', async ({ onTestFinished }) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-learn-generation-'))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  const dir = join(home, 'profiles', 'fixture')
  await mkdir(dir, { recursive: true })
  let opened: Promise<void> | undefined
  await acquireProfileStore({ home, dir, name: 'fixture' }, (path, takeFresh, release) => {
    const confirmedFresh = takeFresh()
    opened = withNativeStore(path, async (facility) => {
      const store = await facility.open(nativeDomain)
      const rows = store.table('store_state')
      expect((await initializeStoreState(rows, stampMetadata, confirmedFresh)).kind).toBe('current')
      expect(rows.get('profile')).toStrictEqual(currentRow)
      await store.close()
      const reopened = await facility.open(nativeDomain)
      expect(reopened.table('store_state').get('profile')).toStrictEqual(currentRow)
      await reopened.close()
    }).finally(release)
  })
  expect(opened).toBeDefined()
  await opened
})

const newer = { v: 1, owner: '', data: { ...current, generation: 2, pluginVersion: '2.0.0' } }
const future = { ...newer, data: { ...newer.data, generation: 15 } }
const damaged = { ...newer, data: { ...newer.data, generation: '2' } }
const knownCourseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const compatible = { v: 1, owner: knownCourseId, data: 'compatible fixture' }
const preservedId = '504fcbb5-f31d-4fed-9f7d-d981dd380bf0'
const gapDecisionId = '1cbbb28e-e6ae-45f1-bf5d-96a070d74fa1'
const confirmationId = '175a39fa-3d99-46c8-a0fb-c5d9324c6ec3'
const gaps = [
  {
    materialId: '63990023-707f-4e8d-a5a2-fc6e4aa80811',
    materialVersion: 1,
    resultNumber: 2,
    gapId: 'page-2',
  },
]
const gapDecision = {
  gapDecisionId,
  courseId: knownCourseId,
  gaps,
  choice: 'continue',
  confirmationId,
  decidedAt: stampMetadata.updatedAt,
}
const gapRow = { v: 1, owner: knownCourseId, data: gapDecision }
const gapConfirmation = {
  confirmationId,
  courseId: knownCourseId,
  subject: { kind: 'gap-decision', courseId: knownCourseId, gaps },
  answers: [{ kind: 'gap-choice', choice: 'continue' }],
  shown: 'Unread page 2',
  sessionId: 'fixture-session',
  callId: 'fixture-call',
  answeredAt: stampMetadata.updatedAt,
}
const gapConfirmationRow = { v: 1, owner: knownCourseId, data: gapConfirmation }

test('rejects a gap decision at a different address or with a noncanonical reference', () => {
  expect(parseGapDecisionRecord(confirmationId, gapDecision)).toBeUndefined()
  expect(
    parseGapDecisionRecord(gapDecisionId, {
      ...gapDecision,
      gaps: [{ ...gaps[0], materialVersion: '1' }],
    }),
  ).toBeUndefined()
  expect(
    parseGapDecisionRecord(gapDecisionId, { ...gapDecision, choice: 'approved' }),
  ).toBeUndefined()
})

test('reads exactly one gap choice only for the owning course and gap subject', () => {
  const approval = { kind: 'decision', part: 'main', approved: true }
  expect(parseConfirmationRecord(confirmationId, gapConfirmation)).toStrictEqual(gapConfirmation)
  expect(
    parseConfirmationRecord(confirmationId, {
      ...gapConfirmation,
      subject: { ...gapConfirmation.subject, courseId: confirmationId },
    }),
  ).toBeUndefined()
  expect(
    parseConfirmationRecord(confirmationId, {
      ...gapConfirmation,
      answers: [...gapConfirmation.answers, approval],
    }),
  ).toBeUndefined()
  expect(
    parseConfirmationRecord(confirmationId, {
      ...gapConfirmation,
      subject: { kind: 'delete-course', changeNumber: 1, sessionIds: [] },
      answers: [approval, ...gapConfirmation.answers],
    }),
  ).toBeUndefined()
})

test('admits a generation 8 profile and reads its preserved original without rewriting it', async ({
  onTestFinished,
}) => {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-learn-generation-')))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  const name = 'fixture'
  const dir = join(home, 'profiles', name)
  const directory = join(dir, 'dsh-learn')
  await mkdir(directory, { recursive: true })
  await withNativeStore(join(directory, 'courses.sqlite'), async (facility, ctx) => {
    const seed = await facility.open(nativeDomain)
    const data = {
      setAsideId: preservedId,
      table: 'last_places',
      key: knownCourseId,
      raw: { v: 1, owner: knownCourseId, data: { position: 'damaged fixture' } },
      problem: 'damaged',
      at: stampMetadata.updatedAt,
    }
    const original = { v: 1, owner: knownCourseId, data }
    await seed.table('store_state').put('profile', {
      v: 1,
      owner: '',
      data: { ...stampMetadata, generation: 8 },
    })
    await seed.table('set_aside_records').put(preservedId, original)
    await seed.close()

    ctx.provide('profileContext', { home, name, dir })
    const mount = ctx.plugin({ apply })
    try {
      await mount
      const readiness = ctx.get('dshLearnStoreReadiness') as StoreReadiness
      expect(await readiness.wait()).toBe('ready')
      const upgraded = facility.get('dsh_learn')
      assert(upgraded)
      expect(upgraded.table('store_state').get('profile')).toMatchObject({
        data: { generation: 14 },
      })
      const preserved = upgraded.table('set_aside_records')
      expect(preservation.inspect(preserved, () => {}).read(preservedId)).toStrictEqual({
        kind: 'readable',
        owner: knownCourseId,
        data,
      })
      expect(preserved.get(preservedId)).toStrictEqual(original)
    } finally {
      await mount.dispose()
    }
  })
})
const futureDomain = {
  ...nativeDomain,
  tables: { ...nativeDomain.tables, future_data: nativeDomain.tables.courses },
}

test.each([
  { raw: future, kind: 'newer', expected: { kind: 'newer', pluginVersion: '2.0.0' } },
  { raw: damaged, kind: 'unreadable', expected: { kind: 'unreadable' } },
  { raw: undefined, kind: 'missing', expected: { kind: 'missing' } },
])('preserves compatible reads and raw state with a $kind stamp', async ({ raw, expected }) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-generation-'))
  return withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const seed = await facility.open(futureDomain)
    if (raw !== undefined) await seed.table('store_state').put('profile', raw)
    await seed.table('courses').put(knownCourseId, compatible)
    await seed.table('future_data').put('future', { preserved: true })
    await seed.close()

    const older = await facility.open(nativeDomain)
    const stamp = older.table('store_state')
    const state = await initializeStoreState(stamp, current, false)
    expect(state).toStrictEqual(expected)
    const fence = createGenerationFence(state)
    expect(fence.canMutate(true, knownCourseId, [])).toBe(false)
    expect(fence.cleanupBlock([])).toBe('unknown-generation')
    const reader = createRecordReader(
      'courses',
      older.table('courses'),
      {
        version: 1,
        parse: (_key, data) => (typeof data === 'string' ? data : undefined),
        ownerOf: () => knownCourseId,
      },
      () => {},
    )
    expect(reader.read(knownCourseId)).toMatchObject({ kind: 'readable', data: compatible.data })
    await older.close()

    const reopened = await facility.open(futureDomain)
    expect(reopened.table('store_state').get('profile')).toStrictEqual(raw)
    expect(reopened.table('courses').get(knownCourseId)).toStrictEqual(compatible)
    expect(reopened.table('future_data').get('future')).toStrictEqual({ preserved: true })
    await reopened.close()
  }).finally(() => rm(root, { recursive: true, force: true }))
})

test('advances a lower stamp and retains a matching stamp with its original metadata', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-generation-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const rows = store.table('store_state')
    await rows.put('profile', { ...currentRow, data: { ...current, generation: 1 } })
    expect((await initializeStoreState(rows, newer.data, false, 2)).kind).toBe('current')
    const sameGeneration = { ...newer.data, pluginVersion: '2.1.0' }
    const result = await initializeStoreState(rows, sameGeneration, false, 2)
    expect(result).toStrictEqual({ kind: 'current' })
    expect(rows.get('profile')).toStrictEqual(newer)
    await store.close()
  })
})

test('recognizes the gap decision in the common course inventory after reopen', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-generation-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const seed = await facility.open(nativeDomain)
    await seed.table('store_state').put('profile', currentRow)
    await seed.table('confirmations').put(confirmationId, gapConfirmationRow)
    await seed.table('gap_decisions').put(gapDecisionId, gapRow)
    await seed.close()

    const reopened = await facility.open(nativeDomain)
    const inventory = inspectPublicationInventory(reopened)
    expect(inventory.courseIds()).toStrictEqual(new Set([knownCourseId]))
    const { scope } = inventory.course(knownCourseId)
    const decisionScope = scope.find(({ table }) => table === 'gap_decisions')
    expect(decisionScope?.records).toMatchObject([[gapDecisionId, { kind: 'readable' }]])
    const deletion = bindCourseDeletionInventory(reopened, () => [])
    expect(deletion.capture(knownCourseId)).toMatchObject({
      generation: 14,
      inventory: {
        rows: [
          { table: 'confirmations', key: confirmationId },
          { table: 'gap_decisions', key: gapDecisionId },
        ],
      },
    })

    const disputedCourseId = 'c17416dd-2dad-41ed-a16d-da3bed82b5df'
    expect(deletion.capture(disputedCourseId)).toMatchObject({ generation: 14 })
    const disputed = {
      ...gapConfirmationRow,
      data: {
        ...gapConfirmation,
        subject: { ...gapConfirmation.subject, courseId: disputedCourseId },
      },
    }
    await reopened.table('confirmations').put(confirmationId, disputed)
    for (const id of [disputedCourseId, knownCourseId]) {
      expect(deletion.capture(id)).toStrictEqual({
        kind: 'content-unavailable',
        entity: 'course',
        id,
        reason: 'record-damaged',
      })
    }
    expect(reopened.table('confirmations').get(confirmationId)).toStrictEqual(disputed)
    await reopened.close()
  })
})

test.for([
  ['gap_decisions', gapDecisionId, gapRow],
  ['confirmations', confirmationId, gapConfirmationRow],
] as const)(
  'refuses generation 9 deletion authority with a new row in %s',
  async ([table, key, row], { onTestFinished }) => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-learn-generation-'))
    onTestFinished(() => rm(root, { recursive: true, force: true }))
    await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
      const store = await facility.open(nativeDomain)
      const prior = generationHistory.find(({ generation }) => generation === 9)
      assert(prior)
      const stamp = { ...currentRow, data: { ...stampMetadata, generation: 9 } }
      await store.table('store_state').put('profile', stamp)
      const deletion = bindCourseDeletionInventory(store, () => [], prior)
      expect(deletion.capture(knownCourseId)).toMatchObject({
        generation: 9,
        inventory: { rows: [] },
      })
      await store.table(table).put(key, row)
      expect(deletion.capture(knownCourseId)).toStrictEqual({
        kind: 'content-unavailable',
        entity: 'course',
        id: knownCourseId,
        reason: 'record-damaged',
      })
      expect(store.table('store_state').get('profile')).toStrictEqual(stamp)
      expect(store.table(table).get(key)).toStrictEqual(row)
      await store.close()
    })
  },
)

test.for([
  {
    scenario: 'contradictory ownership',
    row: { ...gapRow, owner: confirmationId },
    cleanupReason: 'unknown-ownership',
    recordReason: 'record-damaged',
  },
  {
    scenario: 'invalid references',
    row: { ...gapRow, data: { ...gapDecision, gaps: [...gaps, ...gaps] } },
    cleanupReason: 'unreadable-course-record',
    recordReason: 'record-damaged',
  },
  {
    scenario: 'no readable envelope',
    row: null,
    cleanupReason: 'unknown-ownership',
    recordReason: 'record-damaged',
  },
  {
    scenario: 'a newer envelope with opaque data',
    row: { v: 2, owner: knownCourseId, data: {} },
    cleanupReason: 'unreadable-course-record',
    recordReason: 'record-newer',
  },
] as const)(
  'protects an occupied gap slot with $scenario',
  async ({ row, cleanupReason, recordReason }, { onTestFinished }) => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-learn-generation-'))
    onTestFinished(() => rm(root, { recursive: true, force: true }))
    await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
      const store = await facility.open(nativeDomain)
      await store.table('store_state').put('profile', currentRow)
      const decisions = store.table('gap_decisions')
      await decisions.put(gapDecisionId, row)
      const fence = createGenerationFence({ kind: 'current' })
      const inspect = (id: string) => inspectPublicationInventory(store).course(id).scope
      expect(fence.cleanupBlock(inspect(knownCourseId))).toBe(cleanupReason)
      const deletion = bindCourseDeletionInventory(store, () => [])
      expect(deletion.capture(knownCourseId)).toMatchObject({
        kind: 'content-unavailable',
        reason: recordReason,
      })
      const writer = createRecordWriter(store, fence, inspect)
      await expect(
        writer.write({
          table: 'gap_decisions',
          key: gapDecisionId,
          value: gapRow,
          courseId: knownCourseId,
          contract: gapDecisionContract,
        }),
      ).rejects.toMatchObject({
        outcome: { kind: 'content-unavailable', reason: recordReason },
      })
      expect(decisions.get(gapDecisionId)).toStrictEqual(row)
      await store.close()
    })
  },
)

test('denies cleanup by classified ownership and mutations by affected layout', () => {
  const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
  const rows = new Map<string, unknown>()
  const snapshot = () =>
    createRecordReader(
      'courses',
      rows,
      {
        version: 1,
        parse: () => undefined,
        ownerOf: () => courseId,
        ownerFromKey: (key) => (key === courseId ? courseId : undefined),
      },
      () => {},
    ).course(courseId)
  const fence = createGenerationFence({ kind: 'current' })
  expect(fence.canMutate(true, courseId, [snapshot()])).toBe(true)
  expect(fence.canMutate(false, courseId, [snapshot()])).toBe(false)
  expect(fence.canMutate(true, null, [snapshot()])).toBe(false)
  expect(fence.cleanupBlock([snapshot()])).toBeUndefined()
  rows.set(courseId, { v: 2, owner: courseId, data: null })
  expect(fence.canMutate(true, courseId, [snapshot()])).toBe(false)
  expect(fence.cleanupBlock([snapshot()])).toBe('unreadable-course-record')
  rows.set('unknown', null)
  expect(fence.cleanupBlock([snapshot()])).toBe('unknown-ownership')
})

test('refuses writes over a damaged SQLite course row, not over a damaged last place alone', async ({
  onTestFinished,
}) => {
  const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
  const damagedRow = { v: 1, owner: courseId, data: {} }
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-generation-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))

  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const stamps = store.table('store_state')
    await stamps.put('profile', currentRow)
    await store.table('last_places').put(courseId, damagedRow)
    const state = await initializeStoreState(stamps, { ...current, pluginVersion: '1.0.1' }, false)
    expect(state).toStrictEqual({ kind: 'current' })

    const snapshot = (
      table: 'courses' | 'last_places',
      parse: typeof parseCourseRecord | typeof parseLastPlaceRecord,
    ) =>
      createRecordReader<{ courseId: string }>(
        table,
        store.table(table),
        { version: 1, parse, ownerOf: (data) => data.courseId, ownerFromKey: (key) => key },
        () => {},
      ).course(courseId)
    const damaged = [[courseId, { kind: 'unreadable', problem: 'damaged', owner: courseId }]]
    const fence = createGenerationFence(state)
    const lastPlace = snapshot('last_places', parseLastPlaceRecord)
    expect(lastPlace.records).toStrictEqual(damaged)
    expect(
      fence.canMutate(true, courseId, [snapshot('courses', parseCourseRecord), lastPlace]),
    ).toBe(true)

    const courses = store.table('courses')
    await courses.put(courseId, damagedRow)
    const course = snapshot('courses', parseCourseRecord)
    expect(course.records).toStrictEqual(damaged)
    const allowed = fence.canMutate(true, courseId, [course, lastPlace])
    if (allowed) await courses.put(courseId, { ...damagedRow, data: null })
    await store.close()

    const reopened = await facility.open(nativeDomain)
    const persisted = {
      allowed,
      stamp: reopened.table('store_state').get('profile'),
      course: reopened.table('courses').get(courseId),
      lastPlace: reopened.table('last_places').get(courseId),
    }
    await reopened.close()
    expect(persisted).toStrictEqual({
      allowed: false,
      stamp: currentRow,
      course: damagedRow,
      lastPlace: damagedRow,
    })
  })
})
