import { expect, test } from 'vitest'

import { readMaterialText } from '../../../packages/learn/src/host/materials/model/read-material-text.ts'

test('reads ready text before and within a section from strict UTF-8 bytes', () => {
  const bytes = new TextEncoder().encode('Вводная.\r\n\r\n# Оптика\r\nРассеяние.')

  expect(readMaterialText(bytes)).toEqual({
    fragments: [
      {
        text: 'Вводная.',
        locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
        fragmentKind: 'verbatim',
        recognised: false,
        checkOriginal: false,
      },
      {
        text: '# Оптика\nРассеяние.',
        locator: { kind: 'section', label: 'Оптика', start: 1, end: 1 },
        fragmentKind: 'verbatim',
        recognised: false,
        checkOriginal: false,
      },
    ],
    gaps: [],
  })
})

test.each([
  ['UTF-8 BOM', [0xef, 0xbb, 0xbf, 0xd0, 0xaf]],
  ['UTF-16LE BOM', [0xff, 0xfe, 0x2f, 0x04]],
  ['UTF-16BE BOM', [0xfe, 0xff, 0x04, 0x2f]],
])('uses %s without including the mark in the text', (_encoding, bytes) => {
  expect(readMaterialText(Uint8Array.from(bytes))).toMatchObject({
    fragments: [{ text: 'Я', locator: { kind: 'unknown' } }],
    gaps: [],
  })
})

test('decodes Windows-1251 only when almost all non-ASCII characters are lowercase Russian', () => {
  const bytes = Uint8Array.from([
    0xce, 0xe1, 0xf3, 0xf7, 0xe5, 0xed, 0xe8, 0xe5, 0x20, 0xe8, 0x20, 0xea, 0xf3, 0xf0, 0xf1,
  ])
  expect(readMaterialText(bytes)).toMatchObject({
    fragments: [{ text: 'Обучение и курс', recognised: false }],
    gaps: [],
  })
})

test.each([
  ['a legacy encoding with too little Cyrillic', [0x63, 0x61, 0x66, 0xe9, 0xe7, 0xa9, 0xa3]],
  ['an invalid UTF-8 sequence after its BOM', [0xef, 0xbb, 0xbf, 0xe0, 0xe1, 0xe2]],
  ['an invalid UTF-16 sequence after its BOM', [0xff, 0xfe, 0xac]],
  ['NUL-padded bytes without a known BOM', [0x41, 0, 0x42, 0]],
])('reports %s as unsupported and offers the UTF-8 remedy', (_case, bytes) => {
  expect(readMaterialText(Uint8Array.from(bytes))).toEqual({
    fragments: [],
    gaps: [
      {
        reason: 'format-unsupported',
        locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
        remedy: 'Сохраните файл в UTF-8 и передайте его снова.',
      },
    ],
  })
})

test.each(['', ' \r\n\t'])('reports empty ready text as unread: %j', (text) => {
  expect(readMaterialText(new TextEncoder().encode(text))).toEqual({
    fragments: [],
    gaps: [
      {
        reason: 'file-damaged',
        locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
        remedy: 'Передайте непустой текстовый файл.',
      },
    ],
  })
})
