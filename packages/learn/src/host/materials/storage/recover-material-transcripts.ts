import type { PublishedCourseStore } from '../../library/index.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { profileKey } from '../../storage/record-formats.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { readStoreGeneration } from '../../storage/store-state.ts'
import { isUnknownWriteFailure } from '../../storage/store-write-errors.ts'
import type { MaterialChanges } from '../service/update-material.ts'
import { readConfirmedMaterialGapDecisions } from './material-gap-snapshot.ts'
import {
  captureMaterialAuthority,
  latestMaterialResult,
  type MaterialEntry,
  projectMaterialEntry,
} from './material-list-snapshot.ts'
import type { MaterialVersionRecord, ProcessingResultRecord } from './source-records.ts'
import {
  bindVideoTranscriptResults,
  isSubtitleType,
  type Pin,
  pinOf,
  samePin,
  shownVersion,
  transcriptUnavailable,
  type Video,
} from './video-transcript-results.ts'

type Writer = ReturnType<typeof createRecordWriter>
type TranscriptChanges = MaterialChanges &
  Partial<Pick<MaterialEntry['material'], 'addedBy' | 'sourceLocation'>>
const invalid = {
  kind: 'invalid-input',
  issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
} as const
const missing = (id: string) => ({ kind: 'entity-not-found', entity: 'material', id }) as const
const find = (entries: readonly MaterialEntry[], id: string) =>
  entries.find(({ material }) => material.materialId === id)

function exactVersion(entries: readonly MaterialEntry[], pin: Pin): Video | undefined {
  const entry = find(entries, pin.materialId)
  if (!entry) return
  const version = entry.versions.find(
    ({ materialVersion }) => materialVersion === pin.materialVersion,
  )
  if (!version || version.storedState === 'erased') return
  return { entry, version }
}

function checkAck(ack: boolean, signal: AbortSignal) {
  // Guarded puts return false only before dispatch with this same signal already aborted.
  if (!ack) signal.throwIfAborted()
}

function patchedMaterial(
  current: MaterialEntry['material'],
  changes: Readonly<TranscriptChanges>,
  transcriptOf: Pin | null,
) {
  const { state, ...metadata } = changes
  const hasPatch = Object.keys(changes).length > 0
  if (!hasPatch && samePin(current.transcriptOf, transcriptOf)) return current
  return { ...current, ...metadata, storedState: state ?? current.storedState, transcriptOf }
}

const videoType = (type: string) => type.startsWith('video/')

function transcriptHeads(entries: readonly MaterialEntry[], id: string) {
  return entries.flatMap((entry) =>
    entry.versions.flatMap((version) => {
      const result = latestMaterialResult(entry, version)
      if (!result) return []
      const from = result.manifest.transcriptFrom
      if (!from || from.materialId !== id) return []
      return [{ entry, version, result, from }]
    }),
  )
}

function pendingHead(entries: readonly MaterialEntry[], material: MaterialEntry['material']) {
  const { materialId, transcriptOf } = material
  const bound = transcriptOf && exactVersion(entries, transcriptOf)
  const heads = transcriptHeads(entries, materialId)
  const later = heads.filter(({ result }) => {
    if (samePin(pinOf(result), transcriptOf)) return false
    if (transcriptOf === null) return true
    if (!bound) throw transcriptUnavailable()
    const confirmedHead = latestMaterialResult(bound.entry, bound.version)
    if (!confirmedHead || confirmedHead.createdAt === result.createdAt)
      throw transcriptUnavailable()
    return Date.parse(result.createdAt) > Date.parse(confirmedHead.createdAt)
  })
  // The write queue can have only one unfinished attachment; never guess among candidates.
  if (later.length > 1) throw transcriptUnavailable()
  return { pending: later[0], heads }
}

/**
 * The callers already hold the same course queue; this is not a second admission mechanism.
 * @param store The selected profile's native opening.
 * @param writer Its guarded native writer.
 * @param directory The matching locked directory.
 * @returns The same-course checks and ordered transcript effects.
 */
export function bindMaterialTranscripts(
  store: PublishedCourseStore,
  writer: Writer,
  directory: OwnedDirectory,
) {
  const results = bindVideoTranscriptResults(writer, directory)
  const interrupted = new Set<string>()
  const validateTarget = (entries: readonly MaterialEntry[], id: string) => {
    const entry = find(entries, id)
    if (!entry) return missing(id)
    const version = shownVersion(entry)
    if (!version || !results.copiedAs(version, videoType)) return invalid
    return { entry, version }
  }
  const requireVideo = (version: MaterialVersionRecord) => {
    if (!results.copiedAs(version, videoType)) throw transcriptUnavailable()
  }
  const requireSettled = (id: string) => {
    if (interrupted.has(id)) throw transcriptUnavailable()
  }
  const capture = (id: string) => {
    const authority = captureMaterialAuthority(store, id, writer.read)
    if (!authority) throw transcriptUnavailable()
    return authority.entries
  }
  const requireEntry = (entries: readonly MaterialEntry[], id: string) => {
    const entry = find(entries, id)
    if (!entry) throw transcriptUnavailable()
    return entry
  }

  function subtitleResult(entry: MaterialEntry, version = shownVersion(entry)) {
    if (entry.material.kind !== 'file' || !version || !results.copiedAs(version, isSubtitleType))
      return
    return latestMaterialResult(entry, version)
  }

  function pinnedSubtitle(entry: MaterialEntry, from: Pin) {
    const version = entry.versions.find(
      ({ materialVersion }) => materialVersion === from.materialVersion,
    )
    if (!version) throw transcriptUnavailable()
    if (version.storedState === 'erased') return
    const source = subtitleResult(entry, version)
    if (!source?.includedPartCount) throw transcriptUnavailable()
    return source
  }

  async function firstRead(video: Video, signal: AbortSignal) {
    const material = video.entry.material
    if (video.entry.selected !== null) return
    checkAck(
      await results.writeMaterial(
        { ...material, firstReadVersion: video.version.materialVersion },
        signal,
      ),
      signal,
    )
  }

  async function restore(
    entries: readonly MaterialEntry[],
    old: Pin,
    subtitleId: string,
    signal: AbortSignal,
  ) {
    const video = exactVersion(entries, old)
    if (!video) return
    const latest = latestMaterialResult(video.entry, video.version)
    if (latest?.manifest.transcriptFrom?.materialId !== subtitleId) return
    requireVideo(video.version)
    checkAck(await results.append(video, entries, signal), signal)
  }

  type Attachment = { video: Video; subtitle: ProcessingResultRecord }
  function attachmentFor(
    video: Video | null | undefined,
    subtitle: ProcessingResultRecord | undefined,
    current: MaterialEntry['material'],
    next: MaterialEntry['material'],
  ): Attachment | typeof invalid | undefined {
    const moved = !samePin(current.transcriptOf, next.transcriptOf)
    // An excluded subtitle must not gain a pin that falsely implies an earlier cue publication.
    if (next.storedState === 'excluded') return moved ? invalid : undefined
    if (!video || !subtitle?.includedPartCount) return
    if (moved || current.storedState === 'excluded') return { video, subtitle }
  }
  /**
   * Apply result-first publication and deciding-row-first exclusion under the same queue.
   * @param entries Confirmed same-course material and result authority.
   * @param current The previously acknowledged subtitle state.
   * @param next Its intended deciding state.
   * @param attachment A video effect that must acknowledge before publishing participation.
   * @param signal The admitting scope's lifetime.
   */
  async function apply(
    entries: readonly MaterialEntry[],
    current: MaterialEntry['material'],
    next: MaterialEntry['material'],
    attachment: Attachment | undefined,
    signal: AbortSignal,
  ) {
    const old = current.transcriptOf
    const { courseId, materialId, transcriptOf } = next
    const fence = () => interrupted.add(courseId)
    try {
      // Publication (including a return) decides participation only after the video result ACK.
      if (attachment) {
        const { video, subtitle } = attachment
        checkAck(await results.append(video, entries, signal, { subtitle, onStage: fence }), signal)
      }
      if (next !== current) {
        checkAck(await results.writeMaterial(next, signal), signal)
        fence()
      }
      if (attachment) await firstRead(attachment.video, signal)
      const stale = next.storedState === 'excluded' || !samePin(old, transcriptOf)
      if (old && stale) await restore(entries, old, materialId, signal)
    } catch (error) {
      if (isUnknownWriteFailure(error)) fence()
      throw error
    }
    interrupted.delete(courseId)
  }

  function planChange(
    entries: readonly MaterialEntry[],
    entry: MaterialEntry,
    target: string | undefined,
    changes: Readonly<TranscriptChanges>,
  ) {
    const current = entry.material
    const prior = current.transcriptOf
    // Exclusion is still a valid deciding write after an already linked subtitle was erased.
    const requestedLink = target !== undefined
    const subtitle =
      changes.state !== 'excluded' || requestedLink ? subtitleResult(entry) : undefined
    if (requestedLink && !subtitle?.includedPartCount) return invalid
    const video = selectVideo(entries, target, prior)
    if (video && 'kind' in video) return video
    const next = patchedMaterial(current, changes, video ? pinOf(video.version) : prior)
    const attachment = attachmentFor(video, subtitle, current, next)
    return { next, attachment }
  }

  function selectVideo(
    entries: readonly MaterialEntry[],
    target: string | undefined,
    prior: Pin | null,
  ) {
    if (target !== undefined) return validateTarget(entries, target)
    return prior && exactVersion(entries, prior)
  }

  async function change(
    courseId: string,
    materialId: string,
    target: string | undefined,
    changes: Readonly<TranscriptChanges>,
    signal: AbortSignal,
  ) {
    requireSettled(courseId)
    const entries = capture(courseId)
    const entry = requireEntry(entries, materialId)
    const plan = planChange(entries, entry, target, changes)
    if ('kind' in plan) return plan
    const { next, attachment } = plan
    if (attachment && 'kind' in attachment) return attachment
    const choices = readConfirmedMaterialGapDecisions(store, courseId)
    await apply(entries, entry.material, next, attachment, signal)
    return {
      kind: 'acknowledged',
      value: projectMaterialEntry({ ...entry, material: next }, choices),
    } as const
  }

  async function completeBinding(
    entry: MaterialEntry,
    video: Video & { result: ProcessingResultRecord },
    subtitle: ProcessingResultRecord,
    signal: AbortSignal,
  ) {
    requireVideo(video.version)
    await results.requirePublishedCues(video.result, subtitle, signal)
    const material = entry.material
    const storedState = material.storedState === 'excluded' ? 'candidate' : material.storedState
    const transcriptOf = pinOf(video.version)
    checkAck(
      await results.writeMaterial({ ...material, transcriptOf, storedState }, signal),
      signal,
    )
    return transcriptOf
  }

  function requireUnambiguousExclusion(
    material: MaterialEntry['material'],
    head: ReturnType<typeof transcriptHeads>[number],
  ) {
    const target = pinOf(head.version)
    if (material.storedState !== 'excluded' || !samePin(material.transcriptOf, target)) return
    // With earlier participation in this exact history, an excluded same-pin row could mean
    // either exclusion or a return whose result landed before the material ACK. Keep both records.
    const version = head.version.materialVersion
    const number = head.result.resultNumber
    const prior = head.entry.results.some(
      ({ materialVersion, resultNumber, manifest }) =>
        materialVersion === version && resultNumber < number && manifest.transcriptFrom !== null,
    )
    if (prior) throw transcriptUnavailable()
  }

  async function settleHeads(
    entries: readonly MaterialEntry[],
    entry: MaterialEntry,
    heads: ReturnType<typeof transcriptHeads>,
    active: Pin | null,
    signal: AbortSignal,
  ) {
    for (const head of heads) {
      const source = pinnedSubtitle(entry, head.from)
      const pin = pinOf(head.version)
      if (!source || !samePin(active, pin)) {
        requireUnambiguousExclusion(entry.material, head)
        await restore(entries, pin, entry.material.materialId, signal)
      } else if (head.entry.selected === null) {
        requireVideo(head.version)
        await results.requirePublishedCues(head.result, source, signal)
        await firstRead(head, signal)
      }
    }
  }

  /**
   * Bind an unfinished new head before restoring superseded results; retained pins stay readable.
   * @param entries All confirmed material authority in the course.
   * @param entry The subtitle's deciding material row.
   * @param signal The locked pre-ready opening's lifetime.
   */
  async function recoverSubtitle(
    entries: readonly MaterialEntry[],
    entry: MaterialEntry,
    signal: AbortSignal,
  ) {
    const { storedState, transcriptOf } = entry.material
    const { pending, heads } = pendingHead(entries, entry.material)
    const source = pending && pinnedSubtitle(entry, pending.from)
    const recovered = pending && source && (await completeBinding(entry, pending, source, signal))
    const active = recovered ?? transcriptOf
    const participates = Boolean(recovered) || storedState !== 'excluded'
    await settleHeads(entries, entry, heads, participates ? active : null, signal)
  }

  async function recoverCourse(courseId: string, signal: AbortSignal) {
    writer.requireCourseMutation(courseId)
    const initial = capture(courseId)
    const ids = new Set(
      initial.flatMap(({ material, results }) => [
        ...(material.transcriptOf ? [material.materialId] : []),
        ...results.flatMap(({ manifest }) =>
          manifest.transcriptFrom ? [manifest.transcriptFrom.materialId] : [],
        ),
      ]),
    )
    for (const id of ids) {
      signal.throwIfAborted()
      const entries = capture(courseId)
      await recoverSubtitle(entries, requireEntry(entries, id), signal)
    }
  }

  /** @param signal The locked pre-ready store opening's lifetime, not a tool invocation. */
  async function recover(signal: AbortSignal) {
    const generation = readStoreGeneration(writer.read('store_state', profileKey))
    if (generation.kind !== 'current') return
    for (const [courseId] of store.table('courses').entries()) {
      signal.throwIfAborted()
      try {
        await recoverCourse(courseId, signal)
      } catch (error) {
        // A course with unproved records cannot accept further transcript effects this opening.
        interrupted.add(courseId)
        signal.throwIfAborted()
        if (isUnknownWriteFailure(error)) throw error
      }
    }
  }

  return { change, requireSettled, validateTarget, subtitleResult, recover }
}
