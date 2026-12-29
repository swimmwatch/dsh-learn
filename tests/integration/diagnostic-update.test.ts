import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import {
  bindDiagnosticWrites,
  updateDiagnostic,
} from '../../packages/learn/src/host/authoring/index.ts'
import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import {
  bindDiagnosticHistorySnapshot,
  type CurrentDiagnosticCapture,
  type DiagnosticRecord,
  readDiagnosticHistory,
} from '../../packages/learn/src/host/library/index.ts'
import {
  bindMaterialListSnapshot,
  readConfirmedMaterialGapDecisions,
} from '../../packages/learn/src/host/materials/index.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  type nativeDomain,
  openNativeDomain,
} from '../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const diagnosticId = '51673b19-052a-4b6a-9c25-000000000001'
const startedAt = '2026-01-02T03:04:05.000Z'
const at = '2026-01-02T03:20:00.000Z'
const later = '2026-01-02T03:25:00.000Z'
const address = { courseId, diagnosticId }
const premise = { premiseId: 'angles', statement: 'Recognizes acute angles' }
const question = { questionId: 'first', premiseId: 'angles', text: 'Острый ли угол в 30°?' }
const reply = { questionId: 'first', text: '  Да, меньше 90° 🐈\n', outcome: 'correct' } as const
const savedAnswer = { text: '  Да, меньше 90° 🐈\n', outcome: 'correct', answeredAt: at }
const open: DiagnosticRecord = {
  ...address,
  kind: 'required',
  state: 'in-progress',
  startedAt,
  finishedAt: null,
  usedObservations: [
    { source: 'Geometry', description: 'Measured an angle', observedAt: startedAt },
  ],
  premises: [{ ...premise, outcome: null, doubtful: false, interpretation: null }],
  questions: [{ ...question, answer: null, clarifications: [] }],
}

/**
 * @param record The stored state at the service's authoritative read port.
 * @param courseState The already admitted course state for the operation.
 * @param now The date of the next learner evidence.
 * @returns One addressed repository with a separately observable deciding write.
 */
function prepare(record = open, courseState: 'draft' | 'active' = 'draft', now = () => at) {
  const queue = new CourseWriteQueue()
  let confirmed = record
  const read = vi.fn((): CurrentDiagnosticCapture => ({
    kind: 'snapshot',
    courseState,
    packageOrigin: false,
    diagnostics: [confirmed],
    prior: [],
    history: () => ({ kind: 'snapshot', courseState, diagnostics: [confirmed], prior: [] }),
  }))
  const replace = vi.fn((next: DiagnosticRecord) => {
    confirmed = next
    return Promise.resolve({ kind: 'saved', record: next } as const)
  })
  const update = updateDiagnostic({ within: queue.within.bind(queue), read, replace }, now)
  return { update, read, replace }
}

test('confirms the final answer, premise outcome and finish timestamp in one write', async () => {
  const { update, replace } = prepare()
  const result = await update({ ...address, answers: [reply] })
  expect(result).toMatchObject({
    kind: 'acknowledged',
    value: {
      diagnosticId,
      state: 'finished',
      startedAt,
      finishedAt: at,
      blocksPlan: false,
      unansweredQuestionIds: [],
      premises: [{ ...premise, outcome: 'observed' }],
      questions: [{ ...question, answer: savedAnswer, clarifications: [] }],
    },
  })
  expect(replace).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      state: 'finished',
      finishedAt: at,
      questions: [{ ...question, answer: savedAnswer, clarifications: [] }],
    }),
    expect.any(AbortSignal),
  )
})

test('applies withdrawals, additions, evidence and doubts before deciding to finish', async () => {
  const obsolete = {
    questionId: 'old',
    premiseId: 'old',
    text: 'Obsolete?',
    answer: null,
    clarifications: [],
  }
  const { update, replace } = prepare({
    ...open,
    premises: [
      ...open.premises,
      {
        premiseId: 'old',
        statement: 'Obsolete',
        outcome: null,
        doubtful: false,
        interpretation: null,
      },
    ],
    questions: [...open.questions, obsolete],
  })
  const followup = { questionId: 'next', premiseId: 'reason', text: 'Почему?' }
  const evidence = { questionId: 'first', text: 'Именно острый.' }
  await expect(
    update({
      ...address,
      withdrawQuestionIds: ['old'],
      addPremises: [{ premiseId: 'reason', statement: 'Explains why' }],
      addQuestions: [followup],
      answers: [reply],
      clarifications: [evidence],
      doubtfulPremiseIds: ['angles'],
    }),
  ).resolves.toMatchObject({
    kind: 'acknowledged',
    value: {
      state: 'in-progress',
      finishedAt: null,
      blocksPlan: true,
      unansweredQuestionIds: ['next'],
      premises: [
        { premiseId: 'angles', outcome: null, doubtful: true },
        { premiseId: 'reason', outcome: null, doubtful: false },
      ],
      questions: [
        {
          ...question,
          answer: savedAnswer,
          clarifications: [{ text: 'Именно острый.', addedAt: '2026-01-02T03:20:00.001Z' }],
        },
        { ...followup, answer: null, clarifications: [] },
      ],
    },
  })
  await expect(
    update({
      ...address,
      answers: [{ questionId: 'next', text: 'Не знаю', outcome: 'do-not-know' }],
    }),
  ).resolves.toMatchObject({
    kind: 'acknowledged',
    value: {
      state: 'finished',
      finishedAt: at,
      premises: [
        { premiseId: 'angles', outcome: 'unverified', doubtful: true },
        { premiseId: 'reason', outcome: 'unverified', doubtful: false },
      ],
    },
  })
  expect(replace).toHaveBeenCalledTimes(2)
})

const finished: DiagnosticRecord = {
  ...open,
  state: 'finished',
  finishedAt: at,
  premises: [{ ...premise, outcome: 'observed', doubtful: false, interpretation: null }],
  questions: [{ ...question, answer: { ...savedAnswer, outcome: 'correct' }, clarifications: [] }],
}

test('preserves the first reply and finished result while deduplicating text across concurrent delivery paths', async () => {
  const { update, replace } = prepare(finished, 'draft', () => later)
  const different = { ...reply, text: 'Нет, я перепутал.', outcome: 'with-error' } as const
  const replay = { ...address, answers: [{ ...reply, outcome: 'with-error' }] } as const
  await expect(update({ ...replay, addQuestions: [question] })).resolves.toMatchObject({
    kind: 'acknowledged',
  })
  expect(replace).not.toHaveBeenCalled()
  const next = {
    ...address,
    answers: [different],
    clarifications: [different, reply],
    interpretations: [{ premiseId: 'angles', interpretation: 'Confused right and acute angles' }],
  }
  const result = await update(next)
  expect(result).toMatchObject({
    kind: 'acknowledged',
    value: {
      finishedAt: at,
      usedObservations: [
        { source: 'Geometry', description: 'Measured an angle', observedAt: startedAt },
      ],
      premises: [
        { ...premise, outcome: 'observed', interpretation: 'Confused right and acute angles' },
      ],
      questions: [
        {
          ...question,
          answer: savedAnswer,
          clarifications: [{ text: 'Нет, я перепутал.', addedAt: later }],
        },
      ],
    },
  })
  await expect(update(next)).resolves.toStrictEqual(result)
  expect(replace).toHaveBeenCalledTimes(1)
  await expect(
    update({ ...address, interpretations: [{ premiseId: 'angles', interpretation: null }] }),
  ).resolves.toMatchObject({
    kind: 'acknowledged',
    value: { finishedAt: at, premises: [{ outcome: 'observed', interpretation: null }] },
  })
})

test('stops an optional block without answers, retaining late evidence without awarding observed', async () => {
  const { update, replace } = prepare({ ...open, kind: 'optional' })
  await expect(update({ ...address, finishOptional: true })).resolves.toMatchObject({
    kind: 'acknowledged',
    value: {
      state: 'finished',
      blocksPlan: false,
      unansweredQuestionIds: ['first'],
      finishedAt: at,
      premises: [{ outcome: 'unverified' }],
    },
  })
  const lateEvidence = {
    kind: 'acknowledged',
    value: {
      finishedAt: at,
      premises: [{ outcome: 'unverified' }],
      questions: [
        {
          ...question,
          answer: null,
          clarifications: [
            { text: '  Да, меньше 90° 🐈\n', addedAt: at },
            { text: 'Действительно.', addedAt: '2026-01-02T03:20:00.001Z' },
          ],
        },
      ],
    },
  }
  const clarification = { questionId: 'first', text: 'Действительно.' }
  await expect(
    update({ ...address, answers: [reply], clarifications: [clarification] }),
  ).resolves.toMatchObject(lateEvidence)
  await expect(update({ ...address, answers: [reply] })).resolves.toMatchObject(lateEvidence)
  await expect(update({ ...address, clarifications: [clarification] })).resolves.toMatchObject(
    lateEvidence,
  )
  await expect(
    update({ ...address, clarifications: [{ questionId: 'first', text: 'Новое уточнение.' }] }),
  ).resolves.toStrictEqual(invalid('request.clarifications.0.questionId', 'not-allowed-together'))
  expect(replace).toHaveBeenCalledTimes(2)
})

const invalid = (path: string, reason: string, limit: number | null = null) => ({
  kind: 'invalid-input',
  issues: [{ path, reason, limit }],
})
const missing = (entity: string, id: string) => ({ kind: 'entity-not-found', entity, id })

test('rejects malformed or empty updates before reading or writing', async () => {
  const { update, read, replace } = prepare()
  const cases: ReadonlyArray<
    readonly [Partial<Parameters<typeof update>[0]>, string, string, number?]
  > = [
    [{ courseId: 'other' }, 'request.courseId', 'format'],
    [{ diagnosticId: 'other' }, 'request.diagnosticId', 'format'],
    [{ answers: [], finishOptional: false }, 'request', 'empty'],
    [{ answers: [{ ...reply, questionId: '!' }] }, 'request.answers.0.questionId', 'format'],
    [{ answers: [reply, reply] }, 'request.answers.1.questionId', 'duplicate'],
    [{ answers: [{ ...reply, text: ' ' }] }, 'request.answers.0.text', 'empty'],
    [
      {
        answers: [{ ...reply, text: ' '.repeat(2000) }],
        clarifications: [{ questionId: 'first', text: ' ' }],
      },
      'request.answers.0.text',
      'empty',
    ],
    [
      {
        answers: [{ ...reply, text: '' }],
        clarifications: [
          { questionId: 'first', text: 'а'.repeat(2000) },
          { questionId: 'first', text: 'б' },
        ],
      },
      'request.answers.0.text',
      'empty',
    ],
    [
      { clarifications: [{ questionId: 'first', text: '   ' }] },
      'request.clarifications.0.text',
      'empty',
    ],
    [
      {
        answers: [{ ...reply, text: '😀'.repeat(2000) }],
        clarifications: [
          { questionId: 'first', text: ' ' },
          { questionId: 'first', text: '' },
        ],
      },
      'request.clarifications.1.text',
      'empty',
    ],
    [
      { clarifications: [{ questionId: 'first', text: '😀'.repeat(2001) }] },
      'request.clarifications.0.text',
      'too-long',
      2000,
    ],
    [
      { addPremises: [{ ...premise, premiseId: 'a'.repeat(65) }] },
      'request.addPremises.0.premiseId',
      'format',
    ],
    [{ addPremises: [{ ...premise, statement: '' }] }, 'request.addPremises.0.statement', 'empty'],
    [
      { addPremises: [{ ...premise, interpretation: '' }] },
      'request.addPremises.0.interpretation',
      'empty',
    ],
    [
      { addQuestions: [{ ...question, questionId: 'я' }] },
      'request.addQuestions.0.questionId',
      'format',
    ],
    [
      { addQuestions: [{ ...question, premiseId: ' ' }] },
      'request.addQuestions.0.premiseId',
      'format',
    ],
    [{ addQuestions: [{ ...question, text: '' }] }, 'request.addQuestions.0.text', 'empty'],
    [{ withdrawQuestionIds: ['?'] }, 'request.withdrawQuestionIds.0', 'format'],
    [{ doubtfulPremiseIds: ['?'] }, 'request.doubtfulPremiseIds.0', 'format'],
    [
      { interpretations: [{ premiseId: 'angles', interpretation: ' ' }] },
      'request.interpretations.0.interpretation',
      'empty',
    ],
    [
      {
        interpretations: [
          { premiseId: 'angles', interpretation: 'A' },
          { premiseId: 'angles', interpretation: null },
        ],
      },
      'request.interpretations.1.premiseId',
      'duplicate',
    ],
  ]
  for (const [fields, path, reason, limit] of cases)
    await expect(update({ ...address, ...fields })).resolves.toStrictEqual(
      invalid(path, reason, limit),
    )
  expect(read).not.toHaveBeenCalled()
  expect(replace).not.toHaveBeenCalled()
})

test('rejects missing references, conflicting names and empty required completion without changing stored evidence', async () => {
  const { update, replace } = prepare()
  const foreign = '51673b19-052a-4b6a-9c25-000000000002'
  const cases: ReadonlyArray<readonly [Partial<Parameters<typeof update>[0]>, object]> = [
    [{ diagnosticId: foreign, answers: [reply] }, missing('diagnostic', foreign)],
    [{ withdrawQuestionIds: ['absent'] }, missing('question', 'absent')],
    [{ withdrawQuestionIds: ['first'], answers: [reply] }, missing('question', 'first')],
    [{ withdrawQuestionIds: ['first'] }, invalid('request.withdrawQuestionIds', 'empty')],
    [
      { withdrawQuestionIds: ['first'], addQuestions: [question] },
      invalid('request.addQuestions.0.questionId', 'not-allowed-together'),
    ],
    [
      { withdrawQuestionIds: ['first'], addQuestions: [{ ...question, text: 'Substitute' }] },
      invalid('request.addQuestions.0.questionId', 'duplicate'),
    ],
    [
      { clarifications: [{ questionId: 'absent', text: 'A detail' }] },
      missing('question', 'absent'),
    ],
    [
      { clarifications: [{ questionId: 'first', text: 'A detail' }] },
      invalid('request.clarifications.0.questionId', 'not-allowed-together'),
    ],
    [
      { addPremises: [{ ...premise, statement: 'Changed' }] },
      invalid('request.addPremises.0.premiseId', 'duplicate'),
    ],
    [
      { addQuestions: [{ ...question, text: 'Changed' }] },
      invalid('request.addQuestions.0.questionId', 'duplicate'),
    ],
    [
      { addQuestions: [{ ...question, premiseId: 'different' }] },
      invalid('request.addQuestions.0.questionId', 'duplicate'),
    ],
    [
      { addQuestions: [{ ...question, questionId: 'second', premiseId: 'absent' }] },
      missing('premise', 'absent'),
    ],
    [{ answers: [reply], doubtfulPremiseIds: ['absent'] }, missing('premise', 'absent')],
    [
      { answers: [reply], interpretations: [{ premiseId: 'absent', interpretation: null }] },
      missing('premise', 'absent'),
    ],
    [{ finishOptional: true }, invalid('request.finishOptional', 'not-allowed-together')],
  ]
  for (const [fields, fault] of cases)
    await expect(update({ ...address, ...fields })).resolves.toStrictEqual(fault)
  expect(replace).not.toHaveBeenCalled()
})

test('rejects changes forbidden by a finished record or active course', async () => {
  const draft = prepare(finished)
  const active = prepare({ ...open, kind: 'optional' }, 'active')
  const notStarted = prepare({ ...open, state: 'not-started', startedAt: null })
  for (const [field, fields] of [
    ['withdrawQuestionIds', { withdrawQuestionIds: ['first'] }],
    ['addPremises', { addPremises: [premise] }],
    ['addQuestions', { addQuestions: [{ ...question, questionId: 'another' }] }],
    ['doubtfulPremiseIds', { doubtfulPremiseIds: [] }],
    ['finishOptional', { finishOptional: true }],
  ] as const)
    await expect(draft.update({ ...address, ...fields })).resolves.toStrictEqual(
      invalid(`request.${field}`, 'not-allowed-together'),
    )
  await expect(
    active.update({ ...address, interpretations: [{ premiseId: 'angles', interpretation: null }] }),
  ).resolves.toStrictEqual(invalid('request.interpretations', 'not-allowed-together'))
  await expect(
    active.update({
      ...address,
      addPremises: [{ premiseId: 'other', statement: 'Another', interpretation: 'Maybe' }],
    }),
  ).resolves.toStrictEqual(invalid('request.addPremises.0.interpretation', 'not-allowed-together'))
  await expect(notStarted.update({ ...address, answers: [reply] })).resolves.toStrictEqual(
    invalid('request.diagnosticId', 'not-allowed-together'),
  )
  expect(draft.replace).not.toHaveBeenCalled()
  expect(active.replace).not.toHaveBeenCalled()
  expect(notStarted.replace).not.toHaveBeenCalled()
})

test('clears doubts on an explicit empty set and can finish by withdrawing only the unanswered question', async () => {
  const { update, replace } = prepare({
    ...open,
    premises: [{ ...premise, outcome: null, doubtful: true, interpretation: null }],
    questions: [
      {
        ...question,
        answer: { text: 'Угол в 180°.', outcome: 'with-error', answeredAt: startedAt },
        clarifications: [],
      },
      { ...question, questionId: 'second', text: 'Follow-up?', answer: null, clarifications: [] },
    ],
  })
  await expect(update({ ...address, withdrawQuestionIds: ['first'] })).resolves.toStrictEqual(
    invalid('request.withdrawQuestionIds.0', 'not-allowed-together'),
  )
  await expect(
    update({ ...address, addPremises: [premise], addQuestions: [question] }),
  ).resolves.toMatchObject({ kind: 'acknowledged', value: { state: 'in-progress' } })
  expect(replace).not.toHaveBeenCalled()
  await expect(update({ ...address, answers: [reply] })).resolves.toMatchObject({
    kind: 'acknowledged',
    value: {
      state: 'in-progress',
      questions: [
        {
          answer: { text: 'Угол в 180°.', outcome: 'with-error', answeredAt: startedAt },
          clarifications: [{ text: '  Да, меньше 90° 🐈\n', addedAt: at }],
        },
        { answer: null },
      ],
    },
  })
  await expect(
    update({ ...address, withdrawQuestionIds: ['second'], doubtfulPremiseIds: [] }),
  ).resolves.toMatchObject({
    kind: 'acknowledged',
    value: {
      state: 'finished',
      finishedAt: at,
      unansweredQuestionIds: [],
      premises: [{ ...premise, doubtful: false, outcome: 'observed' }],
      questions: [
        {
          ...question,
          answer: { text: 'Угол в 180°.', outcome: 'with-error', answeredAt: startedAt },
        },
      ],
    },
  })
  await expect(update({ ...address, withdrawQuestionIds: ['second'] })).resolves.toStrictEqual(
    missing('question', 'second'),
  )
  expect(replace).toHaveBeenCalledTimes(2)
})

test('a doubt submitted with the last reply is reflected in the same settled outcome', async () => {
  const { update, replace } = prepare()
  await expect(
    update({ ...address, answers: [reply], doubtfulPremiseIds: ['angles'] }),
  ).resolves.toMatchObject({
    kind: 'acknowledged',
    value: {
      state: 'finished',
      finishedAt: at,
      premises: [{ doubtful: true, outcome: 'unverified' }],
    },
  })
  expect(replace).toHaveBeenCalledTimes(1)
})

const secondCourse = 'fe05f037-2619-4638-96ca-d252632c43a8'
const draft = {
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
  changeNumber: 0,
  createdAt: startedAt,
  creationKey: 'fixture-course',
  deletion: null,
}
const row = (data: unknown, owner = courseId) => ({ v: 1, owner, data })
const noReport = () => {}
const notDeleting = () => undefined

type Opening = Parameters<typeof createRecordWriter>[0]

/**
 * @param store The temporary domain opening observed by both the writer and history readers.
 * @returns Addressed update and read ports sharing the real course queue and write fence.
 */
function bind(store: Opening) {
  const writer = createRecordWriter(
    store,
    createGenerationFence({ kind: 'current' }),
    (id) => inspectPublicationInventory(store).course(id).scope,
  )
  const ports = bindDiagnosticWrites({
    store,
    writer,
    queue: new CourseWriteQueue(),
    readPending: notDeleting,
    readMaterials: bindMaterialListSnapshot(store, readConfirmedMaterialGapDecisions),
    report: noReport,
  })
  const snapshot = bindDiagnosticHistorySnapshot(store, noReport, notDeleting)
  return { ports, read: (id: string) => readDiagnosticHistory(snapshot, id) }
}

test('resumes after native reopen and recovers exact finished evidence after a lost acknowledgement', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-diagnostic-update-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const second = { questionId: 'second', premiseId: 'angles', text: 'Почему именно 30°?' }
    const finish = {
      ...address,
      answers: [{ questionId: 'second', text: '  Это меньше прямого угла.\n', outcome: 'correct' }],
    } as const
    const initial = await openNativeDomain(facility, noReport)
    try {
      await initial.table('courses').put(courseId, row(draft))
      await initial.table('diagnostics').put(
        diagnosticId,
        row({
          ...open,
          questions: [...open.questions, { ...second, answer: null, clarifications: [] }],
        }),
      )
      const { ports } = bind(initial)
      await expect(
        updateDiagnostic(ports, () => at)({ ...address, answers: [reply] }),
      ).resolves.toMatchObject({
        kind: 'acknowledged',
        value: { state: 'in-progress', unansweredQuestionIds: ['second'] },
      })
    } finally {
      await initial.close()
    }
    const reopened = await openNativeDomain(facility, noReport)
    try {
      const { ports, read } = bind(reopened)
      expect(read(courseId)).toMatchObject({
        kind: 'history',
        history: {
          diagnostics: [
            {
              state: 'in-progress',
              finishedAt: null,
              unansweredQuestionIds: ['second'],
              questions: [
                { ...question, answer: savedAnswer },
                { ...second, answer: null },
              ],
            },
          ],
        },
      })
      const table = reopened.table('diagnostics')
      const put = table.put.bind(table)
      const controlled = vi.spyOn(table, 'put').mockImplementationOnce(async (key, value) => {
        await put(key, value)
        throw Object.assign(new Error('Fixture acknowledgement lost'), { code: 'unknown-state' })
      })
      try {
        await expect(updateDiagnostic(ports, () => later)(finish)).resolves.toStrictEqual({
          kind: 'TOOL_OUTCOME_UNKNOWN',
        })
        expect(read(courseId)).toStrictEqual({ kind: 'storage-unavailable', reason: 'read-failed' })
      } finally {
        controlled.mockRestore()
      }
    } finally {
      await reopened.close()
    }
    const recovered = await openNativeDomain(facility, noReport)
    try {
      const { ports, read } = bind(recovered)
      const firstSaved = { ...question, answer: savedAnswer, clarifications: [] }
      const secondSaved = {
        ...second,
        answer: { text: '  Это меньше прямого угла.\n', outcome: 'correct', answeredAt: later },
        clarifications: [],
      }
      const finished = {
        state: 'finished',
        finishedAt: later,
        unansweredQuestionIds: [],
        premises: [{ outcome: 'observed' }],
        questions: [firstSaved, secondSaved],
      }
      expect(read(courseId)).toMatchObject({
        kind: 'history',
        history: { diagnostics: [finished] },
      })
      const writes = vi.spyOn(recovered.table('diagnostics'), 'put')
      onTestFinished(() => {
        writes.mockRestore()
      })
      const clarifiedAt = '2026-01-02T03:30:00.000Z'
      const update = updateDiagnostic(ports, () => clarifiedAt)
      await expect(update(finish)).resolves.toMatchObject({ kind: 'acknowledged', value: finished })
      expect(writes).not.toHaveBeenCalled()
      await expect(
        update({
          ...address,
          answers: [{ questionId: 'second', text: 'Угол в 30° — острый.', outcome: 'correct' }],
        }),
      ).resolves.toMatchObject({ kind: 'acknowledged' })
      expect(writes).toHaveBeenCalledTimes(1)
      expect(read(courseId)).toMatchObject({
        kind: 'history',
        history: {
          diagnostics: [
            {
              ...finished,
              questions: [
                firstSaved,
                {
                  ...secondSaved,
                  clarifications: [{ text: 'Угол в 30° — острый.', addedAt: clarifiedAt }],
                },
              ],
            },
          ],
        },
      })
      expect(recovered.table('courses').get(courseId)).toStrictEqual(row(draft))
      expect([...recovered.table('course_changes').keys()]).toStrictEqual([])
    } finally {
      await recovered.close()
    }
  })
})

/**
 * @param put The controllable native acknowledgement boundary for the deciding slot.
 * @returns An opening seeded with the same authoritative course and unfinished diagnostic.
 */
function substitute(
  put: (key: string, value: unknown, rows: Map<string, unknown>) => Promise<void>,
) {
  const tables = new Map<keyof typeof nativeDomain.tables, Map<string, unknown>>([
    [
      'courses',
      new Map([
        [courseId, row(draft)],
        [secondCourse, row({ ...draft, courseId: secondCourse }, secondCourse)],
      ]),
    ],
    ['diagnostics', new Map([[diagnosticId, row(open)]])],
  ])
  return {
    table(name: keyof typeof nativeDomain.tables) {
      const rows = tables.get(name) ?? new Map<string, unknown>()
      return {
        entries: () => rows.entries(),
        keys: () => rows.keys(),
        get: (key: string) => rows.get(key),
        get size() {
          return rows.size
        },
        put: (key: string, value: unknown) => put(key, value, rows),
        delete: () => Promise.reject(new Error('Unexpected delete')),
        deleteMany: () => Promise.reject(new Error('Unexpected deleteMany')),
        update: () => Promise.reject(new Error('Unexpected update')),
      }
    },
  } as Opening
}

test('preserves the full ordered long answer, replaying only saved sequences without a put', async () => {
  const put = vi.fn((key: string, value: unknown, rows: Map<string, unknown>) => {
    rows.set(key, value)
    return Promise.resolve()
  })
  const { ports, read } = bind(substitute(put))
  const exactChunk = '🐈'.repeat(2000)
  const spaces = '   '
  const duplicate = { questionId: 'first', text: exactChunk }
  const whitespace = { questionId: 'first', text: spaces }
  const request = {
    ...address,
    answers: [{ ...reply, text: exactChunk }],
    clarifications: [duplicate, whitespace],
  }
  const firstEvidence = {
    ...question,
    answer: { text: exactChunk, outcome: 'correct', answeredAt: at },
    clarifications: [
      { text: exactChunk, addedAt: at },
      { text: '   ', addedAt: at },
    ],
  }
  const expected = { state: 'finished', finishedAt: at, questions: [firstEvidence] }
  const result = await updateDiagnostic(ports, () => at)(request)
  expect(result).toMatchObject({ kind: 'acknowledged', value: expected })
  expect(read(courseId)).toMatchObject({ kind: 'history', history: { diagnostics: [expected] } })
  const update = updateDiagnostic(ports, () => later)
  await expect(update(request)).resolves.toStrictEqual(result)
  const half = '🐈'.repeat(1000)
  await expect(
    update({
      ...request,
      answers: [{ ...reply, text: half }],
      clarifications: [duplicate, { questionId: 'first', text: half + spaces }],
    }),
  ).resolves.toStrictEqual(result)
  expect(put).toHaveBeenCalledTimes(1)

  const reordered = { ...request, clarifications: [whitespace, duplicate] }
  const revised = {
    ...expected,
    questions: [
      {
        ...firstEvidence,
        clarifications: [
          ...firstEvidence.clarifications,
          { text: exactChunk, addedAt: later },
          { text: '   ', addedAt: later },
          { text: exactChunk, addedAt: later },
        ],
      },
    ],
  }
  const late = await update(reordered)
  expect(late).toMatchObject({ kind: 'acknowledged', value: revised })
  expect(read(courseId)).toMatchObject({ kind: 'history', history: { diagnostics: [revised] } })
  await expect(update(reordered)).resolves.toStrictEqual(late)
  await expect(update(request)).resolves.toStrictEqual(late)
  expect(put).toHaveBeenCalledTimes(2)
})

test('stores a proper prefix and a proper suffix as separate replies even at the same clock time', async () => {
  const { update, replace } = prepare()
  const first = 'а'.repeat(2000)
  const shared = 'б'.repeat(2000)
  const next = 'в'.repeat(2000)
  const tail = ' конец '
  const long = (head: string, ...remaining: string[]) => ({
    ...address,
    answers: [{ ...reply, text: head }],
    clarifications: remaining.map((text) => ({ questionId: 'first', text })),
  })
  const original = long(first, shared, tail)
  const ordinary = { ...address, clarifications: [{ questionId: 'first', text: 'Деталь.' }] }
  const prefix = long(first, shared)
  const another = long(next, shared, tail)
  const suffix = long(shared, tail)
  const shortPrefix = long(first)
  const shortTail = long(tail)
  for (const request of [original, ordinary, prefix, another, suffix, shortPrefix])
    await expect(update(request)).resolves.toMatchObject({ kind: 'acknowledged' })
  const result = await update(shortTail)
  expect(result).toMatchObject({
    kind: 'acknowledged',
    value: {
      state: 'finished',
      finishedAt: at,
      questions: [
        {
          ...question,
          answer: { text: first, outcome: 'correct', answeredAt: at },
          clarifications: [
            { text: shared, addedAt: at },
            { text: tail, addedAt: at },
            { text: 'Деталь.', addedAt: '2026-01-02T03:20:00.001Z' },
            { text: first, addedAt: '2026-01-02T03:20:00.002Z' },
            { text: shared, addedAt: '2026-01-02T03:20:00.002Z' },
            { text: next, addedAt: '2026-01-02T03:20:00.003Z' },
            { text: shared, addedAt: '2026-01-02T03:20:00.003Z' },
            { text: tail, addedAt: '2026-01-02T03:20:00.003Z' },
            { text: shared, addedAt: '2026-01-02T03:20:00.004Z' },
            { text: tail, addedAt: '2026-01-02T03:20:00.004Z' },
            { text: first, addedAt: '2026-01-02T03:20:00.005Z' },
            { text: tail, addedAt: '2026-01-02T03:20:00.006Z' },
          ],
        },
      ],
    },
  })
  for (const request of [original, ordinary, prefix, another, suffix, shortPrefix, shortTail])
    await expect(update(request)).resolves.toStrictEqual(result)
  expect(replace).toHaveBeenCalledTimes(7)
})

test('round-trips a whitespace-only primary fragment through the native diagnostic store', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-diagnostic-leading-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await openNativeDomain(facility, noReport)
    try {
      await store.table('courses').put(courseId, row(draft))
      await store.table('diagnostics').put(diagnosticId, row(open))
      const { ports, read } = bind(store)
      const leading = ' '.repeat(2000)
      const expected = {
        state: 'finished',
        finishedAt: at,
        questions: [
          {
            ...question,
            answer: { text: leading, outcome: 'correct', answeredAt: at },
            clarifications: [
              { text: 'Да.', addedAt: at },
              { text: '   ', addedAt: at },
            ],
          },
        ],
      }
      await expect(
        updateDiagnostic(
          ports,
          () => at,
        )({
          ...address,
          answers: [{ ...reply, text: leading }],
          clarifications: [
            { questionId: 'first', text: 'Да.' },
            { questionId: 'first', text: '   ' },
          ],
        }),
      ).resolves.toMatchObject({ kind: 'acknowledged', value: expected })
      expect(read(courseId)).toMatchObject({
        kind: 'history',
        history: { diagnostics: [expected] },
      })
    } finally {
      await store.close()
    }
  })
})

test('foreign or pre-dispatch cancelled replies leave the first unanswered question intact', async () => {
  const put = vi.fn<(key: string, value: unknown, rows: Map<string, unknown>) => Promise<void>>()
  const { ports, read } = bind(substitute(put))
  const caller = new AbortController()
  const update = updateDiagnostic(ports, () => {
    caller.abort()
    return at
  })
  await expect(
    update({ ...address, courseId: secondCourse, answers: [reply] }),
  ).resolves.toStrictEqual(missing('diagnostic', diagnosticId))
  await expect(update({ ...address, answers: [reply] }, caller.signal)).resolves.toStrictEqual({
    kind: 'ABORTED',
  })
  await expect(update({ ...address, answers: [reply] }, caller.signal)).resolves.toStrictEqual({
    kind: 'ABORTED',
  })
  expect(put).not.toHaveBeenCalled()
  expect(read(courseId)).toMatchObject({
    kind: 'history',
    history: {
      diagnostics: [{ state: 'in-progress', finishedAt: null, unansweredQuestionIds: ['first'] }],
    },
  })
})

test('an optional block finishes normally on the final answer without a stop flag', async () => {
  const queue = new CourseWriteQueue()
  const { read, replace } = prepare({ ...open, kind: 'optional' }, 'active')
  const update = updateDiagnostic({ within: queue.within.bind(queue), read, replace })
  const result = await update({ ...address, answers: [reply] })
  expect(result).toMatchObject({
    kind: 'acknowledged',
    value: {
      state: 'finished',
      blocksPlan: false,
      premises: [{ outcome: 'observed' }],
      questions: [{ answer: { text: '  Да, меньше 90° 🐈\n', outcome: 'correct' } }],
    },
  })
  if (result.kind !== 'acknowledged') throw new Error('Expected an acknowledged update')
  expect(result.value.finishedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/u)
})

test.each(['unknown', 'confirmed'] as const)(
  'last-answer race waits for a %s acknowledgement',
  async (outcome) => {
    const dispatched = Promise.withResolvers<undefined>()
    const acknowledgement = Promise.withResolvers<undefined>()
    const put = vi
      .fn((key: string, value: unknown, rows: Map<string, unknown>) => {
        rows.set(key, value)
        return Promise.resolve()
      })
      .mockImplementationOnce((key, value, rows) => {
        rows.set(key, value) // Provisional bytes must not leak through either history query.
        dispatched.resolve(undefined)
        return acknowledgement.promise
      })
    const { ports, read } = bind(substitute(put))
    const caller = new AbortController()
    const first = updateDiagnostic(ports, () => at)({ ...address, answers: [reply] }, caller.signal)
    await dispatched.promise
    const second = updateDiagnostic(
      ports,
      () => later,
    )({ ...address, answers: [{ ...reply, text: 'Другой ответ' }] })
    const pending = [read(courseId), read(secondCourse)]
    caller.abort()
    if (outcome === 'unknown') acknowledgement.reject({ code: 'unknown-state' })
    else acknowledgement.resolve(undefined)
    const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' }
    expect(pending).toStrictEqual([unavailable, unavailable])
    if (outcome === 'unknown') {
      await expect(first).resolves.toStrictEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
      await expect(second).resolves.toStrictEqual(unavailable)
      expect([read(courseId), read(secondCourse)]).toStrictEqual([unavailable, unavailable])
      expect(put).toHaveBeenCalledTimes(1)
      return
    }
    await expect(first).resolves.toMatchObject({
      kind: 'acknowledged',
      value: { state: 'finished', finishedAt: at },
    })
    await expect(second).resolves.toMatchObject({
      kind: 'acknowledged',
      value: {
        state: 'finished',
        finishedAt: at,
        questions: [
          {
            ...question,
            answer: savedAnswer,
            clarifications: [{ text: 'Другой ответ', addedAt: later }],
          },
        ],
      },
    })
    expect(read(secondCourse)).toMatchObject({
      kind: 'history',
      history: {
        totalPastObservations: 1,
        pastObservations: [
          {
            source:
              'Geometry (93e371c6-5518-4d58-bf62-3b3667e2a41f) · 51673b19-052a-4b6a-9c25-000000000001/first',
            description: 'Острый ли угол в 30°?\n  Да, меньше 90° 🐈\n',
            observedAt: at,
          },
        ],
      },
    })
    expect(put).toHaveBeenCalledTimes(2)
  },
)
