import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'

import { expect, test, vi } from 'vitest'

import type {
  ChoiceSubmission,
  ClosedChoiceSubmission,
} from '../../../packages/learn/src/host/practice/model/choice-submission-record.ts'
import {
  type ChoiceCheckBasis,
  type ChoiceSubmissionSubject,
  createChoiceSubmissions,
  resolveSubmissionIssues,
} from '../../../packages/learn/src/host/practice/service/choice-submissions.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'
import type { Invalidation } from '../../../packages/learn/src/host/types.ts'

const courseId = 'c0dcd2e2-2903-44b7-a21d-cd94a7020088'
const stepId = '4c70040a-9c69-4513-b9e3-1d3df371895b'
const firstId = '0b03679e-8578-4068-b5ea-d94eed6ccdd5'
const secondId = 'a089dffe-f51b-4dfb-94bf-d2e040be62c0'
const thirdId = '30d4966e-680e-49b7-a5e4-74476b7cc12f'
const address = { courseId, stepId, submissionId: firstId }
const baseRequest = {
  ...address,
  stepVersion: 1,
  presentationRevision: 0,
  variantId: null,
  answer: { kind: 'single-choice', optionIds: ['a'] },
}
const basis: ChoiceCheckBasis = {
  checkVersion: 3,
  form: {
    kind: 'single-choice',
    shuffled: false,
    shownCount: null,
    options: [
      { itemId: 'b', markdown: 'Second' },
      { itemId: 'a', markdown: 'First' },
    ],
  },
  check: {
    kind: 'single-choice',
    grading: { kind: 'exact' },
    maxPoints: 2,
    shownIds: ['b', 'a'],
    correctIds: ['a'],
  },
  maxPoints: 2,
  sameForm: true,
  variant: null,
  correctComment: 'result only',
  incorrectComment: 'wrong choice',
  mistakeNotes: [{ itemId: 'b', message: 'not this one' }],
}

type Ports = Parameters<typeof createChoiceSubmissions>[1]
type Lookup = Ports['repository']['read']

/**
 * @returns The existing ordered course seam with replaceable storage acknowledgement and observers.
 */
function fixture() {
  const queue = new CourseWriteQueue()
  const records = new Map<string, ChoiceSubmission>()
  const closures = new Map<string, ClosedChoiceSubmission>()
  const events: Invalidation[] = []
  const retained = vi.fn<ChoiceSubmissionSubject['retained']>(() => basis)
  const diagnostic = vi.fn<ChoiceSubmissionSubject['diagnostic']>()
  const subject: ChoiceSubmissionSubject = {
    kind: 'subject',
    stepVersion: 1,
    stepKind: 'exercise',
    rules: { countingRule: 'best', passThreshold: 2, attemptLimit: 2 },
    retained,
    diagnostic,
    knownVariant: ({ variantId }) => variantId === null,
    basis: ({ presentationRevision }) => (presentationRevision === 0 ? basis : undefined),
    metrics: () => ({
      score: 2,
      passThreshold: 2,
      preparedMaxScore: 2,
      maxScore: 2,
      progressPercent: 100,
      passed: true,
      thresholdReachable: true,
    }),
  }
  const read = vi.fn<Lookup>(
    ({ submissionId }) => records.get(submissionId) ?? closures.get(submissionId),
  )
  const put = vi.fn<Ports['repository']['put']>(async (row) => {
    records.set(row.submissionId, row)
    await Promise.resolve()
  })
  const close = vi.fn<Ports['repository']['close']>(async (row) => {
    closures.set(row.submissionId, row)
    await Promise.resolve()
  })
  const readSubject = vi.fn<Ports['subject']>(() => subject)
  const publish = vi.fn<Ports['publish']>((event) => {
    events.push(event)
  })
  const onBackgroundFailure = vi.fn<Ports['onBackgroundFailure']>()
  const canRetryWrite = vi.fn<Ports['canRetryWrite']>()
  const unreadable: ReturnType<Ports['repository']['rows']>[number][] = []
  const commands = createChoiceSubmissions(queue, {
    subject: readSubject,
    repository: {
      read,
      put,
      close,
      admit: () => {},
      continueCheck: () => {},
      rows: () => [
        ...unreadable,
        // Native opaque UUID order need not match acceptance order.
        ...[...records.values()].reverse().map((data) => ({
          kind: 'readable' as const,
          owner: `${data.courseId}/${data.stepId}`,
          data,
        })),
      ],
    },
    lifetime: queue.signal,
    now: () => '2026-03-04T05:06:07.000Z',
    publish,
    onBackgroundFailure,
    canRetryWrite,
  })
  return {
    ...commands,
    queue,
    events,
    publish,
    retained,
    diagnostic,
    subject,
    readSubject,
    put,
    close,
    read,
    unreadable,
    canRetryWrite,
    onBackgroundFailure,
  }
}

test('a proved rejection wins over later checks and closes the original ID', async () => {
  const f = fixture()
  try {
    const closed = await f.resolveSubmission(address)
    expect(closed).toMatchObject({
      status: 'rejected',
      rejection: { reason: 'not-found' },
      attempt: null,
    })
    const stale = {
      ...baseRequest,
      stepVersion: 9,
      answer: { kind: 'single-choice', optionIds: [] },
    }
    await expect(f.submitAnswer({ ...stale, variantId: secondId })).resolves.toStrictEqual(closed)
    await expect(
      f.submitAnswer({ ...stale, submissionId: secondId, variantId: thirdId }),
    ).resolves.toMatchObject({
      status: 'rejected',
      rejection: { reason: 'variant-unknown' },
    })
    await expect(f.submitAnswer({ ...stale, submissionId: thirdId })).resolves.toMatchObject({
      status: 'rejected',
      rejection: { reason: 'step-version-outdated', currentStepVersion: 1 },
    })
    expect(f.put).not.toHaveBeenCalled()
    expect(f.events).toStrictEqual([])
  } finally {
    await f.queue.dispose()
  }
})

test('accepted and checking replay without revalidation and the other window keeps its place', async () => {
  const f = fixture()
  try {
    let checking: ReturnType<typeof f.resolveSubmission> | undefined
    f.publish.mockImplementation((event) => {
      f.events.push(event)
      if (event.topic === 'submission' && event.status === 'checking')
        checking = f.resolveSubmission(address)
    })
    const accepted = await f.submitAnswer(baseRequest)
    expect(accepted).toMatchObject({
      status: 'accepted',
      effective: { points: 0 },
      attempt: null,
      budget: { reserved: 1, remaining: 1 },
    })
    await expect(
      f.submitAnswer({ ...baseRequest, variantId: 'changed-payload' }),
    ).resolves.toStrictEqual(accepted)
    await expect(
      f.submitAnswer({
        ...baseRequest,
        submissionId: secondId,
        answer: { kind: 'single-choice', optionIds: [] },
      }),
    ).resolves.toMatchObject({
      status: 'rejected',
      rejection: {
        reason: 'answer-empty',
        issues: [{ path: 'answer.optionIds', reason: 'empty', limit: null }],
      },
    })
    await expect(f.submitAnswer({ ...baseRequest, submissionId: thirdId })).resolves.toMatchObject({
      status: 'rejected',
      rejection: { reason: 'already-checking', activeSubmissionId: firstId },
    })
    await expect.poll(() => checking).toBeDefined()
    await expect(checking).resolves.toMatchObject({
      status: 'checking',
      attempt: null,
      metrics: null,
    })
    await expect
      .poll(() => f.resolveSubmission(address))
      .toMatchObject({ status: 'graded', attempt: { attemptNumber: 1 } })
    expect(
      f.events.map((event) => (event.topic === 'submission' ? event.status : event.topic)),
    ).toStrictEqual(['accepted', 'checking', 'graded', 'progress'])
  } finally {
    await f.queue.dispose()
  }
})

test('typed diagnostic and kind errors are not closures, but resolve bypasses those gates', async () => {
  const f = fixture()
  try {
    f.diagnostic.mockReturnValue({ kind: 'diagnostic-required', courseId })
    await expect(f.submitAnswer(baseRequest)).resolves.toStrictEqual({
      kind: 'diagnostic-required',
      courseId,
    })
    expect(f.close).not.toHaveBeenCalled()
    await expect(f.resolveSubmission(address)).resolves.toMatchObject({
      rejection: { reason: 'not-found' },
    })
    f.diagnostic.mockReturnValue(undefined)
    f.subject.stepKind = 'text'
    await expect(f.submitAnswer({ ...baseRequest, submissionId: secondId })).resolves.toStrictEqual(
      { kind: 'wrong-step-kind', stepId, stepKind: 'text' },
    )
    f.subject.stepKind = 'exercise'
    await expect(
      f.submitAnswer({ ...baseRequest, submissionId: secondId, presentationRevision: 5 }),
    ).resolves.toStrictEqual({
      kind: 'invalid-input',
      issues: [{ path: 'presentationRevision', reason: 'unknown-value', limit: null }],
    })
    const format = await f.submitAnswer({
      ...baseRequest,
      submissionId: secondId,
      answer: { kind: 'text', optionIds: [] },
    })
    expect(format).toMatchObject({
      status: 'rejected',
      rejection: {
        reason: 'answer-format',
        issues: [{ path: 'answer.kind', reason: 'format', limit: null }],
      },
    })
    await expect(f.submitAnswer({ ...baseRequest, submissionId: secondId })).resolves.toStrictEqual(
      format,
    )
  } finally {
    await f.queue.dispose()
  }
})

test('one known refusal retries the same deciding value and an unreadable slot advances numbering', async () => {
  const f = fixture()
  try {
    f.unreadable.push({ kind: 'unreadable', owner: `${courseId}/${stepId}` })
    f.unreadable.push({ kind: 'unreadable', owner: `${courseId}/${thirdId}` })
    const write = f.put.getMockImplementation()
    assert(write)
    let denied: ChoiceSubmission | undefined
    const refusal = new Error('test definite refusal')
    f.canRetryWrite.mockImplementation((error) => error === refusal)
    f.put.mockImplementation(async (row, signal) => {
      if (row.state === 'graded' && !denied) {
        denied = row
        throw refusal
      }
      await write(row, signal)
    })
    f.publish.mockImplementation((event) => {
      f.events.push(event)
      if (event.topic === 'submission' && event.status === 'graded')
        throw new Error('observer gone')
    })
    const wrong = { ...baseRequest, answer: { kind: 'single-choice', optionIds: ['b'] } }
    const accepted = await f.submitAnswer(wrong)
    expect(JSON.stringify(accepted)).not.toMatch(/not this one|result only/u)
    await expect
      .poll(() => f.resolveSubmission(address))
      .toMatchObject({
        status: 'graded',
        attempt: {
          attemptNumber: 2,
          verdict: 'incorrect',
          result: { points: 0, success: false, comment: 'not this one\n\nwrong choice' },
        },
        effective: { completed: false, points: 0 },
        budget: { used: 1, reserved: 0 },
      })
    expect(f.put.mock.calls.filter(([row]) => row.state === 'graded')).toHaveLength(2)
    expect(f.put.mock.lastCall?.[0]).toBe(denied)
    expect(f.events.map(({ topic }) => topic)).toStrictEqual([
      'submission',
      'submission',
      'submission',
    ])
  } finally {
    await f.queue.dispose()
  }
})

test('two definite result refusals leave the same opening checking without an attempt', async () => {
  const f = fixture()
  try {
    const write = f.put.getMockImplementation()
    assert(write)
    const refusal = new Error('test definite refusal')
    const refusals = [refusal, refusal]
    f.canRetryWrite.mockImplementation((error) => error === refusal)
    f.put.mockImplementation(async (row, signal) => {
      const denied = row.state === 'graded' ? refusals.shift() : undefined
      if (denied) throw denied
      await write(row, signal)
    })

    await expect(f.submitAnswer(baseRequest)).resolves.toMatchObject({ status: 'accepted' })
    // Run the queued check and both refusals. Any further write would now succeed.
    await setImmediate()
    expect(f.onBackgroundFailure).toHaveBeenCalledOnce()
    expect(refusals).toHaveLength(0)

    const pending = await f.resolveSubmission(address)
    expect(pending).toMatchObject({
      status: 'checking',
      attempt: null,
      metrics: null,
      effective: { points: 0, completed: false },
      budget: { used: 0, reserved: 1 },
    })
    const changed = { ...baseRequest, answer: { kind: 'single-choice', optionIds: ['b'] } }
    await expect(f.submitAnswer(changed)).resolves.toStrictEqual(pending)
    await setImmediate()
    await expect(f.resolveSubmission(address)).resolves.toStrictEqual(pending)

    expect(f.put.mock.calls.map(([row]) => row.state)).toStrictEqual([
      'accepted',
      'checking',
      'graded',
      'graded',
    ])
    const [, , first, retry] = f.put.mock.calls
    expect(first?.[0]).toMatchObject({
      ...address,
      attemptNumber: 1,
      result: { points: 2, success: true, checkVersion: 3 },
    })
    expect(retry?.[0]).toStrictEqual(first?.[0])
    expect(f.events).toStrictEqual([
      { ...address, topic: 'submission', status: 'accepted' },
      { ...address, topic: 'submission', status: 'checking' },
    ])
  } finally {
    await f.queue.dispose()
  }
})

test('an unprovable recovered check fails without changing the prior effective attempt', async () => {
  const f = fixture()
  try {
    await f.submitAnswer(baseRequest)
    await expect.poll(() => f.resolveSubmission(address)).toMatchObject({ status: 'graded' })
    f.retained.mockReturnValue(undefined)
    const next = { ...baseRequest, submissionId: secondId }
    await expect(f.submitAnswer(next)).resolves.toMatchObject({
      status: 'accepted',
      effective: { points: 2, completed: true },
    })
    await expect
      .poll(() => f.resolveSubmission(next))
      .toMatchObject({
        status: 'failed',
        checkRound: 1,
        canRetryCheck: false,
        failureReason: 'host-restarted',
        attempt: null,
        metrics: null,
        effective: { points: 2, completed: true },
        budget: { used: 1, reserved: 0 },
      })
    const failed = await f.resolveSubmission(next)
    await expect(f.submitAnswer(next)).resolves.toStrictEqual(failed)
  } finally {
    await f.queue.dispose()
  }
})

test('deletion wins before a late result and resolve returns the course failure', async () => {
  const f = fixture()
  try {
    f.publish.mockImplementation((event) => {
      if (event.topic === 'submission' && event.status === 'checking')
        f.readSubject.mockReturnValue({ kind: 'course-deleting', courseId, cleanupFailed: false })
      f.events.push(event)
    })
    await expect(f.submitAnswer(baseRequest)).resolves.toMatchObject({ status: 'accepted' })
    await expect
      .poll(() => f.resolveSubmission(address))
      .toStrictEqual({ kind: 'course-deleting', courseId, cleanupFailed: false })
    expect(f.put.mock.calls.map(([row]) => row.state)).toStrictEqual(['accepted', 'checking'])
    expect(f.events).toHaveLength(2)
  } finally {
    await f.queue.dispose()
  }
})

test('deletion before checking leaves the acknowledged acceptance untouched', async () => {
  const f = fixture()
  try {
    await expect(f.submitAnswer(baseRequest)).resolves.toMatchObject({ status: 'accepted' })
    f.readSubject.mockReturnValue({ kind: 'course-deleting', courseId, cleanupFailed: false })
    await setImmediate()
    await expect(f.resolveSubmission(address)).resolves.toStrictEqual({
      kind: 'course-deleting',
      courseId,
      cleanupFailed: false,
    })
    expect(f.put.mock.calls.map(([row]) => row.state)).toStrictEqual(['accepted'])
    expect(f.events).toStrictEqual([{ ...address, topic: 'submission', status: 'accepted' }])
  } finally {
    await f.queue.dispose()
  }
})

test('a stale recovery handoff cannot reopen an already graded submission', async () => {
  const f = fixture()
  try {
    await expect(f.submitAnswer(baseRequest)).resolves.toMatchObject({ status: 'accepted' })
    const snapshot = f.put.mock.calls[0]?.[0]
    assert(snapshot?.state === 'accepted')
    await expect.poll(() => f.resolveSubmission(address)).toMatchObject({ status: 'graded' })
    f.recover([snapshot])
    await setImmediate()
    await expect(f.resolveSubmission(address)).resolves.toMatchObject({
      status: 'graded',
      attempt: { attemptNumber: 1, result: { points: 2, success: true } },
    })
    expect(f.put.mock.calls.map(([row]) => row.state)).toStrictEqual([
      'accepted',
      'checking',
      'graded',
    ])
    expect(f.events.map(({ topic }) => topic)).toStrictEqual([
      'submission',
      'submission',
      'submission',
      'progress',
    ])
  } finally {
    await f.queue.dispose()
  }
})

test('two recovery handoffs for one checking snapshot confirm only one attempt and progress event', async () => {
  const f = fixture()
  const release = Promise.withResolvers<undefined>()
  try {
    await expect(f.submitAnswer(baseRequest)).resolves.toMatchObject({ status: 'accepted' })
    const snapshot = f.put.mock.calls[0]?.[0]
    assert(snapshot?.state === 'accepted')
    const hold = f.queue.within(courseId, () => release.promise)
    f.recover([snapshot])
    await setImmediate()
    release.resolve(undefined)
    await hold
    await expect
      .poll(() => f.resolveSubmission(address))
      .toMatchObject({
        status: 'graded',
        attempt: { attemptNumber: 1, result: { points: 2, success: true } },
      })
    expect(f.put.mock.calls.map(([row]) => row.state)).toStrictEqual([
      'accepted',
      'checking',
      'graded',
    ])
    expect(f.events.map(({ topic }) => topic)).toStrictEqual([
      'submission',
      'submission',
      'submission',
      'progress',
    ])
  } finally {
    release.resolve(undefined)
    await f.queue.dispose()
  }
})

test('submission address validation identifies each malformed UUID', () => {
  expect(
    resolveSubmissionIssues({ courseId: 'bad', stepId: 'bad', submissionId: 'bad' }),
  ).toStrictEqual([
    { path: 'courseId', reason: 'format', limit: null },
    { path: 'stepId', reason: 'format', limit: null },
    { path: 'submissionId', reason: 'format', limit: null },
  ])
})

test('fresh scalar errors name exact bounds while a replay ignores the changed payload', async () => {
  const f = fixture()
  try {
    const changed = { ...baseRequest, stepVersion: 1.5, presentationRevision: 9007199254740992 }
    await expect(f.submitAnswer(changed)).resolves.toStrictEqual({
      kind: 'invalid-input',
      issues: [
        { path: 'stepVersion', reason: 'not-integer', limit: null },
        { path: 'presentationRevision', reason: 'too-large', limit: 9007199254740991 },
      ],
    })
    expect(f.put).not.toHaveBeenCalled()
    expect(f.close).not.toHaveBeenCalled()
    const closed = await f.resolveSubmission(address)
    await expect(f.submitAnswer(changed)).resolves.toStrictEqual(closed)
  } finally {
    await f.queue.dispose()
  }
})

test('a status read queued behind admission replays the accepted record rather than closing its ID', async () => {
  const f = fixture()
  const release = Promise.withResolvers<undefined>()
  try {
    const put = f.put.getMockImplementation()
    assert(put)
    const writing = Promise.withResolvers<undefined>()
    f.put.mockImplementationOnce(async (row, signal) => {
      writing.resolve(undefined)
      await release.promise
      await put(row, signal)
    })
    const submit = f.submitAnswer(baseRequest)
    await writing.promise
    const resolve = f.resolveSubmission(address)
    release.resolve(undefined)
    await expect(resolve).resolves.toStrictEqual(await submit)
    expect(f.close).not.toHaveBeenCalled()
  } finally {
    release.resolve(undefined)
    await f.queue.dispose()
  }
})

test('a store closing after acknowledgement leaves background work to the next opening', async () => {
  const f = fixture()
  const accepted = await f.submitAnswer(baseRequest)
  expect(accepted).toMatchObject({ status: 'accepted' })
  await f.queue.dispose()
  await setImmediate()
  expect(f.put.mock.calls.map(([row]) => row.state)).toStrictEqual(['accepted'])
  await expect(f.resolveSubmission(address)).resolves.toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
})

test('a cancelled request cannot close an ID or start a check', async () => {
  const f = fixture()
  try {
    const signal = AbortSignal.abort(new Error('test cancellation'))
    await expect(f.resolveSubmission(address, signal)).rejects.toThrow('test cancellation')
    expect(f.close).not.toHaveBeenCalled()
    await f.queue.dispose()
    await expect(f.submitAnswer(baseRequest)).resolves.toStrictEqual({
      kind: 'storage-unavailable',
      reason: 'not-open',
    })
  } finally {
    await f.queue.dispose()
  }
})

test('best and last rules project different outcomes without changing earlier attempts', async () => {
  const f = fixture()
  try {
    await f.submitAnswer(baseRequest)
    await expect.poll(() => f.resolveSubmission(address)).toMatchObject({ status: 'graded' })
    const wrong = {
      ...baseRequest,
      submissionId: secondId,
      answer: { kind: 'single-choice', optionIds: ['b'] },
    }
    await f.submitAnswer(wrong)
    await expect
      .poll(() => f.resolveSubmission(wrong))
      .toMatchObject({
        status: 'graded',
        effective: {
          points: 2,
          completed: true,
          bestAttemptNumber: 1,
          lastAttemptNumber: 2,
          lastPoints: 0,
        },
        attempt: { attemptNumber: 2, isBest: false, isLast: true },
      })
    f.subject.rules.countingRule = 'last'
    await expect(f.resolveSubmission(address)).resolves.toMatchObject({
      effective: { points: 0, completed: false, bestAttemptNumber: 1, lastAttemptNumber: 2 },
      warnBeforeSubmit: false,
      budget: { limit: 2, used: 2, remaining: 0 },
      attempt: { attemptNumber: 1, isLast: false, result: { points: 2, success: true } },
    })
    const again = { ...baseRequest, submissionId: thirdId }
    await f.submitAnswer(again)
    await expect
      .poll(() => f.resolveSubmission(again))
      .toMatchObject({
        status: 'graded',
        effective: {
          points: 2,
          completed: true,
          bestAttemptNumber: 3,
          completedByAttemptNumber: 3,
        },
        warnBeforeSubmit: true,
        attempt: { attemptNumber: 3, isBest: true },
      })
    await expect(f.resolveSubmission(address)).resolves.toMatchObject({
      attempt: { attemptNumber: 1, result: { points: 2, success: true } },
    })
    expect(f.events.map(({ topic }) => topic)).toStrictEqual([
      'submission',
      'submission',
      'submission',
      'progress',
      'submission',
      'submission',
      'submission',
      'submission',
      'submission',
      'submission',
      'progress',
    ])
  } finally {
    await f.queue.dispose()
  }
})

test('a later zero-point failure cannot outrank the successful attempt under best counting', async () => {
  const f = fixture()
  try {
    const noPoints = { ...basis, check: { ...basis.check, maxPoints: 0 }, maxPoints: 0 }
    f.subject.basis = () => noPoints
    f.retained.mockReturnValue(noPoints)
    await f.submitAnswer(baseRequest)
    await expect.poll(() => f.resolveSubmission(address)).toMatchObject({ status: 'graded' })
    const wrong = {
      ...baseRequest,
      submissionId: secondId,
      answer: { kind: 'single-choice', optionIds: ['b'] },
    }
    await f.submitAnswer(wrong)
    await expect
      .poll(() => f.resolveSubmission(wrong))
      .toMatchObject({
        status: 'graded',
        effective: { points: 0, completed: true, bestAttemptNumber: 1, lastAttemptNumber: 2 },
        attempt: { verdict: 'incorrect' },
      })
    expect(f.events.filter(({ topic }) => topic === 'progress')).toHaveLength(1)
  } finally {
    await f.queue.dispose()
  }
})

test('multiple choice contributes its partial points without marking the step complete', async () => {
  const f = fixture()
  try {
    const multiple: ChoiceCheckBasis = {
      ...basis,
      incorrectComment: null,
      form: { ...basis.form, kind: 'multiple-choice' },
      check: {
        ...basis.check,
        kind: 'multiple-choice',
        grading: { kind: 'per-part', pointsPerPart: 1 },
        correctIds: ['a', 'b'],
      },
    }
    f.subject.rules.countingRule = 'last'
    f.subject.basis = () => multiple
    f.retained.mockReturnValue(multiple)
    await f.submitAnswer({ ...baseRequest, answer: { kind: 'multiple-choice', optionIds: ['a'] } })
    await expect
      .poll(() => f.resolveSubmission(address))
      .toMatchObject({
        status: 'graded',
        effective: { points: 1, completed: false },
        warnBeforeSubmit: true,
        attempt: {
          verdict: 'partial',
          result: {
            points: 1,
            success: false,
            correctParts: { correct: 1, total: 2 },
            message: 'верно 1 из 2',
            comment: null,
          },
        },
      })
  } finally {
    await f.queue.dispose()
  }
})

test('feedback includes only selected wrong notes in authored order before the result comment', async () => {
  const f = fixture()
  try {
    const options = ['right', 'wrong-1', 'wrong-2', 'unselected'].map((itemId) => ({
      itemId,
      markdown: 'An option',
    }))
    const multiple: ChoiceCheckBasis = {
      ...basis,
      form: { ...basis.form, kind: 'multiple-choice', options },
      check: {
        ...basis.check,
        kind: 'multiple-choice',
        shownIds: options.map(({ itemId }) => itemId),
        correctIds: ['right'],
      },
      mistakeNotes: [
        { itemId: 'wrong-1', message: 'First note' },
        { itemId: 'right', message: 'Hidden correct note' },
        { itemId: 'wrong-2', message: 'Second note' },
        { itemId: 'unselected', message: 'Hidden unselected note' },
      ],
    }
    f.subject.basis = () => multiple
    f.retained.mockReturnValue(multiple)
    await f.submitAnswer({
      ...baseRequest,
      answer: { kind: 'multiple-choice', optionIds: ['wrong-2', 'right', 'wrong-1'] },
    })
    await expect
      .poll(() => f.resolveSubmission(address))
      .toMatchObject({
        status: 'graded',
        attempt: {
          result: { success: false, comment: 'First note\n\nSecond note\n\nwrong choice' },
        },
      })
  } finally {
    await f.queue.dispose()
  }
})
