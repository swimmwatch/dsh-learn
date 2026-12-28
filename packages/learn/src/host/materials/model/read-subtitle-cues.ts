import type { SourceLocator } from '../../types.ts'
import {
  decodeMaterialText,
  unreadTextFile,
  unsupportedTextEncoding,
} from './read-material-text.ts'
import { fragmentReadyBlocks, type MaterialExtraction, type ReadyBlock } from './ready-fragments.ts'

type SubtitleFormat = 'srt' | 'webvtt'
type TimeLocator = Extract<SourceLocator, { kind: 'time' }>

const SRT_TIME = /^(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})$/u
const VTT_TIME = /^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/u
const CUE_TIMING = /^(\S+)[\t ]+-->[\t ]+(\S+)(?:[\t ]+.*)?$/u
const VTT_HEADER = /^WEBVTT(?:[\t ].*)?$/u
const VTT_SERVICE_BLOCK = /^(?:NOTE(?:[\t ].*)?|STYLE|REGION)$/u
const CAPTION_ENTITIES = new Map([
  ['&amp;', '&'],
  ['&lt;', '<'],
  ['&gt;', '>'],
  ['&lrm;', '\u200e'],
  ['&rlm;', '\u200f'],
  ['&nbsp;', '\u00a0'],
])

function cueSeconds(timestamp: string, format: SubtitleFormat): number | undefined {
  const syntax = format === 'srt' ? SRT_TIME : VTT_TIME
  const match = syntax.exec(timestamp)
  if (!match) return undefined
  const [, hours = '0', minutes, seconds, fraction] = match
  const milliseconds = ((Number(hours) * 60 + Number(minutes)) * 60 + Number(seconds)) * 1000
  const time = milliseconds + Number(fraction)
  return Number.isSafeInteger(time) ? time / 1000 : undefined
}

const timeLocator = (start: number, end: number): TimeLocator => ({
  kind: 'time',
  label: `${String(start)}–${String(end)} с`,
  start,
  end,
})

function readCuePlace(timing: string, format: SubtitleFormat) {
  const [, from, to] = CUE_TIMING.exec(timing) ?? []
  if (!from || !to) return undefined
  const start = cueSeconds(from, format)
  const end = cueSeconds(to, format)
  if (start === undefined || end === undefined || start >= end) return undefined
  return timeLocator(start, end)
}

function joinCuePlaces(previous: TimeLocator, next: TimeLocator) {
  // A nested or earlier cue cannot stand for the previous span's boundaries.
  if (next.start < previous.start || next.end < previous.end) return undefined
  return timeLocator(previous.start, next.end)
}

function captionLine(line: string) {
  // Strip markup before decoding entities so escaped angle brackets remain literal prose.
  const unmarked = line.replace(/<(?:\/?[a-z][^<>]*|\d{2,}:[\d:.]+)>/giu, '')
  return unmarked.replace(/&[a-z]+;/gu, (entity) => CAPTION_ENTITIES.get(entity) ?? entity).trim()
}

function contentSections(text: string, format: SubtitleFormat): string[] | undefined {
  const sections = text
    .replace(/\r\n?/gu, '\n')
    .trim()
    .split(/\n(?:[\t ]*\n)+/u)
  if (format === 'srt') return sections
  const header = sections.shift() ?? ''
  const [signature = ''] = header.split('\n', 1)
  if (!VTT_HEADER.test(signature) || header.includes('-->')) return undefined
  return sections
}

/**
 * Only a well-formed timing line can establish a place. A damaged block leaves the file unread.
 * @param text Decoded source, before block interpretation.
 * @param format Confirmed subtitle syntax.
 * @returns Ready timed blocks, or undefined when the cue boundaries cannot be established.
 */
function cueBlocks(text: string, format: SubtitleFormat): ReadyBlock<TimeLocator>[] | undefined {
  const sections = contentSections(text, format)
  if (!sections) return undefined
  const blocks: ReadyBlock<TimeLocator>[] = []
  let previous = new Set<string>()
  for (const section of sections) {
    const [first = '', ...rest] = section.split('\n').map((line) => line.trim())
    if (format === 'webvtt' && VTT_SERVICE_BLOCK.test(first)) continue
    const hasIdentifier = format === 'srt' ? /^\d+$/u.test(first) : !first.includes('-->')
    const [timing = '', ...payload] = hasIdentifier ? rest : [first, ...rest]
    const locator = readCuePlace(timing, format)
    if (!locator) return undefined
    const captions = payload.map(captionLine).filter(Boolean)
    const fresh = captions.filter((line) => !previous.has(line))
    previous = new Set(captions)
    if (fresh.length > 0) blocks.push({ kind: 'paragraph', text: fresh.join('\n'), locator })
  }
  return blocks
}

/**
 * Read standalone subtitle cues without inferring any relationship with another material.
 * @param bytes Bytes of the confirmed subtitle copy.
 * @param format Confirmed subtitle syntax chosen by the caller.
 * @returns Ready timed fragments, or an unread gap without guessed prose or time.
 */
export function readSubtitleCues(bytes: Uint8Array, format: SubtitleFormat): MaterialExtraction {
  const text = decodeMaterialText(bytes)
  if (text === undefined) return unsupportedTextEncoding()
  const blocks = cueBlocks(text, format)
  if (!blocks?.length)
    return unreadTextFile('file-damaged', 'Передайте файл субтитров с репликами.')
  return { fragments: fragmentReadyBlocks(blocks, joinCuePlaces), gaps: [] }
}
