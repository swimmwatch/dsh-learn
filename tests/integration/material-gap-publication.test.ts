import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { confirmationContract } from '../../packages/learn/src/host/authoring/index.ts'
import { applicableGapChoice } from '../../packages/learn/src/host/materials/model/material-gap-decisions.ts'
import { bindMaterialGapPublication } from '../../packages/learn/src/host/materials/storage/material-gap-publication.ts'
import { readConfirmedMaterialGapDecisions } from '../../packages/learn/src/host/materials/storage/material-gap-snapshot.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  nativeDomain,
  type openNativeDomain,
} from '../../packages/learn/src/host/storage/native-domain.ts'
import {
  createRecordWriter,
  isCourseHistorySettled,
} from '../../packages/learn/src/host/storage/record-writer.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const materialId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const questionId = '3043967c-6282-4e16-a52d-bf04cc036bcc'
const nextQuestion = 'd1480854-1cab-4bd0-8760-d1d27aa09274'
const lastQuestion = 'a4724a25-c321-4eb6-84e6-c8a71b65f154'
const otherCourse = '26fa0fae-5ed1-4ce3-ae07-e6fdd9f0e2e8'
const at = '2026-01-02T03:04:05.000Z'
const ref = { materialId, materialVersion: 1, resultNumber: 1, gapId: 'original' }
const locator = { kind: 'page', label: 'Pages 2–6', start: 2, end: 6 } as const
const gap = {
  gapId: 'original',
  locator,
  reason: 'image-not-analysed',
  remedy: null,
  processingKind: null,
} as const
const intent = {
  sessionId: 'chat-one',
  questionId,
  shownText: 'Не разобраны изображения: страницы 2–6',
  shown: {
    gaps: [{ ref, locator, reason: 'image-not-analysed', remedy: null, decision: null }],
    affectedTopics: [],
    choices: ['continue', 'replace', 'postpone'],
  },
  choice: 'postpone',
} as const

const draft = {
  courseId,
  title: 'A draft',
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
  changeNumber: 0,
  createdAt: at,
  creationKey: 'fixture-course',
  deletion: null,
}
const material = {
  courseId,
  materialId,
  title: 'Fixture material',
  kind: 'file',
  purpose: 'basis',
  addedBy: 'learner',
  storedState: 'candidate',
  firstReadVersion: null,
  acceptedVersions: [],
  packageTransfer: 'undecided',
  packagedState: null,
  sourceLocation: null,
  transcriptOf: null,
  addedAt: at,
}
const version = {
  courseId,
  materialId,
  materialVersion: 1,
  createdAt: at,
  checksum: null,
  copyState: 'none',
  noCopyReason: 'Fixture copy unavailable',
  origin: { address: '', readAt: at },
  storedState: 'received',
  erasedResultNumber: null,
  copyFileIds: [],
  volume: null,
}
const result = {
  courseId,
  materialId,
  materialVersion: 1,
  resultNumber: 1,
  operationId: null,
  contentFileId: null,
  text: null,
  imageFileIds: [],
  manifest: { processors: [], settings: '', coveredParts: [], transcriptFrom: null },
  gaps: [gap],
  includedPartCount: 0,
  createdAt: at,
}
const envelope = (data: unknown, owner = courseId) => ({ v: 1, owner, data })
const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' }
type Store = Awaited<ReturnType<typeof openNativeDomain>>
type Publisher = ReturnType<typeof bindMaterialGapPublication>
type Intent = Parameters<Parameters<Parameters<Publisher['withWrite']>[2]>[0]['publish']>[0]

async function seed(store: Store) {
  await store.table('courses').put(courseId, envelope(draft))
  await store.table('materials').put(`${courseId}/${materialId}`, envelope(material))
  await store.table('material_versions').put(`${courseId}/${materialId}/1`, envelope(version))
  await store.table('processing_results').put(`${courseId}/${materialId}/1/1`, envelope(result))
}

const writerFor = (store: Store, inspect: Parameters<typeof createRecordWriter>[2] = () => []) =>
  createRecordWriter(store, createGenerationFence({ kind: 'current' }), inspect)

function prepare(
  store: Store,
  queue: CourseWriteQueue,
  callId: string,
  eligible = true,
  writer = writerFor(store),
) {
  return bindMaterialGapPublication(store, writer, queue, {
    callId,
    canChangeCourse: () => eligible,
    requireTranscriptSettled: () => {},
    read: () => Promise.resolve({ kind: 'unreadable', reason: 'missing' }),
  })
}

function publish(publisher: Publisher, choice: Intent, signal = new AbortController().signal) {
  return publisher.withWrite(courseId, signal, (scope) => scope.publish(choice))
}

/**
 * @param onTestFinished Removes this test's temporary database after all native openings close.
 * @param exercise The real store and queue, plus an authoritative reopen of the same database.
 */
async function withGapFixture(
  onTestFinished: (cleanup: () => Promise<void>) => void,
  exercise: (store: Store, queue: CourseWriteQueue, reopen: () => Promise<Store>) => Promise<void>,
) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-gap-publication-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const queue = new CourseWriteQueue()
    let active = await facility.open(nativeDomain)
    try {
      await seed(active)
      await exercise(active, queue, async () => {
        await queue.dispose()
        await active.close()
        active = await facility.open(nativeDomain)
        return active
      })
    } finally {
      vi.restoreAllMocks()
      await queue.dispose()
      await active.close()
    }
  })
}

test('confirms the bound answer before an acknowledged deciding row and reopens the same choice', async ({
  onTestFinished,
}) => {
  await withGapFixture(onTestFinished, async (store, queue, reopen) => {
    const gapRows = store.table('gap_decisions')
    const put = gapRows.put.bind(gapRows)
    const deciding = vi.spyOn(gapRows, 'put').mockImplementation(async (key, value) => {
      expect(store.table('confirmations').get(questionId)).toMatchObject(
        envelope({
          confirmationId: questionId,
          courseId,
          subject: { kind: 'gap-decision', courseId, gaps: [ref] },
          shown: 'Не разобраны изображения: страницы 2–6',
          answers: [{ kind: 'gap-choice', choice: 'postpone' }],
          sessionId: 'chat-one',
          callId: 'tool-call-one',
        }),
      )
      expect([...gapRows.entries()]).toEqual([])
      await put(key, value)
    })
    expect(await publish(prepare(store, queue, 'tool-call-one'), intent)).toEqual({
      kind: 'acknowledged',
      value: { confirmationId: questionId },
    })
    expect(deciding).toHaveBeenCalledTimes(1)
    const rows = [...gapRows.entries()]
    const [persisted] = rows
    expect(rows).toHaveLength(1)
    assert(persisted)
    const [key, record] = persisted
    expect(record).toMatchObject(
      envelope({
        gapDecisionId: key,
        courseId,
        gaps: [ref],
        choice: 'postpone',
        confirmationId: questionId,
      }),
    )
    expect(store.table('materials').get(`${courseId}/${materialId}`)).toEqual(envelope(material))
    expect(store.table('courses').get(courseId)).toEqual(envelope(draft))
    const reopened = await reopen()
    expect([...reopened.table('gap_decisions').entries()]).toEqual(rows)
    expect(readConfirmedMaterialGapDecisions(reopened, courseId)).toEqual([
      expect.objectContaining({
        choice: 'postpone',
        gaps: [{ ref, locator }],
        confirmationId: questionId,
      }),
    ])
  })
})

test('preserves the original receipt on an identical answer and applies a changed choice to a contained remainder', async ({
  onTestFinished,
}) => {
  await withGapFixture(onTestFinished, async (store, queue, reopen) => {
    const first = await publish(prepare(store, queue, 'first'), intent)
    assert(first.kind === 'acknowledged')
    const gapRows = store.table('gap_decisions')
    const retained = [...gapRows.entries()]
    const repeated = await publish(prepare(store, queue, 'repeat'), {
      ...intent,
      questionId: nextQuestion,
    })
    expect(repeated).toEqual({ kind: 'acknowledged', value: { confirmationId: questionId } })
    expect([...gapRows.entries()]).toEqual(retained)
    expect(store.table('confirmations').get(nextQuestion)).toBeDefined()

    const remainder = { ...ref, resultNumber: 2, gapId: 'narrow' }
    const inside = { ...locator, label: 'Pages 3–4', start: 3, end: 4 }
    const newPlace = { ...locator, label: 'Page 8', start: 8, end: 8 }
    await store.table('processing_results').put(
      `${courseId}/${materialId}/1/2`,
      envelope({
        ...result,
        resultNumber: 2,
        gaps: [
          { ...gap, gapId: 'narrow', locator: inside },
          { ...gap, gapId: 'new', locator: newPlace },
        ],
      }),
    )
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse(at))
    const changed = await publish(prepare(store, queue, 'change'), {
      ...intent,
      questionId: lastQuestion,
      sessionId: 'chat-two',
      choice: 'replace',
      shown: {
        ...intent.shown,
        gaps: [
          {
            ref: remainder,
            locator: inside,
            reason: 'image-not-analysed',
            remedy: null,
            decision: 'postpone',
          },
        ],
      },
    })
    expect(changed).toEqual({ kind: 'acknowledged', value: { confirmationId: lastQuestion } })
    expect([...gapRows.entries()]).toHaveLength(2)
    const reopened = await reopen()
    const decisions = readConfirmedMaterialGapDecisions(reopened, courseId)
    expect(decisions.map(({ choice }) => choice)).toEqual(['postpone', 'replace'])
    expect(applicableGapChoice({ ref: remainder, locator: inside }, decisions)).toBe('replace')
    expect(
      applicableGapChoice({ ref: { ...remainder, gapId: 'new' }, locator: newPlace }, decisions),
    ).toBeNull()
    expect(applicableGapChoice({ ref, locator }, decisions)).toBe('postpone')
  })
})

test('after acknowledged confirmation a cancellation leaves only an answer; reopen allows a fresh question', async ({
  onTestFinished,
}) => {
  await withGapFixture(onTestFinished, async (store, queue, reopen) => {
    const controller = new AbortController()
    const answers = store.table('confirmations')
    const put = answers.put.bind(answers)
    vi.spyOn(answers, 'put').mockImplementation(async (key, value) => {
      await put(key, value)
      controller.abort()
    })
    expect(await publish(prepare(store, queue, 'first'), intent, controller.signal)).toEqual({
      kind: 'ABORTED',
    })
    expect(readConfirmedMaterialGapDecisions(store, courseId)).toEqual([])
    const reopened = await reopen()
    expect(reopened.table('confirmations').get(questionId)).toBeDefined()
    expect(readConfirmedMaterialGapDecisions(reopened, courseId)).toEqual([])
    const freshQueue = new CourseWriteQueue()
    try {
      const newQuestion = { ...intent, questionId: nextQuestion }
      expect(await publish(prepare(reopened, freshQueue, 'fresh'), newQuestion)).toEqual({
        kind: 'acknowledged',
        value: { confirmationId: nextQuestion },
      })
    } finally {
      await freshQueue.dispose()
    }
  })
})

test.for([true, false])(
  'unknown deciding ACK never publishes or retries in this opening (committed %s)',
  async (committed, { onTestFinished }) => {
    await withGapFixture(onTestFinished, async (store, queue, reopen) => {
      const rows = store.table('gap_decisions')
      const put = rows.put.bind(rows)
      const deciding = vi.spyOn(rows, 'put').mockImplementation(async (key, value) => {
        if (committed) await put(key, value)
        expect(() => readConfirmedMaterialGapDecisions(store, courseId)).toThrow(
          'Хранилище недоступно.',
        )
        expect(readConfirmedMaterialGapDecisions(store, otherCourse)).toEqual([])
        throw Object.assign(new Error('Lost test acknowledgement'), { code: 'unknown-state' })
      })
      expect(await publish(prepare(store, queue, 'first'), intent)).toEqual({
        kind: 'TOOL_OUTCOME_UNKNOWN',
      })
      expect(isCourseHistorySettled(store, courseId)).toBe(false)
      expect(
        await publish(prepare(store, queue, 'second'), { ...intent, questionId: nextQuestion }),
      ).toEqual(unavailable)
      expect(deciding).toHaveBeenCalledTimes(1)
      expect([...store.table('confirmations').entries()]).toHaveLength(1)
      const reopened = await reopen()
      const decisions = readConfirmedMaterialGapDecisions(reopened, courseId)
      expect(decisions.map(({ choice }) => choice)).toEqual(committed ? ['postpone'] : [])
    })
  },
)

test('an uncertain answer slot cannot be retried even when its bytes are absent', async ({
  onTestFinished,
}) => {
  await withGapFixture(onTestFinished, async (store, queue) => {
    const rows = store.table('confirmations')
    const put = vi
      .spyOn(rows, 'put')
      .mockRejectedValueOnce(
        Object.assign(new Error('Lost answer acknowledgement'), { code: 'unknown-state' }),
      )
    const publisher = prepare(store, queue, 'first')
    expect(await publish(publisher, intent)).toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
    expect(readConfirmedMaterialGapDecisions(store, courseId)).toEqual([])
    expect(isCourseHistorySettled(store, courseId)).toBe(false)
    expect(isCourseHistorySettled(store, otherCourse)).toBe(true)
    expect(await publish(publisher, intent)).toEqual(unavailable)
    expect(put).toHaveBeenCalledTimes(1)
    expect(
      await publish(prepare(store, queue, 'fresh'), { ...intent, questionId: nextQuestion }),
    ).toEqual({
      kind: 'acknowledged',
      value: { confirmationId: nextQuestion },
    })
  })
})

test('known deciding failure is not uncertainty, and late cancellation cannot retract a subsequent acknowledgement', async ({
  onTestFinished,
}) => {
  await withGapFixture(onTestFinished, async (store, queue) => {
    const rows = store.table('gap_decisions')
    const controller = new AbortController()
    const put = rows.put.bind(rows)
    vi.spyOn(rows, 'put')
      .mockRejectedValueOnce(
        Object.assign(new Error('Fixture disk is full'), { code: 'ERR_SQLITE_ERROR', errcode: 13 }),
      )
      .mockImplementationOnce(async (key, value) => {
        controller.abort()
        await put(key, value)
      })
    expect(await publish(prepare(store, queue, 'first'), intent)).toEqual({
      kind: 'write-failed',
      reason: 'disk-full',
    })
    expect(isCourseHistorySettled(store, courseId)).toBe(true)
    expect(readConfirmedMaterialGapDecisions(store, courseId)).toEqual([])
    expect(
      await publish(
        prepare(store, queue, 'fresh'),
        { ...intent, questionId: nextQuestion },
        controller.signal,
      ),
    ).toEqual({
      kind: 'acknowledged',
      value: { confirmationId: nextQuestion },
    })
    expect(readConfirmedMaterialGapDecisions(store, courseId).map(({ choice }) => choice)).toEqual([
      'postpone',
    ])
  })
})

test('rejects retired scope, unowned places, conflicting text metadata and reused native call before writing', async ({
  onTestFinished,
}) => {
  await withGapFixture(onTestFinished, async (store, queue) => {
    const publisher = prepare(store, queue, 'first')
    expect(await publish(prepare(store, queue, 'refused', false), intent)).toEqual(unavailable)
    expect(
      await publisher.withWrite(otherCourse, new AbortController().signal, (scope) =>
        scope.publish(intent),
      ),
    ).toEqual(unavailable)
    expect(await publish(publisher, intent, AbortSignal.abort())).toEqual({ kind: 'ABORTED' })
    const savedScope = await publisher.withWrite(courseId, new AbortController().signal, (scope) =>
      Promise.resolve(scope),
    )
    assert('publish' in savedScope)
    expect(await savedScope.publish(intent)).toEqual(unavailable)
    const fakePlace = { ...intent.shown.gaps[0], ref: { ...ref, materialId: otherCourse } }
    const conflicting = { ...intent.shown.gaps[0], locator: { ...locator, start: 5 } }
    for (const shown of [fakePlace, conflicting]) {
      expect(
        await publish(publisher, { ...intent, shown: { ...intent.shown, gaps: [shown] } }),
      ).toEqual(unavailable)
    }
    const rows = store.table('confirmations')
    expect([...rows.entries()]).toEqual([])
    expect(await publish(publisher, { ...intent, questionId: 'not-an-opaque-id' })).toEqual(
      unavailable,
    )
    expect((await publish(publisher, intent)).kind).toBe('acknowledged')
    expect(await publish(publisher, { ...intent, questionId: nextQuestion })).toEqual(unavailable)
    expect(await publish(prepare(store, queue, 'next'), intent)).toEqual(unavailable)
    expect([...rows.entries()]).toHaveLength(1)
  })
})

test('shares the scoped metadata port and stops cancelled or failed work before publication', async ({
  onTestFinished,
}) => {
  await withGapFixture(onTestFinished, async (store, queue) => {
    const read = vi
      .fn<Publisher['read']>()
      .mockResolvedValue({ kind: 'unreadable', reason: 'missing' })
    const publisher = bindMaterialGapPublication(store, writerFor(store), queue, {
      callId: 'native-call',
      canChangeCourse: () => true,
      requireTranscriptSettled: () => {},
      read,
    })
    const controller = new AbortController()
    const stopped = await publisher.withWrite(courseId, controller.signal, async (scope) => {
      expect(await scope.read([ref])).toEqual({ kind: 'unreadable', reason: 'missing' })
      controller.abort()
      const first = scope.publish(intent)
      expect(await scope.publish(intent)).toEqual(unavailable)
      return first
    })
    expect(stopped).toEqual({ kind: 'ABORTED' })
    expect(read).toHaveBeenCalledExactlyOnceWith(courseId, [ref])
    for (const cancel of [true, false]) {
      const caller = new AbortController()
      const failed = await publisher.withWrite(courseId, caller.signal, () => {
        if (cancel) caller.abort()
        throw new Error('Fixture projection failed')
      })
      expect(failed).toEqual(cancel ? { kind: 'ABORTED' } : unavailable)
    }
    expect([...store.table('confirmations').entries()]).toEqual([])
  })
})

test('will not reuse an occupied decision slot, or confirm a deciding put prevented by cancellation', async ({
  onTestFinished,
}) => {
  await withGapFixture(onTestFinished, async (store, queue) => {
    const writer = writerFor(store)
    const read = writer.read.bind(writer)
    vi.spyOn(writer, 'read').mockImplementation((table, key) =>
      table === 'gap_decisions' ? { v: 99, owner: courseId } : read(table, key),
    )
    expect(await publish(prepare(store, queue, 'occupied', true, writer), intent)).toEqual(
      unavailable,
    )
    const answers = store.table('confirmations')
    expect([...answers.entries()]).toEqual([])

    const controller = new AbortController()
    const closingWriter = writerFor(store, () => {
      if (answers.get(questionId) !== undefined) controller.abort()
      return []
    })
    const outcome = await publish(
      prepare(store, queue, 'closing', true, closingWriter),
      intent,
      controller.signal,
    )
    expect(outcome).toEqual({ kind: 'ABORTED' })
    expect(answers.get(questionId)).toBeDefined()
    expect(readConfirmedMaterialGapDecisions(store, courseId)).toEqual([])
  })
})

test('a provisional receipt cannot corroborate even a matching occupied deciding row', async ({
  onTestFinished,
}) => {
  await withGapFixture(onTestFinished, async (store, queue) => {
    expect((await publish(prepare(store, queue, 'first'), intent)).kind).toBe('acknowledged')
    const answers = store.table('confirmations')
    const existing = answers.get(questionId)
    const put = answers.put.bind(answers)
    vi.spyOn(answers, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      expect(() => readConfirmedMaterialGapDecisions(store, courseId)).toThrow(
        'Хранилище недоступно.',
      )
    })
    const writer = writerFor(store)
    // Controlled pending slot: prove a matching payload alone cannot serve as authority.
    const data: unknown = Reflect.getOwnPropertyDescriptor(existing ?? {}, 'data')?.value
    expect(
      await writer.write({
        table: 'confirmations',
        key: questionId,
        courseId,
        materialPublication: true,
        contract: confirmationContract,
        value: envelope(data),
      }),
    ).toBe(true)
    expect(readConfirmedMaterialGapDecisions(store, courseId).map(({ choice }) => choice)).toEqual([
      'postpone',
    ])
  })
})

test.for([
  'foreign-confirmation',
  'wrong-choice',
  'wrong-shown-refs',
  'missing-receipt',
  'newer-decision',
  'unknown-owner',
  'missing-gap',
] as const)(
  'an unreadable %s cannot project a choice or authorize rewriting a decision',
  async (damage, { onTestFinished }) => {
    await withGapFixture(onTestFinished, async (store, queue) => {
      const { choice } = intent
      const base = {
        confirmationId: questionId,
        courseId,
        subject: { kind: 'gap-decision', courseId, gaps: [ref] },
        shown: 'Original question',
        answers: [{ kind: 'gap-choice', choice }],
        sessionId: 'chat-one',
        callId: 'original',
        answeredAt: at,
      }
      const decision = {
        gapDecisionId: lastQuestion,
        courseId,
        gaps: [ref],
        choice,
        confirmationId: questionId,
        decidedAt: at,
      }
      if (damage === 'foreign-confirmation') {
        const foreign = {
          ...base,
          courseId: otherCourse,
          subject: { ...base.subject, courseId: otherCourse },
        }
        await store.table('confirmations').put(questionId, envelope(foreign, otherCourse))
      } else if (damage !== 'missing-receipt') {
        const gaps = damage === 'wrong-shown-refs' ? [{ ...ref, resultNumber: 2 }] : [ref]
        const answers =
          damage === 'wrong-choice' ? [{ kind: 'gap-choice', choice: 'replace' }] : base.answers
        await store
          .table('confirmations')
          .put(questionId, envelope({ ...base, subject: { ...base.subject, gaps }, answers }))
      }
      const rows = store.table('gap_decisions')
      const owner = damage === 'unknown-owner' ? otherCourse : courseId
      const v = damage === 'newer-decision' ? 99 : 1
      const before = { v, owner, data: decision }
      if (damage === 'missing-gap') {
        await store
          .table('processing_results')
          .put(`${courseId}/${materialId}/1/1`, envelope({ ...result, gaps: [] }))
      }
      await rows.put(lastQuestion, before)
      expect(() => readConfirmedMaterialGapDecisions(store, courseId)).toThrow(
        'Хранилище недоступно.',
      )
      const after = await publish(prepare(store, queue, 'fresh'), {
        ...intent,
        questionId: nextQuestion,
      })
      expect(after).toEqual(unavailable)
      expect(rows.get(lastQuestion)).toEqual(before)
      expect(store.table('confirmations').get(nextQuestion)).toBeUndefined()
    })
  },
)
