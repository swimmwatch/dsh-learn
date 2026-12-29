import { extname } from 'node:path'

import type { CourseToolInvocation } from '../../authoring/index.ts'
import type { LearnMaterialWriteAddRequest } from '../../types.ts'
import {
  MAX_ARCHIVE_BYTES,
  type OfficeReadyInput,
  openOfficeReadyContainer,
} from '../model/office-ready-container.ts'
import { appendOriginalCourseGaps } from '../model/original-course-gaps.ts'
import { readDocxReadyText } from '../model/read-docx-ready-text.ts'
import {
  decodeMaterialText,
  readMaterialText,
  unreadTextFile,
} from '../model/read-material-text.ts'
import { readPdfReadyText } from '../model/read-pdf-ready-text.ts'
import { readPptxReadyText } from '../model/read-pptx-ready-text.ts'
import { readStaticPage } from '../model/read-static-page.ts'
import { readSubtitleCues } from '../model/read-subtitle-cues.ts'
import type { PreparedMaterial, PrepareMaterial } from '../service/add-material.ts'
import type { AuthorizedMaterialSource } from '../service/material-ports.ts'
import { acquireCheckedMaterialLink } from './material-link-transport.ts'
import { acquireConversationFile } from './scoped-material-file.ts'

export type MaterialCaller = CourseToolInvocation & { host?: unknown }
type Acquired = Exclude<AuthorizedMaterialSource, { kind: 'chat-text' }>
const WEB_PAGE = 'text/html'
const ZIP = 'application/zip'
const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
const PRESENTATION = 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
const extensionTypes = new Map([
  ['.txt', 'text/plain'],
  ['.md', 'text/plain'],
  ['.html', WEB_PAGE],
  ['.htm', WEB_PAGE],
  ['.pdf', 'application/pdf'],
  ['.docx', WORD],
  ['.pptx', PRESENTATION],
  ['.srt', 'application/x-subrip'],
  ['.vtt', 'text/vtt'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.mp4', 'video/mp4'],
  ['.webm', 'video/webm'],
  ['.wav', 'audio/wav'],
  ['.mp3', 'audio/mpeg'],
])

function materialType(source: Acquired) {
  const name = 'sourceLocation' in source ? source.address : new URL(source.address).pathname
  const named = extensionTypes.get(extname(name).toLowerCase())
  const { mediaType } = source
  if (!mediaType || mediaType === 'application/octet-stream')
    return named ?? 'application/octet-stream'
  if (mediaType === 'application/mp4') return named ?? mediaType
  return mediaType
}

const explicitWebLocation = (location: string) => /^https?:/iu.test(location.trimStart())

async function sourceBytes(
  open: NonNullable<Acquired['open']>,
  signal: AbortSignal,
  office: boolean,
) {
  const chunks: Uint8Array[] = []
  // Pass at most one byte beyond the existing Office admission bound, so the reader returns
  // its own typed limit gap without loading the complete archive. Staging still owns the full copy.
  let remaining = office ? MAX_ARCHIVE_BYTES + 1 : Infinity
  for await (const chunk of open()) {
    signal.throwIfAborted()
    const part = chunk.subarray(0, remaining)
    chunks.push(part)
    remaining -= part.byteLength
    if (remaining === 0) break
  }
  return Buffer.concat(chunks)
}

const imageGap = () => unreadTextFile('image-not-analysed', 'Передайте описание изображений.')
const speechGap = () =>
  unreadTextFile('speech-not-analysed', 'Передайте файл субтитров или текст речи.')

function unreadMedia(mediaType: string) {
  if (mediaType.startsWith('video/')) {
    const gaps = [...speechGap().gaps, ...imageGap().gaps]
    return { fragments: [], gaps }
  }
  if (mediaType.startsWith('audio/')) return speechGap()
  if (mediaType.startsWith('image/')) return imageGap()
  return unreadTextFile('format-unsupported', 'Передайте доступный файл или вставьте текст.')
}

type Ready = Pick<PreparedMaterial, 'extraction' | 'pages' | 'documentTitle'> & {
  warning?: string | null
}
const html = (bytes: Uint8Array): Ready => {
  const { documentTitle, ...extraction } = readStaticPage(decodeMaterialText(bytes) ?? null)
  return { extraction, ...(documentTitle && { documentTitle }) }
}

function verifiedOffice<T>(
  office: ReturnType<typeof openOfficeReadyContainer>,
  read: (input: OfficeReadyInput) => T,
) {
  const proof = { identified: false }
  const result = read({
    office,
    identified: () => {
      proof.identified = true
    },
  })
  if (proof.identified) return result
}

function readOfficeZip(bytes: Uint8Array): Ready & { mediaType: string } {
  try {
    const office = openOfficeReadyContainer(bytes)
    const word = verifiedOffice(office, readDocxReadyText)
    if (word) return { extraction: word, mediaType: WORD }
    const slides = verifiedOffice(office, readPptxReadyText)
    if (slides) {
      const { pageCount, ...extraction } = slides
      return { extraction, pages: pageCount, mediaType: PRESENTATION }
    }
  } catch {
    // Archive admission itself failed; there is no proved Office subtype to report.
  }
  return { extraction: unreadMedia(ZIP), mediaType: ZIP }
}

const readyReaders = new Map<string, (bytes: Uint8Array) => Ready | Promise<Ready>>([
  [
    'application/pdf',
    async (bytes) => {
      const { pageCount, warning, ...extraction } = await readPdfReadyText(bytes)
      return { extraction, pages: pageCount, warning }
    },
  ],
  [WORD, (bytes) => ({ extraction: readDocxReadyText(bytes) })],
  [
    PRESENTATION,
    (bytes) => {
      const { pageCount, ...extraction } = readPptxReadyText(bytes)
      return { extraction, pages: pageCount }
    },
  ],
  ['application/x-subrip', (bytes) => ({ extraction: readSubtitleCues(bytes, 'srt') })],
  ['text/vtt', (bytes) => ({ extraction: readSubtitleCues(bytes, 'webvtt') })],
  [WEB_PAGE, html],
  ['application/xhtml+xml', html],
  ['text/plain', (bytes) => ({ extraction: readMaterialText(bytes) })],
])

/**
 * Dispatch only the existing ready readers, using acquired replay bytes, never the source path.
 * @param source Native file copy or the checked link body; a closed page has no opener.
 * @param signal The shared acquiring write lifetime.
 * @returns Ready fragments, unread gaps and the reader's existing metadata.
 */
async function extract(
  source: Acquired,
  signal: AbortSignal,
): Promise<Ready & Pick<PreparedMaterial, 'mediaType'>> {
  const mediaType = materialType(source)
  const { open } = source
  if (!open) return { extraction: readStaticPage(null) }
  if (mediaType === ZIP) return readOfficeZip(await sourceBytes(open, signal, true))
  const read = readyReaders.get(mediaType)
  if (!read) return { extraction: unreadMedia(mediaType), mediaType }
  const office = mediaType === WORD || mediaType === PRESENTATION
  const bytes = await sourceBytes(open, signal, office)
  return { ...(await read(bytes)), mediaType }
}

/**
 * A requested role grants nothing: prove the exact supplied literal in this chat's own user history.
 * @param request A model request, not trusted evidence of provenance.
 * @param caller The same native Agent that owns the tool invocation.
 * @returns Whether this conversation proves that the learner supplied the input.
 */
export async function learnerSupplied(
  request: LearnMaterialWriteAddRequest,
  caller: MaterialCaller,
) {
  if (request.addedBy !== 'learner') return false
  const { source } = request
  const value = source.kind === 'chat-text' ? source.text : source.location
  if (!value?.trim()) return false
  const nativeCourse = source.kind === 'source-course' && !explicitWebLocation(value)
  const { session } = caller.agent
  const events = await session.readEvents(session.inheritedEventCount).catch(() => undefined)
  caller.signal.throwIfAborted()
  return (
    events?.some((event) => {
      if (event.type !== 'user/message' || event.surfaceOp !== 'append') return false
      if (event.data.source.kind !== 'user' || event.sourceEventSeqs !== undefined) return false
      return event.data.content.some((part) => {
        if (part.type !== 'text') return false
        if (part.text === value) return true
        // A bare filename may be an ordinary word, not a supplied file reference.
        if (source.kind === 'file' || source.kind === 'chat-text' || nativeCourse) return false
        const words = part.text.split(/\s+/u)
        return words.includes(value)
      })
    }) === true
  )
}

/**
 * Stage only within the proven acquisition's lifetime; the publication owner decides after it closes.
 * @param request Already shaped source input; the add service validates bounds before acquisition.
 * @param caller Current native dispatch context, including the execution target.
 * @param warn Retains only a trusted warning from the format reader for this reply.
 * @returns The add service's scoped preparation callback.
 */
export function prepareMaterialSource(
  request: LearnMaterialWriteAddRequest,
  caller: MaterialCaller,
  warn: (warning: string) => void,
): PrepareMaterial {
  return async (stage, signal) => {
    const { kind, location } = request.source
    if (location === undefined)
      return {
        kind: 'invalid-input',
        issues: [{ path: 'request.source.location', reason: 'required', limit: null }],
      }
    const consume = async (source: Acquired, attachment = false) => {
      const { extraction, warning, ...metadata } = await extract(source, signal)
      if (warning) warn(warning)
      const prepared: PreparedMaterial = {
        source,
        extraction: { ...extraction, gaps: appendOriginalCourseGaps(kind, extraction.gaps) },
        ...metadata,
        ...(attachment && { learnerSupplied: true }),
      }
      return stage(prepared)
    }
    const nativeCourse = kind === 'source-course' && !explicitWebLocation(location)
    // Transport and material role are separate: only explicit web course sources go to HTTP.
    if (kind === 'file' || nativeCourse)
      return acquireConversationFile(location, { ...caller, signal }, ({ source }, attachment) => {
        const acquired = nativeCourse ? { ...source, kind: 'source-course' as const } : source
        return consume(acquired, attachment)
      })
    const result = await acquireCheckedMaterialLink(location, signal)
    if (result.kind !== 'acquired') return result
    if (result.source.kind === 'chat-text')
      return { kind: 'material-unavailable', reason: 'unreachable' }
    return consume({ ...result.source, kind: kind === 'source-course' ? 'source-course' : 'link' })
  }
}
