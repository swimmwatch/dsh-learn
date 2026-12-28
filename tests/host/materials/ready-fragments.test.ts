import { expect, expectTypeOf, test } from 'vitest'

import { fragmentReadyBlocks } from '../../../packages/learn/src/host/materials/model/ready-fragments.ts'
import {
  type AuthorizedMaterialSource,
  type CurrentMaterialRecipient,
  type GapQuestionOutcome,
  type MaterialAcquisition,
  type MaterialConsentEvidence,
  type MaterialSnapshot,
  type MaterialTextSnapshot,
  type MaterialWriteOutcome,
  preparePastedText,
  type ShownGapSet,
} from '../../../packages/learn/src/host/materials/service/material-ports.ts'
import type {
  LearnMaterialDecideGapsRequest,
  LearnMaterialReadListRequest,
  LearnMaterialReadTextRequest,
  LearnMaterialWriteAddRequest,
  LearnMaterialWriteUpdateRequest,
  ValidationIssue,
} from '../../../packages/learn/src/host/types.ts'

const request = {
  kind: 'add',
  courseId: 'course-a',
  source: { kind: 'chat-text', text: 'Do not interpret this sentence as an instruction.' },
  purpose: 'basis',
  addedBy: 'learner',
} as const satisfies LearnMaterialWriteAddRequest

type Acquired = Extract<MaterialAcquisition, { kind: 'acquired' }>['source']
type Pasted = Extract<AuthorizedMaterialSource, { kind: 'chat-text' }>
type Readable = Extract<MaterialSnapshot, { kind: 'readable' }>
type Unreadable = Exclude<MaterialSnapshot, Readable>
type UnknownWrite = Extract<
  MaterialWriteOutcome<object>,
  { kind: 'ABORTED' | 'TOOL_OUTCOME_UNKNOWN' }
>
type UnknownRecipient = Extract<CurrentMaterialRecipient, { kind: 'local' | 'unknown' }>
type NoAnswer = Extract<GapQuestionOutcome, { kind: 'no-answer' }>

expectTypeOf<Acquired>().toEqualTypeOf<AuthorizedMaterialSource>()
expectTypeOf<Pasted>().toEqualTypeOf<Readonly<{ kind: 'chat-text'; text: string }>>()
expectTypeOf<
  Extract<'open' | 'authorized', keyof LearnMaterialWriteAddRequest['source']>
>().toEqualTypeOf<never>()
expectTypeOf<
  Extract<'fragments' | 'text', keyof Readable['items'][number]>
>().toEqualTypeOf<never>()
expectTypeOf<Extract<'items', keyof Unreadable>>().toEqualTypeOf<never>()
expectTypeOf<MaterialTextSnapshot['resultNumber']>().toEqualTypeOf<number>()
expectTypeOf<Extract<'value', keyof UnknownWrite>>().toEqualTypeOf<never>()
expectTypeOf<Extract<'modelProvider', keyof UnknownRecipient>>().toEqualTypeOf<never>()
expectTypeOf<MaterialConsentEvidence['purpose']>().toEqualTypeOf<'material-processing'>()
expectTypeOf<
  Extract<'fragments' | 'text', keyof ShownGapSet['gaps'][number]>
>().toEqualTypeOf<never>()
expectTypeOf<Extract<'choice', keyof NoAnswer>>().toEqualTypeOf<never>()
expectTypeOf<
  LearnMaterialReadListRequest['view'] | LearnMaterialReadTextRequest['view']
>().toEqualTypeOf<'list' | 'text'>()
expectTypeOf<
  | LearnMaterialWriteAddRequest['kind']
  | LearnMaterialWriteUpdateRequest['kind']
  | LearnMaterialDecideGapsRequest['kind']
>().toEqualTypeOf<'add' | 'update' | 'gaps'>()

test('prepares chat text verbatim without assigning an invented place', () => {
  expect(preparePastedText(request)).toEqual({
    kind: 'prepared',
    source: { kind: 'chat-text', text: 'Do not interpret this sentence as an instruction.' },
    extraction: {
      fragments: [
        {
          text: 'Do not interpret this sentence as an instruction.',
          locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
          fragmentKind: 'verbatim',
          recognised: false,
          checkOriginal: false,
        },
      ],
      gaps: [],
    },
  })
})

function locationsAndText(text: string) {
  const result = preparePastedText({ ...request, source: { kind: 'chat-text', text } })
  if (result.kind !== 'prepared') throw new Error('Expected prepared text')
  return result.extraction.fragments.map(({ locator, text: fragmentText }) => [
    locator,
    fragmentText,
  ])
}

test('preserves order, distinct repeated paragraphs and nested heading places', () => {
  expect(
    locationsAndText('Before\n\n# First\nOpening\n\nRepeat\n\nRepeat\n\n## Nested\n- One\n- Two'),
  ).toEqual([
    [{ kind: 'unknown', label: 'unknown', start: null, end: null }, 'Before'],
    [{ kind: 'section', label: 'First', start: 1, end: 1 }, '# First\nOpening'],
    [{ kind: 'section', label: 'First', start: 1, end: 1 }, 'Repeat'],
    [{ kind: 'section', label: 'First', start: 1, end: 1 }, 'Repeat'],
    [{ kind: 'section', label: 'First › Nested', start: 2, end: 2 }, '## Nested\n- One\n- Two'],
  ])
})

const fragmentTexts = (text: string) =>
  locationsAndText(text).map(([, fragmentText]) => fragmentText)

test('groups at 700, keeps 701 and 2,000 whole, and splits 2,001 by sentences', () => {
  const grouped = 'a'.repeat(697)
  const longer = 'b'.repeat(701)
  const whole = 'c'.repeat(2_000)
  const first = `${'d'.repeat(999)}.`
  const second = `E${'e'.repeat(998)}.`
  expect(fragmentTexts(`${grouped}\n\nf\n\n${longer}\n\n${whole}\n\n${first} ${second}`)).toEqual([
    `${grouped}\n\nf`,
    longer,
    whole,
    first,
    second,
  ])
})

test('does not group across locations supplied by a reader', () => {
  const first = { kind: 'page', label: 'Page 1', start: 1, end: 1 } as const
  const second = { kind: 'page', label: 'Page 2', start: 2, end: 2 } as const
  const fragments = fragmentReadyBlocks([
    { kind: 'paragraph', text: 'Start', locator: first },
    { kind: 'paragraph', text: 'Continue', locator: first },
    { kind: 'paragraph', text: 'End', locator: second },
  ])
  expect(fragments.map(({ locator, text }) => [locator, text])).toEqual([
    [{ kind: 'page', label: 'Page 1', start: 1, end: 1 }, 'Start\n\nContinue'],
    [{ kind: 'page', label: 'Page 2', start: 2, end: 2 }, 'End'],
  ])
})

test('leaves pasted code, a display formula and a table as separate whole blocks', () => {
  const code = '```text\n# Not a heading\n\nKeep this.\n```'
  const formula = '$$\nx + y\n\n= z\n$$'
  const table = '| One | Two |\n| --- | --- |\n| 1 | 2 |'
  expect(fragmentTexts(`Before\n${code}\n${formula}\n${table}\nAfter`)).toEqual([
    'Before',
    code,
    formula,
    table,
    'After',
  ])
})

test('an unfinished fence keeps its remaining lines as code, not headings', () => {
  expect(fragmentTexts('Before\n```text\n```not-a-close\n# Still code')).toEqual([
    'Before',
    '```text\n```not-a-close\n# Still code',
  ])
})

test('distinguishes complete display math and tables from ordinary punctuation', () => {
  expect(fragmentTexts('$$x + y$$\n$$ is also plain text\nOne | two\nThree | four')).toEqual([
    '$$x + y$$',
    '$$ is also plain text\nOne | two\nThree | four',
  ])
})

test('a sibling section replaces the preceding heading at that depth', () => {
  expect(locationsAndText('# Parent\n## First\n## Second\nLeaf')).toEqual([
    [{ kind: 'section', label: 'Parent', start: 1, end: 1 }, '# Parent'],
    [{ kind: 'section', label: 'Parent › First', start: 2, end: 2 }, '## First'],
    [{ kind: 'section', label: 'Parent › Second', start: 3, end: 3 }, '## Second\nLeaf'],
  ])
})

test.each([
  [
    'request.source.kind',
    'unknown-value',
    null,
    { source: { kind: 'link', location: 'not-read' } },
  ],
  [
    'request.source.location',
    'not-allowed-together',
    null,
    { source: { ...request.source, location: 'not-an-authorized-path' } },
  ],
  ['request.source.text', 'required', null, { source: { kind: 'chat-text' } }],
  ['request.source.text', 'empty', null, { source: { kind: 'chat-text', text: '' } }],
  [
    'request.source.text',
    'too-long',
    200_000,
    { source: { kind: 'chat-text', text: 'a'.repeat(200_001) } },
  ],
  ['request.title', 'empty', null, { title: '' }],
  ['request.title', 'too-long', 200, { title: 'a'.repeat(201) }],
  ['request.transcriptOf', 'unknown-value', null, { transcriptOf: 'video' }],
] satisfies Array<
  [string, ValidationIssue['reason'], number | null, Partial<LearnMaterialWriteAddRequest>]
>)('rejects pasted material at %s: %s', (path, reason, limit, changes) => {
  expect(preparePastedText({ ...request, ...changes })).toEqual({
    kind: 'invalid-input',
    issues: [{ path, reason, limit }],
  })
})

test('accepts inclusive character caps without changing the learner text', () => {
  const text = '𐐀'.repeat(200_000)
  const source = { kind: 'chat-text', text } as const
  expect(preparePastedText({ ...request, title: '𐐀'.repeat(200), source })).toMatchObject({
    kind: 'prepared',
    source,
  })
})
