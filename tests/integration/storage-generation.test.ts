import assert from 'node:assert/strict'
import { mkdir, mkdtemp, mkdtempDisposable, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { parseConfirmationRecord } from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { bindCourseDeletionInventory } from '../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts'
import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import { apply } from '../../packages/learn/src/host/index.ts'
import { parseCourseRecord } from '../../packages/learn/src/host/library/storage/course-record.ts'
import {
  gapDecisionContract,
  parseGapDecisionRecord,
} from '../../packages/learn/src/host/materials/storage/gap-decision-record.ts'
import {
  parseClosedSubmissionRecord,
  parseSubmissionRecord,
  readCheckingChoice,
} from '../../packages/learn/src/host/practice/storage/choice-submission-records.ts'
import type { ChoiceEdition } from '../../packages/learn/src/host/reading/model/choice-exercise.ts'
import { bindChoiceVariants } from '../../packages/learn/src/host/reading/storage/choice-variants.ts'
import { bindDraftWrite } from '../../packages/learn/src/host/reading/storage/draft-write.ts'
import { parseLastPlaceRecord } from '../../packages/learn/src/host/reading/storage/last-place-record.ts'
import {
  parseStudiedMarkRecord,
  putStudiedMark,
  readStudiedMark,
} from '../../packages/learn/src/host/reading/storage/studied-mark-record.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { generationHistory } from '../../packages/learn/src/host/storage/generation-history.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { bindPanelPreferences } from '../../packages/learn/src/host/storage/panel-preferences.ts'
import { acquireProfileStore } from '../../packages/learn/src/host/storage/profile-store-lock.ts'
import { createRecordReader } from '../../packages/learn/src/host/storage/record-reader.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { preservation } from '../../packages/learn/src/host/storage/set-aside-record.ts'
import type { StoreReadiness } from '../../packages/learn/src/host/storage/store-readiness.ts'
import {
  initializeStoreState,
  readStoreGeneration,
} from '../../packages/learn/src/host/storage/store-state.ts'
import { asyncTextExercise } from '../fixtures/sample-course/russian-reading-data.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const stampMetadata = {
  pluginVersion: '1.0.0',
  updatedAt: '2026-01-02T03:04:05.000Z',
}
// Pin the persisted generation independently of the writer's default.
const current = { ...stampMetadata, generation: 21 }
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
  expect(readStoreGeneration(stamp(14))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(15))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(16))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(17))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(18))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(19))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(20))).toStrictEqual({ kind: 'unreadable' })
  expect(readStoreGeneration(stamp(21))).toStrictEqual({ kind: 'current' })
  expect(readStoreGeneration(stamp(22, '2.0.0'))).toStrictEqual({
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
const future = { ...newer, data: { ...newer.data, generation: 22 } }
const damaged = { ...newer, data: { ...newer.data, generation: '2' } }
const knownCourseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const exerciseStepId = 'c17416dd-2dad-41ed-a16d-da3bed82b5df'
const stepOwner = `${knownCourseId}/${exerciseStepId}`
const draftKey = `${stepOwner}/1`
const oldTheoryKey = `${draftKey}/0`
const draftData = {
  courseId: knownCourseId,
  stepId: exerciseStepId,
  stepVersion: 1,
  variantId: null,
  answer: { kind: 'text', value: 'new input' } as const,
  revision: 1,
  resetFromRevision: null,
  updatedAt: stampMetadata.updatedAt,
}
const damagedDraft = { v: 1, owner: stepOwner, data: { ...draftData, answer: ['original'] } }

const choiceVariantId = 'c17416dd-2dad-41ed-a16d-da3bed82b5e0'
const choiceSubmissionId = 'c17416dd-2dad-41ed-a16d-da3bed82b5e1'
const choiceClosedId = 'c17416dd-2dad-41ed-a16d-da3bed82b5e2'
const choiceRows = [
  [
    'condition_variants',
    `${draftKey}/${choiceVariantId}`,
    {
      courseId: knownCourseId,
      stepId: exerciseStepId,
      stepVersion: 1,
      variantId: choiceVariantId,
      values: [],
      orders: [{ list: 'options', gapId: null, itemIds: ['a', 'b'] }],
      createdAt: stampMetadata.updatedAt,
    },
  ],
  [
    'submissions',
    choiceSubmissionId,
    {
      courseId: knownCourseId,
      stepId: exerciseStepId,
      stepVersion: 1,
      submissionId: choiceSubmissionId,
      presentationRevision: 0,
      acceptedCheckVersion: 1,
      variantId: choiceVariantId,
      answer: { kind: 'single-choice', optionIds: ['b'] },
      acceptedOrder: 1,
      acceptedAt: stampMetadata.updatedAt,
      state: 'accepted',
      failureReason: null,
      runLanguageProfileId: null,
      runnerCheckId: null,
      checkRound: 1,
      reviewedBy: null,
      attemptNumber: null,
      result: null,
      gradedAt: null,
      regrades: [],
    },
  ],
  [
    'closed_submissions',
    choiceClosedId,
    {
      courseId: knownCourseId,
      stepId: exerciseStepId,
      submissionId: choiceClosedId,
      rejection: {
        reason: 'not-found',
        issues: [],
        currentStepVersion: null,
        activeSubmissionId: null,
        practiceReason: null,
      },
      closedAt: stampMetadata.updatedAt,
    },
  ],
] as const

const restrictedChoice: ChoiceEdition = {
  spec: {
    form: {
      kind: 'multiple-choice',
      options: ['a', 'b', 'c'].map((itemId) => ({ itemId, markdown: itemId })),
      shuffled: false,
      shownCount: 2,
    },
    hasVariants: true,
    grading: { kind: 'per-part', pointsPerPart: 1 },
    maxPoints: 1,
    origin: { origin: 'created', source: null, changes: null, checkIsOwn: true, licence: null },
    successText: 'Exact correct selection',
    scoringText: 'One point per part',
  },
  correctIds: ['a'],
}

const variantFailure = {
  outcome: {
    kind: 'content-unavailable',
    entity: 'step-version',
    id: `${exerciseStepId}/1`,
    reason: 'record-damaged',
  },
}
const unconfirmed = { outcome: { kind: 'storage-unavailable', reason: 'read-failed' } }

test('proves each stored condition against the edition and issues after the latest confirmed one', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-condition-proof-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
    const bound = bindChoiceVariants(store, writer, () => {})
    const [table, key, data] = choiceRows[0]
    const rows = store.table(table)
    const original = { v: 1, owner: stepOwner, data }
    const futureAt = '2099-01-02T03:04:05.000Z'
    const next = { ...original, data: { ...data, createdAt: futureAt } }
    try {
      for (const itemIds of [
        ['a', 'b', 'c'],
        ['a', 'not-authored'],
        ['b', 'a'],
        ['b', 'c'],
      ]) {
        const disputed = {
          ...original,
          data: { ...data, orders: [{ list: 'options', gapId: null, itemIds }] },
        }
        await rows.put(key, disputed)
        expect(() => bound.exact(data, restrictedChoice, choiceVariantId)).toThrow(
          expect.objectContaining(variantFailure),
        )
        expect(rows.get(key)).toStrictEqual(disputed)
      }
      const unreadable = { ...original, data: { ...data, values: ['not a choice condition'] } }
      await rows.put(key, unreadable)
      expect(() => bound.exact(data, restrictedChoice, choiceVariantId)).toThrow(
        expect.objectContaining(variantFailure),
      )
      await rows.put(key, next)
      const add = async (tail: string, createdAt: string, stepVersion = 1) => {
        const variantId = `${choiceVariantId.slice(0, -2)}${tail}`
        await rows.put(`${stepOwner}/${String(stepVersion)}/${variantId}`, {
          ...original,
          data: { ...data, stepVersion, variantId, createdAt },
        })
        return variantId
      }
      await add('e8', stampMetadata.updatedAt)
      await add('e1', futureAt)
      const latestId = await add('e5', futureAt)
      await add('e9', futureAt, 2)
      expect(bound.latest(data, restrictedChoice)?.variantId).toBe(latestId)
      const issued = await bound.issue(data, restrictedChoice, new AbortController().signal)
      expect(bound.latest(data, restrictedChoice)).toStrictEqual(issued)
      expect(rows.get(`${draftKey}/${issued.variantId}`)).toMatchObject({
        data: { createdAt: '2099-01-02T03:04:05.001Z' },
      })
    } finally {
      await store.close()
    }
  })
})

test('refuses to decide an unconfirmed choice condition without hiding a different edition', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-condition-ack-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
    const bound = bindChoiceVariants(store, writer, () => {})
    const data = choiceRows[0][2]
    const rows = store.table('condition_variants')
    const put = rows.put.bind(rows)
    try {
      using refused = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
        await put(key, value)
        throw Object.assign(new Error('Lost condition acknowledgement'), { code: 'unknown-state' })
      })
      await expect(
        bound.issue(data, restrictedChoice, new AbortController().signal),
      ).rejects.toMatchObject(unconfirmed)
      const keys = [...rows.entries()]
      expect(keys).toHaveLength(1)
      const key = keys[0]?.[0]
      const variantId = key?.split('/').at(-1)
      assert(variantId)
      expect(() => bound.latest(data, restrictedChoice)).toThrow(
        expect.objectContaining(unconfirmed),
      )
      expect(() => bound.exact(data, restrictedChoice, variantId)).toThrow(
        expect.objectContaining(unconfirmed),
      )
      expect(bound.latest({ ...data, stepVersion: 2 }, restrictedChoice)).toBeUndefined()
      expect(refused).toHaveBeenCalledOnce()
    } finally {
      await store.close()
    }
  })
})

test('does not replace an occupied condition or issue after its write authority closes', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-condition-mutation-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
    const unreadable = createRecordWriter(
      store,
      createGenerationFence({ kind: 'unreadable' }),
      () => [],
    )
    const fenced = bindChoiceVariants(store, unreadable, () => {})
    const bound = bindChoiceVariants(store, writer, () => {})
    const [, , data] = choiceRows[0]
    const rows = store.table('condition_variants')
    const signal = new AbortController().signal
    try {
      await expect(fenced.issue(data, restrictedChoice, signal)).rejects.toMatchObject({
        outcome: { kind: 'storage-unavailable', reason: 'not-open' },
      })
      const cancellation = new Error('Scope closed before condition dispatch')
      await expect(
        bound.issue(data, restrictedChoice, AbortSignal.abort(cancellation)),
      ).rejects.toBe(cancellation)
      {
        using occupied = vi.spyOn(rows, 'get').mockReturnValueOnce({ v: 1, owner: stepOwner, data })
        await expect(bound.issue(data, restrictedChoice, signal)).rejects.toThrow(
          'Condition variant address already occupied',
        )
        expect(occupied).toHaveBeenCalledOnce()
      }
      expect([...rows.entries()]).toStrictEqual([])
    } finally {
      await store.close()
    }
  })
})

test('choice submission codecs reject provisional attempts and answers on a closed identifier', () => {
  const accepted = choiceRows[1][2]
  const closed = choiceRows[2][2]
  expect(
    parseSubmissionRecord(choiceSubmissionId, { ...accepted, attemptNumber: 1 }),
  ).toBeUndefined()
  expect(
    parseSubmissionRecord(choiceSubmissionId, { ...accepted, state: 'graded' }),
  ).toBeUndefined()
  expect(
    parseClosedSubmissionRecord(choiceClosedId, { ...closed, answer: accepted.answer }),
  ).toBeUndefined()
  const multiple = { kind: 'multiple-choice', optionIds: ['a', 'b'] }
  expect(
    parseSubmissionRecord(choiceSubmissionId, { ...accepted, answer: multiple }),
  ).toMatchObject({
    state: 'accepted',
    answer: multiple,
  })
  expect(
    parseSubmissionRecord(choiceSubmissionId, {
      ...accepted,
      answer: { ...multiple, optionIds: [] },
    }),
  ).toBeUndefined()
  expect(
    parseSubmissionRecord(choiceSubmissionId, {
      ...accepted,
      state: 'graded',
      attemptNumber: 1,
      gradedAt: stampMetadata.updatedAt,
      result: {
        points: 1,
        success: true,
        checkVersion: 2,
        message: 'Confirmed for another check',
        comment: null,
        assessedBy: 'formal',
        correctParts: null,
        wrongGapIds: null,
        criteria: [],
        code: null,
      },
    }),
  ).toBeUndefined()
})

test('proves one active submission for reset without using damaged or adjacent slots', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-active-choice-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const rows = store.table('submissions')
    const [, id, accepted] = choiceRows[1]
    const row = { v: 1, owner: stepOwner, data: accepted }
    const anotherId = 'c17416dd-2dad-41ed-a16d-da3bed82b5e3'
    const newer = { v: 2, owner: stepOwner, data: {} }
    try {
      const foreign = 'c17416dd-2dad-41ed-a16d-da3bed82b5e4'
      const foreignOwner = `${knownCourseId}/${foreign}`
      await rows.put(foreign, {
        ...row,
        owner: foreignOwner,
        data: { ...accepted, stepId: foreign, submissionId: foreign },
      })
      await rows.put(id, { ...row, data: { ...accepted, attemptNumber: 1 } })
      await rows.put(anotherId, {
        ...row,
        data: { ...accepted, submissionId: anotherId, stepVersion: 2 },
      })
      expect(readCheckingChoice(store, accepted)).toBeUndefined()
      await rows.put(id, row)
      expect(readCheckingChoice(store, accepted)).toBe(id)
      await rows.put(anotherId, {
        ...row,
        data: { ...accepted, state: 'checking', submissionId: anotherId },
      })
      expect(() => readCheckingChoice(store, accepted)).toThrow(
        expect.objectContaining(unconfirmed),
      )
      await rows.put(anotherId, newer)
      expect(() => readCheckingChoice(store, accepted)).toThrow(
        expect.objectContaining({
          outcome: {
            kind: 'content-unavailable',
            entity: 'course',
            id: knownCourseId,
            reason: 'record-newer',
          },
        }),
      )
      expect(rows.get(anotherId)).toStrictEqual(newer)
    } finally {
      await store.close()
    }
  })
})

// Failure changes the Reading classifiers or the single installed native generation inventory.
test('proves only owned choice rows in the deletion inventory after reopening', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-choice-inventory-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const seed = await facility.open(nativeDomain)
    await seed.table('store_state').put('profile', currentRow)
    for (const [table, key, data] of choiceRows)
      await seed.table(table).put(key, { v: 1, owner: stepOwner, data })
    const savedChoice = {
      ...draftData,
      variantId: choiceVariantId,
      answer: { kind: 'single-choice' as const, optionIds: ['b'] },
    }
    await expect(
      draftWriter(seed).put(savedChoice, false, new AbortController().signal),
    ).resolves.toBe(true)
    await seed.close()

    const store = await facility.open(nativeDomain)
    try {
      expect(draftWriter(store).read(draftData, 'choice')).toStrictEqual({
        state: 'loaded',
        draft: {
          stepVersion: 1,
          variantId: choiceVariantId,
          answer: savedChoice.answer,
          revision: 1,
          updatedAt: stampMetadata.updatedAt,
        },
        resetFromRevision: null,
      })
      const { scope } = inspectPublicationInventory(store).course(knownCourseId)
      for (const [table, key, data] of choiceRows) {
        expect(scope.find((entry) => entry.table === table)?.records).toStrictEqual([
          [key, { owner: stepOwner, kind: 'readable', data }],
        ])
      }
      const deletion = bindCourseDeletionInventory(store, () => [])
      expect(deletion.capture(knownCourseId)).toMatchObject({
        generation: 21,
        inventory: {
          rows: [
            { table: 'closed_submissions', key: choiceClosedId },
            { table: 'condition_variants', key: `${draftKey}/${choiceVariantId}` },
            { table: 'drafts', key: draftKey },
            { table: 'submissions', key: choiceSubmissionId },
          ],
        },
      })
      const [variantTable, variantKey, variantData] = choiceRows[0]
      const variants = store.table(variantTable)
      const malformedFuture = { v: 2, owner: stepOwner, data: variantData, extra: true }
      await variants.put(variantKey, malformedFuture)
      expect(deletion.capture(knownCourseId)).toMatchObject({
        kind: 'content-unavailable',
        reason: 'record-damaged',
      })
      expect(variants.get(variantKey)).toStrictEqual(malformedFuture)
      await variants.put(variantKey, { v: 1, owner: stepOwner, data: variantData })
      const submissions = store.table('submissions')
      await submissions.put(choiceSubmissionId, { v: 1, data: choiceRows[1][2] })
      expect(deletion.capture(knownCourseId)).toMatchObject({
        kind: 'content-unavailable',
        reason: 'record-damaged',
      })
      expect(submissions.get(choiceSubmissionId)).toStrictEqual({ v: 1, data: choiceRows[1][2] })
    } finally {
      await store.close()
    }
  })
})

/**
 * @param store Temporary native opening, with the same record ownership inventory as the Host.
 * @param canChangeCourse Recovered readiness for the addressed fixture course.
 * @returns The classified draft repository and guarded writer.
 */
function draftWriter(
  store: Parameters<typeof createRecordWriter>[0],
  canChangeCourse = () => true,
) {
  const inventory = inspectPublicationInventory(store)
  const writer = createRecordWriter(
    store,
    createGenerationFence({ kind: 'current' }),
    (id) => inventory.course(id).scope,
  )
  return bindDraftWrite(store, writer, { canChangeCourse }, () => {})
}

// Failure changes the guarded draft write, original codec or the existing course inventory binding.
test('preserves the exact damaged draft before replacement and includes only proved originals in deletion scope', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-draft-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const rows = store.table('drafts')
    const originals = store.table('set_aside_records')
    await store.table('store_state').put('profile', currentRow)
    await rows.put(draftKey, damagedDraft)
    const writer = draftWriter(store)
    const signal = new AbortController().signal
    expect(writer.read(draftData, 'text')).toStrictEqual({ state: 'failed' })
    await expect(writer.put(draftData, false, signal)).rejects.toMatchObject({
      outcome: { kind: 'content-unavailable', reason: 'record-damaged' },
    })
    expect(rows.get(draftKey)).toStrictEqual(damagedDraft)
    expect([...originals.entries()]).toStrictEqual([])
    const put = originals.put.bind(originals)
    const preserve = vi.spyOn(originals, 'put').mockRejectedValueOnce(new Error('Fixture refusal'))
    await expect(writer.put(draftData, true, signal)).rejects.toMatchObject({
      outcome: { kind: 'write-failed', reason: 'backend-error' },
    })
    expect(rows.get(draftKey)).toStrictEqual(damagedDraft)
    expect([...originals.entries()]).toStrictEqual([])
    preserve.mockImplementationOnce(async (key, value) => {
      await put(key, value)
      expect(rows.get(draftKey)).toStrictEqual(damagedDraft)
    })
    await expect(writer.put(draftData, true, signal)).resolves.toBe(true)
    preserve.mockRestore()
    await store.close()

    const reopened = await facility.open(nativeDomain)
    const saved = reopened.table('set_aside_records')
    const entries = [...saved.entries()]
    expect(entries).toHaveLength(1)
    const entry = entries[0]
    assert.ok(entry)
    const [setAsideId] = entry
    const data = {
      setAsideId,
      table: 'drafts',
      key: draftKey,
      raw: damagedDraft,
      problem: 'damaged',
      at: stampMetadata.updatedAt,
    }
    const original = { v: 6, owner: knownCourseId, data }
    expect(entry[1]).toStrictEqual(original)
    expect(preservation.inspect(saved, () => {}).read(setAsideId)).toStrictEqual({
      kind: 'readable',
      owner: knownCourseId,
      data,
    })
    expect(reopened.table('drafts').get(draftKey)).toStrictEqual({
      v: 2,
      owner: stepOwner,
      data: draftData,
    })
    const deletion = bindCourseDeletionInventory(reopened, () => [])
    expect(deletion.capture(knownCourseId)).toMatchObject({
      inventory: {
        rows: [
          { table: 'drafts', key: draftKey },
          { table: 'set_aside_records', key: setAsideId },
        ],
      },
    })
    for (const disputed of [
      { ...original, v: 5 },
      { ...original, owner: confirmationId },
      { ...original, data: { ...data, key: `${stepOwner}/01` } },
      { ...original, data: { ...data, table: 'panel_preferences', key: 'profile' }, owner: '' },
    ]) {
      await saved.put(setAsideId, disputed)
      expect(preservation.inspect(saved, () => {}).read(setAsideId)).toMatchObject({
        kind: 'unreadable',
        problem: 'damaged',
      })
      expect(deletion.capture(knownCourseId)).toMatchObject({
        kind: 'content-unavailable',
        reason: 'record-damaged',
      })
    }
    await reopened.close()
  })
})

test.for(['preservation', 'replacement'] as const)(
  'does not re-admit a draft after unknown %s acknowledgement',
  async (stage) => {
    await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-draft-'))
    await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
      const store = await facility.open(nativeDomain)
      const drafts = store.table('drafts')
      await drafts.put(draftKey, damagedDraft)
      const table = stage === 'preservation' ? 'set_aside_records' : 'drafts'
      const put = vi
        .spyOn(store.table(table), 'put')
        .mockRejectedValueOnce({ code: 'unknown-state' })
      const writer = draftWriter(store)
      await expect(writer.put(draftData, true, new AbortController().signal)).rejects.toMatchObject(
        {
          outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
        },
      )
      expect(() => writer.read(draftData, 'text')).toThrow(
        expect.objectContaining({
          outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
        }),
      )
      await expect(writer.put(draftData, true, new AbortController().signal)).rejects.toMatchObject(
        {
          outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
        },
      )
      expect(put).toHaveBeenCalledTimes(1)
      expect(drafts.get(draftKey)).toStrictEqual(damagedDraft)
      expect([...store.table('set_aside_records').entries()]).toHaveLength(
        stage === 'replacement' ? 1 : 0,
      )
      put.mockRestore()
      await store.close()
    })
  },
)

const oldTheory = {
  courseId: knownCourseId,
  stepId: exerciseStepId,
  kind: 'text',
  stepVersion: 1,
  presentationRevision: 0,
  video: null,
  exercise: null,
  blocks: [
    {
      kind: 'text',
      blockId: 'body',
      text: { kind: 'inline', text: 'Keep my theory.' },
      sources: [],
      modelSupplement: false,
    },
  ],
  origin: { origin: 'created', source: null, licence: null, changes: null, checkIsOwn: true },
  checksum: `sha256:${'42'.repeat(32)}`,
  createdAt: stampMetadata.updatedAt,
}
const oldTheoryRow = { v: 1, owner: stepOwner, data: oldTheory }
const legacyTextRows = [
  [
    'step_contents',
    oldTheoryKey,
    {
      v: 2,
      owner: stepOwner,
      data: {
        ...oldTheory,
        kind: 'exercise',
        exercise: { ...asyncTextExercise.spec, origin: oldTheory.origin },
      },
    },
  ],
  [
    'exercise_checks',
    `${draftKey}/1`,
    {
      v: 1,
      owner: stepOwner,
      data: {
        courseId: knownCourseId,
        stepId: exerciseStepId,
        stepVersion: 1,
        checkVersion: 1,
        content: asyncTextExercise.check,
        checksum: oldTheory.checksum,
        createdAt: oldTheory.createdAt,
      },
    },
  ],
  ['drafts', draftKey, { v: 1, owner: stepOwner, data: draftData }],
] as const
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

test('proves fixture record ownership and refuses obsolete or disputed deletion authority', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-generation-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const draft = {
      v: 1,
      owner: stepOwner,
      data: {
        courseId: knownCourseId,
        stepId: exerciseStepId,
        stepVersion: 1,
        variantId: null,
        answer: { kind: 'text', value: '' },
        revision: 1,
        resetFromRevision: null,
        updatedAt: stampMetadata.updatedAt,
      },
    }
    const checkKey = `${draftKey}/1`
    const check = {
      v: 1,
      owner: stepOwner,
      data: {
        courseId: knownCourseId,
        stepId: exerciseStepId,
        stepVersion: 1,
        checkVersion: 1,
        content: asyncTextExercise.check,
        checksum: oldTheory.checksum,
        createdAt: oldTheory.createdAt,
      },
    }
    await store.table('store_state').put('profile', currentRow)
    await store.table('drafts').put(draftKey, draft)
    await store.table('exercise_checks').put(checkKey, check)
    const inventory = inspectPublicationInventory(store)
    const { scope } = inventory.course(knownCourseId)
    for (const [table, key] of [
      ['drafts', draftKey],
      ['exercise_checks', checkKey],
    ]) {
      expect(scope.find((entry) => entry.table === table)?.records).toMatchObject([
        [key, { owner: stepOwner, kind: 'readable' }],
      ])
    }
    const deletion = bindCourseDeletionInventory(store, () => [])
    expect(deletion.capture(knownCourseId)).toMatchObject({
      generation: 21,
      inventory: {
        rows: [
          { table: 'drafts', key: draftKey },
          { table: 'exercise_checks', key: checkKey },
        ],
      },
    })
    const prior = generationHistory.find((row) => row.generation === 18)
    assert.ok(prior)
    const oldStamp = { ...currentRow, data: { ...current, generation: 18 } }
    await store.table('store_state').put('profile', oldStamp)
    expect(
      bindCourseDeletionInventory(store, () => [], prior).capture(knownCourseId),
    ).toMatchObject({
      kind: 'content-unavailable',
      reason: 'record-damaged',
    })
    expect(store.table('store_state').get('profile')).toStrictEqual(oldStamp)
    await store.table('store_state').put('profile', currentRow)
    expect(() => draftWriter(store, () => false).read(draftData, 'text')).toThrow(
      expect.objectContaining({
        outcome: { kind: 'storage-unavailable', reason: 'not-open' },
      }),
    )
    await store.table('drafts').put(draftKey, null)
    const damaged = inspectPublicationInventory(store).course(knownCourseId).scope
    expect(damaged.find(({ table }) => table === 'drafts')?.records).toStrictEqual([
      [draftKey, { owner: stepOwner, kind: 'unreadable', problem: 'damaged' }],
    ])
    const fence = createGenerationFence({ kind: 'current' })
    expect(fence.cleanupBlock(damaged)).toBe('unreadable-course-record')
    expect(deletion.capture(knownCourseId)).toMatchObject({
      inventory: {
        rows: [
          { table: 'drafts', key: draftKey },
          { table: 'exercise_checks', key: checkKey },
        ],
      },
    })
    expect(store.table('drafts').get(draftKey)).toBeNull()

    for (const [row, reason, blocked] of [
      [{ ...draft, v: 3 }, 'record-newer', 'unreadable-course-record'],
      [{ v: 3, data: {} }, 'record-damaged', 'unknown-ownership'],
      [
        { ...draft, owner: `${confirmationId}/${exerciseStepId}` },
        'record-damaged',
        'unknown-ownership',
      ],
    ] as const) {
      await store.table('drafts').put(draftKey, row)
      const currentScope = inspectPublicationInventory(store).course(knownCourseId).scope
      expect(fence.cleanupBlock(currentScope)).toBe(blocked)
      expect(deletion.capture(knownCourseId)).toMatchObject({ kind: 'content-unavailable', reason })
      const draftReason = row.v === 3 ? 'record-newer' : 'record-damaged'
      expect(() => draftWriter(store).read(draftData, 'text')).toThrow(
        expect.objectContaining({
          outcome: {
            kind: 'content-unavailable',
            entity: 'course',
            id: knownCourseId,
            reason: draftReason,
          },
        }),
      )
      expect(store.table('drafts').get(draftKey)).toStrictEqual(row)
      expect(store.table('exercise_checks').get(checkKey)).toStrictEqual(check)
    }
    await store.table('drafts').put(draftKey, draft)
    const futureCheck = { v: 3, owner: stepOwner, data: { stepVersion: '1' } }
    await store.table('exercise_checks').put(checkKey, futureCheck)
    const futureScope = inspectPublicationInventory(store).course(knownCourseId).scope
    expect(fence.cleanupBlock(futureScope)).toBe('unreadable-course-record')
    expect(deletion.capture(knownCourseId)).toMatchObject({
      kind: 'content-unavailable',
      reason: 'record-newer',
    })
    expect(store.table('exercise_checks').get(checkKey)).toStrictEqual(futureCheck)
    await store.table('exercise_checks').put(checkKey, check)

    const alias = `${stepOwner}/01`
    await store.table('drafts').put(alias, draft)
    const withAlias = inspectPublicationInventory(store).course(knownCourseId).scope
    expect(
      withAlias.find(({ table }) => table === 'drafts')?.unreadableProfileRecords,
    ).toStrictEqual([alias])
    expect(deletion.capture(knownCourseId)).toMatchObject({
      kind: 'content-unavailable',
      reason: 'record-damaged',
    })
    expect(store.table('drafts').get(alias)).toStrictEqual(draft)
    await store.close()
  })
})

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

function legacyReadingRows(generation: number) {
  return generation === 20
    ? legacyTextRows
    : ([['step_contents', oldTheoryKey, oldTheoryRow]] as const)
}

/**
 * Read the migrated rows through the installed classifiers, then verify the untouched envelope.
 * @param store Native SQLite reopen after the installed Host has promoted the stamp.
 * @param generation Generation in which these rows were originally written.
 */
function expectLegacyReadingRows(
  store: Parameters<typeof inspectPublicationInventory>[0],
  generation: number,
) {
  if (generation < 20) {
    expect([...store.table('drafts').entries()]).toStrictEqual([])
    expect([...store.table('exercise_checks').entries()]).toStrictEqual([])
  }
  const { scope } = inspectPublicationInventory(store).course(knownCourseId)
  for (const [table, key, legacy] of legacyReadingRows(generation)) {
    expect(scope.find((entry) => entry.table === table)?.records).toStrictEqual([
      [key, { kind: 'readable', owner: stepOwner, data: legacy.data }],
    ])
    expect(store.table(table).get(key)).toStrictEqual(legacy)
  }
}

test.for([8, 10, 11, 15, 17, 18, 19, 20])(
  'admits a generation %s profile without rewriting its course or preserved original',
  async (generation, { onTestFinished }) => {
    const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-learn-generation-')))
    onTestFinished(() => rm(home, { recursive: true, force: true }))
    const name = 'fixture'
    const dir = join(home, 'profiles', name)
    const directory = join(dir, 'dsh-learn')
    await mkdir(directory, { recursive: true })
    await withNativeStore(join(directory, 'courses.sqlite'), async (facility, ctx) => {
      const prior = generationHistory.find((row) => row.generation === generation)
      assert(prior)
      const entries = Object.entries(nativeDomain.tables)
      const priorEntries = entries.filter(([table]) => Object.hasOwn(prior.tables, table))
      const versions = new Map<string, number>(Object.entries(prior.tables))
      const tables = Object.fromEntries(
        priorEntries.map(
          ([table, spec]) => [table, { ...spec, recordVersion: versions.get(table) ?? 1 }] as const,
        ),
      )
      const hasStudiedMarks = generation >= 11
      const expectedMarks = hasStudiedMarks ? [[studiedKey, studiedRow]] : []
      if (hasStudiedMarks) expect(tables).toHaveProperty('studied_marks')
      else expect(tables).not.toHaveProperty('studied_marks')
      const seed = await facility.open({ ...nativeDomain, tables })
      const data = {
        setAsideId: preservedId,
        table: 'last_places',
        key: knownCourseId,
        raw: { v: 1, owner: knownCourseId, data: { position: 'damaged fixture' } },
        problem: 'damaged',
        at: stampMetadata.updatedAt,
      }
      const original = { v: 1, owner: knownCourseId, data }
      const course = {
        v: 1,
        owner: knownCourseId,
        data: {
          courseId: knownCourseId,
          title: 'Geometry',
          state: 'draft',
          origin: { kind: 'created' },
          shortDescription: null,
          description: null,
          iconFileId: null,
          preferences: null,
          rules: null,
          currentPlanVersion: null,
          currentCompositions: [],
          mainSessionId: null,
          lastPackageVersion: 0,
          changeNumber: 0,
          createdAt: stampMetadata.updatedAt,
          creationKey: 'fixture-course',
          deletion: null,
        },
      }
      await seed.table('store_state').put('profile', {
        v: 1,
        owner: '',
        data: { ...stampMetadata, generation },
      })
      await seed.table('courses').put(knownCourseId, course)
      await seed.table('set_aside_records').put(preservedId, original)
      if (hasStudiedMarks) await seed.table('studied_marks').put(studiedKey, studiedRow)
      if (generation >= 18) {
        for (const [table, key, legacy] of legacyReadingRows(generation))
          await seed.table(table).put(key, legacy)
      }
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
          data: { generation: 21 },
        })
        expect(upgraded.table('courses').get(knownCourseId)).toStrictEqual(course)
        expect([...upgraded.table('studied_marks').entries()]).toStrictEqual(expectedMarks)
        expect([...upgraded.table('panel_preferences').entries()]).toStrictEqual([])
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
      if (generation >= 17) {
        const reopened = await facility.open(nativeDomain)
        try {
          expect(reopened.table('store_state').get('profile')).toMatchObject({
            data: { generation: 21 },
          })
          expect(reopened.table('courses').get(knownCourseId)).toStrictEqual(course)
          expect([...reopened.table('studied_marks').entries()]).toStrictEqual(expectedMarks)
          expect(reopened.table('set_aside_records').get(preservedId)).toStrictEqual(original)
          expect([...reopened.table('panel_preferences').entries()]).toStrictEqual([])
          if (generation >= 18) expectLegacyReadingRows(reopened, generation)
        } finally {
          await reopened.close()
        }
      }
    })
  },
)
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
    await seed.table('studied_marks').put(studiedKey, studiedRow)
    await seed.close()

    const older = await facility.open(nativeDomain)
    const stamp = older.table('store_state')
    const state = await initializeStoreState(stamp, current, false)
    expect(state).toStrictEqual(expected)
    const fence = createGenerationFence(state)
    expect(fence.canMutate(true, knownCourseId, [])).toBe(false)
    expect(fence.cleanupBlock([])).toBe('unknown-generation')
    await expect(
      putStudiedMark(
        createRecordWriter(older, fence, () => []),
        studiedMark,
      ),
    ).rejects.toMatchObject({ outcome: { kind: 'storage-unavailable', reason: 'not-open' } })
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
    expect(reopened.table('studied_marks').get(studiedKey)).toStrictEqual(studiedRow)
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
      generation: 21,
      inventory: {
        rows: [
          { table: 'confirmations', key: confirmationId },
          { table: 'gap_decisions', key: gapDecisionId },
        ],
      },
    })

    const disputedCourseId = 'c17416dd-2dad-41ed-a16d-da3bed82b5df'
    expect(deletion.capture(disputedCourseId)).toMatchObject({ generation: 21 })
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

// Failure changes storage/panel-preferences.ts: independent edits and cleanup share one slot.
test('merges panel choices in profile order and only clears a matching selection', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-panel-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const rows = store.table('panel_preferences')
    const put = vi.spyOn(rows, 'put')
    const changed = vi.fn()
    const queue = new CourseWriteQueue()
    const bind = () =>
      bindPanelPreferences(
        store,
        createGenerationFence({ kind: 'current' }),
        queue,
        () => {},
        changed,
      )
    const readCourse = (id: string) =>
      Promise.resolve(
        id === knownCourseId
          ? { kind: 'active' as const }
          : { kind: 'course-not-found' as const, courseId: id },
      )
    const first = bind()
    const second = bind()
    await expect(first.get(readCourse)).resolves.toStrictEqual({
      lastCourseId: null,
      outlineVisible: true,
    })
    const edits = await Promise.all([
      second.save({ outlineVisible: false }, readCourse),
      first.save({ lastCourseId: knownCourseId }, readCourse),
    ])
    expect(edits).toStrictEqual([
      { lastCourseId: null, outlineVisible: false },
      { lastCourseId: knownCourseId, outlineVisible: false },
    ])
    await expect(
      first.save({ lastCourseId: preservedId, outlineVisible: true }, readCourse),
    ).resolves.toEqual({
      kind: 'course-not-found',
      courseId: preservedId,
    })
    await second.save({ outlineVisible: false }, readCourse)
    await first.clearLastSelectionIf(preservedId, queue.signal)
    expect(put).toHaveBeenCalledTimes(2)
    expect(changed).toHaveBeenCalledTimes(2)
    await expect(second.get(readCourse)).resolves.toStrictEqual({
      lastCourseId: knownCourseId,
      outlineVisible: false,
    })
    await expect(
      second.get((courseId) => Promise.resolve({ kind: 'course-not-found', courseId })),
    ).resolves.toStrictEqual({ lastCourseId: null, outlineVisible: false })
    await first.clearLastSelectionIf(knownCourseId, queue.signal)
    expect(put).toHaveBeenCalledTimes(3)
    expect(changed).toHaveBeenCalledTimes(3)
    expect(rows.get('profile')).toMatchObject({
      v: 1,
      owner: '',
      data: { lastCourseId: null, outlineVisible: false },
    })
    expect(await first.get(readCourse, queue.signal)).toStrictEqual({
      lastCourseId: null,
      outlineVisible: false,
    })
    await queue.dispose()
    await store.close()
  })
})

// Failure changes storage/panel-preferences.ts: course refusals and scope cancellation cannot write.
test('refuses unproved courses and cannot dispatch after its scope closes', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-panel-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const rows = store.table('panel_preferences')
    const put = vi.spyOn(rows, 'put')
    const changed = vi.fn()
    const queue = new CourseWriteQueue()
    const within = vi.spyOn(queue, 'within')
    const withinProfile = vi.spyOn(queue, 'withinProfile')
    const entriesSpy = vi.spyOn(rows, 'entries')
    const panel = bindPanelPreferences(
      store,
      createGenerationFence({ kind: 'current' }),
      queue,
      () => {},
      changed,
    )
    const unusedProof = vi.fn(() => Promise.resolve({ kind: 'active' as const }))
    await expect(panel.save({}, unusedProof)).resolves.toStrictEqual({
      kind: 'invalid-input',
      issues: [
        { path: 'lastCourseId', reason: 'required', limit: null },
        { path: 'outlineVisible', reason: 'required', limit: null },
      ],
    })
    await expect(
      panel.save({ lastCourseId: 'not-an-id', outlineVisible: false }, unusedProof),
    ).resolves.toStrictEqual({
      kind: 'invalid-input',
      issues: [{ path: 'lastCourseId', reason: 'format', limit: null }],
    })
    expect(within).not.toHaveBeenCalled()
    expect(withinProfile).not.toHaveBeenCalled()
    expect(entriesSpy).not.toHaveBeenCalled()
    expect(unusedProof).not.toHaveBeenCalled()
    entriesSpy.mockRestore()
    const request = { lastCourseId: knownCourseId, outlineVisible: false }
    const deletion = {
      kind: 'course-deleting',
      cleanupFailed: true,
      courseId: knownCourseId,
    } as const
    await expect(panel.save(request, () => Promise.resolve(deletion))).resolves.toStrictEqual(
      deletion,
    )
    const unreadable = {
      kind: 'content-unavailable',
      entity: 'course',
      id: knownCourseId,
      reason: 'record-newer',
    } as const
    await expect(panel.save(request, () => Promise.resolve(unreadable))).resolves.toStrictEqual(
      unreadable,
    )
    const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' } as const
    await expect(panel.save(request, () => Promise.resolve(unavailable))).resolves.toStrictEqual(
      unavailable,
    )
    const cancelled = new AbortController()
    const active = { kind: 'active' } as const
    await expect(
      panel.save(
        request,
        () => {
          cancelled.abort(new Error('Cancelled during proof'))
          return Promise.resolve(active)
        },
        cancelled.signal,
      ),
    ).rejects.toThrow('Cancelled during proof')
    await expect(
      panel.save(request, () => Promise.reject(new Error('Broken course reader'))),
    ).rejects.toThrow('Broken course reader')
    const beforePut = new AbortController()
    const entries = rows.entries.bind(rows)
    const interruptedRead = vi.spyOn(rows, 'entries').mockImplementationOnce(() => {
      beforePut.abort(new Error('Cancelled after reading preferences'))
      return entries()
    })
    await expect(
      panel.save({ outlineVisible: false }, () => Promise.resolve(active), beforePut.signal),
    ).rejects.toThrow('Cancelled after reading preferences')
    interruptedRead.mockRestore()
    expect(put).not.toHaveBeenCalled()
    expect(changed).not.toHaveBeenCalled()
    await panel.save(request, () => Promise.resolve(active))
    await expect(
      panel.get(() => Promise.reject(new Error('Broken course reader'))),
    ).rejects.toThrow('Broken course reader')
    await expect(panel.get(() => Promise.resolve(active), cancelled.signal)).rejects.toThrow(
      'Cancelled during proof',
    )
    await queue.dispose()
    await expect(
      panel.save({ outlineVisible: true }, () => Promise.resolve(active)),
    ).resolves.toStrictEqual({ kind: 'storage-unavailable', reason: 'not-open' })
    await expect(panel.get(() => Promise.resolve(active))).resolves.toStrictEqual({
      kind: 'storage-unavailable',
      reason: 'not-open',
    })
    expect(put).toHaveBeenCalledTimes(1)
    expect(changed).toHaveBeenCalledTimes(1)
    await store.close()
  })
})

// Failure changes storage/panel-preferences.ts or the current profile preservation codec.
test('preserves owned damaged preferences only before an explicit complete replacement', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-panel-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const rows = store.table('panel_preferences')
    const originals = store.table('set_aside_records')
    const original = { v: 1, owner: '', data: { outlineVisible: 'not-a-boolean', extra: [null] } }
    await rows.put('profile', original)
    const changed = vi.fn()
    const queue = new CourseWriteQueue()
    const panel = bindPanelPreferences(
      store,
      createGenerationFence({ kind: 'current' }),
      queue,
      () => {},
      changed,
    )
    const active = () => Promise.resolve({ kind: 'active' as const })
    const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' }
    await expect(panel.get(active)).resolves.toStrictEqual(unavailable)
    await expect(panel.save({ outlineVisible: false }, active)).resolves.toStrictEqual(unavailable)
    expect([...originals.entries()]).toStrictEqual([])
    expect(rows.get('profile')).toStrictEqual(original)
    const request = { lastCourseId: knownCourseId, outlineVisible: false }
    const preserve = vi.spyOn(originals, 'put').mockRejectedValueOnce(new Error('Fixture refusal'))
    await expect(panel.save(request, active)).resolves.toStrictEqual({
      kind: 'write-failed',
      reason: 'backend-error',
    })
    expect(rows.get('profile')).toStrictEqual(original)
    expect(changed).not.toHaveBeenCalled()
    preserve.mockRestore()
    const cancelled = new AbortController()
    const actualPut = originals.put.bind(originals)
    vi.spyOn(originals, 'put').mockImplementationOnce(async (key, value) => {
      await actualPut(key, value)
      cancelled.abort(new Error('Cancelled after preserving'))
    })
    await expect(panel.save(request, active, cancelled.signal)).rejects.toThrow(
      'Cancelled after preserving',
    )
    expect(rows.get('profile')).toStrictEqual(original)
    expect(changed).not.toHaveBeenCalled()
    await expect(panel.save(request, active)).resolves.toStrictEqual(request)
    const [saved] = [...originals.entries()]
    assert.ok(saved)
    const [key] = saved
    expect(preservation.inspect(originals, () => {}).read(key)).toMatchObject({
      kind: 'readable',
      owner: '',
      data: { table: 'panel_preferences', key: 'profile', raw: original },
    })
    expect(changed).toHaveBeenCalledTimes(1)
    await queue.dispose()
    await store.close()
  })
})

// Failure changes storage/panel-preferences.ts or the native singleton proof it relies on.
test.for([
  { slot: 'profile', row: { v: 2, owner: '', data: {} } },
  { slot: 'profile', row: { v: 1, owner: knownCourseId, data: {} } },
  { slot: 'wrong-slot', row: { v: 1, owner: '', data: {} } },
])(
  'does not replace a newer, foreign or misaddressed preference: $slot $row',
  async ({ slot, row }) => {
    await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-panel-'))
    await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
      const store = await facility.open(nativeDomain)
      const rows = store.table('panel_preferences')
      await rows.put(slot, row)
      const put = vi.spyOn(rows, 'put')
      const changed = vi.fn()
      const queue = new CourseWriteQueue()
      const panel = bindPanelPreferences(
        store,
        createGenerationFence({ kind: 'current' }),
        queue,
        () => {},
        changed,
      )
      const active = () => Promise.resolve({ kind: 'active' as const })
      await expect(
        panel.save({ lastCourseId: knownCourseId, outlineVisible: true }, active),
      ).resolves.toStrictEqual({ kind: 'storage-unavailable', reason: 'read-failed' })
      await panel.clearLastSelectionIf(knownCourseId, queue.signal)
      expect(put).not.toHaveBeenCalled()
      expect(changed).not.toHaveBeenCalled()
      expect([...rows.entries()]).toStrictEqual([[slot, row]])
      expect([...store.table('set_aside_records').entries()]).toStrictEqual([])
      await queue.dispose()
      await store.close()
    })
  },
)

// Failure changes storage/panel-preferences.ts or the native profile acknowledgement guard.
test('fences unknown generation and quarantines unacknowledged panel choices', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-panel-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const rows = store.table('panel_preferences')
    const actualPut = rows.put.bind(rows)
    const put = vi.spyOn(rows, 'put')
    const changed = vi.fn()
    const queue = new CourseWriteQueue()
    const bind = (kind: 'current' | 'unreadable') =>
      bindPanelPreferences(store, createGenerationFence({ kind }), queue, () => {}, changed)
    const active = () => Promise.resolve({ kind: 'active' as const })
    await expect(bind('unreadable').save({ outlineVisible: false }, active)).resolves.toStrictEqual(
      {
        kind: 'storage-unavailable',
        reason: 'not-open',
      },
    )
    expect(put).not.toHaveBeenCalled()
    const pending = Promise.withResolvers<undefined>()
    put.mockImplementationOnce(async (key, value) => {
      await actualPut(key, value)
      await pending.promise
      throw Object.assign(new Error('Fixture acknowledgement loss'), { code: 'unknown-state' })
    })
    const attempt = bind('current').save({ outlineVisible: false }, active)
    await vi.waitFor(() => {
      expect(put).toHaveBeenCalledTimes(1)
    })
    const unreadable = { kind: 'storage-unavailable', reason: 'read-failed' }
    await expect(bind('current').get(active)).resolves.toStrictEqual(unreadable)
    expect(changed).not.toHaveBeenCalled()
    pending.resolve(undefined)
    await expect(attempt).resolves.toStrictEqual(unreadable)
    await expect(bind('current').save({ outlineVisible: true }, active)).resolves.toStrictEqual(
      unreadable,
    )
    expect(put).toHaveBeenCalledTimes(1)
    expect(changed).not.toHaveBeenCalled()
    await queue.dispose()
    await store.close()
  })
})

const studiedMark = {
  courseId: knownCourseId,
  stepId: '63990023-707f-4e8d-a5a2-fc6e4aa80811',
  stepVersion: 2,
  studiedAt: '2026-03-01T10:20:30.000Z',
}
const studiedKey = '93e371c6-5518-4d58-bf62-3b3667e2a41f/63990023-707f-4e8d-a5a2-fc6e4aa80811'
const studiedRow = { v: 1, owner: knownCourseId, data: studiedMark }
const damagedMark: unknown = JSON.parse('{"shape":[1,null,{"__proto__":{"kept":true}}]}')
const writerForMark = (store: Parameters<typeof createRecordWriter>[0]) =>
  createRecordWriter(
    store,
    createGenerationFence({ kind: 'current' }),
    (id) => inspectPublicationInventory(store).course(id).scope,
  )

test('preserves the first studied mark at its stable address after native reopen', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-mark-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const seed = await facility.open(nativeDomain)
    const writer = writerForMark(seed)
    const put = vi
      .spyOn(seed.table('studied_marks'), 'put')
      .mockRejectedValueOnce(new Error('Fixture refusal'))
    await expect(putStudiedMark(writer, studiedMark)).rejects.toMatchObject({
      outcome: { kind: 'write-failed', reason: 'backend-error' },
    })
    expect(readStudiedMark(seed, knownCourseId, studiedMark.stepId)).toStrictEqual({
      kind: 'missing',
    })
    put.mockRestore()
    expect(await putStudiedMark(writer, studiedMark)).toBe(true)
    const different = { ...studiedMark, stepVersion: 3, studiedAt: stampMetadata.updatedAt }
    const repeat = await putStudiedMark(writer, different)
    await seed.close()

    const reopened = await facility.open(nativeDomain)
    expect(reopened.table('studied_marks').get(studiedKey)).toStrictEqual(studiedRow)
    expect(parseStudiedMarkRecord(`${studiedKey}/2`, studiedMark)).toBeUndefined()
    expect(readStudiedMark(reopened, knownCourseId, studiedMark.stepId)).toStrictEqual({
      kind: 'readable',
      owner: knownCourseId,
      data: studiedMark,
    })
    expect(repeat).toBe(false)
    await reopened.close()
  })
})

test('does not recognize a versioned alias as an owned studied mark slot', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-mark-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const marks = store.table('studied_marks')
    const alias = `${studiedMark.stepId}/2`
    const invalidKey = `${studiedKey}/2`
    await marks.put(invalidKey, studiedRow)
    expect(readStudiedMark(store, knownCourseId, alias)).toStrictEqual({
      kind: 'unreadable',
      owner: null,
      problem: 'damaged',
    })
    expect(readStudiedMark(store, knownCourseId, studiedMark.stepId)).toStrictEqual({
      kind: 'missing',
    })
    expect(marks.get(invalidKey)).toStrictEqual(studiedRow)
    await store.close()
  })
})

test('replaces a damaged studied mark only after acknowledged preservation of the opaque original', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-mark-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const seed = await facility.open(nativeDomain)
    await seed.table('store_state').put('profile', currentRow)
    const marks = seed.table('studied_marks')
    await marks.put(studiedKey, damagedMark)
    const writer = writerForMark(seed)
    expect(readStudiedMark(seed, knownCourseId, studiedMark.stepId)).toMatchObject({
      kind: 'unreadable',
      problem: 'damaged',
    })
    const preserved = seed.table('set_aside_records')
    const originalPut = preserved.put.bind(preserved)
    const preserve = vi.spyOn(preserved, 'put').mockRejectedValueOnce(new Error('Fixture refusal'))
    await expect(putStudiedMark(writer, studiedMark)).rejects.toMatchObject({
      outcome: { kind: 'write-failed', reason: 'backend-error' },
    })
    expect(JSON.stringify(marks.get(studiedKey))).toBe(JSON.stringify(damagedMark))
    expect([...preserved.entries()]).toStrictEqual([])

    preserve.mockImplementationOnce(async (key, value) => {
      await originalPut(key, value)
      expect(JSON.stringify(marks.get(studiedKey))).toBe(JSON.stringify(damagedMark))
    })
    expect(await putStudiedMark(writer, studiedMark)).toBe(true)
    preserve.mockRestore()
    await seed.close()

    const reopened = await facility.open(nativeDomain)
    expect(reopened.table('studied_marks').get(studiedKey)).toStrictEqual(studiedRow)
    const entries = [...reopened.table('set_aside_records').entries()]
    expect(entries).toHaveLength(1)
    const entry = entries[0]
    assert(entry)
    const [setAsideId, original] = entry
    expect(original).toMatchObject({
      v: 4,
      owner: knownCourseId,
      data: {
        setAsideId,
        table: 'studied_marks',
        key: studiedKey,
        problem: 'damaged',
        at: studiedMark.studiedAt,
      },
    })
    assert(typeof original === 'object' && original && 'data' in original)
    assert(typeof original.data === 'object' && original.data && 'raw' in original.data)
    expect(JSON.stringify(original.data.raw)).toBe(JSON.stringify(damagedMark))

    const foreign = { ...studiedMark, courseId: confirmationId }
    expect(await putStudiedMark(writerForMark(reopened), foreign)).toBe(true)
    const deletion = bindCourseDeletionInventory(reopened, () => [])
    expect(deletion.capture(knownCourseId)).toMatchObject({
      generation: 21,
      inventory: {
        rows: [
          { table: 'set_aside_records', key: setAsideId },
          { table: 'studied_marks', key: studiedKey },
        ],
      },
    })
    const setAside = reopened.table('set_aside_records')
    for (const disputed of [
      { ...original, owner: confirmationId },
      { ...original, data: { ...original.data, key: `${studiedKey}/3` } },
    ]) {
      await setAside.put(setAsideId, disputed)
      expect(deletion.capture(knownCourseId)).toMatchObject({
        kind: 'content-unavailable',
        reason: 'record-damaged',
      })
    }
    await reopened.close()
  })
})

test('pre-aborted replacement neither preserves nor overwrites the damaged studied mark', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-mark-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const marks = store.table('studied_marks')
    await marks.put(studiedKey, damagedMark)
    expect(await putStudiedMark(writerForMark(store), studiedMark, AbortSignal.abort())).toBe(false)
    expect(marks.get(studiedKey)).toStrictEqual(damagedMark)
    expect([...store.table('set_aside_records').entries()]).toStrictEqual([])
    await store.close()
  })
})

test('cancellation after acknowledged preservation does not replace the original studied mark', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-mark-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const marks = store.table('studied_marks')
    await marks.put(studiedKey, damagedMark)
    const preserved = store.table('set_aside_records')
    const writer = writerForMark(store)
    const cancel = new AbortController()
    const originalPut = preserved.put.bind(preserved)
    const put = vi.spyOn(preserved, 'put').mockImplementationOnce(async (key, value) => {
      await originalPut(key, value)
      cancel.abort()
    })
    expect(await putStudiedMark(writer, studiedMark, cancel.signal)).toBe(false)
    put.mockRestore()
    await store.close()

    const reopened = await facility.open(nativeDomain)
    expect(JSON.stringify(reopened.table('studied_marks').get(studiedKey))).toBe(
      JSON.stringify(damagedMark),
    )
    expect([...reopened.table('set_aside_records').entries()]).toHaveLength(1)
    await reopened.close()
  })
})

test('refuses the mismatched step slot without blocking a mark for another course', async () => {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-mark-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const marks = store.table('studied_marks')
    const original = { ...studiedRow, data: { ...studiedMark, stepId: confirmationId } }
    await marks.put(studiedKey, original)
    const writer = writerForMark(store)
    await expect(putStudiedMark(writer, studiedMark)).rejects.toMatchObject({
      outcome: { kind: 'content-unavailable', reason: 'record-damaged' },
    })
    const foreign = { ...studiedMark, courseId: confirmationId }
    expect(await putStudiedMark(writer, foreign)).toBe(true)
    expect(readStudiedMark(store, knownCourseId, studiedMark.stepId)).toStrictEqual({
      kind: 'unreadable',
      owner: knownCourseId,
      problem: 'damaged',
    })
    expect(readStudiedMark(store, confirmationId, studiedMark.stepId)).toStrictEqual({
      kind: 'readable',
      owner: confirmationId,
      data: foreign,
    })
    expect(marks.get(studiedKey)).toStrictEqual(original)
    expect([...store.table('set_aside_records').entries()]).toStrictEqual([])
    await store.close()
  })
})

const unreadablePut = { outcome: { kind: 'storage-unavailable', reason: 'read-failed' } }

test.for([
  { table: 'studied_marks', persisted: false },
  { table: 'studied_marks', persisted: true },
  { table: 'set_aside_records', persisted: true },
] as const)(
  'quarantines the exact mark after unknown $table acknowledgement (applied: $persisted)',
  async ({ table, persisted }) => {
    await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-mark-'))
    await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
      const seed = await facility.open(nativeDomain)
      await seed.table('store_state').put('profile', currentRow)
      const preserving = table === 'set_aside_records'
      if (preserving) await seed.table('studied_marks').put(studiedKey, damagedMark)
      const rows = seed.table(table)
      const originalPut = rows.put.bind(rows)
      const entered = Promise.withResolvers<undefined>()
      const release = Promise.withResolvers<undefined>()
      const put = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
        if (persisted) await originalPut(key, value)
        entered.resolve(undefined)
        await release.promise
        throw Object.assign(new Error('Fixture acknowledgement loss'), { code: 'unknown-state' })
      })
      const writer = writerForMark(seed)
      const read = () => readStudiedMark(seed, knownCourseId, studiedMark.stepId)
      const writing = putStudiedMark(writer, studiedMark)
      try {
        await entered.promise
        expect(read).toThrow(expect.objectContaining(unreadablePut))
      } finally {
        release.resolve(undefined)
        await expect(writing).rejects.toMatchObject(unreadablePut)
      }
      expect(read).toThrow(expect.objectContaining(unreadablePut))
      expect(readStudiedMark(seed, knownCourseId, confirmationId)).toStrictEqual({
        kind: 'missing',
      })
      expect(bindCourseDeletionInventory(seed, () => []).capture(knownCourseId)).toStrictEqual(
        unreadablePut.outcome,
      )
      await expect(putStudiedMark(writerForMark(seed), studiedMark)).rejects.toMatchObject(
        unreadablePut,
      )
      expect(put).toHaveBeenCalledTimes(1)
      const expected = preserving ? damagedMark : persisted ? studiedRow : undefined
      expect(seed.table('studied_marks').get(studiedKey)).toStrictEqual(expected)
      put.mockRestore()
      await seed.close()

      const reopened = await facility.open(nativeDomain)
      const record = readStudiedMark(reopened, knownCourseId, studiedMark.stepId)
      expect(record.kind).toBe(preserving ? 'unreadable' : persisted ? 'readable' : 'missing')
      expect(reopened.table('studied_marks').get(studiedKey)).toStrictEqual(expected)
      await reopened.close()
    })
  },
)

test.for([
  { edit: { data: { ...studiedMark, stepVersion: '2' } }, problem: 'damaged', refusal: undefined },
  { edit: { data: { ...studiedMark, extra: true } }, problem: 'damaged', refusal: undefined },
  {
    edit: { data: { ...studiedMark, courseId: confirmationId } },
    problem: 'damaged',
    refusal: 'record-damaged',
  },
  { edit: { owner: confirmationId }, problem: 'damaged', refusal: 'record-damaged' },
  { edit: { v: 2, data: null }, problem: 'newer-version', refusal: 'record-newer' },
  {
    edit: { v: 2, data: { stepId: { stableId: 'future-step-address' } } },
    problem: 'newer-version',
    refusal: 'record-newer',
  },
  {
    edit: { v: 2, owner: confirmationId, data: { stepId: { stableId: 'future-step-address' } } },
    problem: 'damaged',
    refusal: 'record-damaged',
  },
  {
    edit: { v: 2, extra: true, data: { stepId: { stableId: 'future-step-address' } } },
    problem: 'damaged',
    refusal: 'record-damaged',
  },
] as const)(
  'strictly classifies a stored mark with problem $problem and refusal $refusal',
  async ({ edit, problem, refusal }) => {
    await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-mark-'))
    await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
      const store = await facility.open(nativeDomain)
      const row = { ...studiedRow, ...edit }
      await store.table('studied_marks').put(studiedKey, row)
      const record = readStudiedMark(store, knownCourseId, studiedMark.stepId)
      expect(record).toMatchObject({ kind: 'unreadable', problem })
      if (refusal !== undefined) {
        await expect(putStudiedMark(writerForMark(store), studiedMark)).rejects.toMatchObject({
          outcome: { kind: 'content-unavailable', reason: refusal },
        })
        expect([...store.table('set_aside_records').entries()]).toStrictEqual([])
      }
      if (refusal === 'record-newer') {
        expect(record).toStrictEqual({
          kind: 'unreadable',
          owner: knownCourseId,
          problem: 'newer-version',
          version: 2,
        })
        await expect(
          putStudiedMark(writerForMark(store), { ...studiedMark, stepId: confirmationId }),
        ).rejects.toMatchObject({
          outcome: { kind: 'content-unavailable', reason: 'record-newer' },
        })
      }
      expect(store.table('studied_marks').get(studiedKey)).toStrictEqual(row)
      await store.close()
    })
  },
)
