import { exceedsCharacterLimit } from '../../../shared/input-limits.ts'
import { samePlace } from '../../../shared/source-reference.ts'
import type { MaterialGapView, SourceLocator, SourceRef } from '../../types.ts'
import type { SourceFragment } from './source-fragment.ts'

export type ReadyFragment = Readonly<
  Pick<SourceFragment, 'text'> & {
    locator: Readonly<SourceLocator>
    fragmentKind: Extract<SourceRef['fragmentKind'], 'verbatim'>
    recognised: false
    checkOriginal: false
  }
>

type ExtractionGap = Readonly<Omit<MaterialGapView, 'ref' | 'decision'>>

export interface MaterialExtraction {
  readonly fragments: readonly ReadyFragment[]
  readonly gaps: readonly ExtractionGap[]
}

export type ReadyBlock<Locator extends ReadyFragment['locator'] = ReadyFragment['locator']> =
  Readonly<{
    kind: 'heading' | 'paragraph' | 'standalone'
    text: string
    locator: Locator
  }>

type JoinLocations<Locator> = (previous: Locator, next: Locator) => Locator | undefined

const joinSamePlace = <Locator extends ReadyFragment['locator']>(
  previous: Locator,
  next: Locator,
) => (samePlace(previous, next) ? next : undefined)

const MAX_GROUP_CHARACTERS = 700
const MAX_WHOLE_PARAGRAPH_CHARACTERS = 2_000
const sentences = new Intl.Segmenter('und', { granularity: 'sentence' })
export const UNKNOWN_PLACE: Readonly<SourceLocator> = {
  kind: 'unknown',
  label: 'unknown',
  start: null,
  end: null,
}

const fragment = (text: string, locator: ReadyFragment['locator']): ReadyFragment => ({
  text,
  locator,
  fragmentKind: 'verbatim',
  recognised: false,
  checkOriginal: false,
})

const paragraphKey = ({ text, locator }: ReadyBlock) =>
  JSON.stringify([locator.kind, locator.start, locator.end, locator.label, text])

function append(emit: (fragment: ReadyFragment) => void, { kind, text, locator }: ReadyBlock) {
  if (kind === 'paragraph' && exceedsCharacterLimit(text, MAX_WHOLE_PARAGRAPH_CHARACTERS)) {
    // Sentence boundaries are the only allowed split, even for one oversized sentence.
    for (const { segment } of sentences.segment(text)) emit(fragment(segment.trim(), locator))
  } else {
    emit(fragment(text, locator))
  }
}

function repeatedParagraphs(blocks: readonly ReadyBlock[]): ReadonlySet<string> {
  const seen = new Set<string>()
  const repeated = new Set<string>()
  for (const block of blocks) {
    if (block.kind !== 'paragraph') continue
    const key = paragraphKey(block)
    if (seen.has(key)) repeated.add(key)
    seen.add(key)
  }
  return repeated
}

function joinedBlock<Locator extends ReadyFragment['locator']>(
  pending: ReadyBlock<Locator>,
  block: ReadyBlock<Locator>,
  joinLocations: JoinLocations<Locator> | undefined,
): ReadyBlock<Locator> | undefined {
  if (block.kind !== 'paragraph') return undefined
  const join = joinLocations ?? joinSamePlace
  const locator = join(pending.locator, block.locator)
  if (!locator) return undefined
  const separator = pending.kind === 'heading' ? '\n' : '\n\n'
  const text = `${pending.text}${separator}${block.text}`
  return exceedsCharacterLimit(text, MAX_GROUP_CHARACTERS) ? undefined : { ...block, text, locator }
}

/**
 * Group whole neighboring blocks; the default requires the same proven location.
 * @param blocks Ready text in source order, with locations supplied by its reader.
 * @param joinLocations Omit to use the default same-place rule.
 * @param beforeAppend Optional reader budget check before retaining each emitted fragment.
 * @returns Verbatim fragments without collapsing repeated paragraphs.
 */
export function fragmentReadyBlocks(
  blocks: readonly ReadyBlock[],
  joinLocations?: undefined,
  beforeAppend?: (fragment: ReadyFragment) => void,
): readonly ReadyFragment[]
/**
 * @param blocks Ready text in source order, with locations supplied by its reader.
 * @param joinLocations Rule for neighbors that establish one span, such as timed cues.
 * @returns Verbatim fragments without collapsing repeated paragraphs.
 */
export function fragmentReadyBlocks<Locator extends ReadyFragment['locator']>(
  blocks: readonly ReadyBlock<Locator>[],
  joinLocations: JoinLocations<Locator>,
): readonly ReadyFragment[]
export function fragmentReadyBlocks<Locator extends ReadyFragment['locator']>(
  blocks: readonly ReadyBlock<Locator>[],
  joinLocations?: JoinLocations<Locator>,
  beforeAppend?: (fragment: ReadyFragment) => void,
): readonly ReadyFragment[] {
  const repeated = repeatedParagraphs(blocks)
  const fragments: ReadyFragment[] = []
  const emit = (value: ReadyFragment) => {
    beforeAppend?.(value)
    fragments.push(value)
  }
  let pending: ReadyBlock<Locator> | undefined
  for (const block of blocks) {
    const key = paragraphKey(block)
    const whole = block.kind === 'standalone' || repeated.has(key)
    const joined = pending && !whole ? joinedBlock(pending, block, joinLocations) : undefined
    if (joined) {
      pending = joined
      continue
    }
    if (pending) append(emit, pending)
    if (whole) append(emit, block)
    pending = whole ? undefined : block
  }
  if (pending) append(emit, pending)
  return fragments
}

const heading = /^ {0,3}(#{1,6})[\t ]+(\S.*)$/u
const fence = /^ {0,3}(`{3,}|~{3,})/u
const tableCell = /^:?-{3,}:?$/u

function closeAfter(lines: readonly string[], index: number, closes: (line: string) => boolean) {
  for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
    const line = lines[cursor]?.trim()
    if (line !== undefined && closes(line)) return cursor
  }
  return undefined
}

function fenceEnd(lines: readonly string[], index: number, marks: string): number {
  const end = closeAfter(lines, index, (line) => {
    if (!line.startsWith(marks)) return false
    for (const mark of line) if (mark !== marks[0]) return false
    return true
  })
  return end ?? lines.length - 1
}

function fenceOrFormulaEnd(lines: readonly string[], index: number, line: string) {
  const marks = fence.exec(line)?.[1]
  if (marks) return fenceEnd(lines, index, marks)
  const trimmed = line.trim()
  if (trimmed === '$$') return closeAfter(lines, index, (item) => item === '$$')
  if (trimmed.startsWith('$$') && trimmed.endsWith('$$')) return index
  return undefined
}

const tableCells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/gu, '')
    .split('|')

function tableEnd(lines: readonly string[], index: number, header: string): number | undefined {
  const separator = lines[index + 1]
  if (!separator?.includes('|')) return undefined
  const cells = tableCells(separator)
  if (cells.length !== tableCells(header).length) return undefined
  if (!cells.every((cell) => tableCell.test(cell.trim()))) return undefined
  let end = index + 1
  for (;;) {
    const next = end + 1
    const row = lines[next]
    if (!row?.includes('|')) return end
    // A pipe in an explicit block opener does not turn it into a table row.
    if (heading.test(row.trimEnd())) return end
    if (fenceOrFormulaEnd(lines, next, row) !== undefined) return end
    end = next
  }
}

function standaloneEnd(lines: readonly string[], index: number, line: string): number | undefined {
  const explicitEnd = fenceOrFormulaEnd(lines, index, line)
  if (explicitEnd !== undefined) return explicitEnd
  return line.includes('|') ? tableEnd(lines, index, line) : undefined
}

/**
 * Use a stable lookup label for a proved heading path, even when titles repeat.
 * @param section Sequential section number in the source.
 * @param titles Active heading titles from outermost to innermost.
 * @param labels Lookup labels already used by this source.
 * @returns The exact section place used by text and gaps.
 */
export function sectionLocator(
  section: number,
  titles: Iterable<string>,
  labels: Set<string>,
): Readonly<SourceLocator> {
  let label = [...titles].join(' › ')
  // The label is a lookup key; a literal heading can also collide with a suffixed label.
  while (labels.has(label)) label = `${label} (${String(section)})`
  labels.add(label)
  return { kind: 'section', start: section, end: section, label }
}

/**
 * Use explicit Markdown blocks and headings; ordinary lines do not establish places.
 * @param text The original pasting, before any file or document interpretation.
 * @returns The ordered pasted blocks with known sections or the unknown place.
 */
function pastedBlocks(text: string): ReadyBlock[] {
  const blocks: ReadyBlock[] = []
  const titles = new Map<number, string>()
  const labels = new Set([UNKNOWN_PLACE.label])
  let section = 0
  let locator = UNKNOWN_PLACE
  let blockEnd = -1
  let paragraph: string[] = []
  const flush = () => {
    if (paragraph.length > 0)
      blocks.push({ kind: 'paragraph', text: paragraph.join('\n'), locator })
    paragraph = []
  }
  const lines = text.split(/\r\n?|\n/u)
  for (const [index, line] of lines.entries()) {
    if (index <= blockEnd) continue
    const [, marks, title] = heading.exec(line.trimEnd()) ?? []
    if (marks && title) {
      flush()
      const level = marks.length
      for (const depth of titles.keys()) if (depth >= level) titles.delete(depth)
      titles.set(level, title)
      section += 1
      locator = sectionLocator(section, titles.values(), labels)
      blocks.push({ kind: 'heading', text: line, locator })
      continue
    }
    const end = standaloneEnd(lines, index, line)
    if (end !== undefined) {
      flush()
      blocks.push({ kind: 'standalone', text: lines.slice(index, end + 1).join('\n'), locator })
      blockEnd = end
      continue
    }
    if (line.trim() === '') {
      flush()
    } else {
      paragraph.push(line)
    }
  }
  flush()
  return blocks
}

/**
 * @param text Validated text already supplied by the learner in the chat.
 * @returns Ready fragments; no inferred positions, recognition, or content interpretation.
 */
export function pastedFragments(text: string): readonly ReadyFragment[] {
  return fragmentReadyBlocks(pastedBlocks(text))
}
