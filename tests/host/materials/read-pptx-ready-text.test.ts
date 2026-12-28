import { crc32 } from 'node:zlib'

import { expect, test } from 'vitest'

import { readPptxReadyText } from '../../../packages/learn/src/host/materials/model/read-pptx-ready-text.ts'

const OFFICE_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PACKAGE_REL = 'http://schemas.openxmlformats.org/package/2006/relationships'
const CONTENT_TYPES = 'http://schemas.openxmlformats.org/package/2006/content-types'
const MIME = 'application/vnd.openxmlformats-officedocument.presentationml'
const NS = `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"
  xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
  xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:r="${OFFICE_REL}"
  xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"`

/**
 * Write a tiny synthetic archive with stored UTF-8 members and independent ZIP metadata.
 * @param parts The exact local members; omitted members stay absent.
 * @returns Ready fixture bytes; never starts Office or opens a linked part.
 */
function archive(parts: Record<string, string>) {
  const contents: Buffer[] = []
  const catalog: Buffer[] = []
  let offset = 0
  let catalogSize = 0
  for (const [member, xml] of Object.entries(parts)) {
    const name = Buffer.from(member)
    const text = Buffer.from(xml)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50)
    local.writeUInt16LE(20, 4)
    local.writeUInt32LE(crc32(text), 14)
    local.writeUInt32LE(text.length, 18)
    local.writeUInt32LE(text.length, 22)
    local.writeUInt16LE(name.length, 26)
    const entry = Buffer.alloc(46)
    entry.writeUInt32LE(0x02014b50)
    entry.writeUInt16LE(20, 4)
    local.copy(entry, 6, 4, 28)
    entry.writeUInt32LE(offset, 42)
    contents.push(local, name, text)
    catalog.push(entry, name)
    offset += local.length + name.length + text.length
    catalogSize += entry.length + name.length
  }
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(catalog.length / 2, 8)
  end.writeUInt16LE(catalog.length / 2, 10)
  end.writeUInt32LE(catalogSize, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...contents, ...catalog, end])
}

const relationships = (links: string) =>
  `<Relationships xmlns="${PACKAGE_REL}">${links}</Relationships>`
const rel = (id: string, type: string, target: string, mode = '') =>
  `<Relationship Id="${id}" Type="${OFFICE_REL}/${type}" Target="${target}" ${mode}/>`
const mainType = `<Override PartName="/ppt/presentation.xml" ContentType="${MIME}.presentation.main+xml"/>`
const ids = (...slideIds: string[]) =>
  `<p:sldIdLst>${slideIds.map((id, index) => `<p:sldId id="${String(256 + index)}" r:id="${id}"/>`).join('')}</p:sldIdLst>`
const presentation = (list: string) => `<p:presentation ${NS}>${list}</p:presentation>`
const deck = (list: string, links: string, parts: Record<string, string>) =>
  archive({
    '[Content_Types].xml': `<Types xmlns="${CONTENT_TYPES}">${mainType}</Types>`,
    '_rels/.rels': relationships(rel('main', 'officeDocument', 'ppt/presentation.xml')),
    'ppt/presentation.xml': presentation(list),
    'ppt/_rels/presentation.xml.rels': relationships(links),
    ...parts,
  })

const drawable = (root: 'sld' | 'notes', shapes: string) =>
  `<p:${root} ${NS}><p:cSld><p:spTree>${shapes}</p:spTree></p:cSld></p:${root}>`
const para = (text: string) => `<a:p><a:r><a:t>${text}</a:t></a:r></a:p>`
const shape = (text: string, placeholder?: string) =>
  `<p:sp><p:nvSpPr><p:nvPr>${placeholder ? `<p:ph type="${placeholder}"/>` : ''}</p:nvPr></p:nvSpPr><p:txBody>${text}</p:txBody></p:sp>`
const damaged = 'Передайте исправленную презентацию PowerPoint или вставьте текст.'
const notesDamaged = 'Передайте исправленную презентацию PowerPoint или вставьте заметки.'
const bounded = 'Презентация превышает пределы чтения. Разделите её или передайте текст.'
const empty = 'Передайте презентацию PowerPoint с готовым текстом.'
const unknown = { kind: 'unknown', label: 'unknown', start: null, end: null }
const first = { kind: 'page', label: 'Слайд 1', start: 1, end: 1 }

test('reads deck-order slide text and actual notes, with separate unread objects', () => {
  const bytes = deck(
    ids('second', 'first'),
    rel('first', 'slide', 'slides/slide1.xml') +
      rel('second', 'slide', '/ppt/slides/slide2.xml', 'TargetMode="Internal"'),
    {
      'ppt/slides/slide1.xml': drawable('sld', shape(para('Без заметок.'))),
      'ppt/slides/slide2.xml': drawable(
        'sld',
        `${shape('<a:p><a:r><a:t>Оптика</a:t></a:r><a:r><a:t> &amp; Light</a:t></a:r></a:p>', 'title')}
      ${shape(para('Линза.'))}
      <p:graphicFrame><a:graphic><a:graphicData><a:tbl><a:tr><a:tc><a:txBody>${para('Hidden cell')}</a:txBody></a:tc></a:tr></a:tbl></a:graphicData></a:graphic></p:graphicFrame>
      ${shape('<a:p><a:r><a:t>До</a:t></a:r><mc:AlternateContent><mc:Choice Requires="m"><m:oMathPara><m:oMath><m:r><m:t>x + 7</m:t></m:r></m:oMath></m:oMathPara></mc:Choice><mc:Fallback><a:blip r:embed="preview"/></mc:Fallback></mc:AlternateContent><a:r><a:t>после</a:t></a:r><a:br/><a:r><a:t>Строка.</a:t></a:r></a:p>')}
      <p:pic><p:blipFill><a:blip r:link="picture"/></p:blipFill></p:pic>`,
      ),
      'ppt/slides/_rels/slide2.xml.rels': relationships(
        rel('picture', 'image', 'image.png', 'TargetMode="External"') +
          rel('заметки·4', 'notesSlide', '../notesSlides/notesSlide4.xml'),
      ),
      'ppt/notesSlides/notesSlide4.xml': drawable(
        'notes',
        `${shape(para('Page 47'), 'sldNum')}
      ${shape(para('Заметка 1.') + para('Note 2.'), 'body')}${shape(para('Template footer'), 'ftr')}`,
      ),
      'ppt/notesSlides/notesSlide1.xml': drawable('notes', shape(para('Unreferenced'), 'body')),
    },
  )
  const second = { kind: 'page', label: 'Слайд 2', start: 2, end: 2 }
  const verbatim = { fragmentKind: 'verbatim', recognised: false, checkOriginal: false }
  expect(readPptxReadyText(bytes)).toEqual({
    pageCount: 2,
    fragments: [
      { ...verbatim, locator: first, text: 'Оптика & Light\nЛинза.' },
      { ...verbatim, locator: first, text: 'До после\nСтрока.' },
      { ...verbatim, locator: first, text: 'Заметка 1.\n\nNote 2.' },
      { ...verbatim, locator: second, text: 'Без заметок.' },
    ],
    gaps: [
      { locator: first, reason: 'no-recognition', remedy: 'Передайте таблицу текстом.' },
      { locator: first, reason: 'no-recognition', remedy: 'Передайте формулу текстом.' },
      { locator: first, reason: 'image-not-analysed', remedy: 'Передайте описание изображения.' },
    ],
  })
})

test('preserves verified slides and separates unread local slides from unread notes', () => {
  const bytes = deck(
    ids('external', 'missing', 'good', 'broken', 'later'),
    [
      rel('external', 'slide', 'slides/slide2.xml', 'TargetMode="External"'),
      rel('missing', 'slide', 'slides/slide3.xml'),
      rel('good', 'slide', 'slides/./slide2.xml'),
      rel('broken', 'slide', 'slides/slide4.xml'),
      rel('later', 'slide', 'slides/slide5.xml'),
    ].join(''),
    {
      'ppt/slides/slide2.xml': drawable('sld', shape(para('Слайд с потерянными заметками.'))),
      'ppt/slides/_rels/slide2.xml.rels': relationships(
        rel('note', 'notesSlide', '../notesSlides/missing.xml'),
      ),
      'ppt/slides/slide4.xml': drawable('sld', shape(para('Partially parsed text.'))) + '<unclosed',
      'ppt/slides/slide5.xml': drawable('sld', shape(para('Последний слайд.'))),
    },
  )
  const outcome = readPptxReadyText(bytes)
  expect(outcome.pageCount).toBe(5)
  expect(outcome.fragments.map(({ text, locator }) => [text, locator.label])).toEqual([
    ['Слайд с потерянными заметками.', 'Слайд 3'],
    ['Последний слайд.', 'Слайд 5'],
  ])
  expect(
    outcome.gaps.map(({ reason, locator, remedy }) => [reason, locator.label, remedy]),
  ).toEqual([
    [
      'file-damaged',
      'Слайд 1',
      'Передайте исправленную презентацию PowerPoint или вставьте текст.',
    ],
    [
      'file-damaged',
      'Слайд 2',
      'Передайте исправленную презентацию PowerPoint или вставьте текст.',
    ],
    [
      'file-damaged',
      'Слайд 3',
      'Передайте исправленную презентацию PowerPoint или вставьте заметки.',
    ],
    [
      'file-damaged',
      'Слайд 4',
      'Передайте исправленную презентацию PowerPoint или вставьте текст.',
    ],
  ])
})

test('refuses emitted sentence amplification before returning any partial output', () => {
  const paragraph = para('Fact. '.repeat(18_000))
  const bytes = deck(
    ids('safe', 'many'),
    rel('safe', 'slide', 'safe.xml') + rel('many', 'slide', 'many.xml'),
    {
      'ppt/safe.xml': drawable('sld', shape(para('Accepted before the limit.'))),
      'ppt/many.xml': drawable('sld', shape(paragraph + paragraph)),
    },
  )
  expect(readPptxReadyText(bytes)).toEqual({
    pageCount: 2,
    fragments: [],
    gaps: [{ reason: 'file-damaged', locator: unknown, remedy: bounded }],
  })
})

test.each([
  [
    'declared as a template',
    {
      '[Content_Types].xml': `<Types xmlns="${CONTENT_TYPES}">${mainType.replace('.presentation.main', '.template.main')}</Types>`,
    },
  ],
  [
    'not declared',
    {
      '[Content_Types].xml': `<Types xmlns="${CONTENT_TYPES}"><Override PartName="/ppt/other.xml" ContentType="${MIME}.slide+xml"/></Types>`,
    },
  ],
  [
    'two declarations',
    { '[Content_Types].xml': `<Types xmlns="${CONTENT_TYPES}">${mainType.repeat(2)}</Types>` },
  ],
  [
    'wrong metadata root',
    { '[Content_Types].xml': `<NotTypes xmlns="${CONTENT_TYPES}">${mainType}</NotTypes>` },
  ],
  [
    'no package relationship',
    { '_rels/.rels': relationships(rel('lookalike', 'slide', 'ppt/presentation.xml')) },
  ],
  [
    'external package relationship',
    {
      '_rels/.rels': relationships(
        rel('main', 'officeDocument', '/ppt/presentation.xml', 'TargetMode="External"'),
      ),
    },
  ],
  [
    'ambiguous package relationship',
    {
      '_rels/.rels': relationships(
        rel('main', 'officeDocument', '/ppt/presentation.xml') +
          rel('alternative', 'officeDocument', 'ppt/presentation.xml'),
      ),
    },
  ],
  [
    'package relationship without an ID',
    {
      '_rels/.rels': relationships(
        rel('main', 'officeDocument', 'ppt/presentation.xml').replace(' Id="main"', ''),
      ),
    },
  ],
  [
    'package relationship with a malformed ID',
    { '_rels/.rels': relationships(rel('not an ID', 'officeDocument', 'ppt/presentation.xml')) },
  ],
  [
    'package relationship ID shared with an unrelated relationship',
    {
      '_rels/.rels': relationships(
        rel('main', 'officeDocument', 'ppt/presentation.xml') + rel('main', 'image', 'image.png'),
      ),
    },
  ],
  [
    'wrong main root',
    { 'ppt/presentation.xml': drawable('sld', shape(para('Not a presentation list.'))) },
  ],
  ['two slide lists', { 'ppt/presentation.xml': presentation(ids('one') + ids('one')) }],
] satisfies [string, Record<string, string>][])(
  'does not prove a deck count when %s',
  (_case, overrides) => {
    const bytes = deck(ids('one'), rel('one', 'slide', 'one.xml'), {
      'ppt/one.xml': drawable('sld', shape(para('Not proven ready.'))),
      ...overrides,
    })
    expect(readPptxReadyText(bytes)).toEqual({
      pageCount: null,
      fragments: [],
      gaps: [{ reason: 'file-damaged', locator: unknown, remedy: damaged }],
    })
  },
)

test('reports unusable relationship slots without assigning text from an unrelated part', () => {
  const count = ids(
    'same',
    'again',
    'duplicate',
    'missing-target',
    'too-long',
    'query',
    'misplaced',
    'bad-path',
    'wrong-type',
    'other',
    'missing-id',
  ).replace(' r:id="missing-id"', '')
  const target = 'slides/common.xml'
  const links = [
    rel('same', 'slide', target),
    rel('again', 'slide', target),
    rel('duplicate', 'slide', target),
    rel('duplicate', 'slide', 'slides/other.xml'),
    rel('missing-target', 'slide', '').replace(' Target=""', ''),
    rel('too-long', 'slide', `${'long'.repeat(257)}.xml`),
    rel('query', 'slide', `${target}?preview=1`),
    rel('misplaced', 'slide', '../../slide.xml'),
    rel('bad-path', 'slide', 'slides//common.xml'),
    rel('wrong-type', 'slideLayout', target),
    rel('other', 'slide', 'slides/other.xml'),
    rel('discarded', 'slide', 'slides/other.xml').replace(' Id="discarded"', ''),
  ].join('')
  const result = readPptxReadyText(
    deck(count, links, {
      'ppt/slides/common.xml': drawable('sld', shape(para('Один.'))),
      'ppt/slides/other.xml': drawable('sld', shape(para('Десять.'))),
    }),
  )
  expect(result.pageCount).toBe(11)
  expect(result.fragments.map(({ text, locator }) => [text, locator.start])).toEqual([
    ['Один.', 1],
    ['Десять.', 10],
  ])
  expect(result.gaps.map(({ reason, locator }) => [reason, locator.start])).toEqual([
    ['file-damaged', 2],
    ['file-damaged', 3],
    ['file-damaged', 4],
    ['file-damaged', 5],
    ['file-damaged', 6],
    ['file-damaged', 7],
    ['file-damaged', 8],
    ['file-damaged', 9],
    ['file-damaged', 11],
  ])
})

test('a malformed presentation relationship list leaves every proven slot unread', () => {
  const result = readPptxReadyText(
    deck(ids('one'), '', {
      'ppt/_rels/presentation.xml.rels': `<NotRelationships xmlns="${PACKAGE_REL}">${rel('one', 'slide', 'one.xml')}</NotRelationships>`,
      'ppt/one.xml': drawable('sld', shape(para('Not related.'))),
    }),
  )
  expect(result).toEqual({
    pageCount: 1,
    fragments: [],
    gaps: [{ reason: 'file-damaged', locator: first, remedy: damaged }],
  })
})

test.each([
  ['external', rel('notes', 'notesSlide', 'notes.xml', 'TargetMode="External"'), {}],
  [
    'multiple',
    rel('notes', 'notesSlide', 'notes.xml') + rel('second', 'notesSlide', 'second.xml'),
    {},
  ],
  ['without an ID', rel('notes', 'notesSlide', 'notes.xml').replace(' Id="notes"', ''), {}],
  ['with a malformed ID', rel('1notes', 'notesSlide', 'notes.xml'), {}],
  [
    'sharing an ID with a different relationship',
    rel('notes', 'image', 'image.png') + rel('notes', 'notesSlide', 'notes.xml'),
    {},
  ],
  [
    'wrong root',
    rel('notes', 'notesSlide', 'notes.xml'),
    { 'ppt/notes.xml': drawable('sld', shape(para('Not a notes body.'))) },
  ],
  [
    'without a shape tree',
    rel('notes', 'notesSlide', 'notes.xml'),
    { 'ppt/notes.xml': `<p:notes ${NS}/>` },
  ],
  [
    'with an unaccepted document type',
    rel('notes', 'notesSlide', 'notes.xml'),
    {
      'ppt/notes.xml':
        '<!DOCTYPE p:notes>' + drawable('notes', shape(para('Not accepted.'), 'body')),
    },
  ],
] satisfies [string, string, Record<string, string>][])(
  'keeps the slide when its notes relationship is %s',
  (_case, noteLinks, parts) => {
    const result = readPptxReadyText(
      deck(ids('one'), rel('one', 'slide', 'one.xml'), {
        'ppt/one.xml': drawable('sld', shape(para('Совет.'))),
        'ppt/_rels/one.xml.rels': relationships(noteLinks),
        'ppt/notes.xml': drawable('notes', shape(para('This part is not admitted.'), 'body')),
        ...parts,
      }),
    )
    expect(result.pageCount).toBe(1)
    expect(result.fragments.map(({ text }) => text)).toEqual(['Совет.'])
    expect(result.gaps).toEqual([{ reason: 'file-damaged', locator: first, remedy: notesDamaged }])
  },
)

test('distinguishes no slides, a blank slide, and an unread image-only slide', () => {
  expect(readPptxReadyText(deck('', '', {}))).toEqual({
    pageCount: 0,
    fragments: [],
    gaps: [{ reason: 'blank-or-damaged', locator: unknown, remedy: empty }],
  })
  const result = readPptxReadyText(
    deck(
      ids('blank', 'image'),
      rel('blank', 'slide', 'blank.xml') + rel('image', 'slide', 'image.xml'),
      {
        'ppt/blank.xml': drawable('sld', shape(para('  '))),
        'ppt/image.xml': drawable(
          'sld',
          '<p:pic><p:blipFill><a:blip r:embed="local"/></p:blipFill></p:pic>',
        ),
      },
    ),
  )
  expect(result).toEqual({
    pageCount: 2,
    fragments: [],
    gaps: [
      { reason: 'blank-or-damaged', locator: first, remedy: empty },
      {
        reason: 'image-not-analysed',
        locator: { kind: 'page', label: 'Слайд 2', start: 2, end: 2 },
        remedy: 'Передайте описание изображения.',
      },
    ],
  })
})

test('bounds one presentation paragraph before segmentation', () => {
  const result = readPptxReadyText(
    deck(ids('one'), rel('one', 'slide', 'one.xml'), {
      'ppt/one.xml': drawable('sld', shape(para('a'.repeat(131_073)))),
    }),
  )
  expect(result).toEqual({
    pageCount: 1,
    fragments: [],
    gaps: [{ reason: 'file-damaged', locator: unknown, remedy: bounded }],
  })
})

test('does not infer a deck from orphaned slides when the declared main part is absent', () => {
  expect(
    readPptxReadyText(
      archive({
        '[Content_Types].xml': `<Types xmlns="${CONTENT_TYPES}">${mainType}</Types>`,
        '_rels/.rels': relationships(rel('main', 'officeDocument', 'ppt/presentation.xml')),
        'ppt/slide.xml': drawable('sld', shape(para('Orphaned slide.'))),
      }),
    ),
  ).toEqual({
    pageCount: null,
    fragments: [],
    gaps: [{ reason: 'file-damaged', locator: unknown, remedy: damaged }],
  })
})

test('ignores ambiguous shape trees and keeps cached field and grouped shape text in order', () => {
  const grouped = `<p:grpSp>${shape(para('Заголовок') + para('Вторая строка'), 'ctrTitle')}</p:grpSp>`
  const field = shape(
    '<a:p><a:fld id="local"><a:t>2026</a:t></a:fld><a:extLst><a:t>Not a text run</a:t></a:extLst></a:p>',
  )
  const nested = drawable('sld', shape(`<p:grpSp>${shape(para('Detached shape.'))}</p:grpSp>`))
  const duplicate = drawable('sld', shape(para('Not proven.'))).replace(
    '</p:cSld>',
    '<p:spTree/></p:cSld>',
  )
  const result = readPptxReadyText(
    deck(
      ids('good', 'nested', 'duplicate'),
      [
        rel('good', 'slide', 'good.xml'),
        rel('nested', 'slide', 'nested.xml'),
        rel('duplicate', 'slide', 'duplicate.xml'),
      ].join(''),
      {
        'ppt/good.xml': drawable('sld', grouped + field),
        'ppt/nested.xml': nested,
        'ppt/duplicate.xml': duplicate,
      },
    ),
  )
  expect(result.pageCount).toBe(3)
  expect(result.fragments.map(({ text, locator }) => [text, locator.label])).toEqual([
    ['Заголовок\nВторая строка\n\n2026', 'Слайд 1'],
  ])
  expect(result.gaps.map(({ reason, locator }) => [reason, locator.label])).toEqual([
    ['file-damaged', 'Слайд 2'],
    ['file-damaged', 'Слайд 3'],
  ])
})
