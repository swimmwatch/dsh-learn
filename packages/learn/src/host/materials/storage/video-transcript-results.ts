import { Readable } from 'node:stream'

import { createCourseFileRepository } from '../../reading/index.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { readCourseFile } from '../../storage/read-course-file.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { stageCourseFile } from '../../storage/stage-course-file.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import type { SourceLocator } from '../../types.ts'
import { latestMaterialResult, type MaterialEntry } from './material-list-snapshot.ts'
import {
  materialKey,
  type MaterialVersionRecord,
  processingResultKey,
  type ProcessingResultRecord,
} from './source-records.ts'
import { decodeContent, materialsContract, processingResultsContract } from './source-snapshot.ts'

type Writer = ReturnType<typeof createRecordWriter>
type Content = NonNullable<ReturnType<typeof decodeContent>>
type Gap = ProcessingResultRecord['gaps'][number]
export type Pin = Pick<MaterialVersionRecord, 'materialId' | 'materialVersion'>
export type Video = { entry: MaterialEntry; version: MaterialVersionRecord }
export const transcriptUnavailable = () =>
  storageUnavailable('read-failed', 'Хранилище недоступно.')
export const samePin = (a: Pin | null, b: Pin | null) =>
  a?.materialId === b?.materialId && a?.materialVersion === b?.materialVersion
export const pinOf = ({ materialId, materialVersion }: Pin): Pin => ({
  materialId,
  materialVersion,
})
export const shownVersion = ({ current, versions }: MaterialEntry) =>
  current === null
    ? versions[0]
    : versions.find(({ materialVersion }) => materialVersion === current)
export const isSubtitleType = (type: string | undefined) =>
  type === 'application/x-subrip' || type === 'text/vtt'

function time(start: number, end: number): Extract<SourceLocator, { kind: 'time' }> {
  return { kind: 'time', label: `${String(start)}–${String(end)} с`, start, end }
}

function remainingGap(gap: Gap, through: number, duration: number | null): Gap[] {
  if (gap.reason !== 'speech-not-analysed') return [gap]
  const { locator } = gap
  const place = locator.kind === 'time' ? locator : undefined
  const known =
    place ?? (locator.kind === 'unknown' && duration !== null ? time(0, duration) : undefined)
  if (!known || known.start >= through) return [gap]
  if (known.end <= through) return []
  return [{ ...gap, locator: time(through, known.end) }]
}

function addSpeech(
  base: Content,
  speech: readonly (Content['fragments'][number] & {
    locator: Extract<SourceLocator, { kind: 'time' }>
  })[],
  result: ProcessingResultRecord,
  duration: number | null,
) {
  const through = speech.reduce((end, { locator }) => Math.max(end, locator.end), 0)
  const other = base.fragments.filter(
    ({ locator, processingKind }) =>
      processingKind !== 'speech' || (locator.kind === 'time' && locator.start >= through),
  )
  return {
    content: { ...base, fragments: [...other, ...speech] },
    gaps: result.gaps.flatMap((gap) => remainingGap(gap, through, duration)),
  }
}

function nextTimestamp(entries: readonly MaterialEntry[]) {
  const latest = entries.reduce(
    (max, entry) =>
      entry.results.reduce((value, { createdAt }) => Math.max(value, Date.parse(createdAt)), max),
    0,
  )
  // Relink recovery compares the two exact version histories even if the wall clock moved back.
  return new Date(Math.max(Date.now(), latest + 1)).toISOString()
}

/**
 * Preserve baseline and linked history; only new result slots and owned result files are written.
 * @param writer This opening's fenced and acknowledgement-aware writer.
 * @param directory The matching locked profile directory.
 * @returns Exact-version transcript result operations for live publication and startup.
 */
export function bindVideoTranscriptResults(writer: Writer, directory: OwnedDirectory) {
  const files = createCourseFileRepository(directory, writer, 'material')
  const copiedAs = (version: MaterialVersionRecord, test: (type: string) => boolean) =>
    version.storedState !== 'erased' &&
    version.copyFileIds.some((id) => {
      const file = files.read(version.courseId, id)
      return file.role === 'material-original' && test(file.mediaType)
    })

  async function contentOf(result: ProcessingResultRecord, signal: AbortSignal): Promise<Content> {
    const { courseId, contentFileId, includedPartCount } = result
    if (contentFileId === null && includedPartCount === 0) return { fragments: [], frames: [] }
    if (contentFileId === null) throw transcriptUnavailable()
    const file = files.read(courseId, contentFileId)
    if (file.role !== 'material-result') throw transcriptUnavailable()
    const bytes = await readCourseFile(directory, courseId, file)
    signal.throwIfAborted()
    const content = decodeContent(bytes)
    if (!content) throw transcriptUnavailable()
    return content
  }

  async function cuesOf(result: ProcessingResultRecord, signal: AbortSignal) {
    const { fragments } = await contentOf(result, signal)
    if (!fragments.length) throw transcriptUnavailable()
    return fragments.map((fragment) => {
      const { locator, recognised, checkOriginal } = fragment
      if (locator.kind !== 'time' || recognised || checkOriginal) throw transcriptUnavailable()
      return { ...fragment, locator, processingKind: 'speech' as const }
    })
  }

  function writeMaterial(data: MaterialEntry['material'], signal: AbortSignal) {
    const { courseId, materialId } = data
    const key = materialKey(courseId, materialId)
    const contract = materialsContract
    return writer.write({
      table: 'materials',
      key,
      courseId,
      signal,
      contract,
      value: { v: contract.version, owner: courseId, data },
    })
  }

  /**
   * Derived content is private; its placement must acknowledge before publishing its pointer.
   * @param base The new result record with the original properties restored.
   * @param subtitle The exact readable subtitle result.
   * @param duration Proven video duration, if recorded.
   * @param key The unused next result slot.
   * @param signal The admitting scope's lifetime.
   * @returns Whether the new result was acknowledged.
   */
  async function appendWithSpeech(
    base: ProcessingResultRecord,
    subtitle: ProcessingResultRecord,
    duration: number | null,
    key: string,
    signal: AbortSignal,
  ) {
    const original = await contentOf(base, signal)
    const cues = await cuesOf(subtitle, signal)
    const { content, gaps } = addSpeech(original, cues, base, duration)
    const { courseId } = base
    const staged = await stageCourseFile(
      directory,
      courseId,
      Readable.from([Buffer.from(JSON.stringify(content))]),
      {
        role: 'material-result',
        audience: 'server',
        fileName: 'result.json',
        mediaType: 'application/json',
      },
    )
    if (!(await files.confirm(staged.file, signal))) return false
    const covered = cues.map(({ locator }) => locator)
    const confirmed = await writeResult(
      key,
      {
        ...base,
        contentFileId: staged.file.fileId,
        text: null,
        gaps,
        manifest: {
          ...base.manifest,
          coveredParts: [...base.manifest.coveredParts, ...covered],
          transcriptFrom: pinOf(subtitle),
        },
        includedPartCount: content.fragments.length + content.frames.length,
      },
      signal,
    )
    if (confirmed) staged.retire()
    return confirmed
  }

  function writeResult(key: string, data: ProcessingResultRecord, signal: AbortSignal) {
    const contract = processingResultsContract
    const { courseId } = data
    return writer.write({
      table: 'processing_results',
      key,
      courseId,
      signal,
      contract,
      value: { v: contract.version, owner: courseId, data },
    })
  }

  function nextSlot({ entry, version }: Video) {
    const { courseId, materialId, materialVersion, erasedResultNumber } = version
    const erasedThrough = erasedResultNumber ?? 0
    const latest = latestMaterialResult(entry, version)
    const baseline = entry.results.find(
      (result) =>
        result.materialVersion === materialVersion &&
        result.manifest.transcriptFrom === null &&
        result.resultNumber > erasedThrough,
    )
    if (!latest || !baseline) throw transcriptUnavailable()
    const resultNumber = latest.resultNumber + 1
    const key = processingResultKey(courseId, materialId, materialVersion, resultNumber)
    if (!Number.isSafeInteger(resultNumber) || writer.read('processing_results', key) !== undefined)
      throw transcriptUnavailable()
    return { key, baseline, resultNumber }
  }

  async function append(
    video: Video,
    entries: readonly MaterialEntry[],
    signal: AbortSignal,
    subtitle?: ProcessingResultRecord,
  ) {
    const { key, baseline, resultNumber } = nextSlot(video)
    const data = { ...baseline, resultNumber, operationId: null, createdAt: nextTimestamp(entries) }
    if (subtitle)
      return appendWithSpeech(
        data,
        subtitle,
        video.version.volume?.durationSeconds ?? null,
        key,
        signal,
      )
    // Restoration shares the existing verified immutable content instead of recreating it.
    await contentOf(baseline, signal)
    return writeResult(key, data, signal)
  }

  return { append, contentOf, cuesOf, writeMaterial, copiedAs }
}
