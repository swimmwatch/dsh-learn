import { Readability } from '@mozilla/readability'
import { parseHTML } from 'linkedom'

import { exceedsCharacterLimit } from '../../../shared/input-limits.ts'
import type { MaterialGapView, SourceLocator } from '../../types.ts'
import { fragmentReadyBlocks, type MaterialExtraction, pastedFragments } from './ready-fragments.ts'

type PageGap = Omit<MaterialGapView, 'ref' | 'decision'>
type Media = 'image-not-analysed' | 'speech-not-analysed'
type PageBlock = { kind: 'heading' | 'paragraph' | 'standalone'; text: string; plain: string }
type PagePiece = PageBlock | { kind: 'media'; reason: Media }

const UNKNOWN_PLACE: SourceLocator = { kind: 'unknown', label: 'unknown', start: null, end: null }
const MIN_MAIN_CHARACTERS = 200
const ELEMENT_NODE = 1
const TEXT_NODE = 3
const OMIT = [
  'script',
  'style',
  'template',
  'noscript',
  'nav',
  'header',
  'footer',
  'aside',
  'button',
  '[hidden]',
  '[aria-hidden="true" i]',
  '[role="navigation" i]',
].join(', ')
const INLINE_HIDDEN = /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse))\b/iu
const BLOCKS = new Set([
  'article',
  'blockquote',
  'div',
  'dl',
  'dt',
  'dd',
  'figure',
  'figcaption',
  'p',
  'section',
])
const MEDIA = 'img, svg, video, audio, iframe[allowfullscreen]'
const REMEDY: Record<Media, string> = {
  'image-not-analysed': 'Передайте изображение файлом.',
  'speech-not-analysed': 'Передайте субтитры или вставьте расшифровку.',
}
const normalize = (text: string) => text.replace(/\s+/gu, ' ').trim()

function prune(document: Document) {
  for (const element of document.querySelectorAll(OMIT)) element.remove()
  for (const element of document.querySelectorAll('[id], [class], [style]')) {
    const names = [element.id, ...element.classList]
    const style = element.getAttribute('style') ?? ''
    const decoration = names.some((name) => /^(?:comment|advert)|^ad$/iu.test(name))
    if (decoration || INLINE_HIDDEN.test(style)) element.remove()
  }
}

function semanticMain(document: Document): Element | undefined {
  const landmark = document.querySelector('main') ?? document.querySelector('[role="main"]')
  if (landmark) return landmark
  const articles = document.querySelectorAll('article')
  return articles.length === 1 ? articles[0] : undefined
}

function requiresAccess(document: Document, candidate: Element | undefined): boolean {
  const paidMarker = '[itemprop~="isAccessibleForFree" i][content="false" i]'
  if (document.querySelector(`meta${paidMarker}`)) return true
  const scope = candidate ?? document.querySelector('body')
  if (scope?.matches(paidMarker)) return true
  const accessForm = 'form input[type="password" i], form input[autocomplete~="cc-number" i]'
  return Boolean(scope?.querySelector(`${paidMarker}, ${accessForm}`))
}

function readabilityMain(document: Document): Node | undefined {
  // Readability may infer a title. Do not expose it as an explicit document label.
  const article = new Readability<Node>(document, {
    charThreshold: MIN_MAIN_CHARACTERS,
    serializer: (node) => node,
  }).parse()
  return article?.content ?? undefined
}

function prependChildren(stack: (Node | null)[], node: Node) {
  for (let child = node.lastChild; child; child = child.previousSibling) stack.push(child)
}

function mediaPiece(element: Element): PagePiece {
  const image = element.localName === 'img' || element.localName === 'svg'
  return { kind: 'media', reason: image ? 'image-not-analysed' : 'speech-not-analysed' }
}

const alt = (element: Element) => element.getAttribute('alt') ?? ''
const textNode = (node: Node) => (node as Text).data

function inlineText(element: Element): string {
  const stack: (Node | null)[] = []
  const parts: string[] = []
  prependChildren(stack, element)
  for (let node = stack.pop(); node; node = stack.pop()) {
    if (node.nodeType === TEXT_NODE) parts.push(textNode(node))
    if (node.nodeType !== ELEMENT_NODE) continue
    const child = node as Element
    if (child.localName === 'img') parts.push(alt(child))
    else if (child.localName === 'br') parts.push(' ')
    else if (!child.matches(MEDIA)) prependChildren(stack, child)
  }
  return normalize(parts.join(''))
}

function codeBlock(plain: string): PageBlock {
  // Pick a fence longer than any run in the source so code cannot create a new block.
  let fence = 3
  for (const [run] of plain.matchAll(/`{3,}/gu)) fence = Math.max(fence, run.length + 1)
  const marks = '`'.repeat(fence)
  const newline = plain.endsWith('\n') ? '' : '\n'
  return { kind: 'standalone', text: `${marks}\n${plain}${newline}${marks}`, plain }
}

function listBlock(element: Element): PageBlock {
  const items = [...element.children].filter((child) => child.localName === 'li').map(inlineText)
  const ordered = element.localName === 'ol'
  const text = items.map((item, index) => `${ordered ? `${String(index + 1)}.` : '-'} ${item}`)
  return { kind: 'paragraph', text: text.join('\n'), plain: items.join(' ') }
}

function tableBlock(element: Element): PageBlock {
  const rows = [...element.querySelectorAll('tr')]
    .filter((row) => row.closest('table') === element)
    .map((row) => [...row.children].filter((cell) => cell.matches('th, td')).map(inlineText))
  const plain = rows.flat().join(' ')
  const columns = rows.reduce((width, row) => Math.max(width, row.length), 0)
  const markdownRow = (cells: readonly string[]) =>
    `| ${cells.map((cell) => cell.replaceAll('|', '\\|')).join(' | ')} |`
  const [first = [], ...body] = rows
  // Pad only the header, never the ragged body: a wide row must not multiply output size.
  const header = Array.from({ length: columns }, (_, index) => first[index] ?? '')
  const separator = header.map(() => '---')
  const text = [header, separator, ...body].map(markdownRow)
  return { kind: 'standalone', text: text.join('\n'), plain }
}

function explicitBlock(element: Element): PageBlock | undefined {
  const tag = element.localName
  if (tag === 'pre') return codeBlock(element.textContent)
  if (tag === 'ol' || tag === 'ul') return listBlock(element)
  if (tag === 'table') return tableBlock(element)
  if (!/^h[1-6]$/u.test(tag)) return undefined
  const plain = inlineText(element)
  return { kind: 'heading', text: `${'#'.repeat(Number(tag[1]))} ${plain}`, plain }
}

/**
 * Walk in source order without recursing into markup of unbounded depth.
 * @param root The selected inert content.
 * @returns Markdown blocks and unread media in source order.
 */
function pagePieces(root: Node): PagePiece[] {
  const pieces: PagePiece[] = []
  const stack: (Node | null)[] = []
  let pending: string[] = []
  const flush = () => {
    const text = normalize(pending.join(''))
    if (text) pieces.push({ kind: 'paragraph', text, plain: text })
    pending = []
  }
  prependChildren(stack, root)
  for (let node = stack.pop(); node !== undefined; node = stack.pop()) {
    if (node === null) flush()
    else if (node.nodeType === TEXT_NODE) pending.push(textNode(node))
    else if (node.nodeType === ELEMENT_NODE) projectElement(node as Element)
  }
  flush()
  return pieces

  function projectElement(element: Element) {
    if (element.matches(MEDIA)) {
      pieces.push(mediaPiece(element))
      pending.push(alt(element))
      return
    }
    const block = explicitBlock(element)
    if (block) {
      flush()
      if (block.plain.trim()) pieces.push(block)
      for (const media of element.querySelectorAll(MEDIA)) pieces.push(mediaPiece(media))
      return
    }
    if (element.localName === 'br') pending.push(' ')
    if (BLOCKS.has(element.localName)) {
      flush()
      stack.push(null)
    }
    prependChildren(stack, element)
  }
}

/**
 * Only actual DOM headings enter the common locator algorithm; prose cannot invent places.
 * @param pieces Actual DOM blocks and unread media.
 * @returns The same blocks and gaps with shared section locators.
 */
function locate(pieces: readonly PagePiece[]) {
  const headings = pieces.flatMap((piece) => (piece.kind === 'heading' ? [piece.text] : []))
  const places = [...pastedFragments(headings.join('\n'))].reverse()
  let locator: Readonly<SourceLocator> = UNKNOWN_PLACE
  const blocks: (PageBlock & { locator: Readonly<SourceLocator> })[] = []
  const gaps: PageGap[] = []
  for (const piece of pieces) {
    if (piece.kind === 'heading') {
      locator = UNKNOWN_PLACE
      for (const heading of places.splice(-1)) locator = heading.locator
    }
    if (piece.kind === 'media')
      gaps.push({ locator, reason: piece.reason, remedy: REMEDY[piece.reason] })
    else blocks.push({ ...piece, locator })
  }
  return { blocks, gaps }
}

const CLOSED_PAGE: PageGap = {
  locator: UNKNOWN_PLACE,
  reason: 'no-access',
  remedy: 'Передайте доступный файл или вставьте текст.',
}

/**
 * @param gap The reader's ready-text gap, before any response projection.
 * @returns Whether this is the closed-page marker, not a missing lesson from a source course.
 */
export function isClosedPageGap(gap: Readonly<PageGap>): boolean {
  const { reason, locator, remedy } = gap
  return (
    reason === CLOSED_PAGE.reason &&
    remedy === CLOSED_PAGE.remedy &&
    locator.kind === UNKNOWN_PLACE.kind &&
    locator.label === UNKNOWN_PLACE.label &&
    locator.start === UNKNOWN_PLACE.start &&
    locator.end === UNKNOWN_PLACE.end
  )
}

const noAccess = (gaps: PageGap[] = []) => ({
  fragments: [],
  gaps: [{ ...CLOSED_PAGE, locator: { ...CLOSED_PAGE.locator } }, ...gaps],
})

function pageTitle(document: Document) {
  const label = normalize(document.querySelector('head > title')?.textContent ?? '')
  // Labels are public metadata. Never use a locator, hidden page title, or excerpt as its stand-in.
  const location = /(?:\b[a-z][a-z\d+.-]*:\/\/|\bfile:|(?:^|\s)(?:[a-z]:)?[\\/]\S)/iu
  if (label && !location.test(label)) return label
}

/**
 * Project static text only. The reader has no source address or opener to follow.
 * @param html Decoded, authorized HTML, or null for an allowed response without accessible bytes.
 * @returns Ready text, gaps and an explicit plain-text title from an admitted page, if present.
 */
export function readStaticPage(
  html: string | null,
): MaterialExtraction & { documentTitle?: string } {
  if (!html) return noAccess()
  const { document } = parseHTML(html)
  prune(document)
  if (!document.querySelector('*')) return noAccess()
  const candidate = semanticMain(document)
  if (requiresAccess(document, candidate)) return noAccess()
  const documentTitle = pageTitle(document)
  for (const form of document.querySelectorAll(
    'form, iframe:not([allowfullscreen]), object, embed',
  ))
    form.remove()
  const main = candidate ?? readabilityMain(document)
  if (!main) return noAccess()
  const { blocks, gaps } = locate(pagePieces(main))
  const text = normalize(blocks.map((block) => block.plain).join(' '))
  if (!exceedsCharacterLimit(text, MIN_MAIN_CHARACTERS - 1)) return noAccess(gaps)
  return { fragments: fragmentReadyBlocks(blocks), gaps, ...(documentTitle && { documentTitle }) }
}
