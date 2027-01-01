import { expect, test } from 'vitest'

import { parseSetAsideRecord } from '../../packages/learn/src/host/authoring/storage/course-deletion-inventory.ts'
import {
  bindLearnerContext,
  parseLearnerContextRecord,
} from '../../packages/learn/src/host/authoring/storage/learner-context-record.ts'
import {
  bindPracticeChoice,
  parsePracticeChoiceRecord,
} from '../../packages/learn/src/host/practice/storage/practice-choice-record.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { preservation } from '../../packages/learn/src/host/storage/set-aside-record.ts'

const at = '2026-01-02T03:04:05.000Z'
const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const text = { key: 'interests', text: ' Geometric patterns ', updatedAt: at }
const language = { key: 'explanation-language', language: 'en-GB', updatedAt: at }
const reading = { key: 'reading-languages', languages: ['en-GB', 'ru'], updatedAt: at }
const formats = {
  key: 'format-limits',
  limits: { impossible: ['video'], inconvenient: ['audio'] },
  updatedAt: at,
}
const context = { facts: [text, language, reading, formats], updatedAt: at }
const choice = { choice: 'unanswered', updatedAt: at }

const profileEnvelope = (data: unknown) => ({ v: 1, owner: '', data })
const preserveId = '504fcbb5-f31d-4fed-9f7d-d981dd380bf0'

const preservedPayload = (table: string, key: string, raw: unknown) => ({
  setAsideId: preserveId,
  table,
  key,
  raw,
  problem: 'damaged',
  at,
})

test('reads versioned profile preserves without exposing them as course data', () => {
  const raw = profileEnvelope(JSON.parse('{"__proto__":{"fixture":true},"choice":{}}'))
  const data = preservedPayload('practice_choice', 'profile', raw)
  const value = { v: 3, owner: '', data }
  const rows = new Map<string, unknown>([[preserveId, value]])
  const saved = preservation.inspect(rows, () => {})
  expect(saved.read(preserveId)).toStrictEqual({ kind: 'readable', owner: '', data })
  expect(saved.course(courseId)).toStrictEqual({
    table: 'set_aside_records',
    records: [],
    unreadableProfileRecords: [],
  })
  expect(rows.get(preserveId)).toBe(value)
})

test('keeps a future preservation unreadable and its profile ownership unproved', () => {
  const value = { v: 6, owner: '', data: null }
  expect(parseSetAsideRecord(preserveId, value.data)).toBeUndefined()
  const rows = new Map<string, unknown>([[preserveId, value]])
  const saved = preservation.inspect(rows, () => {})
  expect(saved.read(preserveId)).toStrictEqual({
    kind: 'unreadable',
    owner: null,
    problem: 'newer-version',
    version: 6,
  })
  expect(saved.course(courseId)).toStrictEqual({
    table: 'set_aside_records',
    records: [],
    unreadableProfileRecords: [preserveId],
  })
  expect(rows.get(preserveId)).toStrictEqual({ v: 6, owner: '', data: null })
})

test('keeps strict historical forms and rejects mistagged or misowned profile preserves', () => {
  const raw = { v: 1, owner: courseId, data: {} }
  const old = preservedPayload('course_changes', `${courseId}/1`, raw)
  const rows = new Map<string, unknown>()
  const read = (v: number, owner: string, data: unknown) => {
    rows.set(preserveId, { v, owner, data })
    return preservation.inspect(rows, () => {}).read(preserveId)
  }
  expect(read(2, courseId, old)).toStrictEqual({ kind: 'readable', owner: courseId, data: old })
  expect(read(1, courseId, old)).toMatchObject({ kind: 'unreadable', problem: 'damaged' })
  const profile = preservedPayload('learner_context', 'profile', { v: 1, owner: '', data: {} })
  const unproved = { kind: 'unreadable', owner: null, problem: 'damaged' }
  expect(read(2, '', profile)).toStrictEqual(unproved)
  expect(read(2, courseId, profile)).toMatchObject({ kind: 'unreadable', problem: 'damaged' })
  expect(read(3, courseId, profile)).toStrictEqual(unproved)
  expect(read(3, courseId, old)).toStrictEqual(unproved)
  expect(read(3, '', { ...profile, key: courseId })).toStrictEqual(unproved)
  expect(read(3, '', { ...profile, courseId })).toStrictEqual(unproved)
  expect(parseSetAsideRecord(courseId, profile)).toBeUndefined()
  expect(parseSetAsideRecord(preserveId, { ...old, key: 'profile' })).toBeUndefined()
})

test('reads dated shared facts and practice choices at the profile key without normalizing', () => {
  expect(parseLearnerContextRecord('profile', context)).toStrictEqual(context)
  expect(parseLearnerContextRecord('profile', { ...context, facts: [] })).toStrictEqual({
    updatedAt: at,
    facts: [],
  })
  for (const value of ['unanswered', 'enabled', 'disabled']) {
    const data = { updatedAt: at, choice: value }
    expect(parsePracticeChoiceRecord('profile', data)).toStrictEqual(data)
  }
  expect(parseLearnerContextRecord(courseId, context)).toBeUndefined()
  expect(parsePracticeChoiceRecord(courseId, choice)).toBeUndefined()
})

test.each([
  { name: 'unknown field', facts: [{ ...text, courseId }] },
  { name: 'unknown fact kind', facts: [{ ...text, key: 'employer' }] },
  { name: 'duplicate fact key', facts: [text, { ...text, text: 'Other' }] },
  { name: 'empty text', facts: [{ ...text, text: '' }] },
  { name: 'overlong text', facts: [{ ...text, text: 'a'.repeat(501) }] },
  { name: 'coercible text', facts: [{ ...text, text: 17 }] },
  { name: 'birth date', facts: [{ ...text, key: 'age', text: '1997-08-03' }] },
  { name: 'compact birth date', facts: [{ ...text, key: 'age', text: '19970803' }] },
  { name: 'written birth date', facts: [{ ...text, key: 'age', text: '3 августа 1997' }] },
  { name: 'abbreviated Russian birth date', facts: [{ ...text, key: 'age', text: '3 авг. 1997' }] },
  {
    name: 'month-first English birth date',
    facts: [{ ...text, key: 'age', text: 'August 3, 1997' }],
  },
  { name: 'day-first English birth date', facts: [{ ...text, key: 'age', text: '3 August 1997' }] },
  { name: 'missing fact date', facts: [{ key: 'interests', text: 'Geometry' }] },
  { name: 'invalid language tag', facts: [{ ...language, language: 'en_US' }] },
  { name: 'empty reading languages', facts: [{ ...reading, languages: [] }] },
  {
    name: 'overlong reading languages',
    facts: [
      { ...reading, languages: ['en', ...Array.from({ length: 20 }, (_, i) => `x-${String(i)}`)] },
    ],
  },
  { name: 'repeated reading language', facts: [{ ...reading, languages: ['en-GB', 'EN-gb'] }] },
  {
    name: 'missing format limit family',
    facts: [{ ...formats, limits: { impossible: ['video'] } }],
  },
  {
    name: 'overlong format limits',
    facts: [
      {
        ...formats,
        limits: {
          ...formats.limits,
          impossible: Array.from({ length: 21 }, (_, i) => `format-${String(i)}`),
        },
      },
    ],
  },
  {
    name: 'empty format limits',
    facts: [{ ...formats, limits: { impossible: [], inconvenient: [] } }],
  },
  {
    name: 'overlapping format limits',
    facts: [{ ...formats, limits: { ...formats.limits, inconvenient: ['video'] } }],
  },
])('rejects shared facts with $name', ({ facts }) => {
  expect(parseLearnerContextRecord('profile', { facts, updatedAt: at })).toBeUndefined()
})

test.each(['28', '25–34', 'около 30 лет'])('keeps the learner age description %s', (age) => {
  const record = { facts: [{ key: 'age', text: age, updatedAt: at }], updatedAt: at }
  expect(parseLearnerContextRecord('profile', record)).toStrictEqual(record)
})

test('requires strict top-level fields, a literal choice and a persisted timestamp', () => {
  expect(parseLearnerContextRecord('profile', { ...context, courseId })).toBeUndefined()
  expect(parseLearnerContextRecord('profile', { facts: [] })).toBeUndefined()
  expect(parsePracticeChoiceRecord('profile', { ...choice, asked: true })).toBeUndefined()
  expect(parsePracticeChoiceRecord('profile', { ...choice, choice: 'yes' })).toBeUndefined()
  expect(parsePracticeChoiceRecord('profile', { ...choice, updatedAt: 0 })).toBeUndefined()
})

test.each([
  { table: 'learner_context', bind: bindLearnerContext, data: context },
  { table: 'practice_choice', bind: bindPracticeChoice, data: choice },
])(
  'classifies $table without treating damage or a newer record as missing',
  ({ table, bind, data }) => {
    const rows = new Map<string, unknown>()
    const emitted: unknown[] = []
    const snapshot = bind(
      {
        table: () => ({
          entries: () => rows.entries(),
          get: (key) => rows.get(key),
          put: () => Promise.reject(new Error('Unexpected singleton read effect')),
        }),
      },
      createGenerationFence({ kind: 'current' }),
      (diagnostic) => emitted.push(diagnostic),
    )
    expect(snapshot.read()).toStrictEqual({ kind: 'missing' })
    rows.set('profile', profileEnvelope(data))
    expect(snapshot.read()).toStrictEqual({ kind: 'readable', data })
    rows.set('profile', profileEnvelope({ damaged: 'fixture only' }))
    const damaged = { kind: 'unreadable', reason: 'record-damaged' }
    expect(snapshot.read()).toStrictEqual(damaged)
    rows.set('profile', { v: 2, owner: '', data: {} })
    expect(snapshot.read()).toStrictEqual({ kind: 'unreadable', reason: 'record-newer' })
    rows.set('profile', { ...profileEnvelope(data), owner: courseId })
    expect(snapshot.read()).toStrictEqual(damaged)
    rows.delete('profile')
    rows.set(courseId, profileEnvelope(data))
    expect(snapshot.read()).toStrictEqual(damaged)
    expect(emitted).toStrictEqual([
      { table, key: 'profile', problem: 'damaged' },
      { table, key: 'profile', problem: 'newer-version' },
      { table, key: 'profile', problem: 'damaged' },
      { table, key: '[invalid-key]', problem: 'damaged' },
    ])
  },
)
