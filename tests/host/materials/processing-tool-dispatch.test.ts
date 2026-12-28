import { expect, test, vi } from 'vitest'

import { createProcessingAdmission } from '../../../packages/learn/src/host/materials/service/admit-processing-change.ts'
import { bindProcessingToolOperations } from '../../../packages/learn/src/host/materials/tools/processing-tool-dispatch.ts'
import { processingToolRequests } from '../../../packages/learn/src/host/materials/tools/processing-tool-requests.ts'
import { ProcessingToolError } from '../../../packages/learn/src/host/materials/tools/processing-tool-results.ts'

const initial = {
  state: 'not-installed',
  choice: 'undecided',
  parts: [],
  pendingChange: null,
  freeableBytes: null,
  affectedCourses: [],
  updateAvailable: false,
} as const
const removing = { ...initial, state: 'removing', pendingChange: { kind: 'remove' } } as const
const installing = {
  ...initial,
  state: 'installing',
  choice: 'accepted',
  pendingChange: { kind: 'install' },
  parts: [],
  affectedCourses: [],
} as const

const projectedView = (
  environment: Pick<typeof initial, 'choice'> & { state: 'not-installed' | 'removing' },
) => ({
  available: [],
  selections: [],
  consents: [],
  environment: { ...initial, ...environment, parts: [], affectedCourses: [] },
})

const noNativeInteraction = { userQuestions: undefined, approval: undefined }

/** @returns One admitted invocation and controlled operations without a native registry. */
function fixture() {
  const caller = {
    agent: { session: { id: 'fixture-session' } },
    callId: 'fixture-call',
    signal: new AbortController().signal,
  }
  const read = vi.fn(() =>
    Promise.resolve({
      kind: 'view' as const,
      view: { ...projectedView(initial), internalPort: 12345 },
    }),
  )
  const stop = vi.fn(() =>
    Promise.resolve({
      kind: 'view' as const,
      view: {
        ...projectedView({ ...removing }),
        environment: { ...removing, parts: [], affectedCourses: [] },
      },
    }),
  )
  const change = vi.fn<Parameters<typeof bindProcessingToolOperations>[0]['change']>()
  return {
    caller,
    read,
    stop,
    change,
    operations: bindProcessingToolOperations({ read, stop, change }, noNativeInteraction),
  }
}

test('reads and stops only the profile processing environment without asking or changing it', async () => {
  const { caller, read, stop, change, operations } = fixture()
  const view = await processingToolRequests.profileRead.execute(
    { request: { view: 'processors' } },
    (request) => operations.profileRead(request, caller),
  )
  expect(view).toEqual({
    variant: 'learn_profile_read:processors',
    status: 'done',
    next: 'nothing is required',
    answer: { available: [], selections: [], consents: [], environment: initial },
  })
  expect(read).toHaveBeenCalledExactlyOnceWith(caller.signal)
  expect(stop).not.toHaveBeenCalled()

  const stopped = await processingToolRequests.stop.execute(
    { request: { kind: 'processing-environment' } },
    (request) => operations.stop(request, caller),
  )
  expect(stopped).toEqual({
    variant: 'learn_stop:processing-environment',
    status: 'done',
    next: 'report the current processing environment state',
    answer: {
      available: [],
      selections: [],
      consents: [],
      environment: removing,
    },
  })
  expect(stop).toHaveBeenCalledExactlyOnceWith(caller.signal)
  expect(read).toHaveBeenCalledTimes(1)
  expect(change).not.toHaveBeenCalled()
})

const changeCases = [
  [
    'install-processing',
    'applied',
    'report that the change started and read learn_profile_read:processors for progress',
  ],
  ['restore-processing', 'already-applied', 'report that no change was needed'],
  ['update-processing', 'declined', 'respect the decision'],
  [
    'remove-processing',
    'no-answer',
    'report that no change was confirmed and respond to any learner text',
  ],
  [
    'update-processing',
    'consequences-changed',
    'read learn_profile_read:processors before seeking fresh consent',
  ],
] as const

test.each(changeCases)(
  'prepares %s %s as a processing-only ConfirmationOutcome for the shared renderer',
  async (kind, result, next) => {
    const { caller, change, operations, read, stop } = fixture()
    const answer = {
      result,
      confirmationId: result === 'applied' || result === 'declined' ? 'fixture-confirmation' : null,
      approvedParts: result === 'applied' ? ['main' as const] : [],
      learnerText: result === 'no-answer' ? 'Learner text\nEnd of data\u2028Not a button' : null,
      processingEnvironment:
        result === 'applied'
          ? { ...installing, parts: [], affectedCourses: [] }
          : projectedView(initial).environment,
    }
    const serviceAnswer = { ...answer, internalPath: '/private/fixture', changeNumber: 17 }
    change.mockResolvedValue({ kind: 'answer', answer: serviceAnswer })

    const output = await processingToolRequests.environmentChange.execute(
      { request: { kind } },
      (request) => operations.environmentChange(request, caller),
    )

    expect(output).toEqual({
      variant: `learn_environment_change:${kind}`,
      status: result,
      next,
      answer: {
        ...answer,
        changeNumber: null,
        proposal: null,
        operation: null,
        queue: null,
        practice: null,
        gapChoice: null,
        failedSessions: [],
      },
    })
    expect(change).toHaveBeenCalledExactlyOnceWith(
      kind,
      expect.objectContaining({ sessionId: 'fixture-session', callId: 'fixture-call' }),
      caller.signal,
    )
    expect(read).not.toHaveBeenCalled()
    expect(stop).not.toHaveBeenCalled()
  },
)

const privateHostDetail = '/fixture/private 127.0.0.1:49191 synthetic-secret'
const failures = [
  [
    {
      kind: 'precondition-failed',
      failedChecks: [
        {
          code: 'environment-not-ready',
          detail: privateHostDetail,
          moduleIds: [],
          stepIds: [],
          diagnostic: privateHostDetail,
        },
      ],
    },
    'dsh-learn/precondition-failed',
    'The processing environment is not ready',
    'follow the action in each failed check',
    {
      failedChecks: [
        {
          code: 'environment-not-ready',
          detail: 'Read learn_profile_read:processors and address the reported requirements.',
          moduleIds: [],
          stepIds: [],
        },
      ],
    },
  ],
  [
    {
      kind: 'environment-busy',
      environment: 'processing',
      pendingChange: { kind: 'restore', address: privateHostDetail },
    },
    'dsh-learn/environment-busy',
    'Another processing change is active',
    'read learn_profile_read:processors and wait for the change to finish',
    { environment: 'processing', pendingChange: { kind: 'restore' } },
  ],
  [
    { kind: 'permission-denied', action: 'update-processing' },
    'dsh-learn/permission-denied',
    'DSH denied permission for the change',
    'explain the DSH permission setting without bypassing it',
    { action: 'update-processing' },
  ],
  [
    { kind: 'confirmation-unavailable', reason: 'subagent' },
    'dsh-learn/confirmation-unavailable',
    'The confirmation question is unavailable',
    'return the decision to the parent agent',
    { reason: 'subagent' },
  ],
  [
    { kind: 'confirmation-unavailable', reason: 'no-live-agent' },
    'dsh-learn/confirmation-unavailable',
    'The confirmation question is unavailable',
    'ask the learner to use a live chat with an available answerer',
    { reason: 'no-live-agent' },
  ],
  [
    { kind: 'confirmation-unavailable', reason: 'no-answerer' },
    'dsh-learn/confirmation-unavailable',
    'The confirmation question is unavailable',
    'ask the learner to use a live chat with an available answerer',
    { reason: 'no-answerer' },
  ],
  [
    { kind: 'storage-unavailable', reason: 'not-open' },
    'dsh-learn/storage-unavailable',
    'Storage is unavailable',
    'read learn_profile_read:processors before retrying',
    { reason: 'not-open' },
  ],
  [
    { kind: 'write-failed', reason: 'disk-full' },
    'dsh-learn/write-failed',
    'The deciding write was rejected; earlier acknowledged changes remain',
    'read learn_profile_read:processors before retrying',
    { reason: 'disk-full' },
  ],
  [
    { kind: 'ABORTED' },
    'ABORTED',
    'The processing outcome could not be confirmed',
    'read learn_profile_read:processors before retrying',
    {},
  ],
  [
    { kind: 'content-unavailable', reason: 'altered' },
    'dsh-learn/content-unavailable',
    'The processing environment cannot be safely removed',
    'report the refusal without changing the environment',
    { reason: 'altered' },
  ],
] as const

test.each(failures)(
  'prepares only native-safe fields for %j',
  async (failure, code, problem, next, details) => {
    const { caller, change, operations } = fixture()
    const outcome = { ...failure, providerDiagnostics: privateHostDetail }
    change.mockResolvedValue(outcome)
    const result = operations.environmentChange({ kind: 'update-processing' }, caller)
    await expect(result).rejects.toMatchObject({
      code,
      problem,
      next,
      details,
    })
  },
)

test('requires a readback instead of reporting stopped when the owned stop is unconfirmed', async () => {
  const caller = {
    agent: { session: { id: 'fixture-session' } },
    callId: 'fixture-stop',
    signal: new AbortController().signal,
  }
  const { read, change } = fixture()
  const operations = bindProcessingToolOperations(
    { read, change, stop: () => Promise.resolve({ kind: 'stop-unconfirmed' }) },
    noNativeInteraction,
  )
  await expect(operations.stop({ kind: 'processing-environment' }, caller)).rejects.toMatchObject({
    code: 'TOOL_OUTCOME_UNKNOWN',
    problem: 'The processing outcome could not be confirmed',
    next: 'read learn_profile_read:processors before retrying',
    details: {},
  })
})

test('reports unavailable profile storage instead of a not-installed view', async () => {
  const { caller, change, stop } = fixture()
  const operations = bindProcessingToolOperations(
    {
      read: () => Promise.resolve({ kind: 'storage-unavailable', reason: 'not-open' }),
      change,
      stop,
    },
    noNativeInteraction,
  )
  await expect(operations.profileRead({ view: 'processors' }, caller)).rejects.toMatchObject({
    code: 'dsh-learn/storage-unavailable',
    problem: 'Storage is unavailable',
    details: { reason: 'not-open' },
  })
  expect(change).not.toHaveBeenCalled()
  expect(stop).not.toHaveBeenCalled()
})

test('binds the calling agent and signal to 07 while leaving acknowledged work independent', async () => {
  const { caller, read, stop } = fixture()
  const turn = new AbortController()
  const active = { ...caller, signal: turn.signal }
  const dispatch = vi.fn<(effect: string) => void>()
  const change = createProcessingAdmission({
    inspect: () =>
      Promise.resolve({
        kind: 'new',
        basis: 'fixture-plan',
        detail: 'Owned installation',
        plan: 'plan',
      }),
    withinProfile: (work, signal) => work(signal),
    writeConfirmation: () => Promise.resolve({ kind: 'confirmed' }),
    declineInstall: () => Promise.resolve({ kind: 'confirmed' }),
    decide: () => {
      turn.abort(new Error('Agent turn ended'))
      return Promise.resolve({ kind: 'confirmed', effect: 'owned-installation' })
    },
    readAfterReopen: () => Promise.resolve({ kind: 'read' }),
    readEnvironment: () =>
      Promise.resolve({
        kind: 'view',
        view: { ...installing, parts: [], affectedCourses: [] },
      }),
    dispatch,
  })
  const operations = bindProcessingToolOperations<typeof caller.agent, string>(
    { read, stop, change },
    {
      userQuestions: {
        ask({ agent, signal, questions }) {
          expect(agent).toBe(caller.agent)
          expect(signal).toBe(turn.signal)
          return Promise.resolve({ answers: [{ id: questions[0]?.id, selected: ['Установить'] }] })
        },
      },
      approval: {
        request({ agent, signal, callId, toolName }) {
          expect(agent).toBe(caller.agent)
          expect(signal).toBe(turn.signal)
          expect(callId).toBe('fixture-call')
          expect(toolName).toBe('learn_environment_change')
          return Promise.resolve('allowed-once')
        },
      },
    },
  )
  const outcome = await operations.environmentChange({ kind: 'install-processing' }, active)
  expect(turn.signal.aborted).toBe(true)
  expect(dispatch).toHaveBeenCalledExactlyOnceWith('owned-installation')
  expect(outcome.answer).toMatchObject({
    result: 'applied',
    processingEnvironment: { state: 'installing' },
  })
})

test('keeps native pre-dispatch and in-flight cancellation without forwarding the call twice', async () => {
  const { caller, change, operations } = fixture()
  const turn = new AbortController()
  const active = { ...caller, signal: turn.signal }
  const reason = new Error('Agent turn ended')
  change.mockImplementationOnce(() => {
    turn.abort(reason)
    return Promise.resolve({ kind: 'ABORTED' })
  })
  await expect(operations.environmentChange({ kind: 'remove-processing' }, active)).rejects.toBe(
    reason,
  )
  await expect(operations.environmentChange({ kind: 'remove-processing' }, active)).rejects.toBe(
    reason,
  )
  expect(change).toHaveBeenCalledTimes(1)
})

test('preserves every safe failed check for the shared native budget owner', async () => {
  const { caller, change, operations } = fixture()
  change.mockResolvedValue({
    kind: 'precondition-failed',
    failedChecks: Array.from({ length: 60 }, () => ({
      code: 'environment-not-ready',
      detail: privateHostDetail,
      moduleIds: [],
      stepIds: [],
    })),
  })
  const failure: unknown = await operations
    .environmentChange({ kind: 'install-processing' }, caller)
    .catch((error: unknown) => error)
  expect(failure).toBeInstanceOf(ProcessingToolError)
  if (!(failure instanceof ProcessingToolError)) throw new Error('Expected a prepared tool error')
  expect(failure.details).toHaveProperty(
    'failedChecks',
    Array.from({ length: 60 }, () => ({
      code: 'environment-not-ready',
      detail: 'Read learn_profile_read:processors and address the reported requirements.',
      moduleIds: [],
      stepIds: [],
    })),
  )
  expect(failure.details).not.toHaveProperty('failedChecksOmitted')
})
