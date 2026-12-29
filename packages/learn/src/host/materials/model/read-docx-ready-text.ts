import type { SaxesTagNS } from 'saxes'

import {
  OfficeContainerError,
  type OfficeReadyInput,
  type openOfficeReadyContainer,
  proveOfficeReadyInput,
} from './office-ready-container.ts'
import { unreadTextFile } from './read-material-text.ts'
import {
  fragmentReadyBlocks,
  type MaterialExtraction,
  type ReadyBlock,
  sectionLocator,
  UNKNOWN_PLACE,
} from './ready-fragments.ts'

// Read the conventional transitional Word body and styles; this adapter is not a layout engine.
const WORD = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const MATH = 'http://schemas.openxmlformats.org/officeDocument/2006/math'
const DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006/main'
const VML = 'urn:schemas-microsoft-com:vml'
const CONTENT_TYPES = 'http://schemas.openxmlformats.org/package/2006/content-types'
const RELATIONSHIPS = 'http://schemas.openxmlformats.org/package/2006/relationships'
const OFFICE_DOCUMENT =
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument'
const WORD_MAIN_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'
const DOCUMENT_PART = 'word/document.xml'
const DOCUMENT_PART_NAME = `/${DOCUMENT_PART}`
const BODY_LEVEL = 9
const MAX_STYLE_CHAIN = 64
const MAX_LABEL_UNITS = 512 * 1_024
const MAX_PARAGRAPH_UNITS = 128 * 1_024
const MAX_PROJECTED_BYTES = 8 * 1_024 * 1_024
const PROJECTED_RECORD_OVERHEAD = 256
const MAX_JSON_BYTES_PER_UNIT = 6

const OBJECT_GAPS = {
  table: { reason: 'no-recognition', remedy: 'Передайте таблицу текстом.' },
  formula: { reason: 'no-recognition', remedy: 'Передайте формулу текстом.' },
  image: { reason: 'image-not-analysed', remedy: 'Передайте описание изображения.' },
} as const

type ObjectGap = (typeof OBJECT_GAPS)[keyof typeof OBJECT_GAPS]
type Location = ReadyBlock['locator']
type OpenOffice = ReturnType<typeof openOfficeReadyContainer>
type Style = { level?: number | undefined; base?: string | undefined }
type Paragraph = Style & {
  depth: number
  text: string[]
  units: number
  gaps: ObjectGap[]
  properties: boolean
}

const is = (tag: SaxesTagNS, uri: string, local: string) => tag.uri === uri && tag.local === local
const word = (tag: SaxesTagNS, local: string) => is(tag, WORD, local)
const attribute = (tag: SaxesTagNS, local: string) =>
  Object.values(tag.attributes).find((item) => item.uri === WORD && item.local === local)?.value
const outline = (tag: SaxesTagNS) => {
  const value = attribute(tag, 'val')
  return value !== undefined && /^\d$/u.test(value) ? Number(value) : undefined
}

function hasLocalBodyTarget({ attributes }: SaxesTagNS) {
  const { Target, TargetMode } = attributes
  const local = TargetMode === undefined || TargetMode.value === 'Internal'
  const target = Target?.value
  return local && (target === DOCUMENT_PART || target === DOCUMENT_PART_NAME)
}

/**
 * Prove the conventional local DOCX body without following or resolving any relationship.
 * @param office Bounded reader for the two conventional Office package metadata members.
 */
function requirePackageIdentity(office: OpenOffice) {
  const identity = { contentType: false, localBody: false }
  office.readXml('[Content_Types].xml', {
    open(tag, depth) {
      if (depth === 1 && !is(tag, CONTENT_TYPES, 'Types')) throw new OfficeContainerError('invalid')
      if (depth !== 2 || !is(tag, CONTENT_TYPES, 'Override')) return
      if (tag.attributes.PartName?.value !== DOCUMENT_PART_NAME) return
      if (identity.contentType || tag.attributes.ContentType?.value !== WORD_MAIN_TYPE)
        throw new OfficeContainerError('invalid')
      identity.contentType = true
    },
  })
  if (!identity.contentType) throw new OfficeContainerError('invalid')

  office.readXml('_rels/.rels', {
    open(tag, depth) {
      if (depth === 1 && !is(tag, RELATIONSHIPS, 'Relationships'))
        throw new OfficeContainerError('invalid')
      if (depth !== 2 || !is(tag, RELATIONSHIPS, 'Relationship')) return
      if (tag.attributes.Type?.value !== OFFICE_DOCUMENT) return
      if (identity.localBody || !hasLocalBodyTarget(tag)) throw new OfficeContainerError('invalid')
      identity.localBody = true
    },
  })
  if (!identity.localBody) throw new OfficeContainerError('invalid')
}

/**
 * Cache inherited outline levels, including style chains that have no heading level.
 * @param styles Only paragraph styles from this document.
 * @returns A resolver that never guesses a level from the style's name.
 */
function styleResolver(styles: Map<string, Style>) {
  const resolved = new Map<string, number>()
  return (selected: string | undefined) => {
    const path = new Set<string>()
    let level = BODY_LEVEL
    let id = selected
    while (id) {
      const cached = resolved.get(id)
      if (cached !== undefined) {
        level = cached
        break
      }
      if (path.has(id)) throw new OfficeContainerError('invalid')
      if (path.size >= MAX_STYLE_CHAIN) throw new OfficeContainerError('limit')
      path.add(id)
      const style = styles.get(id)
      if (style?.level !== undefined) {
        level = style.level
        break
      }
      id = style?.base
    }
    for (const step of path) resolved.set(step, level)
    return level
  }
}

/**
 * @param office Container for this document, including its optional local styles part.
 * @returns The local style resolver; no relationships or built-in style-name guesses.
 */
function readStyles(office: OpenOffice) {
  const styles = new Map<string, Style>()
  let selected: Style | undefined
  let defaultStyle: string | undefined
  let properties = false
  const selectStyle = (tag: SaxesTagNS) => {
    if (!word(tag, 'style') || attribute(tag, 'type') !== 'paragraph') return undefined
    const id = attribute(tag, 'styleId')
    if (!id) return undefined
    const style: Style = {}
    styles.set(id, style)
    const defaultValue = attribute(tag, 'default')
    if (defaultValue === '1' || defaultValue === 'true' || defaultValue === 'on') defaultStyle = id
    return style
  }
  office.readXml('word/styles.xml', {
    open(tag, depth) {
      if (depth === 1) expectRoot(tag, 'styles')
      if (depth === 2) selected = selectStyle(tag)
      if (!selected) return
      if (depth === 3) {
        properties = word(tag, 'pPr')
        if (word(tag, 'basedOn')) selected.base = attribute(tag, 'val')
      }
      if (depth === 4 && properties && word(tag, 'outlineLvl')) selected.level = outline(tag)
    },
  })
  const resolve = styleResolver(styles)
  return ({ level, base }: Style) => level ?? resolve(base ?? defaultStyle)
}

function expectRoot(tag: SaxesTagNS, local: string) {
  if (!word(tag, local)) throw new OfficeContainerError('invalid')
}

function markedObject(tag: SaxesTagNS): ObjectGap | undefined {
  if (word(tag, 'tbl')) return OBJECT_GAPS.table
  if (is(tag, MATH, 'oMath')) return OBJECT_GAPS.formula
  if (is(tag, DRAWING, 'blip') || is(tag, VML, 'imagedata')) return OBJECT_GAPS.image
  return undefined
}

function excludesText(tag: SaxesTagNS) {
  if (tag.uri === MATH) return true
  if (tag.uri !== WORD) return false
  return ['tbl', 'drawing', 'pict', 'object', 'del', 'moveFrom'].includes(tag.local)
}

function appendRun(paragraph: Paragraph, text: string) {
  paragraph.units += text.length
  if (paragraph.units > MAX_PARAGRAPH_UNITS) throw new OfficeContainerError('limit')
  paragraph.text.push(text)
}

function paragraphProperties(paragraph: Paragraph, tag: SaxesTagNS, depth: number) {
  if (depth === paragraph.depth + 1) paragraph.properties = word(tag, 'pPr')
  if (depth !== paragraph.depth + 2 || !paragraph.properties) return
  if (word(tag, 'pStyle')) paragraph.base = attribute(tag, 'val')
  if (word(tag, 'outlineLvl')) paragraph.level = outline(tag)
}

/**
 * Keep structural gaps in source order. Inline gaps belong to the paragraph's eventual place;
 * structural gaps between paragraphs break ready-text grouping without making a blank fragment.
 * @param office Container for this document's body part.
 * @param levelOf Resolves the local paragraph style after direct properties are read.
 * @returns The accepted result; no partial observations survive a refused XML member.
 */
function readBody(office: OpenOffice, levelOf: (style: Style) => number): MaterialExtraction {
  const blocks: ReadyBlock[] = []
  const gaps: MaterialExtraction['gaps'][number][] = []
  const titles = new Map<number, string>()
  const labels = new Set([UNKNOWN_PLACE.label])
  let labelUnits = 0
  let projectedBytes = 0
  let section = 0
  let locator: Location = UNKNOWN_PLACE
  const state: { seenBody: boolean; fragments: MaterialExtraction['fragments'] } = {
    seenBody: false,
    fragments: [],
  }
  let inBody = false
  let hidden = 0
  let textDepth = 0
  let paragraph: Paragraph | undefined

  const chargeLocation = () => {
    // Shared grouping makes a key per paragraph; one long heading must not multiply that memory.
    labelUnits += locator.label.length
    if (labelUnits > MAX_LABEL_UNITS) throw new OfficeContainerError('limit')
  }
  const addBlock = (kind: ReadyBlock['kind'], text: string) => {
    chargeLocation()
    blocks.push({ kind, text, locator })
  }
  const chargeProjection = (units: number) => {
    // Account for escapes and record fields without allocating a serialized copy per item.
    projectedBytes += PROJECTED_RECORD_OVERHEAD + MAX_JSON_BYTES_PER_UNIT * units
    if (projectedBytes > MAX_PROJECTED_BYTES) throw new OfficeContainerError('limit')
  }
  const chargeFragment = ({ text, locator }: Pick<ReadyBlock, 'text' | 'locator'>) => {
    chargeProjection(text.length + locator.label.length)
  }
  const addGap = (gap: ObjectGap) => {
    chargeLocation()
    chargeProjection(locator.label.length + gap.remedy.length)
    gaps.push({ ...gap, locator })
  }
  const finishParagraph = (current: Paragraph) => {
    const text = current.text.join('').trim()
    if (text) {
      const level = levelOf(current)
      const heading = level < BODY_LEVEL
      if (heading) {
        for (const depth of titles.keys()) if (depth >= level) titles.delete(depth)
        titles.set(level, text)
        section += 1
        locator = sectionLocator(section, titles.values(), labels)
      }
      addBlock(heading ? 'heading' : 'paragraph', text)
    }
    for (const gap of current.gaps) addGap(gap)
  }

  const recordObject = (tag: SaxesTagNS) => {
    const gap = markedObject(tag)
    if (!gap) return
    if (paragraph) {
      paragraph.gaps.push(gap)
      // Omitted inline objects must not join the words on either side.
      appendRun(paragraph, ' ')
    } else {
      addGap(gap)
      addBlock('standalone', '')
    }
  }
  const openText = (tag: SaxesTagNS, depth: number) => {
    if (word(tag, 'p')) {
      if (paragraph) throw new OfficeContainerError('invalid')
      paragraph = { depth, text: [], units: 0, gaps: [], properties: false }
      return
    }
    if (!paragraph) return
    paragraphProperties(paragraph, tag, depth)
    if (word(tag, 't')) textDepth = depth
    if (word(tag, 'tab')) appendRun(paragraph, '\t')
    if (word(tag, 'br') || word(tag, 'cr')) appendRun(paragraph, '\n')
  }

  const found = office.readXml(DOCUMENT_PART, {
    open(tag, depth) {
      if (depth === 1) expectRoot(tag, 'document')
      if (depth === 2 && word(tag, 'body')) {
        if (state.seenBody) throw new OfficeContainerError('invalid')
        state.seenBody = true
        inBody = true
      }
      if (!inBody) return
      recordObject(tag)
      if (hidden) return
      if (excludesText(tag)) {
        hidden = depth
        return
      }
      openText(tag, depth)
    },
    close(_tag, depth) {
      if (textDepth === depth) textDepth = 0
      if (hidden === depth) hidden = 0
      if (paragraph?.depth === depth) {
        finishParagraph(paragraph)
        paragraph = undefined
      }
      if (depth === 2) inBody = false
      // Finalize inside the bounded read, before its last deadline/validity check.
      if (depth === 1)
        state.fragments = fragmentReadyBlocks(blocks, undefined, chargeFragment).filter(
          ({ text }) => text !== '',
        )
    },
    text(text) {
      if (textDepth && !hidden && paragraph) appendRun(paragraph, text)
    },
  })
  if (!found || !state.seenBody) throw new OfficeContainerError('invalid')
  return { fragments: state.fragments, gaps }
}

/**
 * Extract ready Word text without page layout, external relationships or recognition.
 * @param input Authorized bytes or an already bounded ZIP, not a local path or URL.
 * @returns Shared ready fragments and the typed unread parts, with no parser diagnostics.
 */
export function readDocxReadyText(input: OfficeReadyInput): MaterialExtraction {
  try {
    const office = proveOfficeReadyInput(input, DOCUMENT_PART, requirePackageIdentity)
    const result = readBody(office, readStyles(office))
    if (result.fragments.length > 0 || result.gaps.length > 0) return result
    return unreadTextFile('file-damaged', 'Передайте документ Word с готовым текстом.')
  } catch (error) {
    if (error instanceof OfficeContainerError && error.kind === 'limit') {
      return unreadTextFile(
        'file-damaged',
        'Документ превышает пределы чтения. Разделите его или передайте текст.',
      )
    }
    return unreadTextFile(
      'file-damaged',
      'Передайте исправленный документ Word или вставьте текст.',
    )
  }
}
