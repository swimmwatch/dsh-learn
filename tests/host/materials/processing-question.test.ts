import { expect, it, vi } from 'vitest'

import { bindProcessingInteraction } from '../../../packages/learn/src/host/materials/tools/processing-question.ts'

it('asks the live caller one native question about the server preview then requests separate permission', async () => {
  const agent = { session: { id: 'chat-one' } }
  const signal = new AbortController().signal
  const ask = vi.fn(({ questions }: { questions: { id: string }[] }) =>
    Promise.resolve({
      answers: [{ id: questions[0]?.id, selected: ['Установить'] }],
    }),
  )
  const request = vi.fn(() => Promise.resolve('allowed-once'))
  const interaction = bindProcessingInteraction({
    agent,
    callId: 'call-one',
    userQuestions: { ask },
    approval: { request },
  })

  const detail =
    'Qdrant и Qwen: нативная установка, объём загрузки неизвестен. Без установки остаётся поиск по словам.'
  await expect(interaction.ask('install-processing', detail, signal)).resolves.toEqual({
    kind: 'approved',
    shown: `Установить среду обработки материалов?\n${detail}\nУстановить\nНе устанавливать`,
  })
  const id = ask.mock.calls[0]?.[0].questions[0]?.id
  expect(id).toMatch(/^processing-environment-change:[\da-f-]{36}$/u)
  expect(ask).toHaveBeenCalledExactlyOnceWith({
    agent,
    signal,
    questions: [
      {
        id,
        question: 'Установить среду обработки материалов?',
        detail,
        options: [{ label: 'Установить' }, { label: 'Не устанавливать' }],
      },
    ],
  })
  expect(request).not.toHaveBeenCalled()
  await expect(interaction.approve('install-processing', signal)).resolves.toBe(true)
  expect(request).toHaveBeenCalledExactlyOnceWith({
    agent,
    callId: 'call-one',
    signal,
    toolName: 'learn_environment_change',
    reason: 'Разрешить установку среды обработки материалов',
  })
})

const agent = { session: { id: 'chat-one' } }
const signal = new AbortController().signal

function fromNative(reply: (id: string) => unknown) {
  return bindProcessingInteraction({
    agent,
    callId: 'call-one',
    approval: undefined,
    userQuestions: {
      ask({ questions }) {
        return Promise.resolve(reply(questions[0]?.id ?? ''))
      },
    },
  })
}

it.each([
  ['restore-processing', 'Не восстанавливать'],
  ['update-processing', 'Оставить прежнюю среду'],
  ['remove-processing', 'Оставить среду'],
  ['install-processing', 'Не устанавливать'],
] as const)('recognizes the exact refusal option for %s', async (change, label) => {
  const native = fromNative((id) => ({ answers: [{ id, selected: [label] }] }))
  await expect(native.ask(change, 'Показ сервера', signal)).resolves.toMatchObject({
    kind: 'declined',
  })
})

it.each([
  { selected: [] },
  { selected: ['Установить', 'Установить'] },
  { selected: ['Установить', 'Не устанавливать'] },
  { selected: ['да'] },
  { selected: ['Установить '] },
  { id: 'foreign-question', selected: ['Установить'] },
  { selected: 'Установить' },
])(
  'does not authorize a skipped, foreign, ambiguous or malformed native reply: %j',
  async (item) => {
    const native = fromNative((id) => ({ answers: [{ id, ...item }] }))
    await expect(native.ask('install-processing', 'Показ сервера', signal)).resolves.toEqual({
      kind: 'no-answer',
    })
  },
)

it.each([{ selected: [] }, { selected: ['Установить'] }, { selected: ['Не устанавливать'] }])(
  'reports learner text as data instead of treating $selected as a decision',
  async ({ selected }) => {
    const native = fromNative((id) => ({
      answers: [{ id, selected, custom: 'Только без удаления' }],
    }))
    await expect(native.ask('install-processing', 'Показ сервера', signal)).resolves.toEqual({
      kind: 'no-answer',
      learnerText: 'Только без удаления',
    })
  },
)

it('does not accept an affirmative item in an unexpected batch', async () => {
  const native = fromNative((id) => ({
    answers: [
      { id, selected: ['Установить'] },
      { id, selected: [] },
    ],
  }))
  await expect(native.ask('install-processing', 'Показ сервера', signal)).resolves.toEqual({
    kind: 'no-answer',
  })
})

it.each([
  ['ASK_CANCELLED', { kind: 'no-answer' }],
  ['ASK_ABORTED', { kind: 'ABORTED' }],
  ['DELEGATED_CALLER', { kind: 'confirmation-unavailable', reason: 'subagent' }],
  ['CALLER_NOT_LIVE', { kind: 'confirmation-unavailable', reason: 'no-live-agent' }],
  ['NO_PROVIDER', { kind: 'confirmation-unavailable', reason: 'no-answerer' }],
  ['PROVIDER_ERROR', { kind: 'confirmation-unavailable', reason: 'no-answerer' }],
] as const)('maps %s without provider diagnostics', async (code, expected) => {
  const native = fromNative(() => {
    throw Object.assign(new Error('private provider context'), { code })
  })
  await expect(native.ask('install-processing', 'Показ сервера', signal)).resolves.toEqual(expected)
})

it('does not prompt without an injected question service or caller', async () => {
  const ask = vi.fn()
  const absentAgent = bindProcessingInteraction({
    agent: undefined,
    callId: 'call-one',
    userQuestions: { ask },
    approval: undefined,
  })
  const absentService = bindProcessingInteraction({
    agent,
    callId: 'call-two',
    userQuestions: undefined,
    approval: undefined,
  })
  await expect(absentAgent.ask('remove-processing', 'Показ сервера', signal)).resolves.toEqual({
    kind: 'confirmation-unavailable',
    reason: 'no-live-agent',
  })
  await expect(absentService.ask('remove-processing', 'Показ сервера', signal)).resolves.toEqual({
    kind: 'confirmation-unavailable',
    reason: 'no-answerer',
  })
  expect(ask).not.toHaveBeenCalled()
  await expect(absentService.approve('remove-processing', signal)).resolves.toBe(false)
})

it('ignores a button reply arriving after turn cancellation', async () => {
  const caller = new AbortController()
  const native = fromNative((id) => {
    caller.abort()
    return { answers: [{ id, selected: ['Установить'] }] }
  })
  await expect(native.ask('install-processing', 'Показ сервера', caller.signal)).resolves.toEqual({
    kind: 'ABORTED',
  })
})

it('does not reach the native question provider for a cancelled turn', async () => {
  const reply = vi.fn()
  const native = fromNative(reply)
  await expect(
    native.ask('install-processing', 'Показ сервера', AbortSignal.abort()),
  ).resolves.toEqual({ kind: 'ABORTED' })
  expect(reply).not.toHaveBeenCalled()
})

it.each(['rejected', 'cancelled', 'unavailable', 'allowed'])(
  'fails closed on approval outcome %s',
  async (outcome) => {
    const native = bindProcessingInteraction({
      agent,
      callId: 'call-one',
      userQuestions: undefined,
      approval: {
        request() {
          return Promise.resolve(outcome)
        },
      },
    })
    await expect(native.approve('update-processing', signal)).resolves.toBe(false)
  },
)

it('fails closed if the approval audit rejects', async () => {
  const native = bindProcessingInteraction({
    agent,
    callId: 'call-one',
    userQuestions: undefined,
    approval: {
      request() {
        return Promise.reject(new Error('private audit failure'))
      },
    },
  })
  await expect(native.approve('restore-processing', signal)).resolves.toBe(false)
})
