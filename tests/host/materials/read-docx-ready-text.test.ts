import { crc32, deflateRawSync } from 'node:zlib'

import { expect, test, vi } from 'vitest'

import { openOfficeReadyContainer } from '../../../packages/learn/src/host/materials/model/office-ready-container.ts'
import { readDocxReadyText } from '../../../packages/learn/src/host/materials/model/read-docx-ready-text.ts'

const WORD = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const MATH = 'http://schemas.openxmlformats.org/officeDocument/2006/math'
const DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006/main'
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PACKAGE_REL = 'http://schemas.openxmlformats.org/package/2006/relationships'
const OFFICE_MIME = 'application/vnd.openxmlformats'
const WORD_MIME = `${OFFICE_MIME}-officedocument.wordprocessingml`
const part = 'word/document.xml'
const contentTypes = 'http://schemas.openxmlformats.org/package/2006/content-types'
const bodyType = `<Override PartName="/word/document.xml" ContentType="${WORD_MIME}.document.main+xml"/>`
const packageTypes = (contents = bodyType) => `<Types xmlns="${contentTypes}">${contents}</Types>`
const relationships = (mode = 'Internal', target = '/word/document.xml') =>
  `<Relationships xmlns="${PACKAGE_REL}"><Relationship Id="main" Type="${REL}/officeDocument" Target="${target}" TargetMode="${mode}"/></Relationships>`
const NS = `xmlns:w="${WORD}" xmlns:m="${MATH}" xmlns:a="${DRAWING}" xmlns:r="${REL}"`
const document = (body: string) => `<w:document ${NS}><w:body>${body}</w:body></w:document>`
const paragraph = (content: string) => `<w:p><w:r><w:t>${content}</w:t></w:r></w:p>`
const paragraphStyle = (id: string, properties: string) =>
  `<w:style w:type="paragraph" w:styleId="${id}">${properties}</w:style>`
const styleOutline = (level: number) => `<w:pPr><w:outlineLvl w:val="${String(level)}"/></w:pPr>`

/**
 * Write harmless ZIP fixtures with independent offsets, sizes and checksums.
 * @param parts The synthetic XML by local archive member name.
 * @param options Options for stored XML and deliberate metadata mismatches.
 * @param options.declaredSize Substitute length written to both ZIP headers of the Word body.
 * @param options.stored Write XML without compression instead of deflating it.
 * @param options.flags Substitute ZIP flags for the Word body.
 * @returns ZIP bytes without any files or network requests.
 */
function docx(
  parts: Record<string, string>,
  options: { declaredSize?: number; stored?: boolean; flags?: number } = {},
): Buffer {
  const { declaredSize, stored = false, flags = 0 } = options
  const local: Buffer[] = []
  const index: Buffer[] = []
  let offset = 0
  let indexSize = 0
  for (const [member, xml] of Object.entries(parts)) {
    const name = Buffer.from(member)
    const text = Buffer.from(xml)
    const compressed = stored ? text : deflateRawSync(text)
    const header = Buffer.alloc(30)
    header.writeUInt32LE(0x04034b50)
    header.writeUInt16LE(20, 4)
    header.writeUInt16LE(member === part ? flags : 0, 6)
    header.writeUInt16LE(stored ? 0 : 8, 8)
    header.writeUInt32LE(crc32(text), 14)
    header.writeUInt32LE(compressed.length, 18)
    const size = member === part ? (declaredSize ?? text.length) : text.length
    header.writeUInt32LE(size, 22)
    header.writeUInt16LE(name.length, 26)
    const entry = Buffer.alloc(46)
    entry.writeUInt32LE(0x02014b50)
    entry.writeUInt16LE(20, 4)
    header.copy(entry, 6, 4, 28)
    entry.writeUInt32LE(offset, 42)
    local.push(header, name, compressed)
    index.push(entry, name)
    offset += header.length + name.length + compressed.length
    indexSize += entry.length + name.length
  }
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(index.length / 2, 8)
  end.writeUInt16LE(index.length / 2, 10)
  end.writeUInt32LE(indexSize, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...local, ...index, end])
}

const wordArchive = (parts: Record<string, string>, options?: Parameters<typeof docx>[1]) =>
  docx({ ...parts, '[Content_Types].xml': packageTypes(), '_rels/.rels': relationships() }, options)

test('reads local Word heading levels and locates each unread object without pages or recognition', () => {
  const bytes = docx({
    '[Content_Types].xml': `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="${OFFICE_MIME}-package.relationships+xml"/>
      <Override PartName="/word/document.xml" ContentType="${WORD_MIME}.document.main+xml"/>
      <Override PartName="/word/styles.xml" ContentType="${WORD_MIME}.styles+xml"/>
    </Types>`,
    '_rels/.rels': `<Relationships xmlns="${PACKAGE_REL}">
      <Relationship Id="document" Type="${REL}/officeDocument" Target="word/document.xml"/>
    </Relationships>`,
    'word/styles.xml': `<w:styles xmlns:w="${WORD}">
      ${paragraphStyle('Optics', styleOutline(0))}
      ${paragraphStyle('Screen', styleOutline(1))}
      ${paragraphStyle('CustomChild', '<w:basedOn w:val="Screen"/>')}
    </w:styles>`,
    [part]: document(`${paragraph('Вводная.')}
      <w:p><w:pPr><w:pStyle w:val="Optics"/></w:pPr><w:r><w:t>Оптика</w:t></w:r><w:r><w:t xml:space="preserve"> &amp; Light</w:t></w:r></w:p>
      <w:tbl><w:tr><w:tc>${paragraph('Hidden cell')}</w:tc></w:tr></w:tbl>
      <w:p><w:pPr><w:pStyle w:val="CustomChild"/></w:pPr><w:r><w:t>Экран</w:t></w:r></w:p>
      <w:p><w:r><w:t>Local</w:t><w:tab/><w:t>text</w:t><w:br/><w:t>only.</w:t></w:r><m:oMath><m:r><m:t>x + 7</m:t></m:r></m:oMath><w:r><w:drawing><a:blip r:link="picture"/></w:drawing></w:r></w:p>`),
    'word/_rels/document.xml.rels': `<Relationships xmlns="${PACKAGE_REL}">
      <Relationship Id="styles" Type="${REL}/styles" Target="styles.xml"/>
      <Relationship Id="picture" Type="${REL}/image" TargetMode="External" Target="https://example.invalid/fixture.png"/>
    </Relationships>`,
  })
  expect(readDocxReadyText(bytes)).toEqual({
    fragments: [
      {
        text: 'Вводная.',
        locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
        fragmentKind: 'verbatim',
        recognised: false,
        checkOriginal: false,
      },
      {
        text: 'Оптика & Light',
        locator: { kind: 'section', label: 'Оптика & Light', start: 1, end: 1 },
        fragmentKind: 'verbatim',
        recognised: false,
        checkOriginal: false,
      },
      {
        text: 'Экран\nLocal\ttext\nonly.',
        locator: { kind: 'section', label: 'Оптика & Light › Экран', start: 2, end: 2 },
        fragmentKind: 'verbatim',
        recognised: false,
        checkOriginal: false,
      },
    ],
    gaps: [
      {
        reason: 'no-recognition',
        locator: { kind: 'section', label: 'Оптика & Light', start: 1, end: 1 },
        remedy: 'Передайте таблицу текстом.',
      },
      {
        reason: 'no-recognition',
        locator: { kind: 'section', label: 'Оптика & Light › Экран', start: 2, end: 2 },
        remedy: 'Передайте формулу текстом.',
      },
      {
        reason: 'image-not-analysed',
        locator: { kind: 'section', label: 'Оптика & Light › Экран', start: 2, end: 2 },
        remedy: 'Передайте описание изображения.',
      },
    ],
  })
})

test('preserves Word paragraph boundaries and uses explicit outline rather than style-name guesses', () => {
  const first = `${'a'.repeat(999)}.`
  const second = `B${'b'.repeat(998)}.`
  const body = `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Not a heading</w:t></w:r></w:p>
    <w:tbl><w:tr><w:tc>${paragraph('Still not prose')}</w:tc></w:tr></w:tbl>
    ${paragraph('After table')}
    <w:p><w:pPr><w:outlineLvl w:val="0"/></w:pPr><w:r><w:t>Actual heading</w:t></w:r></w:p>
    ${paragraph('Duplicate')}${paragraph('Duplicate')}
    ${paragraph('c'.repeat(701))}${paragraph(`${first} ${second}`)}`
  const result = readDocxReadyText(wordArchive({ [part]: document(body) }, { stored: true }))

  expect(result.fragments.map(({ text, locator }) => [text, locator.kind])).toEqual([
    ['Not a heading', 'unknown'],
    ['After table', 'unknown'],
    ['Actual heading', 'section'],
    ['Duplicate', 'section'],
    ['Duplicate', 'section'],
    ['c'.repeat(701), 'section'],
    [first, 'section'],
    [second, 'section'],
  ])
  expect(result.gaps).toEqual([
    {
      reason: 'no-recognition',
      locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
      remedy: 'Передайте таблицу текстом.',
    },
  ])
})

const unknown = { kind: 'unknown', label: 'unknown', start: null, end: null }
const damaged = {
  fragments: [],
  gaps: [
    {
      reason: 'file-damaged',
      locator: unknown,
      remedy: 'Передайте исправленный документ Word или вставьте текст.',
    },
  ],
}

test.each<[string, Record<string, string>]>([
  ['a body without Word package metadata', {}],
  [
    'a relationship without a Word main content type',
    {
      '[Content_Types].xml': packageTypes(''),
      '_rels/.rels': relationships(),
    },
  ],
  [
    'a ContentType claim from the wrong metadata namespace',
    { '[Content_Types].xml': packageTypes().replace(contentTypes, PACKAGE_REL) },
  ],
  [
    'a main content type assigned to a different part',
    { '[Content_Types].xml': packageTypes(bodyType.replace('document.xml', 'other.xml')) },
  ],
  [
    'a main part with an incompatible document type',
    { '[Content_Types].xml': packageTypes(bodyType.replace('.document.main', '.template.main')) },
  ],
  [
    'two declarations for the Word part',
    { '[Content_Types].xml': packageTypes(bodyType.repeat(2)) },
  ],
  ['no package root relationships', { '[Content_Types].xml': packageTypes() }],
  [
    'a relationship claim from the wrong metadata namespace',
    {
      '[Content_Types].xml': packageTypes(),
      '_rels/.rels': relationships().replace(PACKAGE_REL, contentTypes),
    },
  ],
  [
    'an unrelated relationship to the Word part',
    {
      '[Content_Types].xml': packageTypes(),
      '_rels/.rels': relationships().replace('/officeDocument"', '/other"'),
    },
  ],
  [
    'a Word main content type without a local root relationship',
    {
      '[Content_Types].xml': packageTypes(),
      '_rels/.rels': relationships('External'),
    },
  ],
  [
    'a local root relationship to a different body',
    {
      '[Content_Types].xml': packageTypes(),
      '_rels/.rels': relationships('Internal', 'other.xml'),
    },
  ],
  [
    'two competing root document relationships',
    {
      '[Content_Types].xml': packageTypes(),
      '_rels/.rels': relationships().replace(
        '</Relationships>',
        `<Relationship Id="alternate" Type="${REL}/officeDocument" Target="other.xml"/></Relationships>`,
      ),
    },
  ],
])('does not present a conventional member name as Word identity: %s', (_label, metadata) => {
  expect(readDocxReadyText(docx({ ...metadata, [part]: document(paragraph('Not Word')) }))).toEqual(
    damaged,
  )
})

const boundedOut = {
  fragments: [],
  gaps: [
    {
      reason: 'file-damaged',
      locator: unknown,
      remedy: 'Документ превышает пределы чтения. Разделите его или передайте текст.',
    },
  ],
}

function withoutElapsedTime(assertion: () => void) {
  const time = vi.spyOn(performance, 'now').mockReturnValue(0)
  try {
    assertion()
  } finally {
    time.mockRestore()
  }
}

test('direct outline level overrides the style and repeated headings keep distinct section places', () => {
  const heading = `<w:p><w:pPr><w:pStyle w:val="Custom"/></w:pPr><w:r><w:t>Same title</w:t></w:r></w:p>`
  const body = `<w:p><w:pPr><w:pStyle w:val="Custom"/><w:outlineLvl w:val="9"/></w:pPr><w:r><w:t>Body override</w:t></w:r></w:p>`
  const result = readDocxReadyText(
    wordArchive({
      'word/styles.xml': `<w:styles xmlns:w="${WORD}">${paragraphStyle('Custom', styleOutline(0))}</w:styles>`,
      [part]: document(`${body}${heading}${heading}`),
    }),
  )

  expect(result.fragments.map(({ text, locator }) => [text, locator])).toEqual([
    ['Body override', unknown],
    ['Same title', { kind: 'section', label: 'Same title', start: 1, end: 1 }],
    ['Same title', { kind: 'section', label: 'Same title (2)', start: 2, end: 2 }],
  ])
})

test('only an identified paragraph style can set the default outline; foreign markers add no text', () => {
  const styles = `<w:styles xmlns:w="${WORD}">
    <w:style w:type="paragraph" w:default="1" w:styleId="Default">${styleOutline(0)}</w:style>
    <w:style w:type="character" w:default="1" w:styleId="Character">${styleOutline(1)}</w:style>
    <w:style w:type="paragraph" w:default="1">${styleOutline(2)}</w:style>
  </w:styles>`
  const body =
    '<w:p><w:pPr><w:outlineLvl w:val="12"/></w:pPr><w:r><w:t>Chapter</w:t><extra xmlns="urn:fixture"/></w:r></w:p>'
  const bytes = wordArchive({ 'word/styles.xml': styles, [part]: document(body) })
  expect(readDocxReadyText(bytes).fragments.map(({ text, locator }) => [text, locator])).toEqual([
    ['Chapter', { kind: 'section', start: 1, end: 1, label: 'Chapter' }],
  ])
})

test('an image-only document has its actual unread image gap, not invented text or a page', () => {
  const body = '<w:p><w:r><w:drawing><a:blip r:embed="image"/></w:drawing></w:r></w:p>'
  expect(readDocxReadyText(wordArchive({ [part]: document(body) }))).toEqual({
    fragments: [],
    gaps: [
      { reason: 'image-not-analysed', locator: unknown, remedy: 'Передайте описание изображения.' },
    ],
  })
})

test('an empty Word body suggests supplying ready text', () => {
  expect(readDocxReadyText(wordArchive({ [part]: document('') }))).toEqual({
    fragments: [],
    gaps: [
      {
        reason: 'file-damaged',
        locator: unknown,
        remedy: 'Передайте документ Word с готовым текстом.',
      },
    ],
  })
})

test.each([
  ['an empty file', new Uint8Array()],
  [
    'an archive missing the Word body part',
    wordArchive({ 'word/unrelated.xml': document(paragraph('Never extracted')) }),
  ],
  [
    'an incomplete XML document',
    wordArchive({ [part]: document(paragraph('Never extracted')).replace('</w:body>', '') }),
  ],
  ['an XML member with the wrong root', wordArchive({ [part]: '<not-a-word-document/>' })],
  [
    'two Word bodies without one readable authority',
    wordArchive({
      [part]: `<w:document ${NS}><w:body>${paragraph('First')}</w:body><w:body/></w:document>`,
    }),
  ],
  [
    'nested paragraphs without a valid text boundary',
    wordArchive({ [part]: document(`<w:p>${paragraph('Not a separate paragraph')}</w:p>`) }),
  ],
  [
    'a protected entry marker',
    wordArchive({ [part]: document(paragraph('Never extracted')) }, { flags: 1 }),
  ],
  [
    'a DTD even without any entity declarations',
    wordArchive({ [part]: `<!DOCTYPE w:document>${document(paragraph('Never extracted'))}` }),
  ],
  ['an undefined user entity', wordArchive({ [part]: document(paragraph('&lesson;')) })],
  [
    'an inconsistent XML encoding declaration',
    wordArchive({
      [part]: `<?xml version="1.0" encoding="UTF-16"?>${document(paragraph('Never extracted'))}`,
    }),
  ],
  [
    'an entry with an inconsistent length',
    wordArchive({ [part]: document(paragraph('Never extracted')) }, { declaredSize: 1 }),
  ],
] as const)('reports %s without returning partial text or using a fallback', (_case, bytes) => {
  expect(readDocxReadyText(bytes)).toEqual(damaged)
})

test('an incorrect ZIP checksum discards text even when the XML parses', () => {
  const bytes = wordArchive({ [part]: document(paragraph('Never extracted')) })
  const headers = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const central = headers.getUint32(bytes.length - 6, true)
  const wrongChecksum = (headers.getUint32(14, true) + 1) >>> 0
  headers.setUint32(14, wrongChecksum, true)
  headers.setUint32(central + 16, wrongChecksum, true)
  expect(readDocxReadyText(bytes)).toEqual(damaged)
})

test('a circular style inheritance cannot assign an invented heading level', () => {
  const styles = `<w:styles xmlns:w="${WORD}">
    ${paragraphStyle('First', '<w:basedOn w:val="Second"/>')}
    ${paragraphStyle('Second', '<w:basedOn w:val="First"/>')}
  </w:styles>`
  const body =
    '<w:p><w:pPr><w:pStyle w:val="First"/></w:pPr><w:r><w:t>Never extracted</w:t></w:r></w:p>'
  expect(
    readDocxReadyText(wordArchive({ 'word/styles.xml': styles, [part]: document(body) })),
  ).toEqual(damaged)
})

test('bounds an acyclic chain of paragraph styles before applying its final heading level', () => {
  const styles = Array.from({ length: 65 }, (_, i) =>
    paragraphStyle(
      `Style${String(i)}`,
      i === 64 ? styleOutline(0) : `<w:basedOn w:val="Style${String(i + 1)}"/>`,
    ),
  )
  const body =
    '<w:p><w:pPr><w:pStyle w:val="Style0"/></w:pPr><w:r><w:t>Never extracted</w:t></w:r></w:p>'
  const bytes = wordArchive({
    'word/styles.xml': `<w:styles xmlns:w="${WORD}">${styles.join('')}</w:styles>`,
    [part]: document(body),
  })
  expect(readDocxReadyText(bytes)).toEqual(boundedOut)
})

test('bounds the text retained for one Word paragraph before splitting it', () => {
  const text = 'a'.repeat(131_073)
  expect(readDocxReadyText(wordArchive({ [part]: document(paragraph(text)) }))).toEqual(boundedOut)
})

test('enforces the expanded part limit on actual bytes despite both ZIP headers claiming the limit', () => {
  const padding = ' '.repeat(4 * 1024 * 1024)
  const body = `${paragraph('Never extracted')}<!--${padding}-->`
  const bytes = wordArchive({ [part]: document(body) }, { declaredSize: 4 * 1024 * 1024 })

  withoutElapsedTime(() => {
    expect(readDocxReadyText(bytes)).toEqual(boundedOut)
  })
})

test('bounds deliberately deep local markup without returning preceding ready text', () => {
  const nested = `${'<w:sdt>'.repeat(65)}${'</w:sdt>'.repeat(65)}`
  expect(
    readDocxReadyText(
      wordArchive({ [part]: document(`${paragraph('Never extracted')}${nested}`) }),
    ),
  ).toEqual(boundedOut)
})

test('bounds expanded labels when many paragraphs share a long heading', () => {
  const heading = `<w:p>${styleOutline(0)}<w:r><w:t>${'Heading '.repeat(130)}</w:t></w:r></w:p>`
  const body = `${heading}${paragraph('Lesson.').repeat(540)}`
  expect(readDocxReadyText(wordArchive({ [part]: document(body) }))).toEqual(boundedOut)
})

test('bounds emitted labels when a single Word paragraph splits into many sentences', () => {
  const heading = `<w:p>${styleOutline(0)}<w:r><w:t>${'Heading '.repeat(130)}</w:t></w:r></w:p>`
  const body = `${heading}${paragraph('Lesson. '.repeat(1_500))}`
  expect(readDocxReadyText(wordArchive({ [part]: document(body) }))).toEqual(boundedOut)
})

test.each([
  [
    'too many ordinary members',
    () => Object.fromEntries(Array.from({ length: 4_097 }, (_, i) => [`p${String(i)}`, ''])),
  ],
  ['an overly long member name', () => ({ ['p'.repeat(1_025)]: '<part/>' })],
])('bounds ZIP catalog work with %s even without opening members', (_label, parts) => {
  const bytes = docx(parts(), { stored: true })
  withoutElapsedTime(() => {
    expect(() => openOfficeReadyContainer(bytes)).toThrow(
      expect.objectContaining({ kind: 'limit' }),
    )
  })
})

test('charges XML attributes as well as opening tags, including ignored ones', () => {
  const xml = (child: string) => `<root>${child.repeat(100_000)}</root>`
  const bytes = docx({ 'tags.xml': xml('<p/>'), 'attrs.xml': xml('<p v=""/>') }, { stored: true })
  withoutElapsedTime(() => {
    const office = openOfficeReadyContainer(bytes)
    expect(office.readXml('tags.xml', {})).toBe(true)
    expect(() => office.readXml('attrs.xml', {})).toThrow(
      expect.objectContaining({ kind: 'limit' }),
    )
  })
})

test('the Office handoff shares one expanded-byte budget across distinct otherwise valid XML parts', () => {
  const partXml = `<part><!--${' '.repeat(3 * 1024 * 1024)}--></part>`
  const bytes = docx({ 'one.xml': partXml, 'two.xml': partXml, 'three.xml': partXml })
  withoutElapsedTime(() => {
    const office = openOfficeReadyContainer(bytes)
    expect(office.readXml('not-in-the-archive.xml', {})).toBe(false)
    expect(office.readXml('one.xml', {})).toBe(true)
    expect(office.readXml('two.xml', {})).toBe(true)
    expect(() => office.readXml('three.xml', {})).toThrow(
      expect.objectContaining({ kind: 'limit' }),
    )
  })
})

test('refuses a Word read whose deadline elapsed during catalog admission', () => {
  const bytes = wordArchive({ [part]: document(paragraph('Never extracted')) })
  const time = vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValue(2_001)
  try {
    expect(readDocxReadyText(bytes)).toEqual(boundedOut)
  } finally {
    time.mockRestore()
  }
})

test('checks the same deadline during XML reading after accepting the archive catalog', () => {
  const xml = `<root><!--${' '.repeat(4_096)}--><never-reached/></root>`
  const bytes = docx({ 'part.xml': xml }, { stored: true })
  const time = vi.spyOn(performance, 'now').mockReturnValue(0)
  const observed: string[] = []
  try {
    const office = openOfficeReadyContainer(bytes)
    expect(() =>
      office.readXml('part.xml', {
        open(tag) {
          observed.push(tag.local)
          time.mockReturnValue(2_001)
        },
      }),
    ).toThrow(expect.objectContaining({ kind: 'limit' }))
    expect(observed).toEqual(['root'])
  } finally {
    time.mockRestore()
  }
})

test('a conventional archive may carry a catalog comment and a local data descriptor', () => {
  const encoding = 'UTF-8'
  const xml = `<?xml version="1.0" encoding="${encoding}"?><part>Lesson.</part>`
  const archive = docx({ 'lesson.xml': xml }, { stored: true })
  const index = archive.readUInt32LE(archive.length - 6)
  const descriptor = Buffer.alloc(16)
  descriptor.writeUInt32LE(0x08074b50)
  archive.copy(descriptor, 4, 14, 26)
  archive.fill(0, 14, 26)
  archive.writeUInt16LE(8, 6)
  archive.writeUInt16LE(8, index + 8)
  archive.writeUInt32LE(index + descriptor.length, archive.length - 6)
  const comment = Buffer.alloc(300, 'c')
  // A marker inside ordinary comment bytes is not an ending record without its advertised length.
  comment.writeUInt32LE(0x06054b50, 80)
  archive.writeUInt16LE(comment.length, archive.length - 2)
  const bytes = Buffer.concat([
    archive.subarray(0, index),
    descriptor,
    archive.subarray(index),
    comment,
  ])
  const office = openOfficeReadyContainer(bytes)
  const content: string[] = []
  expect(office.readXml('lesson.xml', { text: (text) => content.push(text) })).toBe(true)
  expect(content).toEqual(['Lesson.'])
})

test.each<[string, (archive: Buffer, end: number, index: number) => void]>([
  ['a split archive', (bytes, end) => bytes.writeUInt16LE(1, end + 4)],
  ['contradictory entry counts', (bytes, end) => bytes.writeUInt16LE(0, end + 8)],
  ['an inconsistent catalog length', (bytes, end) => bytes.writeUInt32LE(0, end + 12)],
  ['a missing catalog member header', (bytes, _end, index) => bytes.writeUInt32LE(0, index)],
  [
    'a member assigned to a different disk',
    (bytes, _end, index) => bytes.writeUInt16LE(1, index + 34),
  ],
  [
    'member metadata extending past the catalog',
    (bytes, _end, index) => bytes.writeUInt16LE(200, index + 30),
  ],
  ['unaccounted catalog entries', (bytes, end) => bytes.writeUInt32LE(0, end + 8)],
])('rejects %s at the catalog boundary', (_label, damage) => {
  const bytes = docx({ 'lesson.xml': '<part/>' }, { stored: true })
  const end = bytes.length - 22
  const index = bytes.readUInt32LE(end + 16)
  damage(bytes, end, index)
  expect(() => openOfficeReadyContainer(bytes)).toThrow(
    expect.objectContaining({ kind: 'invalid' }),
  )
})

test('an ambiguous ZIP name cannot select either local member', () => {
  const bytes = docx({ 'one.xml': '<one/>', 'two.xml': '<two/>' }, { stored: true })
  const index = bytes.readUInt32LE(bytes.length - 6)
  const secondName = index + 46 + Buffer.byteLength('one.xml') + 46
  bytes.write('one.xml', secondName)
  expect(() => openOfficeReadyContainer(bytes)).toThrow(
    expect.objectContaining({ kind: 'invalid' }),
  )
})

test.each<[string, (archive: Buffer, index: number) => void]>([
  ['a missing local entry header', (bytes) => bytes.writeUInt32LE(0)],
  ['conflicting local and catalog flags', (bytes) => bytes.writeUInt16LE(0x0800, 6)],
  ['conflicting local and catalog checksums', (bytes) => bytes.writeUInt32LE(0, 14)],
  ['a local payload extending into the catalog', (bytes) => bytes.writeUInt16LE(1, 28)],
  ['conflicting local and catalog names', (bytes) => bytes.write('otherx.xml', 30)],
  [
    'an unsupported compression method',
    (bytes, index) => {
      bytes.writeUInt16LE(99, 8)
      bytes.writeUInt16LE(99, index + 10)
    },
  ],
])('rejects %s before handing its bytes to the XML visitor', (_label, damage) => {
  const bytes = docx({ 'lesson.xml': '<part/>' }, { stored: true })
  damage(bytes, bytes.readUInt32LE(bytes.length - 6))
  const office = openOfficeReadyContainer(bytes)
  expect(() => office.readXml('lesson.xml', {})).toThrow(
    expect.objectContaining({ kind: 'invalid' }),
  )
})

test('selected XML requires well-formed UTF-8 bytes even with matching ZIP metadata', () => {
  const bytes = docx({ 'lesson.xml': 'x' }, { stored: true })
  const payload = 30 + Buffer.byteLength('lesson.xml')
  bytes[payload] = 0xff
  const checksum = crc32(bytes.subarray(payload, payload + 1))
  bytes.writeUInt32LE(checksum, 14)
  bytes.writeUInt32LE(checksum, bytes.readUInt32LE(bytes.length - 6) + 16)
  const office = openOfficeReadyContainer(bytes)
  expect(() => office.readXml('lesson.xml', {})).toThrow(
    expect.objectContaining({ kind: 'invalid' }),
  )
})

test('bounds the declared size of a selected member before expansion', () => {
  const bytes = wordArchive(
    { [part]: document(paragraph('Not read')) },
    { declaredSize: 4_194_305 },
  )
  expect(readDocxReadyText(bytes)).toEqual(boundedOut)
})

test('bounds the memory presented to the archive reader before looking for a catalog', () => {
  const bytes = new Uint8Array(67_108_865)
  expect(() => openOfficeReadyContainer(bytes)).toThrow(expect.objectContaining({ kind: 'limit' }))
})
