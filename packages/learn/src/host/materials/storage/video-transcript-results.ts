import { Readable } from 'node:stream'
import { isDeepStrictEqual } from 'node:util'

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
const INITIAL_MATERIAL_VERSION = 1
export const shownVersion = ({ selected, versions }: MaterialEntry) => {
  // Without a selection, only the actually present initial unread version can be targeted.
  const exact = selected ?? INITIAL_MATERIAL_VERSION
  return versions.find(({ materialVersion }) => materialVersion === exact)
}
export const isSubtitleType = (type: string | undefined) =>
  type === 'application/x-subrip' || type === 'text/vtt'

function time(start: number, end: number): Extract<SourceLocator, { kind: 'time' }> {
  return { kind: 'time', label: `${String(start)}–${String(end)} с`, start, end }
}

const speechGap = 'speech-not-analysed'
type Fragment = Content['fragments'][number]
type Cue = Fragment & { locator: ReturnType<typeof time> }
const throughCue = (cues: readonly Cue[]) =>
  cues.reduce((end, { locator }) => Math.max(end, locator.end), 0)
const byStart = (a: Fragment, b: Fragment) => Number(a.locator.start) - Number(b.locator.start)

type GapPlace = Omit<Gap, 'gapId'>
const gapPlaceKey = ({ locator, reason, processingKind, remedy }: GapPlace) =>
  JSON.stringify([
    locator.kind,
    locator.start,
    locator.end,
    locator.label,
    reason,
    processingKind,
    remedy,
  ])

/**
 * Reuse a previous generated ID only for the same place. Baseline IDs remain reserved.
 * @param entry The full numbered history used to avoid collisions.
 * @param latest The previous head whose unchanged speech places can retain their decisions.
 * @param data The new result with the original baseline places.
 * @returns A deterministic identity for each transformed or newly reported gap.
 */
function derivedGapIds(
  entry: MaterialEntry,
  latest: ProcessingResultRecord,
  data: ProcessingResultRecord,
) {
  const used = new Set(entry.results.flatMap(({ gaps }) => gaps.map(({ gapId }) => gapId)))
  const reserved = new Set(data.gaps.map(({ gapId }) => gapId))
  const priorPlaces = latest.gaps.filter(
    ({ reason, gapId }) => reason === speechGap && !reserved.has(gapId),
  )
  const reusable = new Map<string, Gap[]>()
  for (const gap of priorPlaces.reverse()) {
    const key = gapPlaceKey(gap)
    const matching = reusable.get(key) ?? []
    matching.push(gap)
    reusable.set(key, matching)
  }
  let index = 0
  return (gap: GapPlace) => {
    const stable = reusable.get(gapPlaceKey(gap))?.pop()
    if (stable) return stable.gapId
    let id: string
    do id = `subtitle-speech-${String(data.resultNumber)}-${String(++index)}`
    while (used.has(id))
    return id
  }
}

function remainingGap(
  gap: Gap,
  through: number,
  duration: number | null,
  identify: (gap: GapPlace) => string,
): Gap[] {
  if (gap.reason !== speechGap) return [gap]
  const { locator } = gap
  const known =
    locator.kind === 'time' ? locator : duration === null ? undefined : time(0, duration)
  if (!known || known.start >= through) return [gap]
  if (known.end <= through) return []
  const narrowed = { ...gap, locator: time(through, known.end) }
  return [{ ...narrowed, gapId: identify(narrowed) }]
}

/**
 * Replace speech in the proven prefix, without estimating word boundaries.
 * @param base The immutable baseline content (including frames).
 * @param cues Verified timings and text of the supplied transcript.
 * @param result The baseline manifest and unread places.
 * @param duration Proven video length, when available.
 * @param identify Generates fresh identities for changed unread places.
 * @returns The new content and the matching coverage and gaps.
 */
function addSpeech(
  base: Content,
  cues: Cue[],
  result: ProcessingResultRecord,
  duration: number | null,
  identify: (gap: GapPlace) => string,
) {
  const through = throughCue(cues)
  const gaps = result.gaps.flatMap((gap) => remainingGap(gap, through, duration, identify))
  const replaced = new Set<string>()
  const kept = base.fragments.filter(({ locator, processingKind }) => {
    if (processingKind !== 'speech') return true
    if (locator.kind === 'time' && locator.start >= through) return true
    replaced.add(JSON.stringify(locator))
    // There is no word-level alignment to salvage text that straddles the last cue.
    const end = locator.kind === 'time' ? locator.end : duration
    if (end === null || end > through) {
      const remaining =
        end === null
          ? ({ kind: 'unknown', label: 'unknown', start: null, end: null } as const)
          : time(through, end)
      const gap = {
        locator: remaining,
        reason: speechGap,
        processingKind: 'speech',
        remedy: null,
      } as const
      gaps.push({ ...gap, gapId: identify(gap) })
    }
    return false
  })
  const covered = result.manifest.coveredParts.filter(
    (locator) => !replaced.has(JSON.stringify(locator)),
  )
  return {
    content: { ...base, fragments: [...kept, ...cues].sort(byStart) },
    gaps,
    coveredParts: [...covered, ...cues.map(({ locator }) => locator)],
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
      const { locator, recognised, checkOriginal, text, fragmentKind, imageFileId, area } = fragment
      if (locator.kind !== 'time') throw transcriptUnavailable()
      const invalid = [
        recognised,
        checkOriginal,
        locator.start >= locator.end,
        fragmentKind !== 'verbatim',
        text.trim() === '',
        imageFileId !== null,
        area !== null,
      ]
      if (invalid.some(Boolean)) throw transcriptUnavailable()
      return { ...fragment, locator, processingKind: 'speech' as const }
    })
  }

  /**
   * The manifest alone cannot acknowledge publication of any cue bytes.
   * @param video The exact prospective video result.
   * @param subtitle The standalone result of its pinned subtitle.
   * @param signal The admitting scope's lifetime.
   */
  async function requirePublishedCues(
    video: ProcessingResultRecord,
    subtitle: ProcessingResultRecord,
    signal: AbortSignal,
  ) {
    const cues = await cuesOf(subtitle, signal)
    const { fragments, frames } = await contentOf(video, signal)
    if (fragments.length + frames.length !== video.includedPartCount) throw transcriptUnavailable()
    const through = throughCue(cues)
    const supplied = fragments.filter(({ locator, processingKind }) => {
      if (processingKind !== 'speech') return false
      return Number(locator.start) < through
    })
    if (!isDeepStrictEqual(supplied, cues.sort(byStart))) throw transcriptUnavailable()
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
   * @param identify Generates a fresh identity for a changed unread place.
   * @param onStage A private file may become durable once placement starts.
   * @returns Whether the new result was acknowledged.
   */
  async function appendWithSpeech(
    base: ProcessingResultRecord,
    subtitle: ProcessingResultRecord,
    duration: number | null,
    key: string,
    signal: AbortSignal,
    identify: (gap: GapPlace) => string,
    onStage: () => void,
  ) {
    const original = await contentOf(base, signal)
    const cues = await cuesOf(subtitle, signal)
    const { content, gaps, coveredParts } = addSpeech(original, cues, base, duration, identify)
    const { courseId } = base
    signal.throwIfAborted()
    onStage()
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
    const confirmed = await writeResult(
      key,
      {
        ...base,
        contentFileId: staged.file.fileId,
        text: null,
        gaps,
        manifest: {
          ...base.manifest,
          coveredParts,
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
    // A confirmed capture contains every occupied result slot under the same course queue.
    const resultNumber = latest.resultNumber + 1
    if (!Number.isSafeInteger(resultNumber)) throw transcriptUnavailable()
    const key = processingResultKey(courseId, materialId, materialVersion, resultNumber)
    return { key, baseline, latest, resultNumber }
  }

  /**
   * Append one numbered result while preserving all previously addressed results.
   * @param video The exact target version and its result history.
   * @param entries All confirmed same-course material histories.
   * @param signal The admitting scope's lifetime.
   * @param attachment A transcript to insert, otherwise restore the baseline.
   * @param attachment.subtitle The standalone subtitle result supplying cues.
   * @param attachment.onStage The publication's file staging fence.
   * @returns Whether the immutable result was acknowledged by the guarded writer.
   */
  async function append(
    video: Video,
    entries: readonly MaterialEntry[],
    signal: AbortSignal,
    attachment?: { subtitle: ProcessingResultRecord; onStage: () => void },
  ) {
    const { key, baseline, latest, resultNumber } = nextSlot(video)
    const data = { ...baseline, resultNumber, operationId: null, createdAt: nextTimestamp(entries) }
    const identify = derivedGapIds(video.entry, latest, data)
    if (attachment)
      return appendWithSpeech(
        data,
        attachment.subtitle,
        video.version.volume?.durationSeconds ?? null,
        key,
        signal,
        identify,
        attachment.onStage,
      )
    // Restoration shares verified immutable bytes, but a newly expanded gap is not the old place.
    await contentOf(baseline, signal)
    const prior = new Map(latest.gaps.map(({ gapId, locator }) => [gapId, locator]))
    const gaps = baseline.gaps.map((gap) => {
      if (gap.reason !== speechGap) return gap
      if (isDeepStrictEqual(prior.get(gap.gapId), gap.locator)) return gap
      return { ...gap, gapId: identify(gap) }
    })
    return writeResult(key, { ...data, gaps }, signal)
  }

  return { append, requirePublishedCues, writeMaterial, copiedAs }
}
