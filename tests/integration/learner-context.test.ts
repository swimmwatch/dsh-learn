import { expect, test, vi } from 'vitest'

import { createLearnerContext } from '../../packages/learn/src/host/authoring/service/learner-context.ts'
import { courseRequests } from '../../packages/learn/src/host/library/tools/course-requests.ts'
import { CourseToolAnswers } from '../../packages/learn/src/host/library/tools/course-tool-answer.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'

const at = '2026-12-27T09:00:00.000Z'
const later = '2026-12-28T09:00:00.000Z'
const signal = new AbortController().signal
const empty = {
  context: [],
  profile: null,
  preferences: null,
  ownPreferences: null,
  erasedStillUsedIn: [],
}
type Repository = Parameters<typeof createLearnerContext>[0]

function substitute(initial: ReturnType<Repository['read']> = { kind: 'missing' }) {
  let value = initial
  const queue = new CourseWriteQueue()
  const read = vi.fn<Repository['read']>(() => value)
  const write = vi.fn<Repository['write']>((data) => {
    value = { kind: 'readable', data }
    return Promise.resolve({ kind: 'confirmed' })
  })
  const courses = vi.fn<Parameters<typeof createLearnerContext>[2]>(() => [])
  const now = vi.fn(() => at)
  const context = createLearnerContext({ read, write }, queue.withinProfile, courses, now)
  const run = (facts: unknown, active = signal, baseline?: unknown) =>
    courseRequests.learnerWrite.execute(
      { request: { kind: 'facts', facts, ...(baseline === undefined ? {} : { baseline }) } },
      (request) => {
        if (request.kind !== 'facts') throw new Error('Expected shared facts')
        return context.write(request.actions, active, undefined, undefined, request.baseline)
      },
    )
  return { context, run, read, write, courses, now }
}

const set = (key: string, ...values: string[]) => ({ key, action: 'set', values })
const erase = (key: string) => ({ key, action: 'erase' })
const formats = (impossible: string[], inconvenient: string[]) => ({
  key: 'format-limits',
  action: 'set',
  impossible,
  inconvenient,
})

// A failure belongs to learner-context.ts: admitted patches retain omitted facts and no-op dates.
test('shares dated corrections, preserves equal values, and does not create an empty record on erase', async () => {
  const { context, run, write, now, courses } = substitute()
  const absent = { kind: 'view', view: empty }
  expect(context.read()).toEqual(absent)
  await expect(run([erase('education')])).resolves.toEqual(absent)
  expect(write).not.toHaveBeenCalled()
  const first = [
    set('age', '24–30'),
    set('explanation-language', 'zh-Hant'),
    set('reading-languages', 'en', 'pt-BR'),
    formats(['video'], []),
  ]
  const original = [
    { key: 'age', text: '24–30', updatedAt: at },
    { key: 'explanation-language', language: 'zh-Hant', updatedAt: at },
    { key: 'reading-languages', languages: ['en', 'pt-BR'], updatedAt: at },
    { key: 'format-limits', limits: { impossible: ['video'], inconvenient: [] }, updatedAt: at },
  ]
  await expect(run(first)).resolves.toEqual({ kind: 'view', view: { ...empty, context: original } })
  now.mockReturnValue(later)
  await expect(
    run([
      set('age', '24–30'),
      set('reading-languages', 'EN', 'pt-br'),
      set('explanation-language', 'zh-hant'),
      formats(['video'], []),
      erase('education'),
    ]),
  ).resolves.toEqual({ kind: 'view', view: { ...empty, context: original } })
  expect(now).toHaveBeenCalledTimes(1)
  expect(write).toHaveBeenCalledTimes(1)
  await expect(run([erase('age'), set('occupation', '  Structural engineer  ')])).resolves.toEqual({
    kind: 'view',
    view: {
      ...empty,
      context: [
        ...original.slice(1),
        { key: 'occupation', text: '  Structural engineer  ', updatedAt: later },
      ],
    },
  })
  expect(courses).not.toHaveBeenCalled()
  expect(context.read()).toEqual({
    kind: 'view',
    view: {
      ...empty,
      context: [
        ...original.slice(1),
        { key: 'occupation', text: '  Structural engineer  ', updatedAt: later },
      ],
    },
  })
  expect(substitute().context.read()).toEqual(absent)
})

// Failure changes learner-context.ts: the patch's base must be read inside profile ordering.
test('applies queued answers to the latest shared context instead of replacing another answer', async () => {
  const { run, read, write, now } = substitute()
  const started = Promise.withResolvers<undefined>()
  const ready = Promise.withResolvers<undefined>()
  const persist = write.getMockImplementation()
  if (!persist) throw new Error('Missing fixture writer')
  write.mockImplementationOnce(async (record, options) => {
    started.resolve(undefined)
    await ready.promise
    return persist(record, options)
  })
  const first = run([set('age', '24–30'), set('education', 'Geometry')])
  await started.promise
  now.mockReturnValue(later)
  const second = run([set('age', '30–35'), set('occupation', 'Engineer')])
  await Promise.resolve()
  expect(read).toHaveBeenCalledOnce()
  ready.resolve(undefined)
  await first
  await expect(second).resolves.toEqual({
    kind: 'view',
    view: {
      ...empty,
      context: [
        { key: 'age', text: '30–35', updatedAt: later },
        { key: 'education', text: 'Geometry', updatedAt: at },
        { key: 'occupation', text: 'Engineer', updatedAt: later },
      ],
    },
  })
})

// A failure belongs to profile-tool-requests.ts or the closed course request paths, not the queue.
const semanticIssues = [
  { path: 'request.facts.1.key', reason: 'duplicate', limit: null },
  { path: 'request.facts.1.values', reason: 'not-allowed-together', limit: null },
  { path: 'request.facts.2.values.0', reason: 'format', limit: null },
  { path: 'request.facts.3.values.0', reason: 'format', limit: null },
  { path: 'request.facts.4.values.1', reason: 'duplicate', limit: null },
  { path: 'request.facts.4.values.2', reason: 'format', limit: null },
  { path: 'request.facts.5.values', reason: 'required', limit: null },
  { path: 'request.facts.6.values', reason: 'empty', limit: null },
  { path: 'request.facts.7.values', reason: 'too-large', limit: 1 },
  { path: 'request.facts.8.inconvenient.0', reason: 'not-allowed-together', limit: null },
]
test('rejects every invalid action before dispatching even the valid prefix', () => {
  const { run, read, write } = substitute()
  expect(() =>
    run([
      set('education', 'Engineering'),
      { ...erase('education'), values: ['No'] },
      set('age', '12 мая 2001'),
      set('explanation-language', 'not_a_tag'),
      set('reading-languages', 'en', 'EN', 'not_a_tag'),
      { key: 'occupation', action: 'set' },
      set('interests'),
      set('example-context', 'one', 'two'),
      formats(['audio'], ['audio']),
    ]),
  ).toThrow(
    expect.objectContaining({
      code: 'dsh-learn/invalid-input',
      details: { issues: semanticIssues },
    }),
  )
  expect(read).not.toHaveBeenCalled()
  expect(write).not.toHaveBeenCalled()
})

// The wire decoder must reject dates before dispatching even the valid prefix.
test.each(['1st January 2000', 'May 12th, 2001', '2000-01-01T00:00:00Z'])(
  'refuses a birth date in age before reading or writing: %s',
  (date) => {
    const { run, read, write } = substitute()
    expect(() => run([set('education', 'Geometry'), set('age', date)])).toThrow(
      expect.objectContaining({
        code: 'dsh-learn/invalid-input',
        details: { issues: [{ path: 'request.facts.1.values.0', reason: 'format', limit: null }] },
      }),
    )
    expect(read).not.toHaveBeenCalled()
    expect(write).not.toHaveBeenCalled()
  },
)

test.each(['23', '24–30', 'about 30 years old', 'от 25 до 30 лет', '30+'])(
  'saves the learner-provided age format unchanged: %s',
  async (age) => {
    const { run } = substitute()
    await expect(run([set('age', age)])).resolves.toMatchObject({
      view: { context: [{ key: 'age', text: age, updatedAt: at }] },
    })
  },
)

const structuralCases = [
  [undefined, 'request', 'required', null],
  [[], 'request.facts', 'empty', null],
  [Array.from({ length: 12 }, () => erase('education')), 'request.facts', 'too-large', 11],
  [[set('employer', 'Untrusted employer value')], 'request.facts.0.key', 'unknown-value', null],
  [[{ ...erase('age'), action: 'exclude' }], 'request.courseId', 'required', null],
  [
    [{ ...set('age', '23'), syntheticPrivateField: 'Untrusted private value' }],
    'request.facts.0.*',
    'unknown-value',
    null,
  ],
  [[set('education', ' '.repeat(2))], 'request.facts.0.values.0', 'empty', null],
  [[set('interests', 'a'.repeat(501))], 'request.facts.0.values.0', 'too-long', 500],
  [
    [set('occupation', ...Array.from({ length: 21 }, () => 'Engineer'))],
    'request.facts.0.values',
    'too-large',
    1,
  ],
  [
    [set('reading-languages', ...Array.from({ length: 21 }, () => 'en'))],
    'request.facts.0.values',
    'too-large',
    20,
  ],
  [[formats([], [])], 'request.facts.0', 'required', null],
  [
    [{ ...formats(['audio'], []), values: ['disallowed'] }],
    'request.facts.0.values',
    'not-allowed-together',
    null,
  ],
  [
    [
      formats(
        [],
        Array.from({ length: 21 }, () => 'audio'),
      ),
    ],
    'request.facts.0.inconvenient',
    'too-large',
    20,
  ],
] as const

test.each(structuralCases)(
  'refuses %j with a bounded issue at %s',
  (facts, path, reason, limit) => {
    const { run, read } = substitute()
    expect(() => run(facts)).toThrow(
      expect.objectContaining({
        code: 'dsh-learn/invalid-input',
        details: { issues: [{ path, reason, limit }] },
      }),
    )
    expect(read).not.toHaveBeenCalled()
  },
)

// A failure belongs to learner-context.ts: report actual saved matches only, never course edits.
test('reports only what was erased and is still used by a readable saved preference', async () => {
  const { run, courses, context } = substitute()
  await run([
    set('reading-languages', 'pt-BR', 'de'),
    set('explanation-language', 'ja'),
    set('explanation-detail', 'Brief'),
    set('example-context', 'Crystals'),
    formats(['audio'], ['printed worksheets']),
    set('interests', 'Other interest'),
  ])
  const baseline = {
    language: 'en',
    detail: null,
    exampleContext: null,
    readingLanguages: [],
    formatLimits: null,
  }
  const saved = [
    { title: 'No limits or matches', preferences: baseline },
    { title: 'Reading', preferences: { ...baseline, readingLanguages: ['pt-br', 'ru'] } },
    { title: 'Primary', preferences: { ...baseline, language: 'JA' } },
    { title: 'Style', preferences: { ...baseline, detail: 'Brief' } },
    { title: 'Worked examples', preferences: { ...baseline, exampleContext: 'Crystals' } },
    {
      title: 'Restricted',
      preferences: { ...baseline, formatLimits: { impossible: ['audio'], inconvenient: [] } },
    },
    {
      title: 'Accepted reluctantly',
      preferences: {
        ...baseline,
        formatLimits: { impossible: [], inconvenient: ['printed worksheets'] },
      },
    },
    {
      title: 'Different',
      preferences: {
        ...baseline,
        detail: 'Other interest',
        formatLimits: { impossible: ['video'], inconvenient: [] },
      },
    },
  ]
  courses.mockReturnValue(saved)
  await expect(
    run([
      erase('reading-languages'),
      erase('explanation-language'),
      erase('explanation-detail'),
      erase('example-context'),
      erase('format-limits'),
      erase('interests'),
    ]),
  ).resolves.toEqual({
    kind: 'view',
    view: {
      ...empty,
      erasedStillUsedIn: [
        'Reading',
        'Primary',
        'Style',
        'Worked examples',
        'Restricted',
        'Accepted reluctantly',
      ],
    },
  })
  expect(courses).toHaveBeenCalledOnce()
  expect(context.read()).toEqual({ kind: 'view', view: empty })
})

const complete = [
  set('age', '24–30'),
  erase('education'),
  erase('occupation'),
  erase('interests'),
  erase('familiar-areas'),
  erase('learning-experience'),
  erase('explanation-detail'),
  erase('example-context'),
  erase('explanation-language'),
  erase('reading-languages'),
  erase('format-limits'),
]

// A failure belongs to learner-context.ts: 05 alone owns raw preservation and acknowledgement.
test.each(['record-damaged', 'record-newer'] as const)(
  'does not use %s as absence or accept a partial replacement',
  async (reason) => {
    const unreadable = { kind: 'unreadable', reason } as const
    const { context, run, write, courses } = substitute(unreadable)
    expect(context.read()).toEqual(unreadable)
    await expect(run([set('age', '24–30')])).resolves.toEqual(unreadable)
    await expect(run([erase('age')])).resolves.toEqual(unreadable)
    const observed = complete.map((action) => ({
      scope: 'shared' as const,
      field: action.key,
      value: null,
    }))
    await expect(run(complete, signal, observed)).resolves.toEqual(unreadable)
    expect(write).not.toHaveBeenCalled()
    if (reason === 'record-newer') {
      await expect(run(complete)).resolves.toEqual(unreadable)
      expect(write).not.toHaveBeenCalled()
      return
    }
    const facts = [{ key: 'age', text: '24–30', updatedAt: at }]
    await expect(run(complete)).resolves.toEqual({
      kind: 'view',
      view: { ...empty, context: facts },
    })
    expect(write).toHaveBeenCalledOnce()
    const [record, options] = write.mock.calls[0] ?? []
    expect(record).toEqual({ facts, updatedAt: at })
    expect(options?.replaceDamagedAt).toBe(at)
    expect(options?.signal).toBeInstanceOf(AbortSignal)
    expect(courses).not.toHaveBeenCalled()
  },
)

// The workflow cannot acknowledge a refused, cancelled or uncertain adapter effect.
test('continues to refuse a complete replacement if the store cannot prove ownership', async () => {
  const unreadable = { kind: 'unreadable', reason: 'record-damaged' } as const
  const { run, write, read, context } = substitute(unreadable)
  await expect(run(complete, AbortSignal.abort())).resolves.toEqual({ kind: 'ABORTED' })
  expect(read).not.toHaveBeenCalled()
  write.mockResolvedValueOnce({ kind: 'refused', reason: 'record-damaged' })
  await expect(run(complete)).resolves.toEqual(unreadable)
  write.mockResolvedValueOnce({ kind: 'cancelled' })
  await expect(run(complete)).resolves.toEqual({ kind: 'ABORTED' })
  expect(context.read()).toEqual(unreadable)
})

// A failure belongs to the existing answer framing, not the cursor substrate.
test('bounds a long erase report and only continues it in the requesting chat', () => {
  const answers = new CourseToolAnswers()
  const titles = Array.from(
    { length: 300 },
    (_, i) => `${i.toString()}: ${'Geometry and optics '.repeat(10)}`,
  )
  try {
    const first = answers.profile('learner-a', 'learn_learner_write:facts', {
      ...empty,
      erasedStillUsedIn: titles,
    })
    expect(first.text.length).toBeLessThanOrEqual(40_000)
    expect(first.text).toMatch(/^learn_learner_write:facts done\./u)
    expect(first.nextCursor).toEqual(expect.any(String))
    if (!first.nextCursor) throw new Error('Missing continuation for the erase report')
    expect(() => answers.more('learner-b', first.nextCursor ?? '')).toThrow(/entity-not-found/u)
    expect(answers.more('learner-a', first.nextCursor).text).toContain('Geometry and optics')
  } finally {
    answers.dispose()
  }
})
