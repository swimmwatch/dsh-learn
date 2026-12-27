import { expect, test, vi } from 'vitest'

import {
  type CourseDeletionRepository,
  decideCourseDeletion,
} from '../../../packages/learn/src/host/authoring/service/decide-course-deletion.ts'
import { prepareCourseDeletionQuestion } from '../../../packages/learn/src/host/authoring/tools/course-question.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const sessionId = 'synthetic-current'
const at = '2026-01-02T03:04:05.000Z'
const archiveId = 'synthetic-archive'
const scope = {
  courseId,
  generation: 6,
  authorityChecksum: 'authority',
  inventory: { rows: [], files: [] },
}

const readable = {
  kind: 'readable' as const,
  scope,
  title: 'Geometry',
  changeNumber: 7,
  links: [{ sessionId: archiveId, linkedAt: at }],
}
const conversation = {
  sessionId: archiveId,
  title: 'Geometry notes',
  otherCourseTitles: ['Algebra'],
  canArchive: true,
}
const context = {
  archiveSupported: false,
  conversations: [conversation],
  operations: [{ operationId: 'synthetic-operation', title: 'Prepare lesson' }],
  charged: false,
  sentExternally: false,
}
const binding = { courseId, sessionId, questionId: 'synthetic-question' }
const signal = new AbortController().signal

function fixture() {
  const queue = new CourseWriteQueue()
  const read = vi.fn<CourseDeletionRepository['read']>(() => readable)
  const writeDecision = vi.fn<CourseDeletionRepository['writeDecision']>()
  const repository = { signal: queue.signal, within: queue.within.bind(queue), read, writeDecision }
  const describe = vi.fn(() => context)
  const caller = vi.fn<() => { sessionId: string; callId: string } | undefined>(() => ({
    sessionId,
    callId: 'synthetic-call',
  }))
  return {
    queue,
    read,
    describe,
    writeDecision,
    caller,
    decide: decideCourseDeletion(repository, describe),
  }
}

type Prepare = Parameters<ReturnType<typeof decideCourseDeletion>>[1]['prepare']
type Prepared = Extract<ReturnType<Prepare>, { kind: 'prepared' }>
function prepared(ask: Prepared['ask']): Prepared {
  return { kind: 'prepared', binding, shown: 'Authored synthetic disclosure', ask }
}

const approved = { kind: 'approved' as const, binding, archiveSessionIds: [] }

test.each([
  ['generation', { ...scope, generation: scope.generation + 1 }],
  ['authority', { ...scope, authorityChecksum: 'different' }],
  [
    'inventory',
    {
      ...scope,
      inventory: {
        ...scope.inventory,
        rows: [{ table: 'course_changes', key: 'synthetic', checksum: 'new' }],
      },
    },
  ],
] as const)(
  'rejects approval if the %s changed without a changeNumber bump',
  async (_label, current) => {
    const { decide, caller, read, writeDecision } = fixture()
    const prepare = () =>
      prepared(() => {
        read.mockReturnValue({ ...readable, scope: current })
        return Promise.resolve(approved)
      })
    expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual({
      kind: 'consequences-changed',
    })
    expect(writeDecision).not.toHaveBeenCalled()
  },
)

test('requires proof to remain current while collecting the first showing', async () => {
  const { decide, caller, read, describe } = fixture()
  const prepare = vi.fn<Prepare>()
  read.mockReturnValueOnce(readable).mockReturnValue({ ...readable, changeNumber: 8 })
  expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual({
    kind: 'course-changed',
  })
  read
    .mockReturnValueOnce(readable)
    .mockReturnValue({ ...readable, scope: { ...scope, generation: 7 } })
  expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual({
    kind: 'consequences-changed',
  })
  read.mockReturnValueOnce(readable).mockReturnValue({ kind: 'course-not-found', courseId })
  expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual({
    kind: 'course-not-found',
    courseId,
  })
  expect(describe).toHaveBeenCalledTimes(3)
  expect(prepare).not.toHaveBeenCalled()
})

test('does not apply an answer for a disappeared caller or a changed tool invocation', async () => {
  const { decide, caller, writeDecision } = fixture()
  const prepare = vi.fn<Prepare>()
  caller.mockReturnValueOnce(undefined)
  const unavailable = { kind: 'confirmation-unavailable', reason: 'no-live-agent' }
  expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual(unavailable)
  caller.mockReturnValueOnce({ sessionId, callId: 'original' }).mockReturnValueOnce(undefined)
  expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual(unavailable)
  expect(prepare).not.toHaveBeenCalled()
  prepare.mockReturnValue(
    prepared(() => {
      caller.mockReturnValue({ sessionId, callId: 'different-call' })
      return Promise.resolve(approved)
    }),
  )
  expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual(unavailable)
  expect(writeDecision).not.toHaveBeenCalled()
})

test.each([
  { ...binding, courseId: 'other' },
  { ...binding, sessionId: 'other' },
  { ...binding, questionId: '' },
])('never dispatches a mismatched prepared question %#', async (wrongBinding) => {
  const { decide, caller, writeDecision } = fixture()
  const ask = vi.fn(() => Promise.resolve(approved))
  const prepare = () => ({ ...prepared(ask), binding: wrongBinding })
  expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual({ kind: 'no-answer' })
  expect(ask).not.toHaveBeenCalled()
  expect(writeDecision).not.toHaveBeenCalled()
})

test('preserves no-answer and unavailable outcomes without dispatching a write', async () => {
  const { decide, caller, writeDecision } = fixture()
  const noAnswer = { kind: 'no-answer', learnerText: 'synthetic caveat' } as const
  const noAnswerer = { kind: 'confirmation-unavailable', reason: 'no-answerer' } as const
  const wait = (outcome: Awaited<ReturnType<Prepared['ask']>>) => () =>
    prepared(() => Promise.resolve(outcome))
  expect(await decide(courseId, { caller, signal, prepare: wait(noAnswer) })).toStrictEqual(
    noAnswer,
  )
  expect(await decide(courseId, { caller, signal, prepare: () => noAnswerer })).toStrictEqual(
    noAnswerer,
  )
  expect(
    await decide(courseId, { caller, signal, prepare: () => ({ kind: 'aborted' }) }),
  ).toStrictEqual({ kind: 'ABORTED' })
  expect(
    await decide(courseId, { caller, signal, prepare: wait({ kind: 'aborted' }) }),
  ).toStrictEqual({ kind: 'ABORTED' })
  expect(writeDecision).not.toHaveBeenCalled()
})

test('does not treat an unsolicited archive ID as an option when the showing lists conversations only', async () => {
  const { decide, caller, writeDecision } = fixture()
  const prepare = () =>
    prepared(() => Promise.resolve({ ...approved, archiveSessionIds: [archiveId] }))
  expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual({ kind: 'no-answer' })
  expect(writeDecision).not.toHaveBeenCalled()
})

test('does not publish after cancellation before the showing, during proof, while waiting, or while queued', async () => {
  const { decide, caller, describe, queue, writeDecision } = fixture()
  const control = new AbortController()
  control.abort()
  const result = { kind: 'ABORTED' }
  const prepare = vi.fn<Prepare>()
  expect(await decide(courseId, { caller, signal: control.signal, prepare })).toStrictEqual(result)
  const duringProof = new AbortController()
  describe.mockImplementationOnce(() => {
    duringProof.abort()
    return context
  })
  expect(await decide(courseId, { caller, signal: duringProof.signal, prepare })).toStrictEqual(
    result,
  )
  expect(prepare).not.toHaveBeenCalled()
  const whileWaiting = new AbortController()
  prepare.mockReturnValueOnce(
    prepared(() => {
      whileWaiting.abort()
      return Promise.resolve(approved)
    }),
  )
  expect(await decide(courseId, { caller, signal: whileWaiting.signal, prepare })).toStrictEqual(
    result,
  )
  const duringRecheck = new AbortController()
  prepare.mockReturnValueOnce(
    prepared(() => {
      describe.mockImplementationOnce(() => {
        duringRecheck.abort()
        return context
      })
      return Promise.resolve(approved)
    }),
  )
  expect(await decide(courseId, { caller, signal: duringRecheck.signal, prepare })).toStrictEqual(
    result,
  )
  prepare.mockReturnValueOnce(
    prepared(async () => {
      await queue.dispose()
      return approved
    }),
  )
  expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual(result)
  expect(writeDecision).not.toHaveBeenCalled()
})

test('lets a newer course write complete while the exact question is waiting', async () => {
  const { queue, read, writeDecision, caller, decide } = fixture()
  const waiting = Promise.withResolvers<undefined>()
  const changed = Promise.withResolvers<undefined>()
  const signal = new AbortController().signal
  const outcome = decide(courseId, {
    caller,
    signal,
    prepare: (preview) =>
      prepareCourseDeletionQuestion({
        agent: { session: { id: sessionId } },
        preview,
        signal,
        userQuestions: {
          async ask({ questions }) {
            waiting.resolve(undefined)
            await changed.promise
            const id = questions[0]?.id ?? ''
            return { answers: [{ id, selected: ['Удалить курс'] }] }
          },
        },
      }),
  })
  await waiting.promise
  await queue.within(courseId, () => {
    read.mockReturnValue({
      kind: 'readable',
      scope,
      title: 'New geometry',
      changeNumber: 8,
      links: [],
    })
    changed.resolve(undefined)
    return Promise.resolve()
  })
  expect(await outcome).toStrictEqual({ kind: 'course-changed' })
  expect(writeDecision).not.toHaveBeenCalled()
})

test('requires complete proof before preparing a question and returns pending or missing directly', async () => {
  const { read, decide, caller, describe } = fixture()
  const prepare = vi.fn<Prepare>()
  const refusals = [
    {
      kind: 'content-unavailable',
      entity: 'course',
      id: courseId,
      reason: 'record-newer',
      requiredVersion: '17.0.0',
    },
    { kind: 'storage-unavailable', reason: 'read-failed' },
    { kind: 'course-deleting', courseId, lastFailure: 'disk-full' },
    { kind: 'course-not-found', courseId },
  ] as const
  for (const refusal of refusals) {
    read.mockReturnValue(refusal)
    expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual(refusal)
  }
  expect(describe).not.toHaveBeenCalled()
  expect(prepare).not.toHaveBeenCalled()
})

test('stores the full native showing including a list-only conversation', async () => {
  const { decide, caller, writeDecision } = fixture()
  writeDecision.mockResolvedValue({
    kind: 'decided',
    confirmationId: 'decided',
    archiveSessionIds: [],
  })
  const ask = vi.fn(
    ({
      questions,
    }: Parameters<
      NonNullable<Parameters<typeof prepareCourseDeletionQuestion>[0]['userQuestions']>['ask']
    >[0]) => {
      expect(questions).toHaveLength(1)
      const [main] = questions
      expect(main?.detail).toContain(
        'Беседы останутся без изменений: «Geometry notes» (общая беседа).',
      )
      return Promise.resolve({ answers: [{ id: main?.id, selected: ['Удалить курс'] }] })
    },
  )
  const outcome = await decide(courseId, {
    caller,
    signal,
    prepare: (preview) =>
      prepareCourseDeletionQuestion({
        agent: { session: { id: sessionId } },
        signal,
        preview,
        userQuestions: { ask },
      }),
  })
  expect(ask).toHaveBeenCalledOnce()
  expect(outcome).toMatchObject({ kind: 'decided' })
  const intent = writeDecision.mock.calls[0]?.[0]
  expect(intent).toMatchObject({ approved: true, archiveSessionIds: [], callId: 'synthetic-call' })
  expect(intent?.shown).toContain(
    'Беседы останутся без изменений: «Geometry notes» (общая беседа).',
  )
})

test.each([
  { ...approved, binding: { ...binding, questionId: 'wrong' } },
  { ...approved, binding: { ...binding, courseId: 'other' } },
  { ...approved, binding: { ...binding, sessionId: 'other' } },
  { ...approved, archiveSessionIds: ['unoffered'] },
  { ...approved, archiveSessionIds: [archiveId, archiveId] },
  { ...approved, archiveSessionIds: [sessionId] },
])('rejects a wrong binding or archive selection %#', async (answer) => {
  const { decide, describe, caller, writeDecision } = fixture()
  describe.mockReturnValue({ ...context, archiveSupported: true })
  const prepare = () => prepared(() => Promise.resolve(answer))
  expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual({ kind: 'no-answer' })
  expect(writeDecision).not.toHaveBeenCalled()
})

test.each([
  { ...context, archiveSupported: true },
  { ...context, sentExternally: true },
  { ...context, operations: [{ operationId: 'different', title: 'Prepare lesson' }] },
  { ...context, conversations: [{ ...conversation, title: 'Renamed' }] },
])('requires a new showing when relevant facts change %#', async (facts) => {
  const { decide, describe, caller, writeDecision } = fixture()
  const prepare = () =>
    prepared(() => {
      describe.mockReturnValue(facts)
      return Promise.resolve(approved)
    })
  expect(await decide(courseId, { caller, signal, prepare })).toStrictEqual({
    kind: 'consequences-changed',
  })
  expect(writeDecision).not.toHaveBeenCalled()
})

test('writes only selected and still eligible archive targets after recheck', async () => {
  const { decide, describe, caller, writeDecision } = fixture()
  describe.mockReturnValue({ ...context, archiveSupported: true })
  const prepare = () =>
    prepared(() => Promise.resolve({ ...approved, archiveSessionIds: [archiveId] }))
  writeDecision.mockResolvedValue({
    kind: 'decided',
    confirmationId: 'decided',
    archiveSessionIds: [archiveId],
  })
  expect(await decide(courseId, { caller, signal, prepare })).toMatchObject({
    kind: 'decided',
    archiveSessionIds: [archiveId],
  })
  expect(writeDecision.mock.calls[0]?.[0]).toMatchObject({
    approved: true,
    archiveSessionIds: [archiveId],
  })
  writeDecision.mockClear()
  const stale = () =>
    prepared(() => {
      describe.mockReturnValue({
        ...context,
        archiveSupported: true,
        conversations: [{ ...conversation, canArchive: false }],
      })
      return Promise.resolve({ ...approved, archiveSessionIds: [archiveId] })
    })
  expect(await decide(courseId, { caller, signal, prepare: stale })).toStrictEqual({
    kind: 'consequences-changed',
  })
  expect(writeDecision).not.toHaveBeenCalled()
})
