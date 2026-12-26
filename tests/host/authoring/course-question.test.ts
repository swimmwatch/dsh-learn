import { expect, test } from 'vitest'

import { askCourseDeletion } from '../../../packages/learn/src/host/authoring/tools/course-question.ts'

const agent = { session: { id: 'current' } }
const preview = {
  courseId: 'course-a',
  shown: 'Курс «Алгебра». Удалятся уроки. Оригиналы останутся.',
  conversationRemoval: 'unsupported',
  conversations: [],
} as const
type QuestionInput = Parameters<typeof askCourseDeletion>[0]
type Ask = NonNullable<QuestionInput['userQuestions']>['ask']
const sameTitle = { title: 'История (Recommended)', linkedAt: '2026-12-20', otherCourseTitles: [] }
const archivePreview = {
  ...preview,
  conversationRemoval: 'archive',
  conversations: [
    { ...sameTitle, title: 'Текущая', sessionId: 'current' },
    { ...sameTitle, sessionId: 'chat-a' },
    { ...sameTitle, sessionId: 'chat-b', otherCourseTitles: ['Программирование'] },
    { ...sameTitle, title: null, sessionId: 'chat-c' },
  ],
} as const

const substitute = (reply: (...args: Parameters<Ask>) => unknown) => ({
  ask: (...args: Parameters<Ask>) => Promise.resolve(reply(...args)),
})

const askWith = (
  reply: (...args: Parameters<Ask>) => unknown,
  input: QuestionInput['preview'] = preview,
) =>
  askCourseDeletion({
    userQuestions: substitute(reply),
    preview: input,
    agent,
    signal: new AbortController().signal,
  })

test('asks the exact calling agent once and binds its sole consent to the displayed course', async () => {
  const { signal } = new AbortController()
  let asked = 0
  let questionId: string | undefined
  const result = await askCourseDeletion({
    userQuestions: substitute((request) => {
      asked += 1
      expect(Object.keys(request).sort()).toEqual(['agent', 'questions', 'signal'])
      expect(request.agent).toBe(agent)
      expect(request.signal).toBe(signal)
      expect(request.questions).toHaveLength(1)
      const [main] = request.questions
      questionId = main?.id
      expect(main?.options).toEqual([{ label: 'Удалить курс' }, { label: 'Оставить курс' }])
      expect(main?.detail).toContain('Удалятся уроки. Оригиналы останутся.')
      return { answers: [{ id: main?.id, selected: ['Удалить курс'] }] }
    }),
    agent,
    preview,
    signal,
  })
  expect(asked).toBe(1)
  expect(typeof questionId).toBe('string')
  expect(result).toEqual({
    kind: 'approved',
    binding: { courseId: 'course-a', sessionId: 'current', questionId },
    archiveSessionIds: [],
  })
})

test('offers archive separately with unique unselected labels and returns only explicit selections', async () => {
  const result = await askWith(({ questions: [main, archive] }) => {
    expect(archive?.question).toBe('Архивировать беседы')
    expect(archive?.multiSelect).toBe(true)
    expect(archive?.detail).toContain('История переписки сохранится.')
    expect(archive?.options).toEqual([
      { label: '1. «История (Recommended)» — архивировать', description: 'Связана: 2026-12-20' },
      {
        label: '2. «История (Recommended)» — архивировать (общая беседа)',
        description: 'Связана: 2026-12-20',
      },
      { label: '3. «Без названия» — архивировать', description: 'Связана: 2026-12-20' },
    ])
    return {
      answers: [
        { id: archive?.id, selected: ['2. «История (Recommended)» — архивировать (общая беседа)'] },
        { id: main?.id, selected: ['Удалить курс'] },
      ],
    }
  }, archivePreview)
  expect(result).toMatchObject({ kind: 'approved', archiveSessionIds: ['chat-b'] })
})

test('lists conversations without an action when native archive is unsupported', async () => {
  const result = await askWith(
    ({ questions }) => {
      expect(questions).toHaveLength(1)
      expect(questions[0]?.detail).toContain('Беседы останутся без изменений:')
      expect(questions[0]?.detail).toContain('«История (Recommended)» (общая беседа)')
      return { answers: [] }
    },
    { ...archivePreview, conversationRemoval: 'unsupported' },
  )
  expect(result).toEqual({ kind: 'no-answer' })
})

test('omits archive when the current conversation is the only one', async () => {
  const result = await askWith(
    ({ questions: [main, archive] }) => {
      expect(archive).toBeUndefined()
      return { answers: [{ id: main?.id, selected: ['Удалить курс'] }] }
    },
    { ...archivePreview, conversations: [archivePreview.conversations[0]] },
  )
  expect(result).toMatchObject({ kind: 'approved', archiveSessionIds: [] })
})

const approved = ['Удалить курс']
const oneArchive = ['1. «История (Recommended)» — архивировать']

test.each([
  {
    name: 'refusal even with an explicit archive',
    main: ['Оставить курс'],
    archive: oneArchive,
    kind: 'declined',
  },
  {
    name: 'skip without granting the optional action',
    main: [],
    archive: oneArchive,
    kind: 'no-answer',
  },
  { name: 'custom only', main: [], custom: 'оставить копию', kind: 'no-answer' },
  { name: 'consent mixed with text', main: approved, custom: 'оставить копию', kind: 'no-answer' },
  {
    name: 'archive mixed with text',
    main: approved,
    archive: oneArchive,
    archiveCustom: 'только после проверки',
    kind: 'no-answer',
  },
  { name: 'both main choices', main: [...approved, 'Оставить курс'], kind: 'no-answer' },
  {
    name: 'a forged archive choice mixed with a real one',
    main: approved,
    archive: [...oneArchive, 'chat-c'],
    kind: 'no-answer',
  },
  {
    name: 'a duplicate archive choice',
    main: approved,
    archive: [...oneArchive, ...oneArchive],
    kind: 'no-answer',
  },
  { name: 'an explicitly skipped archive', main: approved, archive: [], kind: 'approved' },
  { name: 'an omitted archive', main: approved, kind: 'approved' },
])('interprets $name', async ({ main, custom, archive, archiveCustom, kind }) => {
  const result = await askWith(
    ({ questions: [mainQuestion, archiveQuestion] }) => ({
      answers: [
        { id: mainQuestion?.id, selected: main, custom },
        ...(archive ? [{ id: archiveQuestion?.id, selected: archive, custom: archiveCustom }] : []),
      ],
    }),
    archivePreview,
  )
  expect(result.kind).toBe(kind)
  expect('archiveSessionIds' in result ? result.archiveSessionIds : undefined).toEqual(
    kind === 'approved' ? [] : undefined,
  )
  if (custom || archiveCustom)
    expect(result).toMatchObject({ learnerText: custom ?? archiveCustom })
})

test('rejects stale consent from another invocation in this or another conversation', async () => {
  let stale: unknown
  const first = await askWith(({ questions: [main] }) => {
    stale = { answers: [{ id: main?.id, selected: approved }] }
    return stale
  })
  expect(first.kind).toBe('approved')
  await expect(askWith(() => stale)).resolves.toEqual({ kind: 'no-answer' })
  await expect(
    askCourseDeletion({
      userQuestions: substitute(() => stale),
      agent: { session: { id: 'foreign' } },
      preview,
      signal: new AbortController().signal,
    }),
  ).resolves.toEqual({ kind: 'no-answer' })
})

test('a provider cannot add a recognized answer by mutating the request options', async () => {
  const result = await askWith(({ questions: [main, archive] }) => {
    archive?.options.push({ label: 'Текущая' })
    return {
      answers: [
        { id: main?.id, selected: approved },
        { id: archive?.id, selected: ['Текущая'] },
      ],
    }
  }, archivePreview)
  expect(result).toEqual({ kind: 'no-answer' })
})

test.each([
  ['non-object', () => null],
  ['missing answers', () => ({})],
  ['non-array selection', (id: string) => ({ answers: [{ id, selected: 'Удалить курс' }] })],
  ['wrong question', () => ({ answers: [{ id: 'foreign', selected: approved }] })],
  [
    'extra question',
    (id: string) => ({
      answers: [
        { id, selected: approved },
        { id: 'foreign', selected: [] },
      ],
    }),
  ],
  [
    'duplicate question',
    (id: string) => ({
      answers: [
        { id, selected: approved },
        { id, selected: approved },
      ],
    }),
  ],
  ['non-text custom', (id: string) => ({ answers: [{ id, selected: approved, custom: null }] })],
] as const)('rejects %s without consent', async (_name, answer) => {
  await expect(askWith(({ questions }) => answer(questions[0]?.id ?? ''))).resolves.toEqual({
    kind: 'no-answer',
  })
})

test('fails closed when the provider throws an uncoded error', async () => {
  await expect(
    askWith(() => Promise.reject(new Error('Synthetic provider diagnostic'))),
  ).resolves.toEqual({
    kind: 'confirmation-unavailable',
    reason: 'no-answerer',
  })
})

test.each([
  ['ASK_CANCELLED', { kind: 'no-answer' }],
  ['ASK_ABORTED', { kind: 'aborted' }],
  ['DELEGATED_CALLER', { kind: 'confirmation-unavailable', reason: 'subagent' }],
  ['CALLER_NOT_LIVE', { kind: 'confirmation-unavailable', reason: 'no-live-agent' }],
  ['NO_PROVIDER', { kind: 'confirmation-unavailable', reason: 'no-answerer' }],
  ['PROVIDER_ERROR', { kind: 'confirmation-unavailable', reason: 'no-answerer' }],
  ['FOREIGN_PROVIDER_ERROR', { kind: 'confirmation-unavailable', reason: 'no-answerer' }],
] as const)('maps native %s without exposing its diagnostic', async (code, outcome) => {
  await expect(
    askWith(() => {
      throw Object.assign(new Error('Synthetic native diagnostic'), { code })
    }),
  ).resolves.toEqual(outcome)
})

test('fails closed without a caller or question service', async () => {
  const input = { preview, signal: new AbortController().signal }
  await expect(
    askCourseDeletion({
      ...input,
      agent: undefined,
      userQuestions: substitute(() => {
        throw new Error('Must not ask without caller')
      }),
    }),
  ).resolves.toEqual({ kind: 'confirmation-unavailable', reason: 'no-live-agent' })
  await expect(askCourseDeletion({ ...input, agent, userQuestions: undefined })).resolves.toEqual({
    kind: 'confirmation-unavailable',
    reason: 'no-answerer',
  })
})

test('gives abort priority over late consent or failure', async () => {
  for (const shouldThrow of [false, true]) {
    const turn = new AbortController()
    const result = await askCourseDeletion({
      agent,
      preview,
      signal: turn.signal,
      userQuestions: substitute(({ questions: [main] }) => {
        turn.abort()
        if (shouldThrow) throw new Error('Synthetic provider diagnostic')
        return { answers: [{ id: main?.id, selected: approved }] }
      }),
    })
    expect(result).toEqual({ kind: 'aborted' })
  }
})

test('does not open a question for an already aborted invocation', async () => {
  let asked = false
  await expect(
    askCourseDeletion({
      agent,
      preview,
      signal: AbortSignal.abort(),
      userQuestions: substitute(() => {
        asked = true
        return { answers: [] }
      }),
    }),
  ).resolves.toEqual({ kind: 'aborted' })
  expect(asked).toBe(false)
})
