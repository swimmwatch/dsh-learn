import type { SaxesTagNS } from 'saxes'

import {
  OfficeContainerError,
  type OfficeReadyInput,
  type openOfficeReadyContainer,
  proveOfficeReadyInput,
} from './office-ready-container.ts'
import { unreadTextFile } from './read-material-text.ts'
import { fragmentReadyBlocks, type MaterialExtraction, type ReadyBlock } from './ready-fragments.ts'

const PRESENTATION = 'http://schemas.openxmlformats.org/presentationml/2006/main'
const DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006/main'
const MATH = 'http://schemas.openxmlformats.org/officeDocument/2006/math'
const COMPATIBILITY = 'http://schemas.openxmlformats.org/markup-compatibility/2006'
const OFFICE_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PACKAGE_REL = 'http://schemas.openxmlformats.org/package/2006/relationships'
const CONTENT_TYPES = 'http://schemas.openxmlformats.org/package/2006/content-types'
const MAIN_TYPE =
  'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml'
const MAIN_PART = 'ppt/presentation.xml'
const MAX_TARGET_UNITS = 1_024
// XML 1.0 NameStartChar and additional NameChar ranges, with the namespace colon excluded.
const NAME_START = [
  [0x41, 0x5a],
  [0x5f, 0x5f],
  [0x61, 0x7a],
  [0xc0, 0xd6],
  [0xd8, 0xf6],
  [0xf8, 0x2ff],
  [0x370, 0x37d],
  [0x37f, 0x1fff],
  [0x200c, 0x200d],
  [0x2070, 0x218f],
  [0x2c00, 0x2fef],
  [0x3001, 0xd7ff],
  [0xf900, 0xfdcf],
  [0xfdf0, 0xfffd],
  [0x10000, 0xeffff],
] as const
const NAME_CONTINUATION = [
  [0x2d, 0x2e],
  [0x30, 0x39],
  [0xb7, 0xb7],
  [0x300, 0x36f],
  [0x203f, 0x2040],
] as const
const MAX_PARAGRAPH_UNITS = 128 * 1_024
const MAX_PROJECTED_BYTES = 8 * 1_024 * 1_024
const PROJECTED_RECORD_OVERHEAD = 256
const MAX_JSON_BYTES_PER_UNIT = 6

const REMEDIES = {
  table: { reason: 'no-recognition', remedy: 'Передайте таблицу текстом.' },
  formula: { reason: 'no-recognition', remedy: 'Передайте формулу текстом.' },
  image: { reason: 'image-not-analysed', remedy: 'Передайте описание изображения.' },
} as const
const DAMAGED = 'Передайте исправленную презентацию PowerPoint или вставьте текст.'
const MISSING_NOTES = 'Передайте исправленную презентацию PowerPoint или вставьте заметки.'
const EMPTY = 'Передайте презентацию PowerPoint с готовым текстом.'
const LIMITED = 'Презентация превышает пределы чтения. Разделите её или передайте текст.'

type Office = ReturnType<typeof openOfficeReadyContainer>
type Gap = MaterialExtraction['gaps'][number] & { remedy: string }
type ObjectGap = Omit<Gap, 'locator'>
type PresentationExtraction = MaterialExtraction & { readonly pageCount: number | null }
type Relationship = { id: string | undefined; type: string | undefined; target: string | undefined }

const is = (tag: SaxesTagNS | undefined, uri: string, local: string) =>
  tag?.uri === uri && tag.local === local
const ppt = (tag: SaxesTagNS | undefined, local: string) => is(tag, PRESENTATION, local)
const invalid = (): never => {
  throw new OfficeContainerError('invalid')
}
const limit = (): never => {
  throw new OfficeContainerError('limit')
}
const isLimit = (error: unknown) => error instanceof OfficeContainerError && error.kind === 'limit'
const projectedBytes = (previous: number, units: number) => {
  const total = previous + PROJECTED_RECORD_OVERHEAD + MAX_JSON_BYTES_PER_UNIT * units
  if (total > MAX_PROJECTED_BYTES) limit()
  return total
}
const slideLocator = (index: number): ReadyBlock['locator'] => ({
  kind: 'page',
  label: `Слайд ${String(index + 1)}`,
  start: index + 1,
  end: index + 1,
})

function localTarget(source: string, target: string | undefined) {
  // Resolve only the conventional ASCII part names of this ZIP, never a URL or filesystem path.
  if (!target || target.length > MAX_TARGET_UNITS || !/^[\w./-]+$/u.test(target)) return undefined
  const member = target.startsWith('/')
    ? target.slice(1)
    : `${source.slice(0, source.lastIndexOf('/') + 1)}${target}`
  const path: string[] = []
  for (const segment of member.split('/')) {
    if (!segment) return undefined
    if (segment === '.') continue
    if (segment === '..') {
      if (path.pop() === undefined) return undefined
    } else {
      path.push(segment)
    }
  }
  return path.join('/')
}

const inRanges = (unit: number, ranges: readonly (readonly [number, number])[]) =>
  ranges.some(([first, last]) => first <= unit && unit <= last)

function relationshipId(id: string | undefined) {
  if (!id) return undefined
  let first = true
  for (const char of id) {
    const unit = Number(char.codePointAt(0))
    const startsName = inRanges(unit, NAME_START)
    if (!startsName && (first || !inRanges(unit, NAME_CONTINUATION))) return undefined
    first = false
  }
  return id
}

function relationships(office: Office, source: string, accept: (link: Relationship) => void) {
  const memberOffset = source.lastIndexOf('/') + 1
  const name = source.slice(memberOffset)
  return office.readXml(`${source.slice(0, memberOffset)}_rels/${name}.rels`, {
    open(tag, depth) {
      if (depth === 1 && !is(tag, PACKAGE_REL, 'Relationships')) invalid()
      if (depth !== 2 || !is(tag, PACKAGE_REL, 'Relationship')) return
      const { Id, Type, Target, TargetMode } = tag.attributes
      const internal = TargetMode === undefined || TargetMode.value === 'Internal'
      accept({
        id: relationshipId(Id?.value),
        type: Type?.value,
        target: internal ? localTarget(source, Target?.value) : undefined,
      })
    },
  })
}

/**
 * Require a unique relationship of this type and its ID, including collisions with other types.
 * @param office Bounded package reader.
 * @param source Source whose relationship IDs share a namespace.
 * @param type Requested Office relationship kind.
 * @returns Verified target, or no relationship of that kind.
 */
function uniqueTarget(office: Office, source: string, type: string) {
  const counts = new Map<string, number>()
  let selected: Relationship | undefined
  relationships(office, source, (link) => {
    if (link.id) counts.set(link.id, (counts.get(link.id) ?? 0) + 1)
    if (link.type !== `${OFFICE_REL}/${type}`) return
    if (selected) invalid()
    selected = link
  })
  if (!selected) return undefined
  const { id, target } = selected
  if (!id || counts.get(id) !== 1 || !target) invalid()
  return target
}

/**
 * Prove the transitional presentation identity before treating any package contents as slides.
 * @param office Bounded reader for the conventional package metadata members.
 */
function requireIdentity(office: Office) {
  const identity = { declared: false }
  office.readXml('[Content_Types].xml', {
    open(tag, depth) {
      if (depth === 1 && !is(tag, CONTENT_TYPES, 'Types')) invalid()
      if (depth !== 2 || !is(tag, CONTENT_TYPES, 'Override')) return
      if (tag.attributes.PartName?.value !== `/${MAIN_PART}`) return
      if (identity.declared || tag.attributes.ContentType?.value !== MAIN_TYPE) invalid()
      identity.declared = true
    },
  })
  if (!identity.declared || uniqueTarget(office, '', 'officeDocument') !== MAIN_PART) invalid()
}

/**
 * Ordinals come only from the main presentation list, even if an individual slot is unresolved.
 * @param office Bounded reader for the admitted presentation package.
 * @returns One relationship ID per slot, not sorted archive entries.
 */
function slideOrder(office: Office) {
  const ids: (string | undefined)[] = []
  let seen = false
  let list = false
  const found = office.readXml(MAIN_PART, {
    open(tag, depth) {
      if (depth === 1 && !ppt(tag, 'presentation')) invalid()
      if (depth === 2 && ppt(tag, 'sldIdLst')) {
        if (seen) invalid()
        seen = true
        list = true
      }
      if (depth !== 3 || !list || !ppt(tag, 'sldId')) return
      const id = Object.values(tag.attributes).find(
        (attribute) => attribute.uri === OFFICE_REL && attribute.local === 'id',
      )
      ids.push(id?.value)
    },
    close(_tag, depth) {
      if (depth === 2) list = false
    },
  })
  if (!found) invalid()
  return ids
}

function slideTargets(office: Office) {
  const byId = new Map<string, string | undefined>()
  relationships(office, MAIN_PART, ({ id, type, target }) => {
    if (!id) return
    const slide = type === `${OFFICE_REL}/slide` && !byId.has(id)
    byId.set(id, slide ? target : undefined)
  })
  return byId
}

function objectGap(tag: SaxesTagNS) {
  if (is(tag, DRAWING, 'tbl')) return REMEDIES.table
  if (is(tag, MATH, 'oMath')) return REMEDIES.formula
  if (is(tag, DRAWING, 'blip')) return REMEDIES.image
  return undefined
}

type Paragraph = { depth: number; text: string[]; units: number; heading: boolean; shape: Shape }
type Shape = { depth: number; placeholder: string | undefined; headingSeen: boolean }
function appendRun(paragraph: Paragraph, text: string) {
  paragraph.units += text.length
  if (paragraph.units > MAX_PARAGRAPH_UNITS) limit()
  paragraph.text.push(text)
}

const gapBytes = (bytes: number, { locator, remedy }: Gap) =>
  projectedBytes(bytes, locator.label.length + remedy.length)

const isTextShape = (tag: SaxesTagNS, parent: SaxesTagNS | undefined) => {
  const grouped = ppt(parent, 'spTree') || ppt(parent, 'grpSp')
  return grouped && (ppt(tag, 'sp') || ppt(tag, 'cxnSp'))
}
function isTextPlaceholder(tag: SaxesTagNS, path: SaxesTagNS[]) {
  if (!ppt(tag, 'ph')) return false
  const owner = path.at(-3)
  const parent = path.at(-2)
  return ppt(parent, 'nvPr') && ppt(owner, 'nvSpPr')
}

function beginParagraph(shape: Shape, depth: number, root: 'sld' | 'notes'): Paragraph | undefined {
  if (root === 'notes' && shape.placeholder !== 'body') return undefined
  const title = shape.placeholder === 'title' || shape.placeholder === 'ctrTitle'
  return { depth, text: [], units: 0, heading: title && !shape.headingSeen, shape }
}

/**
 * Read the shape tree, not layout/master text. Notes only admit the actual body placeholder.
 * @param office Shared bounded package reader.
 * @param part Exact resolved slide or notes member.
 * @param root Expected namespace-qualified document root.
 * @param locator Slide that owns these fragments and gaps.
 * @param alreadyProjected Bytes charged for earlier accepted output.
 * @returns A part is committed only after full ZIP and XML validation.
 */
function readShapes(
  office: Office,
  part: string,
  root: 'sld' | 'notes',
  locator: ReadyBlock['locator'],
  alreadyProjected: number,
) {
  const blocks: ReadyBlock[] = []
  const gaps: Gap[] = []
  const path: SaxesTagNS[] = []
  const tree = { open: false, seen: false }
  let shape: Shape | undefined
  let fallback = 0
  let hidden = 0
  let textDepth = 0
  let paragraph: Paragraph | undefined
  let projected = alreadyProjected
  let fragments: MaterialExtraction['fragments'] = []
  const recordObject = (object: ObjectGap) => {
    const gap = { ...object, locator }
    projected = gapBytes(projected, gap)
    gaps.push(gap)
    if (paragraph) appendRun(paragraph, ' ')
    else blocks.push({ kind: 'standalone', text: '', locator })
  }

  function openShape(tag: SaxesTagNS, depth: number) {
    const parent = path.at(-2)
    if (isTextShape(tag, parent)) {
      if (shape) invalid()
      shape = { depth, placeholder: undefined, headingSeen: false }
    }
    if (!shape) return
    if (depth === shape.depth + 3 && isTextPlaceholder(tag, path)) {
      shape.placeholder = tag.attributes.type?.value
    }
    if (depth === shape.depth + 2 && is(tag, DRAWING, 'p') && ppt(parent, 'txBody')) {
      paragraph = beginParagraph(shape, depth, root)
    }
  }

  function openRun(tag: SaxesTagNS, depth: number) {
    if (!paragraph) return
    if (depth === paragraph.depth + 1 && is(tag, DRAWING, 'br')) appendRun(paragraph, '\n')
    if (depth !== paragraph.depth + 2 || !is(tag, DRAWING, 't')) return
    const parent = path.at(-2)
    if (is(parent, DRAWING, 'r') || is(parent, DRAWING, 'fld')) textDepth = depth
  }

  const finishParagraph = (current: Paragraph) => {
    const text = current.text.join('').trim()
    if (!text) return
    blocks.push({ kind: current.heading ? 'heading' : 'paragraph', text, locator })
    if (current.heading) current.shape.headingSeen = true
  }

  function openContent(tag: SaxesTagNS, depth: number) {
    if (fallback) return
    // Fallback markup is an alternate rendering of a choice, not another ready-text object.
    if (is(tag, COMPATIBILITY, 'Fallback')) {
      fallback = depth
      return
    }
    const gap = objectGap(tag)
    if (gap) recordObject(gap)
    if (hidden) return
    if (gap || tag.uri === MATH) {
      hidden = depth
      return
    }
    openShape(tag, depth)
    openRun(tag, depth)
  }

  const found = office.readXml(part, {
    open(tag, depth) {
      path.push(tag)
      if (depth === 1 && !ppt(tag, root)) invalid()
      if (depth === 3 && ppt(tag, 'spTree') && ppt(path[1], 'cSld')) {
        if (tree.seen) invalid()
        tree.open = true
        tree.seen = true
      }
      if (tree.open) openContent(tag, depth)
    },
    close(_tag, depth) {
      if (fallback === depth) fallback = 0
      if (textDepth === depth) textDepth = 0
      if (hidden === depth) hidden = 0
      if (paragraph?.depth === depth) {
        finishParagraph(paragraph)
        paragraph = undefined
      }
      if (shape?.depth === depth) shape = undefined
      if (depth === 3) tree.open = false
      // Charge each emitted item, including sentence splits, before retention and the final deadline check.
      if (depth === 1) {
        fragments = fragmentReadyBlocks(blocks, undefined, ({ text }) => {
          if (text) projected = projectedBytes(projected, locator.label.length + text.length)
        })
      }
      path.pop()
    },
    text(text) {
      if (!fallback && !hidden && textDepth && paragraph) appendRun(paragraph, text)
    },
  })
  if (!found || !tree.seen) invalid()
  return { bytes: projected, fragments: fragments.filter(({ text }) => text !== ''), gaps }
}

function recoverLocal<T>(read: () => T, recover: () => T): T {
  try {
    return read()
  } catch (error) {
    // Budgets are package-wide; a bound must not permit returning a truncated successful extraction.
    if (!(error instanceof OfficeContainerError) || error.kind !== 'invalid') throw error
    return recover()
  }
}

/**
 * Process each proven slot in order; an invalid slide or notes part cannot poison its neighbors.
 * @param office Bounded reader for the authorized package.
 * @param order Relationship IDs in the verified presentation list, including unresolved slots.
 * @returns Committed fragments and the separately located unread parts.
 */
function readSlides(office: Office, order: readonly (string | undefined)[]): MaterialExtraction {
  const byId = recoverLocal(
    () => slideTargets(office),
    () => new Map<string, string | undefined>(),
  )
  const fragments: MaterialExtraction['fragments'][number][] = []
  const gaps: Gap[] = []
  let projected = 0
  const addGap = (gap: Gap) => {
    projected = gapBytes(projected, gap)
    gaps.push(gap)
  }
  const addPart = (part: string, root: 'sld' | 'notes', locator: ReadyBlock['locator']) => {
    const result = readShapes(office, part, root, locator, projected)
    projected = result.bytes
    for (const fragment of result.fragments) fragments.push(fragment)
    for (const gap of result.gaps) gaps.push(gap)
  }
  const used = new Set<string>()
  for (const [index, id] of order.entries()) {
    const locator = slideLocator(index)
    const slide = id ? byId.get(id) : undefined
    const before = fragments.length + gaps.length
    const readSlide = () => {
      if (!slide || used.has(slide)) return invalid()
      used.add(slide)
      addPart(slide, 'sld', locator)
      return slide
    }
    const accepted = recoverLocal<string | undefined>(readSlide, () => {
      addGap({ reason: 'file-damaged', locator, remedy: DAMAGED })
      return undefined
    })
    if (!accepted) continue
    recoverLocal(
      () => {
        const notes = uniqueTarget(office, accepted, 'notesSlide')
        if (notes) addPart(notes, 'notes', locator)
      },
      () => {
        addGap({ reason: 'file-damaged', locator, remedy: MISSING_NOTES })
      },
    )
    if (fragments.length + gaps.length === before)
      addGap({ reason: 'blank-or-damaged', locator, remedy: EMPTY })
  }
  return { fragments, gaps }
}

/**
 * Extract ready text from an authorized PowerPoint copy; do not load layouts, images or links.
 * @param input Authorized bytes or an already bounded ZIP; no paths or network handles.
 * @returns Ready text and unread locations with the count proven by the presentation list.
 */
export function readPptxReadyText(input: OfficeReadyInput): PresentationExtraction {
  let pageCount: number | null = null
  try {
    const office = proveOfficeReadyInput(input, MAIN_PART, requireIdentity)
    const order = slideOrder(office)
    pageCount = order.length
    const result =
      pageCount === 0 ? unreadTextFile('blank-or-damaged', EMPTY) : readSlides(office, order)
    return { ...result, pageCount }
  } catch (error) {
    return { ...unreadTextFile('file-damaged', isLimit(error) ? LIMITED : DAMAGED), pageCount }
  }
}
