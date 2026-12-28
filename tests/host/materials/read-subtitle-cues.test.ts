import { expect, test } from 'vitest'

import { readSubtitleCues } from '../../../packages/learn/src/host/materials/model/read-subtitle-cues.ts'

const bytes = (text: string) => new TextEncoder().encode(text)

test('reads SRT cues as ready timed text and omits the repeated rolling line', () => {
  const file = [
    '1\r\n00:00:01,250 --> 00:00:02,800\r\n<i>First line.</i>\r\nRolling line.',
    '2\r\n00:00:02,400 --> 00:00:04,500\r\nRolling line.\r\nNext line.',
  ].join('\r\n\r\n')

  expect(readSubtitleCues(bytes(file), 'srt')).toEqual({
    fragments: [
      {
        text: 'First line.\nRolling line.\n\nNext line.',
        locator: { kind: 'time', label: '1.25–4.5 с', start: 1.25, end: 4.5 },
        fragmentKind: 'verbatim',
        recognised: false,
        checkOriginal: false,
      },
    ],
    gaps: [],
  })
})

test('reads WebVTT cue text without the header, service blocks, identifiers or tags', () => {
  const file = [
    '\uFEFFWEBVTT captions\nKind: captions\nLanguage: en',
    'STYLE\n::cue { color: lime }',
    'REGION\nid:sample',
    'NOTE do not surface these notes\nNeither this nor the previous line is text.',
    'cue-a\n00:03.125 --> 00:04.800 align:start\n<v Guide>A &amp; B.</v>',
    '00:04.800 --> 00:00:06.010\nA &amp; B.\n<00:05.000><c.mark>&lt;sample&gt;</c>',
  ].join('\n\n')

  expect(readSubtitleCues(bytes(file), 'webvtt')).toMatchObject({
    fragments: [
      {
        text: 'A & B.\n\n<sample>',
        locator: { kind: 'time', start: 3.125, end: 6.01 },
        recognised: false,
      },
    ],
    gaps: [],
  })
})

test('keeps cue order and begins another timed fragment when joining would exceed 700 characters', () => {
  const first = 'а'.repeat(698)
  const file = `WEBVTT\n\n00:01.000 --> 00:02.000\n${first}\n\n00:02.000 --> 00:03.000\nb`
  const { fragments, gaps } = readSubtitleCues(bytes(file), 'webvtt')

  expect(fragments.map(({ locator, text }) => [locator, text])).toEqual([
    [{ kind: 'time', label: '1–2 с', start: 1, end: 2 }, first],
    [{ kind: 'time', label: '2–3 с', start: 2, end: 3 }, 'b'],
  ])
  expect(gaps).toEqual([])
})

test.each([
  'not a WebVTT header\n\n00:01.000 --> 00:02.000\nNo location here.',
  'WEBVTT\n\nNOTE\nNo spoken text.',
  'WEBVTT\n\n00:01.000 --> 00:01.000\nA reversed or empty time range is not a location.',
  'WEBVTT\n\ncue-a\n00:01.123 --> broken\nMissing end.',
])('returns an unread gap for a missing or invalid cue: %j', (file) => {
  expect(readSubtitleCues(bytes(file), 'webvtt')).toEqual({
    fragments: [],
    gaps: [
      {
        locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
        reason: 'file-damaged',
        remedy: 'Передайте файл субтитров с репликами.',
      },
    ],
  })
})
