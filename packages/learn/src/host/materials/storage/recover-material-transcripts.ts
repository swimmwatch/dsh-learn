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
import type { ProcessingResultRecord } from './source-records.ts'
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
const invalid = {
  kind: 'invalid-input',
  issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
} as const
const missing = (id: string) => ({ kind: 'entity-not-found', entity: 'material', id }) as const
const find = (entries: readonly MaterialEntry[], id: string) =>
  entries.find(({ material }) => material.materialId === id)

function exactVersion(entries: readonly MaterialEntry[], pin: Pin): Video | undefined {
  const entry = find(entries, pin.materialId)
  const version = entry?.versions.find(
    ({ materialVersion }) => materialVersion === pin.materialVersion,
  )
  if (entry && version && version.storedState !== 'erased') return { entry, version }
}

function checkAck(ack: boolean, signal: AbortSignal) {
  // Guarded puts return false only before dispatch with this same signal already aborted.
  if (!ack) signal.throwIfAborted()
}

function patchedMaterial(
  current: MaterialEntry['material'],
  changes: Readonly<MaterialChanges>,
  transcriptOf: Pin | null,
) {
  const { state, ...metadata } = changes
  const hasPatch = Object.keys(changes).length > 0
  if (!hasPatch && samePin(current.transcriptOf, transcriptOf)) return current
  return { ...current, ...metadata, storedState: state ?? current.storedState, transcriptOf }
}

function liveHead(video: Video | undefined) {
  return video && latestMaterialResult(video.entry, video.version)
}

const videoType = (type: string) => type.startsWith('video/')

function transcriptHeads(entries: readonly MaterialEntry[], id: string) {
  return entries.flatMap((entry) =>
    entry.versions.flatMap((version) => {
      const result = latestMaterialResult(entry, version)
      if (result?.manifest.transcriptFrom?.materialId !== id) return []
      return [{ entry, version, result }]
    }),
  )
}

function pendingHead(entries: readonly MaterialEntry[], material: MaterialEntry['material']) {
  const { materialId, transcriptOf } = material
  const bound = transcriptOf ? liveHead(exactVersion(entries, transcriptOf)) : undefined
  const heads = transcriptHeads(entries, materialId)
  const later = heads.filter(({ result }) => {
    if (samePin(pinOf(result), transcriptOf)) return false
    if (transcriptOf && !bound) throw transcriptUnavailable()
    if (bound?.createdAt === result.createdAt) throw transcriptUnavailable()
    return !bound || Date.parse(result.createdAt) > Date.parse(bound.createdAt)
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
  const requireSettled = (id: string) => {
    if (interrupted.has(id)) throw transcriptUnavailable()
  }

  function subtitleResult(entry: MaterialEntry, version = shownVersion(entry)) {
    if (entry.material.kind !== 'file' || !version || !results.copiedAs(version, isSubtitleType))
      return
    return latestMaterialResult(entry, version)
  }

  function pinnedSubtitle(entry: MaterialEntry, result: ProcessingResultRecord) {
    const from = result.manifest.transcriptFrom
    const version =
      from && entry.versions.find(({ materialVersion }) => materialVersion === from.materialVersion)
    if (!version) throw transcriptUnavailable()
    if (version.storedState === 'erased') return
    const source = subtitleResult(entry, version)
    if (!source?.includedPartCount) throw transcriptUnavailable()
    return source
  }

  async function firstRead(video: Video, signal: AbortSignal) {
    const material = video.entry.material
    if (material.firstReadVersion !== null) return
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
    if (!results.copiedAs(video.version, videoType)) throw transcriptUnavailable()
    checkAck(await results.append(video, entries, signal), signal)
  }

  type Attachment = { video: Video; subtitle: ProcessingResultRecord; returning: boolean }
  function attachmentFor(
    video: Video | null | undefined,
    subtitle: ProcessingResultRecord | undefined,
    current: MaterialEntry['material'],
    next: MaterialEntry['material'],
    repeated: boolean,
  ): Attachment | undefined {
    if (!video || !subtitle?.includedPartCount || next.storedState === 'excluded') return
    const moved = !samePin(current.transcriptOf, next.transcriptOf)
    const restored = current.storedState === 'excluded' && next.storedState === 'candidate'
    if (moved || repeated || restored) return { video, subtitle, returning: !moved }
  }
  async function apply(
    entries: readonly MaterialEntry[],
    current: MaterialEntry['material'],
    next: MaterialEntry['material'],
    attachment: Attachment | undefined,
    signal: AbortSignal,
  ) {
    const old = current.transcriptOf
    const { courseId, materialId, transcriptOf } = next
    // Returning to the saved exact pin already has a binding. Commit participation first so
    // startup can distinguish an interrupted return from an interrupted exclusion.
    interrupted.add(courseId)
    const link = async ({ video, subtitle }: Attachment) => {
      checkAck(await results.append(video, entries, signal, subtitle), signal)
    }
    if (attachment && !attachment.returning) await link(attachment)
    if (next !== current) checkAck(await results.writeMaterial(next, signal), signal)
    if (attachment?.returning) await link(attachment)
    if (attachment) await firstRead(attachment.video, signal)
    const stale = next.storedState === 'excluded' || !samePin(old, transcriptOf)
    if (old && stale) await restore(entries, old, materialId, signal)
    interrupted.delete(courseId)
  }

  function planChange(
    entries: readonly MaterialEntry[],
    entry: MaterialEntry,
    target: string | undefined,
    changes: Readonly<MaterialChanges>,
    repeated: boolean,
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
    const attachment = attachmentFor(video, subtitle, current, next, repeated)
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
    changes: Readonly<MaterialChanges>,
    signal: AbortSignal,
    repeated = false,
  ) {
    requireSettled(courseId)
    const captured = captureMaterialAuthority(store, courseId, writer.read)
    const entry = captured && find(captured.entries, materialId)
    if (!captured || !entry) throw transcriptUnavailable()
    const { entries } = captured
    const plan = planChange(entries, entry, target, changes, repeated)
    if ('kind' in plan) return plan
    const { next, attachment } = plan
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
    if (!results.copiedAs(video.version, videoType)) throw transcriptUnavailable()
    await results.cuesOf(subtitle, signal)
    await results.contentOf(video.result, signal)
    const material = entry.material
    const storedState = material.storedState === 'excluded' ? 'candidate' : material.storedState
    const transcriptOf = pinOf(video.version)
    checkAck(
      await results.writeMaterial({ ...material, transcriptOf, storedState }, signal),
      signal,
    )
    return transcriptOf
  }

  /**
   * Resume returning an excluded file without replacing a different subtitle's later result.
   * @param entries Confirmed same-course material records.
   * @param entry The participating subtitle.
   * @param active Its already confirmed exact target version.
   * @param signal The locked pre-ready opening's lifetime.
   */
  async function recoverReturn(
    entries: readonly MaterialEntry[],
    entry: MaterialEntry,
    active: Pin,
    signal: AbortSignal,
  ) {
    const video = exactVersion(entries, active)
    const head = liveHead(video)
    if (!video || head?.manifest.transcriptFrom !== null) return
    const previousLink = video.entry.results.find(
      ({ materialVersion, manifest }) =>
        materialVersion === active.materialVersion && manifest.transcriptFrom !== null,
    )?.manifest.transcriptFrom
    if (previousLink && previousLink.materialId !== entry.material.materialId) return
    if (!results.copiedAs(video.version, videoType)) throw transcriptUnavailable()
    const subtitle = subtitleResult(entry)
    if (!subtitle?.includedPartCount) return
    checkAck(await results.append(video, entries, signal, subtitle), signal)
    await firstRead(video, signal)
  }

  async function settleHeads(
    entries: readonly MaterialEntry[],
    entry: MaterialEntry,
    heads: ReturnType<typeof transcriptHeads>,
    active: Pin | null,
    signal: AbortSignal,
  ) {
    for (const head of heads) {
      const source = pinnedSubtitle(entry, head.result)
      const pin = pinOf(head.version)
      if (!source || !samePin(active, pin)) {
        await restore(entries, pin, entry.material.materialId, signal)
      } else if (head.entry.material.firstReadVersion === null) {
        if (!results.copiedAs(head.version, videoType)) throw transcriptUnavailable()
        await results.contentOf(head.result, signal)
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
    const source = pending && pinnedSubtitle(entry, pending.result)
    const recovered = pending && source && (await completeBinding(entry, pending, source, signal))
    const active = recovered ?? transcriptOf
    const participates = Boolean(recovered) || storedState !== 'excluded'
    await settleHeads(entries, entry, heads, participates ? active : null, signal)
    if (active && participates && !recovered) await recoverReturn(entries, entry, active, signal)
  }

  async function recoverCourse(courseId: string, signal: AbortSignal) {
    writer.requireCourseMutation(courseId)
    const capture = () => captureMaterialAuthority(store, courseId, writer.read)
    const initial = capture()
    if (!initial) return
    const ids = new Set(
      initial.entries.flatMap(({ material, results }) => [
        ...(material.transcriptOf ? [material.materialId] : []),
        ...results.flatMap(({ manifest }) =>
          manifest.transcriptFrom ? [manifest.transcriptFrom.materialId] : [],
        ),
      ]),
    )
    for (const id of ids) {
      signal.throwIfAborted()
      const current = capture()
      const entry = current && find(current.entries, id)
      if (!current || !entry) throw transcriptUnavailable()
      await recoverSubtitle(current.entries, entry, signal)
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
