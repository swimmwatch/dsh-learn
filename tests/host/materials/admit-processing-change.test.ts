import { expect, it, vi } from 'vitest'

import type { ProcessingInteraction } from '../../../packages/learn/src/host/materials/model/processing-change.ts'
import {
  createProcessingAdmission,
  type ProcessingAdmissionPorts,
} from '../../../packages/learn/src/host/materials/service/admit-processing-change.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'

const detail = 'Установить Qdrant и Qwen; сохранить поиск по словам'
const preview = { kind: 'new', basis: 'native-pair-v1', detail, plan: 'pinned pair' } as const
const effect = { workId: 'admitted-install' }
const view = { state: 'installing', choice: 'accepted' }
type Ports = ProcessingAdmissionPorts<string, typeof view, typeof effect>

/**
 * Use one observed profile ordering seam; let each case change only its owned inputs.
 * @param useSystemClock Exercise the production receipt-time path rather than the fixed test time.
 * @returns The admission and its controlled profile and invocation collaborators.
 */
function fixture(useSystemClock = false) {
  const steps: string[] = []
  const caller = new AbortController()
  let ordered = false
  const enteringProfile = vi.fn<() => void>()
  const enteredProfile = vi.fn<(signal: AbortSignal) => void>()
  const queue = new CourseWriteQueue()
  const ports = {
    inspect: vi.fn<Ports['inspect']>(() => {
      steps.push(ordered ? 'recheck' : 'preview')
      return Promise.resolve(preview)
    }),
    withinProfile<T>(work: (active: AbortSignal) => Promise<T>, signal: AbortSignal) {
      enteringProfile()
      return queue.withinProfile(async (active) => {
        enteredProfile(active)
        ordered = true
        try {
          return await work(active)
        } finally {
          ordered = false
        }
      }, signal)
    },
    writeConfirmation: vi.fn<Ports['writeConfirmation']>(() => {
      expect(ordered).toBe(true)
      steps.push('confirmation')
      return Promise.resolve({ kind: 'confirmed' })
    }),
    declineInstall: vi.fn<Ports['declineInstall']>(() => {
      expect(ordered).toBe(true)
      steps.push('decline-choice')
      return Promise.resolve({ kind: 'confirmed' })
    }),
    decide: vi.fn<Ports['decide']>(() => {
      expect(ordered).toBe(true)
      steps.push('decision')
      return Promise.resolve({ kind: 'confirmed', effect })
    }),
    dispatch: vi.fn(() => {
      expect(ordered).toBe(false)
      steps.push('dispatch')
    }),
    readEnvironment: vi.fn<Ports['readEnvironment']>(() => Promise.resolve({ kind: 'view', view })),
    readAfterReopen: vi.fn<Ports['readAfterReopen']>(() => {
      expect(ordered).toBe(false)
      steps.push('reopen/read')
      return Promise.resolve({ kind: 'read' })
    }),
  } satisfies Ports
  const interaction = {
    sessionId: 'first-chat',
    callId: 'first-call',
    ask: vi.fn<ProcessingInteraction['ask']>(() => {
      expect(ordered).toBe(false)
      steps.push('ask')
      return Promise.resolve({ kind: 'approved', shown: `Установить?\n${detail}\nДа\nНет` })
    }),
    approve: vi.fn(() => {
      expect(ordered).toBe(false)
      steps.push('permission')
      return Promise.resolve(true)
    }),
  }
  const admit = createProcessingAdmission(
    ports,
    useSystemClock ? undefined : () => '2026-12-28T00:00:00.000Z',
  )
  const run = () => admit('install-processing', interaction, caller.signal)
  return { caller, ports, interaction, steps, admit, run, enteredProfile, enteringProfile }
}

it('starts exactly one change after the ordered confirmation and deciding acknowledgements', async () => {
  const { ports, interaction, enteredProfile, steps, run } = fixture()
  const outcome = await run()
  const confirmationId = ports.writeConfirmation.mock.calls[0]?.[0].confirmationId
  expect(confirmationId).toMatch(/^[\da-f-]{36}$/u)
  expect(outcome).toEqual({
    kind: 'answer',
    answer: {
      result: 'applied',
      confirmationId,
      changeNumber: null,
      approvedParts: ['main'],
      proposal: null,
      operation: null,
      queue: null,
      practice: null,
      gapChoice: null,
      learnerText: null,
      failedSessions: [],
      processingEnvironment: { state: 'installing', choice: 'accepted' },
    },
  })
  expect(steps).toEqual([
    'preview',
    'ask',
    'permission',
    'recheck',
    'confirmation',
    'decision',
    'dispatch',
  ])
  expect(interaction.ask).toHaveBeenCalledWith(
    'install-processing',
    detail,
    expect.any(AbortSignal),
  )
  expect(ports.writeConfirmation).toHaveBeenCalledExactlyOnceWith(
    {
      confirmationId,
      courseId: null,
      subject: { kind: 'processing-environment-change', change: { kind: 'install' } },
      shown: `Установить?\n${detail}\nДа\nНет`,
      answers: [{ kind: 'decision', part: 'main', approved: true }],
      sessionId: 'first-chat',
      callId: 'first-call',
      answeredAt: '2026-12-28T00:00:00.000Z',
    },
    enteredProfile.mock.calls[0]?.[0],
  )
  expect(ports.dispatch).toHaveBeenCalledExactlyOnceWith({ workId: 'admitted-install' })
})

it('preserves the typed incompatibility without asking or taking the profile order', async () => {
  const { ports, enteredProfile, interaction, run } = fixture()
  ports.inspect.mockResolvedValue({
    kind: 'precondition-failed',
    failedChecks: [
      {
        code: 'environment-not-ready',
        detail: 'Required instruction AVX2 is missing.',
        moduleIds: [],
        stepIds: [],
      },
    ],
  })
  await expect(run()).resolves.toEqual({
    kind: 'precondition-failed',
    failedChecks: [
      {
        code: 'environment-not-ready',
        detail: 'Required instruction AVX2 is missing.',
        moduleIds: [],
        stepIds: [],
      },
    ],
  })
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(enteredProfile).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it.each([
  [
    { kind: 'no-answer' },
    {
      kind: 'answer',
      answer: { result: 'no-answer', confirmationId: null, approvedParts: [], learnerText: null },
    },
  ],
  [
    { kind: 'no-answer', learnerText: 'Не сейчас' },
    {
      kind: 'answer',
      answer: {
        result: 'no-answer',
        confirmationId: null,
        approvedParts: [],
        learnerText: 'Не сейчас',
      },
    },
  ],
  [
    { kind: 'confirmation-unavailable', reason: 'no-answerer' },
    { kind: 'confirmation-unavailable', reason: 'no-answerer' },
  ],
  [{ kind: 'ABORTED' }, { kind: 'ABORTED' }],
] as const)(
  'does not request permission or write for an absent decision: %j',
  async (reply, result) => {
    const { ports, interaction, run } = fixture()
    interaction.ask.mockResolvedValue(reply)
    await expect(run()).resolves.toMatchObject(result)
    expect(interaction.approve).not.toHaveBeenCalled()
    expect(ports.writeConfirmation).not.toHaveBeenCalled()
    expect(ports.declineInstall).not.toHaveBeenCalled()
    expect(ports.dispatch).not.toHaveBeenCalled()
  },
)

it.each([
  ['install-processing', 'install', true],
  ['restore-processing', 'restore', false],
  ['update-processing', 'update', false],
  ['remove-processing', 'remove', false],
] as const)(
  'records refusal for %s but only the install refusal changes the choice',
  async (action, kind, declinesInstall) => {
    const { caller, ports, interaction, admit, steps } = fixture()
    interaction.ask.mockResolvedValue({ kind: 'declined', shown: 'Показано и отклонено' })
    ports.readEnvironment.mockResolvedValue({
      kind: 'view',
      view: { state: 'not-installed', choice: 'declined' },
    })
    const response = await admit(action, interaction, caller.signal)
    const confirmationId = ports.writeConfirmation.mock.calls[0]?.[0].confirmationId
    expect(confirmationId).toBeDefined()
    expect(response).toMatchObject({
      kind: 'answer',
      answer: { result: 'declined', approvedParts: [], confirmationId },
    })
    expect(interaction.approve).not.toHaveBeenCalled()
    expect(ports.writeConfirmation).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        subject: { kind: 'processing-environment-change', change: { kind } },
        answers: [{ kind: 'decision', part: 'main', approved: false }],
      }),
      expect.any(AbortSignal),
    )
    expect(steps).toEqual(
      declinesInstall
        ? ['preview', 'recheck', 'confirmation', 'decline-choice']
        : ['preview', 'recheck', 'confirmation'],
    )
    expect(ports.decide).not.toHaveBeenCalled()
    expect(ports.dispatch).not.toHaveBeenCalled()
  },
)

it('does not write or start when separate DSH permission is denied', async () => {
  const { ports, enteredProfile, interaction, run } = fixture()
  interaction.approve.mockResolvedValue(false)
  await expect(run()).resolves.toEqual({ kind: 'permission-denied', action: 'install-processing' })
  expect(enteredProfile).not.toHaveBeenCalled()
  expect(ports.writeConfirmation).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it.each([
  { ...preview, basis: 'a different exact pin' },
  { ...preview, detail: 'Изменился объём места на диске' },
  {
    kind: 'precondition-failed',
    failedChecks: [
      { code: 'environment-not-ready', detail: 'Disk space changed.', moduleIds: [], stepIds: [] },
    ],
  },
] as const)(
  'returns consequences-changed when the ordered recheck differs: %j',
  async (current) => {
    const { ports, run } = fixture()
    ports.inspect.mockResolvedValueOnce(preview).mockResolvedValue(current)
    await expect(run()).resolves.toMatchObject({
      kind: 'answer',
      answer: { result: 'consequences-changed', confirmationId: null },
    })
    expect(ports.writeConfirmation).not.toHaveBeenCalled()
    expect(ports.decide).not.toHaveBeenCalled()
    expect(ports.dispatch).not.toHaveBeenCalled()
  },
)

it('allows a second chat to decide while the first question is still open, then refuses the loser', async () => {
  const { caller, ports, interaction, admit, run } = fixture()
  const opened = Promise.withResolvers<undefined>()
  const reply = Promise.withResolvers<{ kind: 'approved'; shown: string }>()
  interaction.ask.mockImplementationOnce(() => {
    opened.resolve(undefined)
    return reply.promise
  })
  ports.decide.mockImplementationOnce(() => {
    ports.inspect.mockResolvedValue({
      kind: 'environment-busy',
      environment: 'processing',
      pendingChange: { kind: 'update' },
    })
    return Promise.resolve({ kind: 'confirmed', effect })
  })
  const first = run()
  await opened.promise
  const second = await admit(
    'update-processing',
    { ...interaction, callId: 'second-call', sessionId: 'second-chat' },
    caller.signal,
  )
  expect(second).toMatchObject({ kind: 'answer', answer: { result: 'applied' } })
  reply.resolve({ kind: 'approved', shown: 'Установить?' })
  await expect(first).resolves.toEqual({
    kind: 'environment-busy',
    environment: 'processing',
    pendingChange: { kind: 'update' },
  })
  expect(ports.writeConfirmation).toHaveBeenCalledTimes(1)
  expect(ports.dispatch).toHaveBeenCalledExactlyOnceWith({ workId: 'admitted-install' })
})

it('does not turn a stale approval into an implicit resume of another chat’s installation', async () => {
  const { ports, run } = fixture()
  ports.inspect.mockResolvedValueOnce(preview).mockResolvedValue({
    kind: 'resume',
    basis: 'a different admission',
    plan: 'remaining work only',
  })
  await expect(run()).resolves.toEqual({
    kind: 'environment-busy',
    environment: 'processing',
    pendingChange: { kind: 'install' },
  })
  expect(ports.writeConfirmation).not.toHaveBeenCalled()
  expect(ports.decide).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it.each(['install-processing', 'remove-processing'] as const)(
  'resumes an exact unfinished %s without another question or confirmation',
  async (action) => {
    const { caller, ports, interaction, admit, enteredProfile } = fixture()
    ports.inspect.mockResolvedValue({
      kind: 'resume',
      basis: 'previous-decision',
      plan: 'remaining work only',
    })
    await expect(admit(action, interaction, caller.signal)).resolves.toMatchObject({
      kind: 'answer',
      answer: { result: 'applied', confirmationId: null, approvedParts: [] },
    })
    expect(interaction.ask).not.toHaveBeenCalled()
    expect(interaction.approve).not.toHaveBeenCalled()
    expect(ports.writeConfirmation).not.toHaveBeenCalled()
    expect(ports.decide).toHaveBeenCalledExactlyOnceWith(
      { change: action, confirmationId: null, plan: 'remaining work only' },
      enteredProfile.mock.calls[0]?.[0],
    )
    expect(ports.dispatch).toHaveBeenCalledTimes(1)
  },
)

it('does nothing when the requested state is already applied', async () => {
  const { ports, enteredProfile, interaction, run } = fixture()
  ports.inspect.mockResolvedValue({ kind: 'already-applied' })
  await expect(run()).resolves.toMatchObject({
    kind: 'answer',
    answer: { result: 'already-applied', confirmationId: null },
  })
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(enteredProfile).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it.each(['writeConfirmation', 'decide'] as const)(
  'reopens and reads after %s loses its acknowledgement, without applying again',
  async (writer) => {
    const { ports, run, steps } = fixture()
    ports[writer].mockResolvedValueOnce({ kind: 'unknown' })
    await expect(run()).resolves.toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
    expect(steps).toEqual(
      writer === 'writeConfirmation'
        ? ['preview', 'ask', 'permission', 'recheck', 'reopen/read']
        : ['preview', 'ask', 'permission', 'recheck', 'confirmation', 'reopen/read'],
    )
    expect(ports[writer]).toHaveBeenCalledTimes(1)
    expect(ports.readAfterReopen).toHaveBeenCalledExactlyOnceWith('install-processing')
    expect(ports.readEnvironment).not.toHaveBeenCalled()
    expect(ports.dispatch).not.toHaveBeenCalled()
  },
)

it('does not claim an unknown write rolled back when reopening is unavailable', async () => {
  const { ports, run } = fixture()
  ports.decide.mockResolvedValue({ kind: 'unknown' })
  ports.readAfterReopen.mockResolvedValue({ kind: 'storage-unavailable', reason: 'not-open' })
  await expect(run()).resolves.toEqual({ kind: 'storage-unavailable', reason: 'not-open' })
  expect(ports.decide).toHaveBeenCalledTimes(1)
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it('does not use a duplicate call ID as permission to apply a new change', async () => {
  const { ports, run } = fixture()
  ports.writeConfirmation.mockResolvedValue({ kind: 'duplicate-call' })
  await expect(run()).resolves.toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
  expect(ports.decide).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it('does not apply when the deciding write is known to have failed', async () => {
  const { ports, run } = fixture()
  ports.decide.mockResolvedValue({ kind: 'write-failed', reason: 'disk-full' })
  await expect(run()).resolves.toEqual({ kind: 'write-failed', reason: 'disk-full' })
  expect(ports.writeConfirmation).toHaveBeenCalledTimes(1)
  expect(ports.readAfterReopen).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it('does not write the confirmation after an affirmative reply and late turn abort during approval', async () => {
  const { caller, ports, interaction, run } = fixture()
  interaction.approve.mockImplementation(() => {
    caller.abort()
    return Promise.resolve(true)
  })
  await expect(run()).resolves.toEqual({ kind: 'ABORTED' })
  expect(ports.writeConfirmation).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it('does not dispatch a deciding write if the caller stops after the confirmation acknowledgement', async () => {
  const { caller, ports, run } = fixture()
  ports.writeConfirmation.mockImplementationOnce(() => {
    caller.abort()
    return Promise.resolve({ kind: 'confirmed' })
  })
  await expect(run()).resolves.toEqual({ kind: 'ABORTED' })
  expect(ports.decide).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it('dispatches acknowledged work outside the profile order even after the caller turn ends', async () => {
  const { caller, ports, run } = fixture()
  ports.decide.mockImplementationOnce(() => {
    caller.abort()
    return Promise.resolve({ kind: 'confirmed', effect })
  })
  ports.readEnvironment.mockResolvedValue({ kind: 'storage-unavailable', reason: 'read-failed' })
  await expect(run()).resolves.toEqual({ kind: 'storage-unavailable', reason: 'read-failed' })
  expect(ports.dispatch).toHaveBeenCalledExactlyOnceWith({ workId: 'admitted-install' })
})

it('records the real answer receipt time before DSH permission is requested', async () => {
  const { ports, interaction, run } = fixture(true)
  const before = Date.now()
  let approvalStarted = 0
  interaction.approve.mockImplementation(() => {
    approvalStarted = Date.now()
    return Promise.resolve(true)
  })
  await run()
  const timestamp = Date.parse(ports.writeConfirmation.mock.calls[0]?.[0].answeredAt ?? '')
  expect(timestamp).toBeGreaterThanOrEqual(before)
  expect(timestamp).toBeLessThanOrEqual(approvalStarted)
})

it('cannot record a question without a caller session', async () => {
  const { caller, ports, interaction, admit } = fixture()
  const result = await admit(
    'remove-processing',
    { ...interaction, sessionId: undefined },
    caller.signal,
  )
  expect(result).toEqual({ kind: 'confirmation-unavailable', reason: 'no-live-agent' })
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(ports.writeConfirmation).not.toHaveBeenCalled()
})

it.each([
  'before-preview',
  'during-preview',
  'during-question',
  'before-order',
  'during-recheck',
] as const)('does not persist consent after cancellation %s', async (when) => {
  const { caller, ports, interaction, enteringProfile, run } = fixture()
  const cancelledPreview = () => {
    caller.abort()
    return Promise.resolve(preview)
  }
  switch (when) {
    case 'before-preview':
      caller.abort()
      break
    case 'during-preview':
      ports.inspect.mockImplementationOnce(cancelledPreview)
      break
    case 'during-question':
      interaction.ask.mockImplementationOnce(() => {
        caller.abort()
        return Promise.resolve({ kind: 'approved', shown: 'Установить?' })
      })
      break
      case 'before-order':
        enteringProfile.mockImplementationOnce(() => {
          caller.abort()
        })
      break
    case 'during-recheck':
      ports.inspect.mockResolvedValueOnce(preview).mockImplementationOnce(cancelledPreview)
      break
  }
  await expect(run()).resolves.toEqual({ kind: 'ABORTED' })
  expect(ports.writeConfirmation).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
  if (when === 'before-preview') expect(ports.inspect).not.toHaveBeenCalled()
})

it('does not save a new install choice when cancellation occurred after recording the refusal', async () => {
  const { caller, ports, interaction, run } = fixture()
  interaction.ask.mockResolvedValueOnce({ kind: 'declined', shown: 'Не устанавливать' })
  ports.writeConfirmation.mockImplementationOnce(() => {
    caller.abort()
    return Promise.resolve({ kind: 'confirmed' })
  })
  await expect(run()).resolves.toEqual({ kind: 'ABORTED' })
  expect(ports.declineInstall).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it('reopens after losing acknowledgement of the install choice and does not report refusal saved', async () => {
  const { ports, interaction, run } = fixture()
  interaction.ask.mockResolvedValueOnce({ kind: 'declined', shown: 'Не устанавливать' })
  ports.declineInstall.mockResolvedValueOnce({ kind: 'unknown' })
  await expect(run()).resolves.toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
  expect(ports.readAfterReopen).toHaveBeenCalledExactlyOnceWith('install-processing')
  expect(ports.decide).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it.each([
  [
    { kind: 'environment-busy', environment: 'processing', pendingChange: { kind: 'update' } },
    { kind: 'environment-busy', environment: 'processing', pendingChange: { kind: 'update' } },
  ],
  [
    { kind: 'already-applied' },
    { kind: 'answer', answer: { result: 'already-applied', confirmationId: null } },
  ],
  [
    { kind: 'resume', basis: 'another-install', plan: 'different work' },
    { kind: 'answer', answer: { result: 'consequences-changed', confirmationId: null } },
  ],
  [preview, { kind: 'answer', answer: { result: 'consequences-changed', confirmationId: null } }],
] as const)('does not resume when ordered evidence changed: %j', async (current, expected) => {
  const { ports, interaction, run } = fixture()
  ports.inspect
    .mockResolvedValueOnce({ kind: 'resume', basis: 'original-install', plan: 'remaining work' })
    .mockResolvedValue(current)
  await expect(run()).resolves.toMatchObject(expected)
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(ports.decide).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})

it('does not resume when the caller cancels during the ordered proof of prior authorization', async () => {
  const { caller, ports, interaction, run } = fixture()
  const resumable = { kind: 'resume', basis: 'original-install', plan: 'remaining work' } as const
  ports.inspect.mockResolvedValueOnce(resumable).mockImplementationOnce(() => {
    caller.abort()
    return Promise.resolve(resumable)
  })
  await expect(run()).resolves.toEqual({ kind: 'ABORTED' })
  expect(interaction.ask).not.toHaveBeenCalled()
  expect(ports.decide).not.toHaveBeenCalled()
  expect(ports.dispatch).not.toHaveBeenCalled()
})
