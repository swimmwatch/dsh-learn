import { expect, test } from 'vitest'

import {
  applicableGapChoice,
  clearsGapGate,
} from '../../../packages/learn/src/host/materials/model/material-gap-decisions.ts'
import {
  decideMaterialGaps,
  type GapDecisionPorts,
} from '../../../packages/learn/src/host/materials/service/decide-material-gaps.ts'
import { prepareMaterialGapQuestion } from '../../../packages/learn/src/host/materials/tools/material-gap-question.ts'
import type {
  LearnMaterialDecideGapsRequest,
  MaterialGapView,
  MaterialView,
} from '../../../packages/learn/src/host/types.ts'

const gap: MaterialGapView = {
  ref: { materialId: 'book', materialVersion: 1, resultNumber: 1, gapId: 'p3' },
  locator: { kind: 'page', start: 3, end: 3, label: 'Страница 3' },
  reason: 'image-not-analysed',
  remedy: 'Передать описание схемы',
  decision: null,
}
const book: MaterialView = {
  materialId: 'book',
  title: 'Учебник',
  kind: 'file',
  addedBy: 'learner',
  purpose: 'basis',
  state: 'candidate',
  completeness: 'partial',
  gaps: [gap],
  checkOriginalPlaces: [],
  gapsDecided: false,
  currentVersion: 1,
  versions: [],
  packageTransfer: 'undecided',
  packagedState: null,
  transcriptOf: null,
  addedAt: '2026-01-01T00:00:00.000Z',
}

test('asks in the actual chat before entering the course scope and returns only the acknowledged choice', async () => {
  const f = fixture({ ...readable([gap]), affectedTopics: ['Схемы соединений'] })
  const outcome = await f.call('chat-a', {
    ask({ agent, questions: [question] }) {
      expect(agent.session.id).toBe('chat-a')
      expect(f.reads).toEqual(['first'])
      expect(question.detail).toContain('Учебник')
      expect(question.detail).toContain('Не разобраны изображения, 1: Страница 3')
      expect(question.detail).toContain('Передать описание схемы')
      expect(question.detail).toContain('Схемы соединений')
      expect(question.options.map(({ label }) => label)).toEqual([
        'Продолжить с прочитанным',
        'Заменить материал',
        'Отложить',
      ])
      return Promise.resolve({ answers: [{ id: question.id, selected: ['Заменить материал'] }] })
    },
  })
  expect(f.reads).toEqual(['first', 'scope'])
  expect(f.writes).toMatchObject([
    { sessionId: 'chat-a', choice: 'replace', shown: { gaps: [gap] } },
  ])
  expect(outcome).toEqual({ kind: 'applied', confirmationId: 'receipt', gapChoice: 'replace' })
})

test('only the latest applicable answer covers the same place or its fully contained remainder', () => {
  const shown: MaterialGapView = {
    ...gap,
    locator: { kind: 'page', label: 'Страницы 3–8', start: 3, end: 8 },
  }
  const later = { ...shown, ref: { ...shown.ref, resultNumber: 2 } }
  const remainder: MaterialGapView = {
    ...later,
    ref: { ...later.ref, gapId: 'p5' },
    locator: { kind: 'page', label: 'Страница 5', start: 5, end: 5 },
  }
  const affected = [
    { choice: 'continue' as const, gaps: [shown] },
    { choice: 'postpone' as const, gaps: [later] },
    { choice: 'replace' as const, gaps: [{ ...shown, ref: { ...shown.ref, materialVersion: 2 } }] },
  ]
  expect(applicableGapChoice(later, affected)).toBe('postpone')
  expect(applicableGapChoice(remainder, affected)).toBe('continue')
  const newPlace: MaterialGapView = {
    ...later,
    ref: { ...later.ref, gapId: 'p8-9' },
    locator: { kind: 'page', label: 'Страницы 8–9', start: 8, end: 9 },
  }
  expect(applicableGapChoice(newPlace, affected)).toBeNull()
  expect(clearsGapGate([])).toBe(true)
  expect(clearsGapGate([{ decision: 'continue' }])).toBe(true)
  for (const decision of ['replace', 'postpone', null] as const) {
    expect(clearsGapGate([{ decision }])).toBe(false)
  }
})

test('a choice for a Word image does not cover a distinct formula in the same section and result', () => {
  const section = { kind: 'section', start: 2, end: 2, label: 'Optics' } as const
  const image = { locator: section, ref: { ...gap.ref, resultNumber: 2, gapId: 'image' } }
  const formula = { locator: section, ref: { ...image.ref, gapId: 'formula' } }
  const answers = [{ choice: 'continue' as const, gaps: [image] }]
  expect(applicableGapChoice(image, answers)).toBe('continue')
  expect(applicableGapChoice(formula, answers)).toBeNull()
  expect(
    applicableGapChoice({ ...image, ref: { ...image.ref, resultNumber: 1 } }, answers),
  ).toBeNull()
})

const request = { kind: 'gaps', courseId: 'course-a' } as const
const direct = { ...request, gaps: [gap.ref] }
const batch = { ...request, materialIds: ['book'] }

type Snapshot = Awaited<ReturnType<GapDecisionPorts['read']>>

function readable(
  gaps: MaterialGapView[],
  options?: { none?: boolean; otherLearner?: boolean; inForce?: boolean },
): Extract<Snapshot, { kind: 'readable' }> {
  const completeness = options?.none ? 'none' : 'partial'
  const items: MaterialView[] = [{ ...book, completeness, gaps }]
  if (options?.otherLearner) items.push({ ...book, materialId: 'another-book', gaps: [] })
  return {
    kind: 'readable',
    items,
    affectedTopics: [],
    versions: [
      {
        materialId: 'book',
        materialVersion: 1,
        completeness,
        inForce: options?.inForce ?? false,
        gaps,
      },
    ],
  }
}

/**
 * Exercise only the native reply and the owned snapshot/write boundary; a scoped read can observe a different chat's choice.
 * @param snapshot The metadata available to the first read.
 * @returns A shared course and separately bound chat invocations.
 */
function fixture(snapshot: Snapshot = readable([gap])) {
  let current = snapshot
  let onScopedRead = () => {}
  const writes: unknown[] = []
  const reads: string[] = []
  const ports: GapDecisionPorts = {
    read: () => {
      reads.push('first')
      return Promise.resolve(current)
    },
    withWrite: async (_course, _signal, run) =>
      run({
        read: () => {
          reads.push('scope')
          onScopedRead()
          return Promise.resolve(current)
        },
        publish: (decision) => {
          writes.push(decision)
          return Promise.resolve({ kind: 'acknowledged', value: { confirmationId: 'receipt' } })
        },
      }),
  }
  return {
    ports,
    writes,
    reads,
    setSnapshot(next: Snapshot) {
      current = next
    },
    onScopedRead(callback: () => void) {
      onScopedRead = callback
    },
    call(
      sessionId: string,
      ask?: Parameters<typeof prepareMaterialGapQuestion>[0]['userQuestions'],
      input: LearnMaterialDecideGapsRequest = direct,
      isCurrent = () => true,
    ) {
      const agent = { session: { id: sessionId } }
      const signal = new AbortController().signal
      return decideMaterialGaps(ports, input, {
        sessionId,
        isCurrent,
        signal,
        prepareQuestion: (preview) =>
          prepareMaterialGapQuestion({ preview, agent, signal, userQuestions: ask }),
      })
    },
  }
}

test('validates selector exclusivity, size and uniqueness before reading', async () => {
  const f = fixture()
  const cases: [LearnMaterialDecideGapsRequest, string, string, number | null][] = [
    [request, 'request.gaps', 'required', null],
    [{ ...direct, ...batch }, 'request.materialIds', 'not-allowed-together', null],
    [{ ...direct, gaps: [] }, 'request.gaps', 'too-small', 1],
    [{ ...batch, materialIds: [] }, 'request.materialIds', 'too-small', 1],
    [
      { ...direct, gaps: Array.from({ length: 201 }, () => gap.ref) },
      'request.gaps',
      'too-large',
      200,
    ],
    [
      { ...batch, materialIds: Array.from({ length: 101 }, () => 'book') },
      'request.materialIds',
      'too-large',
      100,
    ],
    [{ ...direct, gaps: [gap.ref, { ...gap.ref }] }, 'request.gaps.1', 'duplicate', null],
    [{ ...batch, materialIds: ['book', 'book'] }, 'request.materialIds.1', 'duplicate', null],
  ]
  for (const [input, path, reason, limit] of cases) {
    expect(await f.call('chat-a', undefined, input)).toEqual({
      kind: 'invalid-input',
      issues: [{ path, reason, limit }],
    })
  }
  expect(f.reads).toEqual([])
})

test('expands every undecided default-version place without using the explicit reference cap', async () => {
  const gaps: MaterialGapView[] = Array.from({ length: 216 }, (_, index) => {
    const page = index + 1
    return {
      ...gap,
      ref: { ...gap.ref, gapId: `g${String(page)}` },
      locator: { kind: 'page', label: `Страница ${String(page)}`, start: page, end: page },
      decision: page === 216 ? 'continue' : null,
    }
  })
  const f = fixture(readable(gaps))
  const outcome = await f.call(
    'chat-a',
    {
      ask({ questions: [question] }) {
        expect(question.detail).toContain('Не разобраны изображения, 215:')
        expect(question.detail).toContain('Страница 215 — Передать описание схемы')
        expect(question.detail).not.toContain('Страница 216')
        return Promise.resolve({ answers: [{ id: question.id, selected: ['Отложить'] }] })
      },
    },
    batch,
  )
  expect(outcome).toEqual({ kind: 'applied', confirmationId: 'receipt', gapChoice: 'postpone' })
  expect(f.writes).toMatchObject([{ shown: { gaps: gaps.slice(0, 215) } }])
})

test.each([false, true])(
  'uses the wholly unread label only when continuation is permitted (another material: %s)',
  async (otherLearner) => {
    const f = fixture(readable([gap], { none: true, otherLearner }))
    const outcome = await f.call('chat-a', {
      ask({ questions: [question] }) {
        const labels = question.options.map(({ label }) => label)
        if (otherLearner)
          expect(labels).toEqual(['Продолжить без него', 'Заменить материал', 'Отложить'])
        else {
          expect(labels).toEqual(['Заменить материал', 'Отложить'])
          expect(question.detail).toContain(
            'Продолжить без единственного материала ученика нельзя.',
          )
        }
        return Promise.resolve({
          answers: [{ id: question.id, selected: ['Продолжить без него'] }],
        })
      },
    })
    if (otherLearner) expect(outcome).toMatchObject({ kind: 'applied', gapChoice: 'continue' })
    else {
      expect(outcome).toEqual({ kind: 'no-answer' })
      expect(f.writes).toEqual([])
    }
  },
)

test.each(['learner', 'agent'] as const)(
  'explains mixed continuation without bypassing the sole learner guard (%s source)',
  async (addedBy) => {
    const snapshot = readable([gap], { none: true })
    const partialGap = { ...gap, ref: { ...gap.ref, materialId: 'notes' } }
    const f = fixture({
      ...snapshot,
      items: [...snapshot.items, { ...book, materialId: 'notes', title: 'Конспект', addedBy }],
      versions: [
        ...snapshot.versions,
        {
          materialId: 'notes',
          materialVersion: 1,
          completeness: 'partial',
          inForce: false,
          gaps: [partialGap],
        },
      ],
    })
    const outcome = await f.call(
      'chat-a',
      {
        ask({ questions: [question] }) {
          if (addedBy === 'learner') {
            expect(question.options[0]?.label).toBe('Продолжить с прочитанным')
            expect(question.detail).toContain(
              'Учебник (версия 1)\nПри продолжении материал не используется.',
            )
            expect(question.detail).toContain(
              'Конспект (версия 1)\nПри продолжении используется только прочитанная часть.',
            )
          } else {
            expect(question.options.map(({ label }) => label)).toEqual([
              'Заменить материал',
              'Отложить',
            ])
            expect(question.detail).toContain(
              'Продолжить без единственного материала ученика нельзя.',
            )
          }
          return Promise.resolve({
            answers: [{ id: question.id, selected: ['Продолжить с прочитанным'] }],
          })
        },
      },
      { ...direct, gaps: [gap.ref, partialGap.ref] },
    )
    if (addedBy === 'learner')
      expect(outcome).toMatchObject({ kind: 'applied', gapChoice: 'continue' })
    else {
      expect(outcome).toEqual({ kind: 'no-answer' })
      expect(f.writes).toEqual([])
    }
  },
)

test('rechecks changed places after a second chat decides while the first waits', async () => {
  const f = fixture()
  const outcome = await f.call(
    'chat-a',
    {
      async ask({ questions: [question] }) {
        const second = await f.call('chat-b', {
          ask({ questions: [other], agent }) {
            expect(other.id).not.toBe(question.id)
            expect(agent.session.id).toBe('chat-b')
            return Promise.resolve({ answers: [{ id: other.id, selected: ['Заменить материал'] }] })
          },
        })
        expect(second).toMatchObject({ kind: 'applied', gapChoice: 'replace' })
        const smaller = {
          ...gap,
          ref: { ...gap.ref, resultNumber: 2, gapId: 'g4' },
          locator: { kind: 'page' as const, label: 'Страница 4', start: 4, end: 4 },
        }
        f.setSnapshot(readable([smaller]))
        return { answers: [{ id: question.id, selected: ['Отложить'] }] }
      },
    },
    batch,
  )
  expect(outcome).toEqual({ kind: 'consequences-changed' })
  expect(f.writes).toHaveLength(1)
  expect(f.writes).toMatchObject([{ sessionId: 'chat-b', choice: 'replace' }])
})

test('shows an earlier choice on repeat but sends already-decided in-force versions to plan change', async () => {
  const decided = { ...gap, decision: 'replace' as const }
  const f = fixture(readable([decided]))
  const repeat = await f.call('chat-a', {
    ask({ questions: [question] }) {
      expect(question.detail).toContain('прежний выбор: Заменить материал')
      return Promise.resolve({ answers: [{ id: question.id, selected: ['Заменить материал'] }] })
    },
  })
  expect(repeat).toMatchObject({ kind: 'applied', gapChoice: 'replace' })
  f.setSnapshot(readable([decided], { inForce: true }))
  expect(await f.call('chat-b')).toMatchObject({
    kind: 'precondition-failed',
    failedChecks: [{ code: 'material-in-plan' }],
  })
  expect(f.writes).toHaveLength(1)
})

test('never publishes on closure, custom text, ambiguous selections or a wrong native question', async () => {
  const f = fixture()
  const replies = [
    {
      labels: ['Отложить'],
      custom: 'Мой ответ',
      expected: { kind: 'no-answer', learnerText: 'Мой ответ' },
    },
    { labels: ['Отложить', 'Заменить материал'], expected: { kind: 'no-answer' } },
    { labels: ['Отложить', 'Отложить'], expected: { kind: 'no-answer' } },
    { labels: ['Отложить'], wrong: true, expected: { kind: 'no-answer' } },
  ]
  for (const { labels, custom, wrong, expected } of replies) {
    const outcome = await f.call('chat-a', {
      ask({ questions: [question] }) {
        return Promise.resolve({
          answers: [{ id: wrong ? 'different-question' : question.id, selected: labels, custom }],
        })
      },
    })
    expect(outcome).toEqual(expected)
  }
  const closed = await f.call('chat-a', {
    ask() {
      return Promise.reject(Object.assign(new Error('Closed'), { code: 'ASK_CANCELLED' }))
    },
  })
  expect(closed).toEqual({ kind: 'no-answer' })
  expect(await f.call('chat-a')).toEqual({
    kind: 'confirmation-unavailable',
    reason: 'no-answerer',
  })
  expect(f.reads).not.toContain('scope')
  expect(f.writes).toEqual([])
})

test('refuses to publish if the caller is no longer current at the deciding read', async () => {
  const f = fixture()
  let liveSession = 'chat-a'
  f.onScopedRead(() => {
    liveSession = 'chat-b'
  })
  const outcome = await f.call(
    'chat-a',
    {
      ask({ questions: [question] }) {
        return Promise.resolve({ answers: [{ id: question.id, selected: ['Отложить'] }] })
      },
    },
    direct,
    () => liveSession === 'chat-a',
  )
  expect(outcome).toEqual({ kind: 'confirmation-unavailable', reason: 'no-live-agent' })
  expect(f.reads).toEqual(['first', 'scope'])
  expect(f.writes).toEqual([])
})

test('does not replace a stale explicit reference or assume an unreadable snapshot is empty', async () => {
  const f = fixture(readable([{ ...gap, ref: { ...gap.ref, resultNumber: 2 } }]))
  expect(await f.call('chat-a')).toEqual({
    kind: 'invalid-input',
    issues: [{ path: 'request.gaps.0', reason: 'unknown-value', limit: null }],
  })
  f.setSnapshot({ kind: 'unreadable', reason: 'record-newer' })
  expect(await f.call('chat-a')).toEqual({ kind: 'storage-unavailable', reason: 'read-failed' })
  expect(f.writes).toEqual([])
})

test('only an exact reference selects the proposed version and no origin is shown', async () => {
  const proposed: MaterialGapView = {
    ...gap,
    ref: { ...gap.ref, materialVersion: 2, gapId: 'p7' },
    locator: { kind: 'page', label: 'Страница 7', start: 7, end: 7 },
  }
  const snapshot = readable([gap])
  const origin = { address: 'private-origin', readAt: '2026-01-01T00:00:00.000Z' }
  const versions: MaterialView['versions'] = [
    {
      materialVersion: 2,
      state: 'proposed',
      origin,
      copyState: 'full',
      noCopyReason: null,
      volume: null,
      completeness: 'partial',
    },
  ]
  const f = fixture({
    ...snapshot,
    items: [{ ...book, versions }],
    versions: [
      ...snapshot.versions,
      {
        materialId: 'book',
        materialVersion: 2,
        completeness: 'partial',
        inForce: false,
        gaps: [proposed],
      },
    ],
  })
  const native: NonNullable<Parameters<typeof prepareMaterialGapQuestion>[0]['userQuestions']> = {
    ask({ questions: [question] }) {
      expect(question.detail).toContain('Страница 7')
      expect(question.detail).not.toContain('Страница 3')
      expect(question.detail).not.toContain('private-origin')
      return Promise.resolve({ answers: [{ id: question.id, selected: ['Отложить'] }] })
    },
  }
  expect(await f.call('chat-a', native, { ...request, gaps: [proposed.ref] })).toEqual({
    kind: 'applied',
    confirmationId: 'receipt',
    gapChoice: 'postpone',
  })
  expect(f.writes).toMatchObject([{ shown: { gaps: [proposed] } }])
})

test('returns an unsettled write outcome without reporting success or retrying', async () => {
  const f = fixture()
  const write = f.ports.withWrite.bind(f.ports)
  let attempts = 0
  f.ports.withWrite = (course, signal, run) =>
    write(course, signal, (scope) =>
      run({
        ...scope,
        publish: () => {
          attempts++
          return Promise.resolve({ kind: 'TOOL_OUTCOME_UNKNOWN' })
        },
      }),
    )
  const outcome = await f.call('chat-a', {
    ask({ questions: [question] }) {
      return Promise.resolve({ answers: [{ id: question.id, selected: ['Отложить'] }] })
    },
  })
  expect(outcome).toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
  expect(attempts).toBe(1)
})

test('requires comparable known places before inheriting a choice by containment', () => {
  const place = (locator: MaterialGapView['locator']) => ({
    ...gap,
    locator,
    ref: { ...gap.ref, gapId: locator.kind },
  })
  const unknown = place({ kind: 'unknown', label: 'Границы неизвестны', start: null, end: null })
  const whole = place({ kind: 'whole', label: 'Весь файл', start: null, end: null })
  const section = place({ kind: 'section', label: 'Раздел 3', start: 3, end: 3 })
  const prior = (shown: MaterialGapView) => [{ choice: 'continue' as const, gaps: [shown] }]
  const reprocessed = (place: MaterialGapView) => ({
    ...place,
    ref: { ...place.ref, resultNumber: 2 },
  })
  expect(applicableGapChoice(reprocessed(gap), prior(whole))).toBe('continue')
  expect(applicableGapChoice(reprocessed(unknown), prior(whole))).toBeNull()
  expect(applicableGapChoice(reprocessed(gap), prior(unknown))).toBeNull()
  expect(applicableGapChoice(reprocessed(whole), prior(gap))).toBeNull()
  expect(applicableGapChoice(reprocessed(section), prior(gap))).toBeNull()
  expect(applicableGapChoice(unknown, prior(unknown))).toBe('continue')
})

test('uses the newest received version when none is current and describes unknown places honestly', async () => {
  const unread: MaterialGapView = {
    ...gap,
    reason: 'no-access',
    remedy: null,
    locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
  }
  const snapshot = readable([unread], { none: true })
  const origin = { address: 'private-origin', readAt: '2026-01-01T00:00:00.000Z' }
  const f = fixture({
    ...snapshot,
    items: [
      {
        ...book,
        currentVersion: null,
        completeness: 'none',
        versions: [
          {
            materialVersion: 1,
            state: 'received',
            origin,
            copyState: 'none',
            noCopyReason: 'no-access',
            volume: null,
            completeness: 'none',
          },
        ],
      },
    ],
  })
  const result = await f.call(
    'chat-a',
    {
      ask({ questions: [question] }) {
        expect(question.detail).toContain(
          'Нет доступа, 1: Границы неизвестны — что поможет — пока неизвестно',
        )
        return Promise.resolve({ answers: [{ id: question.id, selected: ['Отложить'] }] })
      },
    },
    batch,
  )
  expect(result).toMatchObject({ kind: 'applied', gapChoice: 'postpone' })
})

test('refuses missing course, cross-course material and nonexistent version at their own boundaries', async () => {
  const f = fixture({ kind: 'unreadable', reason: 'missing' })
  expect(await f.call('chat-a')).toEqual({ kind: 'course-not-found', courseId: 'course-a' })
  f.setSnapshot(readable([gap]))
  const foreign = { ...direct, gaps: [{ ...gap.ref, materialId: 'foreign-book' }] }
  const version = { ...direct, gaps: [{ ...gap.ref, materialVersion: 19 }] }
  for (const input of [foreign, version]) {
    expect(await f.call('chat-a', undefined, input)).toEqual({
      kind: 'invalid-input',
      issues: [{ path: 'request.gaps.0', reason: 'unknown-value', limit: null }],
    })
  }
  expect(f.writes).toEqual([])
})

test('reports loss of the native question channel without taking the course write scope', async () => {
  const f = fixture()
  const cases = [
    ['ASK_ABORTED', { kind: 'ABORTED' }],
    ['DELEGATED_CALLER', { kind: 'confirmation-unavailable', reason: 'subagent' }],
    ['CALLER_NOT_LIVE', { kind: 'confirmation-unavailable', reason: 'no-live-agent' }],
    ['UNEXPECTED', { kind: 'confirmation-unavailable', reason: 'no-answerer' }],
  ] as const
  for (const [code, expected] of cases) {
    const outcome = await f.call('chat-a', {
      ask: () => Promise.reject(Object.assign(new Error('Native choice unavailable'), { code })),
    })
    expect(outcome).toEqual(expected)
  }
  expect(f.reads).not.toContain('scope')
})

test('rejects malformed or missing native batches rather than interpreting them as a choice', async () => {
  const f = fixture()
  for (const reply of [null, { answers: [] }]) {
    expect(await f.call('chat-a', { ask: () => Promise.resolve(reply) })).toEqual({
      kind: 'no-answer',
    })
  }
  expect(f.writes).toEqual([])
})

test('stops cancelled or retired invocations before showing anything', async () => {
  const f = fixture()
  const controller = new AbortController()
  const context = {
    signal: controller.signal,
    sessionId: 'chat-a',
    isCurrent: () => true,
    prepareQuestion: () => {
      throw new Error('Question must not be shown')
    },
  }
  controller.abort()
  expect(await decideMaterialGaps(f.ports, direct, context)).toEqual({ kind: 'ABORTED' })
  expect(f.reads).toEqual([])
  const ready = new AbortController()
  let live = true
  const read = f.ports.read.bind(f.ports)
  f.ports.read = (course, versions) => {
    live = false
    return read(course, versions)
  }
  const retired = await decideMaterialGaps(f.ports, direct, {
    ...context,
    signal: ready.signal,
    isCurrent: () => live,
  })
  expect(retired).toEqual({ kind: 'confirmation-unavailable', reason: 'no-live-agent' })
  expect(f.reads).toEqual(['first'])
})

test('checks abort and missing caller before the native adapter makes a request', async () => {
  const f = fixture()
  const controller = new AbortController()
  const preview = { gaps: [gap], affectedTopics: [], choices: ['continue' as const], materials: [] }
  const input = { agent: undefined, userQuestions: undefined, signal: controller.signal, preview }
  expect(prepareMaterialGapQuestion(input)).toEqual({
    kind: 'confirmation-unavailable',
    reason: 'no-live-agent',
  })
  const outcome = await decideMaterialGaps(f.ports, direct, {
    signal: controller.signal,
    sessionId: 'chat-a',
    isCurrent: () => true,
    prepareQuestion: () => {
      controller.abort()
      return prepareMaterialGapQuestion(input)
    },
  })
  expect(outcome).toEqual({ kind: 'ABORTED' })
  expect(f.writes).toEqual([])
})

test('an abort while a native answer is pending cannot publish the received choice', async () => {
  const f = fixture()
  const controller = new AbortController()
  const agent = { session: { id: 'chat-a' } }
  const result = await decideMaterialGaps(f.ports, direct, {
    signal: controller.signal,
    sessionId: agent.session.id,
    isCurrent: () => true,
    prepareQuestion: (preview) =>
      prepareMaterialGapQuestion({
        preview,
        agent,
        signal: controller.signal,
        userQuestions: {
          ask({ questions: [question] }) {
            controller.abort()
            return Promise.resolve({ answers: [{ id: question.id, selected: ['Отложить'] }] })
          },
        },
      }),
  })
  expect(result).toEqual({ kind: 'ABORTED' })
  expect(f.reads).toEqual(['first'])
  expect(f.writes).toEqual([])
})

test('requires the prepared native selection to match caller, question and offered choice', async () => {
  const f = fixture(readable([gap], { none: true }))
  const signal = new AbortController().signal
  const attempts = [
    [
      'chat-b',
      'bound-question',
      'postpone',
      { kind: 'confirmation-unavailable', reason: 'no-live-agent' },
    ],
    ['chat-a', 'other-question', 'postpone', { kind: 'no-answer' }],
    ['chat-a', 'bound-question', 'continue', { kind: 'no-answer' }],
  ] as const
  for (const [sessionId, questionId, choice, expected] of attempts) {
    const outcome = await decideMaterialGaps(f.ports, direct, {
      sessionId: 'chat-a',
      signal,
      isCurrent: () => true,
      prepareQuestion: () => ({
        kind: 'prepared',
        sessionId,
        questionId: 'bound-question',
        shownText: 'bound text',
        ask: () => Promise.resolve({ kind: 'selected', questionId, choice }),
      }),
    })
    expect(outcome).toEqual(expected)
  }
  expect(f.reads).not.toContain('scope')
  expect(f.writes).toEqual([])
})

test('rechecks lost metadata, removed places and the plan boundary after the answer', async () => {
  const cases = [
    [
      { kind: 'unreadable', reason: 'record-damaged' },
      { kind: 'storage-unavailable', reason: 'read-failed' },
    ],
    [readable([]), { kind: 'consequences-changed' }],
    [
      readable([{ ...gap, decision: 'continue' }], { inForce: true }),
      { kind: 'precondition-failed', failedChecks: [{ code: 'material-in-plan' }] },
    ],
  ] as const satisfies readonly (readonly [Snapshot, object])[]
  for (const [snapshot, expected] of cases) {
    const f = fixture()
    const result = await f.call('chat-a', {
      ask({ questions: [question] }) {
        f.setSnapshot(snapshot)
        return Promise.resolve({ answers: [{ id: question.id, selected: ['Заменить материал'] }] })
      },
    })
    expect(result).toMatchObject(expected)
    expect(f.writes).toEqual([])
  }
})
