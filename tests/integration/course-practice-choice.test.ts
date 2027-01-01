import { expect, test, vi } from 'vitest'

import { startDiagnostic, updateDiagnostic } from '../../packages/learn/src/host/authoring/index.ts'
import { bindCourseToolOperations } from '../../packages/learn/src/host/library/tools/course-tool-operations.ts'
import type { CourseToolCaller } from '../../packages/learn/src/host/library/tools/register-course-tools.ts'
import { createPracticeChoice } from '../../packages/learn/src/host/practice/index.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { writeConfirmed } from '../../packages/learn/src/host/storage/store-write-errors.ts'

type Records = Parameters<typeof createPracticeChoice>[0]
type State = ReturnType<Records['read']>
const first = '2026-03-04T05:06:07.000Z'
const later = '2026-03-05T05:06:07.000Z'
const signal = new AbortController().signal
const read = { view: 'practice' } as const
const enabled = { kind: 'practice', choice: 'enabled' } as const
const unreadable = { code: 'dsh-learn/content-unavailable' }
type Ports = Parameters<typeof bindCourseToolOperations>[0]
type DiagnosticRepository = Parameters<typeof startDiagnostic>[0] &
  Parameters<typeof updateDiagnostic>[0]
type DiagnosticSnapshot = Extract<ReturnType<DiagnosticRepository['read']>, { kind: 'snapshot' }>

/**
 * Hold only acknowledged data and let each test replace the affected repository or event boundary.
 * @param initial Synthetic admitted state (including classified refusal, not raw records).
 * @returns The workflow, its active queue, and observations at the supplied ports.
 */
function fixture(initial: State = { kind: 'missing' }) {
  let state = initial
  const queue = new CourseWriteQueue()
  const now = vi.fn(() => first)
  const changed = vi.fn<() => void>()
  let inScope = false
  const save: Records['write'] = (data) => {
    state = { kind: 'readable', data }
    return Promise.resolve({ kind: 'confirmed' })
  }
  const records = { read: vi.fn(() => state), write: vi.fn(save) }
  const practice = createPracticeChoice(
    records,
    (work, signal) =>
      queue.withinProfile(async (active) => {
        inScope = true
        try {
          return await work(active)
        } finally {
          inScope = false
        }
      }, signal),
    changed,
    now,
  )
  return { practice, records, save, now, changed, queue, inScope: () => inScope }
}

/**
 * Exercise the production authorization and outcome mapping without mounting another Host.
 * @param practice A practice workflow with a controlled store.
 * @param lifetime The service lifetime that can withdraw reads independently of the caller.
 * @returns Two admitted callers and controls for withdrawing native profile and live-Agent facts.
 */
function profileTools(practice: ReturnType<typeof createPracticeChoice>, lifetime = signal) {
  type Agent = CourseToolCaller['agent']
  const caller = (id: string) =>
    ({ agent: { session: { id } } as Agent, signal }) as CourseToolCaller
  const primary = caller('synthetic-primary')
  const other = caller('synthetic-other')
  const isLive = vi.fn<(agent: Agent) => boolean>().mockReturnValue(true)
  const readConversations = vi.fn<Ports['readConversations']>((ids) =>
    Promise.resolve(new Map(ids.map((id) => [id, { available: true, title: null }]))),
  )
  const unused = () => {
    throw new Error('Unexpected course workflow call')
  }
  const startDiagnostic = vi.fn<Ports['startDiagnostic']>(unused)
  const updateDiagnostic = vi.fn<Ports['updateDiagnostic']>(unused)
  const tools = bindCourseToolOperations({
    startDiagnostic,
    updateDiagnostic,
    list: unused,
    detail: Object.assign(unused, { readAuthority: unused }),
    diagnostic: unused,
    buildOperations: { read: unused, checkRelease: unused, requireSettled: unused },
    stopBuild: unused,
    create: unused,
    readOpening: unused,
    update: unused,
    link: unused,
    discard: unused,
    hasCourseLink: unused,
    practice,
    learnerContext: { read: unused, write: unused },
    isLive,
    readConversations,
    lifetime,
  })
  return { tools, primary, other, isLive, readConversations, startDiagnostic, updateDiagnostic }
}

// Failure changes course-tool-operations.ts: the diagnostic write must use live profile admission.
test('admits no diagnostic write from a withdrawn Agent or unknown profile conversation', async () => {
  const { practice } = fixture()
  const { tools, primary, isLive, readConversations, startDiagnostic, updateDiagnostic } =
    profileTools(practice)
  const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
  const diagnosticId = '51673b19-052a-4b6a-9c25-000000000001'
  isLive.mockReturnValueOnce(false)
  await expect(
    tools.learnerWrite({ kind: 'diagnostic-update', courseId, diagnosticId }, primary),
  ).rejects.toMatchObject({
    code: 'dsh-learn/confirmation-unavailable',
    details: { reason: 'no-live-agent' },
  })
  readConversations.mockResolvedValueOnce(new Map())
  const request = {
    kind: 'diagnostic-start',
    courseId,
    diagnosticKind: 'required',
    premises: [{ premiseId: 'p', statement: 'Angles' }],
    questions: [{ premiseId: 'p', questionId: 'q', text: 'Is 30° acute?' }],
    usedObservations: [],
  } satisfies Parameters<typeof tools.learnerWrite>[0]
  await expect(tools.learnerWrite(request, primary)).rejects.toMatchObject({
    code: 'dsh-learn/entity-not-found',
    details: { entity: 'conversation', id: '[redacted]' },
  })
  expect(startDiagnostic).not.toHaveBeenCalled()
  expect(updateDiagnostic).not.toHaveBeenCalled()
})

// Failure changes diagnostic dispatch or queued service admission, not the common queue.
test.each(['diagnostic-start', 'diagnostic-update'] as const)(
  'refuses a queued %s from an Agent replaced under the same conversation ID',
  async (kind) => {
    const { practice, queue } = fixture()
    const mounted = profileTools(practice)
    const { tools, primary, isLive } = mounted
    const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
    const diagnosticId = '51673b19-052a-4b6a-9c25-000000000001'
    const premise = { premiseId: 'p', statement: 'Angles' }
    const question = { premiseId: 'p', questionId: 'q', text: 'Is 30° acute?' }
    const original = primary.agent
    let registered = original
    isLive.mockImplementation((agent) => agent === registered)
    const release = Promise.withResolvers<undefined>()
    const queued = Promise.withResolvers<undefined>()
    const blocker = queue.within(courseId, () => release.promise)
    const record = {
      courseId,
      diagnosticId,
      kind: 'required',
      state: 'in-progress',
      startedAt: first,
      finishedAt: null,
      premises: [{ ...premise, doubtful: false, interpretation: null, outcome: null }],
      questions: [{ ...question, answer: null, clarifications: [] }],
      usedObservations: [],
    } satisfies DiagnosticSnapshot['diagnostics'][number]
    const snapshot: Omit<DiagnosticSnapshot, 'history' | 'packageOrigin'> = {
      kind: 'snapshot',
      courseState: 'draft',
      prior: [],
      diagnostics: kind === 'diagnostic-start' ? [] : [record],
    }
    const read = vi.fn(() => ({ ...snapshot, packageOrigin: false, history: () => snapshot }))
    const insert = vi.fn(() => Promise.resolve(false as const))
    const replace = vi.fn(() => Promise.resolve(false as const))
    const repository: DiagnosticRepository = {
      within(id, work, active) {
        const result = queue.within(id, work, active)
        queued.resolve(undefined)
        return result
      },
      read,
      goalSaved: () => true,
      learnerMaterialRead: () => true,
      insert,
      replace,
    }
    mounted.startDiagnostic.mockImplementation(startDiagnostic(repository))
    mounted.updateDiagnostic.mockImplementation(updateDiagnostic(repository))
    const request =
      kind === 'diagnostic-start'
        ? {
            kind,
            courseId,
            diagnosticKind: 'required' as const,
            premises: [premise],
            questions: [question],
            usedObservations: [],
          }
        : {
            kind,
            courseId,
            diagnosticId,
            answers: [{ questionId: 'q', text: 'Yes', outcome: 'correct' as const }],
          }
    const write = tools.learnerWrite(request, primary)
    await queued.promise
    registered = { ...original }
    release.resolve(undefined)
    await blocker
    await expect(write).rejects.toMatchObject({
      code: 'dsh-learn/confirmation-unavailable',
      details: { reason: 'no-live-agent' },
    })
    expect(primary.signal.aborted).toBe(false)
    expect(read).not.toHaveBeenCalled()
    expect(insert).not.toHaveBeenCalled()
    expect(replace).not.toHaveBeenCalled()
  },
)

// Failure changes course-tool-operations.ts: cancellation is not a confirmed DiagnosticView.
test('does not present a cancelled diagnostic write as saved', async () => {
  const { practice } = fixture()
  const { tools, primary, updateDiagnostic } = profileTools(practice)
  const request = {
    kind: 'diagnostic-update',
    courseId: '93e371c6-5518-4d58-bf62-3b3667e2a41f',
    diagnosticId: '51673b19-052a-4b6a-9c25-000000000001',
    finishOptional: true,
  } as const
  updateDiagnostic.mockResolvedValueOnce({ kind: 'ABORTED' })
  await expect(tools.learnerWrite(request, primary)).rejects.toMatchObject({ code: 'ABORTED' })
  expect(updateDiagnostic).toHaveBeenCalledTimes(1)
})

// Failure changes practice-choice.ts: silence and equal choices never rewrite dates or invalidate.
test('marks a question as asked across chats without erasing a yes or no or changing its date', async () => {
  const { practice, now, records, changed } = fixture()
  const { tools, primary, other } = profileTools(practice)
  const unanswered = { kind: 'practice', choice: 'unanswered' } as const
  expect(await tools.learnerWrite(unanswered, primary)).toMatchObject({
    choice: 'unanswered',
    asked: true,
  })
  expect(await tools.profileRead(read, other)).toMatchObject({ choice: 'unanswered', asked: true })
  await tools.learnerWrite(unanswered, other)
  expect(now).toHaveBeenCalledTimes(1)
  expect(changed).not.toHaveBeenCalled()
  expect(records.read()).toEqual({
    kind: 'readable',
    data: { choice: 'unanswered', updatedAt: first },
  })

  for (const [choice, updatedAt] of [
    ['enabled', first],
    ['disabled', later],
  ] as const) {
    now.mockReturnValue(updatedAt)
    const request = { kind: 'practice', choice } as const
    expect(await tools.learnerWrite(request, other)).toMatchObject({ choice, asked: true })
    expect(await tools.learnerWrite(unanswered, primary)).toMatchObject({ choice, asked: true })
    expect(await tools.learnerWrite(request, primary)).toMatchObject({ choice, asked: true })
    expect(records.read()).toEqual({ kind: 'readable', data: { choice, updatedAt } })
  }
  expect(records.write).toHaveBeenCalledTimes(3)
  expect(changed).toHaveBeenCalledTimes(2)
})

// Failure changes practice-choice.ts or its tool outcome mapping; 05 independently proves retention.
test.each(['record-damaged', 'record-newer'] as const)(
  'reports %s as unknown and never replaces it with silence',
  async (reason) => {
    const { practice, now, records, changed } = fixture({ kind: 'unreadable', reason })
    const { tools, primary } = profileTools(practice)
    const failure = {
      ...unreadable,
      details: { entity: 'practice-choice', id: '[redacted]', reason },
    }
    await expect(tools.profileRead(read, primary)).rejects.toMatchObject(failure)
    await expect(
      tools.learnerWrite({ kind: 'practice', choice: 'unanswered' }, primary),
    ).rejects.toMatchObject(failure)
    expect(records.write).not.toHaveBeenCalled()
    if (reason === 'record-newer') {
      await expect(tools.learnerWrite(enabled, primary)).rejects.toMatchObject(failure)
      expect(records.write).not.toHaveBeenCalled()
      expect(now).not.toHaveBeenCalled()
      expect(changed).not.toHaveBeenCalled()
      return
    }
    records.write.mockResolvedValueOnce({ kind: 'refused', reason: 'record-damaged' })
    await expect(tools.learnerWrite(enabled, primary)).rejects.toMatchObject(failure)
    expect(changed).not.toHaveBeenCalled()
    expect(await tools.learnerWrite(enabled, primary)).toMatchObject({
      choice: 'enabled',
      asked: true,
    })
    const [record, options] = records.write.mock.lastCall ?? []
    expect(record).toEqual({ choice: 'enabled', updatedAt: first })
    expect(options?.replaceDamagedAt).toBe(first)
    expect(changed).toHaveBeenCalledOnce()
  },
)

test('refuses a withdrawn Agent or a chat without current profile evidence', async () => {
  const { practice, records } = fixture()
  const { tools, primary, isLive, readConversations } = profileTools(practice)
  isLive.mockReturnValueOnce(false)
  await expect(tools.profileRead(read, primary)).rejects.toMatchObject({
    code: 'dsh-learn/confirmation-unavailable',
    details: { reason: 'no-live-agent' },
  })
  readConversations.mockResolvedValueOnce(new Map())
  await expect(tools.learnerWrite(enabled, primary)).rejects.toMatchObject({
    code: 'dsh-learn/entity-not-found',
    details: { entity: 'conversation', id: '[redacted]' },
  })
  expect(records.write).not.toHaveBeenCalled()
})

// Failure changes course-tool-operations.ts: ownership preflight cannot authorize a stale read.
test.each(['Agent withdrawal', 'Agent replacement', 'caller abort', 'mount abort'] as const)(
  'does not read practice after %s between profile preflight and dispatch',
  async (change) => {
    const { practice, records } = fixture()
    const mount = new AbortController()
    const turn = new AbortController()
    const { tools, primary, isLive, readConversations } = profileTools(practice, mount.signal)
    const caller = { ...primary, signal: turn.signal }
    const ownership = Promise.withResolvers<Awaited<ReturnType<typeof readConversations>>>()
    readConversations.mockReturnValueOnce(ownership.promise)
    const result = Promise.resolve(tools.profileRead(read, caller))
    ownership.resolve(new Map([[caller.agent.session.id, { available: true, title: null }]]))
    // Let the preflight resume before withdrawing it, but run before its awaiter resumes.
    await Promise.resolve()
    if (change === 'Agent withdrawal') isLive.mockReturnValue(false)
    if (change === 'Agent replacement') isLive.mockImplementation((agent) => agent !== caller.agent)
    if (change === 'caller abort') turn.abort()
    if (change === 'mount abort') mount.abort()
    const code = change.startsWith('Agent') ? 'dsh-learn/confirmation-unavailable' : 'ABORTED'
    await expect(result).rejects.toMatchObject({ code })
    expect(records.read).not.toHaveBeenCalled()
  },
)

test('cancelled and definitively rejected deciding writes do not publish practice', async () => {
  const { practice, records, changed } = fixture()
  const { tools, primary } = profileTools(practice)
  records.write.mockResolvedValueOnce({ kind: 'cancelled' })
  await expect(tools.learnerWrite(enabled, primary)).rejects.toMatchObject({ code: 'ABORTED' })

  records.write.mockImplementationOnce(() =>
    writeConfirmed(() => Promise.reject(new Error('synthetic backend rejection'))),
  )
  await expect(tools.learnerWrite(enabled, primary)).rejects.toMatchObject({
    outcome: { kind: 'write-failed', reason: 'backend-error' },
  })
  expect(changed).not.toHaveBeenCalled()
})

// Failure changes practice-choice.ts: only confirmed effects escape the queue, even after late cancellation.
test('orders competing replies, skips a cancelled waiter, and keeps the late confirmed result if an observer fails', async () => {
  const { practice, records, save, changed, queue, inScope } = fixture()
  const active = new AbortController()
  const waiting = new AbortController()
  const reached = Promise.withResolvers<undefined>()
  const finish = Promise.withResolvers<undefined>()
  records.write.mockImplementationOnce(async (record, options) => {
    reached.resolve(undefined)
    await finish.promise
    return save(record, options)
  })
  const seen: { state: State; inScope: boolean }[] = []
  changed.mockImplementation(() => {
    seen.push({ state: records.read(), inScope: inScope() })
    throw new Error('synthetic observer failure')
  })

  const yes = practice.write('enabled', active.signal)
  await reached.promise
  const noWait = practice.write('unanswered', waiting.signal)
  const no = practice.write('disabled', signal)
  active.abort()
  waiting.abort()
  expect(records.write).toHaveBeenCalledOnce()
  expect(changed).not.toHaveBeenCalled()
  finish.resolve(undefined)
  await expect(yes).resolves.toMatchObject({ kind: 'view', view: { choice: 'enabled' } })
  await expect(noWait).resolves.toEqual({ kind: 'ABORTED' })
  await expect(no).resolves.toMatchObject({ kind: 'view', view: { choice: 'disabled' } })
  expect(changed).toHaveBeenCalledTimes(2)
  expect(seen).toEqual([
    { inScope: false, state: { kind: 'readable', data: { choice: 'enabled', updatedAt: first } } },
    { inScope: false, state: { kind: 'readable', data: { choice: 'disabled', updatedAt: first } } },
  ])
  expect(practice.read()).toMatchObject({ kind: 'view', view: { choice: 'disabled', asked: true } })
  await queue.dispose()
})
