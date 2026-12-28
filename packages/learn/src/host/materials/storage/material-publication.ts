import { createHash, randomUUID } from 'node:crypto'
import { Readable } from 'node:stream'
import { ReadableStream } from 'node:stream/web'

import { readPlanVersion } from '../../authoring/index.ts'
import { courseRecordContract, type PublishedCourseStore } from '../../library/index.ts'
import { createCourseFileRepository } from '../../reading/index.ts'
import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { readCourseFile } from '../../storage/read-course-file.ts'
import {
  classifyRecord,
  type OccupiedRecord,
  type RecordContract,
} from '../../storage/record-envelope.ts'
import { formatChecksum } from '../../storage/record-formats.ts'
import {
  type createRecordWriter,
  requireSettledMaterialPublication,
} from '../../storage/record-writer.ts'
import { stageCourseFile } from '../../storage/stage-course-file.ts'
import { storageUnavailable, StoreError } from '../../storage/store-error.ts'
import { isUnknownWriteFailure } from '../../storage/store-write-errors.ts'
import { projectMaterialView, repeatMaterialState } from '../model/material-view.ts'
import { isClosedPageGap } from '../model/read-static-page.ts'
import { selectedMaterialVersion } from '../model/source-availability.ts'
import { isErasedResult } from '../model/source-fragment.ts'
import type { MaterialPublication, PreparedMaterial } from '../service/add-material.ts'
import type { AuthorizedMaterialSource } from '../service/material-ports.ts'
import { bindGapDecisionRecords } from './gap-decision-record.ts'
import {
  MATERIAL_COPY_UNAVAILABLE,
  materialKey,
  materialVersionKey,
  type MaterialVersionRecord,
  parseMaterialRecord,
  parseProcessingResultRecord,
  processedContent,
  processingResultKey,
  type ProcessingResultRecord,
} from './source-records.ts'
import {
  decodeContent,
  materialsContract,
  materialVersionsContract,
  processingResultsContract,
  sourceInventory,
} from './source-snapshot.ts'

type Writer = ReturnType<typeof createRecordWriter>
type Material = NonNullable<ReturnType<typeof parseMaterialRecord>>
type NewMetadata = Pick<Material, 'title' | 'kind' | 'addedBy' | 'purpose' | 'storedState'>
type StagedFile = Awaited<ReturnType<typeof stageCourseFile<typeof ORIGINAL | typeof RESULT>>>
type Content = NonNullable<ReturnType<typeof processedContent.safeParse>['data']>
type Fingerprint = { sum: string; byteSize: number }
type SourceProof = {
  open: ReturnType<typeof acquiredBytes>
  copy: Fingerprint | null
  received: Fingerprint | null
}
type ReuseScope = Readonly<{
  targetCourseId: string
  source: AuthorizedMaterialSource
  received: Readonly<Fingerprint>
}>
type ReuseGrant = Readonly<{ scope: ReuseScope; courseId: string; materialId: string }>
export type AuthorizeMaterialReuse = (scope: ReuseScope) => ReuseGrant | undefined
const matchesGrant = (current: ReuseGrant | undefined, previous: ReuseGrant) =>
  current?.scope === previous.scope &&
  current.courseId === previous.courseId &&
  current.materialId === previous.materialId
type Entry = {
  material: Material
  versions: MaterialVersionRecord[]
  results: ProcessingResultRecord[]
  planned: number | null
  current: number | null
}
const FIRST = 1
const ORIGINAL = 'material-original'
const RESULT = 'material-result'
const aborted = { kind: 'ABORTED' } as const
const unavailable = () => storageUnavailable('read-failed', 'Хранилище недоступно.')
const missing = (entity: 'course' | 'material', id: string) =>
  ({ kind: 'entity-not-found', entity, id }) as const
const invalid = (field: 'source' | 'transcriptOf') =>
  ({
    kind: 'invalid-input',
    issues: [{ path: `request.${field}`, reason: 'unknown-value', limit: null }],
  }) as const

function readable<T>(rows: Iterable<[string, OccupiedRecord<T>]>) {
  return [...rows].map(([, row]) => {
    if (row.kind !== 'readable') throw unavailable()
    return row.data
  })
}

function liveResults(entry: Entry, version: MaterialVersionRecord) {
  if (version.storedState === 'erased') return []
  return entry.results.filter((result) => {
    const erased = isErasedResult(result.resultNumber, version.erasedResultNumber)
    return !erased && result.materialVersion === version.materialVersion
  })
}

function view(entry: Entry, choices: Parameters<typeof projectMaterialView>[5]) {
  const latest = new Map<number, ProcessingResultRecord>()
  for (const version of entry.versions) {
    const result = liveResults(entry, version)[0]
    if (result) latest.set(version.materialVersion, result)
  }
  return projectMaterialView(
    entry.material,
    entry.versions,
    latest,
    entry.current,
    entry.planned !== null,
    choices,
  )
}

/**
 * A standalone version/result is not a published material.
 * @param store The selected ready native opening.
 * @param writer Authority reads using that same opening.
 * @param courseId Exact course to capture without crossing an await.
 * @returns Classified, joined material facts, or undefined for a missing course.
 */
function capture(store: PublishedCourseStore, writer: Writer, courseId: string) {
  requireSettledMaterialPublication(store, courseId)
  const raw = writer.read('courses', courseId)
  if (raw === undefined) return
  const course = classifyRecord(courseId, raw, courseRecordContract)
  if (course.kind !== 'readable' || course.data.state === 'deleting') throw unavailable()
  const { state, changeNumber, currentPlanVersion } = course.data
  const plan =
    currentPlanVersion === null
      ? null
      : readPlanVersion(writer.read, courseId, currentPlanVersion).record
  if (plan?.kind === 'unreadable') throw unavailable()
  const rows = sourceInventory(store, () => {}, courseId)
  const versions = readable(rows.versions().entries())
  const results = readable(rows.results().entries())
  const materials = readable(rows.materials().entries())
  const entries = materials.map((material): Entry => {
    const { materialId } = material
    const planned =
      plan?.data.materials.find((ref) => ref.materialId === materialId)?.materialVersion ?? null
    const selected = selectedMaterialVersion(
      { ...material, plannedMaterialVersion: planned },
      changeNumber,
    )
    const owned = versions.filter((version) => version.materialId === materialId)
    const current = owned.some((v) => v.materialVersion === selected && v.storedState !== 'erased')
      ? selected
      : null
    return {
      material,
      planned,
      current,
      versions: owned.sort((left, right) => right.materialVersion - left.materialVersion),
      results: results
        .filter((result) => result.materialId === materialId)
        .sort((left, right) => right.resultNumber - left.resultNumber),
    }
  })
  const decisions = readable(bindGapDecisionRecords(store, () => {}).course(courseId).records).sort(
    (left, right) => left.decidedAt.localeCompare(right.decidedAt),
  )
  const choices = decisions.map(({ choice, gaps }) => ({
    choice,
    gaps: gaps.flatMap((ref) => {
      const result = results.find(
        (r) =>
          r.materialId === ref.materialId &&
          r.materialVersion === ref.materialVersion &&
          r.resultNumber === ref.resultNumber,
      )
      const shown = result?.gaps.find((gap) => gap.gapId === ref.gapId)
      return shown ? [{ ref, locator: shown.locator }] : []
    }),
  }))
  return { state, entries, choices }
}

function acquiredBytes(source: AuthorizedMaterialSource) {
  return source.kind === 'chat-text'
    ? () => ReadableStream.from([Buffer.from(source.text)])
    : source.open
}

function admittedBytes({ source, extraction }: PreparedMaterial) {
  // A login/checkout shell is not an authorized copy of the closed contents.
  if (extraction.fragments.length === 0) {
    if (source.kind === 'link' && extraction.gaps.some(({ reason }) => reason === 'no-access'))
      return null
    if (source.kind === 'source-course' && extraction.gaps.some(isClosedPageGap)) return null
  }
  return acquiredBytes(source)
}

async function measure(
  open: NonNullable<ReturnType<typeof acquiredBytes>>,
  signal: AbortSignal,
  prefixSize = 0,
) {
  const hash = createHash('sha256')
  const prefixHash = createHash('sha256')
  let byteSize = 0
  for await (const chunk of open()) {
    signal.throwIfAborted()
    hash.update(chunk)
    if (byteSize < prefixSize) prefixHash.update(chunk.subarray(0, prefixSize - byteSize))
    byteSize += chunk.byteLength
  }
  return {
    sum: formatChecksum(hash.digest('hex')),
    byteSize,
    prefixSum: formatChecksum(prefixHash.digest('hex')),
  }
}

async function sourceProof(prepared: PreparedMaterial, signal: AbortSignal): Promise<SourceProof> {
  const open = admittedBytes(prepared)
  if (!open) return { open, copy: null, received: null }
  const copy = await measure(open, signal)
  if (!prepared.partialCopy) return { open, copy, received: copy }
  if (!prepared.openCompleteSource) return { open, copy, received: null }
  const received = await measure(prepared.openCompleteSource, signal, copy.byteSize)
  if (received.byteSize <= copy.byteSize || received.prefixSum !== copy.sum) throw unavailable()
  return { open, copy, received }
}

function repeat(
  entries: readonly Entry[],
  source: AuthorizedMaterialSource,
  proof: SourceProof,
  matches: (version: MaterialVersionRecord, fingerprint: Fingerprint) => boolean,
) {
  return entries.find(({ material, versions }) =>
    versions.some((version) => {
      if (version.storedState === 'erased') return false
      if (proof.received) return matches(version, proof.received)
      const storedAddress = material.sourceLocation ?? version.origin.address
      return (
        proof.copy === null &&
        source.kind === 'link' &&
        material.kind === 'link' &&
        version.copyState === 'none' &&
        version.checksum === null &&
        storedAddress === source.address
      )
    }),
  )
}

const sourceLocation = (source: AuthorizedMaterialSource) => {
  if (source.kind === 'chat-text') return null
  return source.kind === 'file' ? source.sourceLocation : source.address
}

function write<T extends { courseId: string }>(
  writer: Writer,
  signal: AbortSignal,
  table: 'materials' | 'material_versions' | 'processing_results',
  key: string,
  data: T,
  contract: RecordContract<T>,
) {
  const { courseId } = data
  return writer.write({
    table,
    key,
    courseId,
    value: { v: contract.version, owner: courseId, data },
    contract,
    signal,
  })
}

function readyContent({ extraction }: PreparedMaterial) {
  return {
    fragments: extraction.fragments.map((fragment) => ({
      ...fragment,
      processingKind: null,
      imageFileId: null,
      area: null,
    })),
    frames: [],
  }
}

function reusableResult(entry: Entry, sum: string) {
  const version = entry.versions.find((candidate) => candidate.materialVersion === entry.current)
  if (!version || version.checksum !== sum || version.copyState !== 'full') return
  const result = liveResults(entry, version)[0]
  if (result?.contentFileId && !hasAugmentation(result)) return result
}

const hasAugmentation = (result: ProcessingResultRecord) =>
  result.operationId !== null ||
  result.text !== null ||
  result.manifest.transcriptFrom !== null ||
  result.manifest.processors.length > 0 ||
  result.imageFileIds.length > 0

function portableReadyContent(bytes: Uint8Array) {
  const content = decodeContent(bytes)
  if (!content || content.frames.length > 0) return false
  return content.fragments.every(
    (part) =>
      part.fragmentKind === 'verbatim' &&
      !part.recognised &&
      !part.checkOriginal &&
      part.imageFileId === null,
  )
}

const copyStatus = (original: StagedFile | undefined, partial: boolean | undefined) => {
  if (!original) return { copyState: 'none', noCopyReason: MATERIAL_COPY_UNAVAILABLE } as const
  if (partial)
    return { copyState: 'partial', noCopyReason: 'Копия сохранена не полностью.' } as const
  return { copyState: 'full', noCopyReason: null } as const
}

/**
 * Validate the record before staging; extraction gaps get new result-local references.
 * @param identity The fresh material and version in this course.
 * @param prepared The reader output bound to authorized acquisition.
 * @param content The canonical fragment payload.
 * @param at A single publication timestamp shared with the version and material.
 * @param reused An independently eligible result, without its former file references.
 * @returns The strict first result, with its private content ID still to be assigned.
 */
function firstResult(
  identity: Pick<MaterialVersionRecord, 'courseId' | 'materialId' | 'materialVersion'>,
  prepared: PreparedMaterial,
  content: Content,
  at: string,
  reused: ProcessingResultRecord | undefined,
) {
  const { courseId, materialId, materialVersion } = identity
  const gaps = prepared.extraction.gaps.map((gap, index) => ({
    ...gap,
    gapId: `gap-${String(index + 1)}`,
    processingKind: null,
  }))
  const manifest = {
    processors: [],
    settings: '',
    coveredParts: content.fragments.map(({ locator }) => locator),
    transcriptFrom: null,
  }
  return parseProcessingResultRecord(
    processingResultKey(courseId, materialId, materialVersion, FIRST),
    {
      ...identity,
      resultNumber: FIRST,
      operationId: null,
      contentFileId: null,
      text: null,
      imageFileIds: [],
      manifest: reused?.manifest ?? manifest,
      gaps: reused?.gaps ?? gaps,
      includedPartCount: reused?.includedPartCount ?? content.fragments.length,
      createdAt: at,
    },
  )
}

/**
 * Keep the full received size when proved; an unproved prefix must never establish source identity.
 * @param result First result whose identity and timestamp are shared by the version.
 * @param fingerprint Complete source fingerprint, or only the copy's fingerprint when unproved.
 * @param original Exact copy staged in this opening, possibly partial.
 * @param partialCopy Whether the retained bytes represent only part of the source.
 * @returns The first immutable version and its independent copy state.
 */
function firstVersion(
  result: ProcessingResultRecord,
  fingerprint: Fingerprint | null,
  original: StagedFile | undefined,
  partialCopy: boolean | undefined,
): MaterialVersionRecord {
  const { courseId, materialId, materialVersion, createdAt } = result
  const copy = original?.file
  return {
    courseId,
    materialId,
    materialVersion,
    createdAt,
    checksum: fingerprint?.sum ?? null,
    ...copyStatus(original, partialCopy),
    origin: { address: '', readAt: createdAt },
    storedState: 'received',
    erasedResultNumber: null,
    copyFileIds: copy ? [copy.fileId] : [],
    volume: fingerprint
      ? { byteSize: fingerprint.byteSize, pages: null, durationSeconds: null }
      : null,
  }
}

/**
 * The native adapter stages only proved bytes, then uses the existing record acknowledgement and
 * course queue. No attempt cleans an uncertain write; reopening creates a fresh observation scope.
 * @param store The selected profile's ready native domain.
 * @param writer The writer fenced for that exact opening.
 * @param directory The directory retained by that opening's profile lock.
 * @param queue The single course queue of the opening.
 * @param canChangeCourse The existing startup/deletion eligibility hook when composed in Host.
 * @param authorizeReuse A trusted, same-call authorization lookup; absent means never reuse across courses.
 * @returns Scoped material writes and an authoritative metadata snapshot.
 */
export function bindMaterialPublication(
  store: PublishedCourseStore,
  writer: Writer,
  directory: OwnedDirectory,
  queue: Pick<CourseWriteQueue, 'within'>,
  canChangeCourse: (courseId: string) => boolean,
  authorizeReuse?: AuthorizeMaterialReuse,
) {
  const files = createCourseFileRepository(directory, writer, 'material')

  function matchesReceived(version: MaterialVersionRecord, fingerprint: Fingerprint) {
    if (version.checksum !== fingerprint.sum) return false
    if (version.copyState === 'full') return true
    // Historical partial-copy digests can be the prefix digest; those rows recorded the copy size.
    const [fileId] = version.copyFileIds
    if (
      version.copyState !== 'partial' ||
      version.copyFileIds.length !== 1 ||
      !fileId ||
      version.volume?.byteSize !== fingerprint.byteSize
    )
      return false
    const file = files.read(version.courseId, fileId)
    return file.role === ORIGINAL && file.byteSize < fingerprint.byteSize
  }

  const entryInCourse = (courseId: string, id: string) =>
    capture(store, writer, courseId)?.entries.find(({ material }) => material.materialId === id)

  function compatibleResult(grant: ReuseGrant) {
    const { courseId, materialId, scope } = grant
    const entry = entryInCourse(courseId, materialId)
    if (entry?.material.kind === scope.source.kind) return reusableResult(entry, scope.received.sum)
  }

  async function reusable(grant: ReuseGrant) {
    const { courseId, scope } = grant
    const result = compatibleResult(grant)
    if (!result?.contentFileId) return
    const file = files.read(courseId, result.contentFileId)
    if (file.role !== RESULT) throw unavailable()
    const bytes = await readCourseFile(directory, courseId, file)
    if (!portableReadyContent(bytes)) return
    // Recheck the confirmed result after I/O: authorization cannot resurrect an erased result.
    const rechecked = compatibleResult(grant)
    const currentGrant = authorizeReuse?.(scope)
    if (rechecked?.contentFileId === file.fileId && matchesGrant(currentGrant, grant))
      return { result, bytes }
  }

  function chooseReuse(
    source: AuthorizedMaterialSource,
    courseId: string,
    received: Fingerprint | null,
  ) {
    if (!authorizeReuse || !received) return
    // Only the trusted lookup sees this attempt's exact scope. A grant cached from any earlier
    // call (including before reopen) cannot authorize this one, even for the same identities.
    const scope = Object.freeze({ targetCourseId: courseId, source, received })
    const grant = authorizeReuse(scope)
    if (grant?.scope !== scope || grant.courseId === courseId) return
    return reusable(grant)
  }

  function validateTranscript(
    prepared: PreparedMaterial,
    id: string | undefined,
    entries: readonly Entry[],
  ) {
    if (id === undefined) return
    const { source, mediaType } = prepared
    if (
      source.kind !== 'file' ||
      (mediaType !== 'application/x-subrip' && mediaType !== 'text/vtt')
    )
      return invalid('transcriptOf')
    const target = entries.find(({ material }) => material.materialId === id)
    if (!target) return missing('material', id)
    const version =
      target.versions.find((v) => v.materialVersion === target.current) ?? target.versions[0]
    const video = version?.copyFileIds.some((fileId) =>
      files.read(version.courseId, fileId).mediaType.startsWith('video/'),
    )
    if (!video) return invalid('transcriptOf')
  }

  /**
   * Never treat an interrupted call as proof of absence.
   * @param courseId The exact course owner.
   * @param operation The feature's preparation and deciding callback.
   * @param signal The calling tool's cancellation lifetime.
   * @returns Acknowledgement, cancellation or a sanitized failure.
   */
  const within: MaterialPublication['within'] = async (courseId, operation, signal) => {
    return (
      (await queue.within(
        courseId,
        async (active) => {
          try {
            const captured = capture(store, writer, courseId)
            if (!captured) return missing('course', courseId)
            if (!canChangeCourse(courseId)) throw unavailable()
            writer.requireCourseMutation(courseId)
            return await operation(
              {
                stage: (prepared, transcriptOf) =>
                  stage(courseId, captured, prepared, transcriptOf, active),
              },
              active,
            )
          } catch (error) {
            if (isUnknownWriteFailure(error)) return { kind: 'TOOL_OUTCOME_UNKNOWN' }
            if (error instanceof StoreError && error.outcome.kind !== 'content-unavailable')
              return error.outcome
            if (active.aborted) return aborted
            return { kind: 'storage-unavailable', reason: 'read-failed' }
          }
        },
        signal,
      )) ?? aborted
    )
  }

  /**
   * Prepare the next effect without confirming any record while the source callback is active.
   * @param courseId The admitted target under the course queue.
   * @param captured The authoritative entry set taken inside the queue.
   * @param prepared Independently acquired replayable bytes and reader output.
   * @param transcriptOf An optional same-course video to validate before any staging.
   * @param signal The combined request and store-opening cancellation.
   * @returns A private publication continuation or a validation refusal.
   */
  async function stage(
    courseId: string,
    captured: NonNullable<ReturnType<typeof capture>>,
    prepared: PreparedMaterial,
    transcriptOf: string | undefined,
    signal: AbortSignal,
  ) {
    const issue = validateTranscript(prepared, transcriptOf, captured.entries)
    if (issue) return issue
    const content = processedContent.safeParse(readyContent(prepared)).data
    if (!content || content.fragments.some((fragment) => !fragment.text.trim()))
      return invalid('source')
    const proof = await sourceProof(prepared, signal)
    const prior = repeat(captured.entries, prepared.source, proof, matchesReceived)
    if (prior)
      return {
        publish: (metadata: NewMetadata) =>
          publishRepeat(prior, captured, prepared.source, metadata, signal),
      }
    return stageFirst(courseId, prepared, content, proof, signal)
  }

  /**
   * A repeat can replace only deciding metadata; it never rewrites retained bytes or results.
   * @param prior The matching material already published in this course.
   * @param captured The acting course state and its confirmed choices.
   * @param source The present independently authorized input.
   * @param metadata The add intent; only learner supply affects provenance on repeats.
   * @param signal A cancellation before the deciding put leaves the old material intact.
   * @returns The ordinary acknowledged projection or a cancellation.
   */
  async function publishRepeat(
    prior: Entry,
    captured: NonNullable<ReturnType<typeof capture>>,
    source: AuthorizedMaterialSource,
    metadata: NewMetadata,
    signal: AbortSignal,
  ) {
    const before = prior.material
    const { courseId, materialId } = before
    const location = before.kind === source.kind ? sourceLocation(source) : null
    const material = {
      ...before,
      ...repeatMaterialState(before, metadata.addedBy, captured.state),
      sourceLocation: location ?? before.sourceLocation,
    }
    const changed =
      before.addedBy !== material.addedBy ||
      before.storedState !== material.storedState ||
      before.sourceLocation !== material.sourceLocation
    if (changed) {
      const acknowledged = await write(
        writer,
        signal,
        'materials',
        materialKey(courseId, materialId),
        material,
        materialsContract,
      )
      if (!acknowledged) return aborted
    } else if (signal.aborted) {
      return aborted
    }
    return { kind: 'acknowledged', value: view({ ...prior, material }, captured.choices) } as const
  }

  /**
   * Bind both immutable files and numbered records to a previously unused material ID.
   * @param courseId The queue's owner.
   * @param prepared Already proved replayable source and ready reader metadata.
   * @param content Strictly validated file-format payload.
   * @param proof Reopenable byte stream and its observed checksum.
   * @param proof.open The authorized stream, if the source had bytes.
   * @param proof.copy Fingerprint of the bytes staged from the opener.
   * @param proof.received Fingerprint of the complete source, when proved.
   * @param signal The store-opening and request lifetime.
   * @returns A private publication continuation, or invalid-input.
   */
  async function stageFirst(
    courseId: string,
    prepared: PreparedMaterial,
    content: Content,
    proof: SourceProof,
    signal: AbortSignal,
  ) {
    const materialId = randomUUID()
    requireFreeFirstSlots(courseId, materialId)
    const identity = { courseId, materialId, materialVersion: FIRST }
    const at = new Date().toISOString()
    const reused = await chooseReuse(prepared.source, courseId, proof.received)
    const result = firstResult(identity, prepared, content, at, reused?.result)
    if (!result) return invalid('source')
    signal.throwIfAborted()
    const original = await stageOriginal(courseId, prepared, proof)
    const ready =
      result.includedPartCount > 0
        ? await stageContent(courseId, content, reused?.bytes)
        : undefined
    const fingerprint = proof.received ?? proof.copy
    const version = firstVersion(result, fingerprint, original, prepared.partialCopy)
    result.contentFileId = ready?.file.fileId ?? null
    return {
      publish(metadata: NewMetadata) {
        return commitFirst(
          metadata,
          sourceLocation(prepared.source),
          version,
          result,
          [original, ready],
          signal,
        )
      },
    }
  }

  function requireFreeFirstSlots(courseId: string, id: string) {
    const slots = [
      ['materials', materialKey(courseId, id)],
      ['material_versions', materialVersionKey(courseId, id, FIRST)],
      ['processing_results', processingResultKey(courseId, id, FIRST, FIRST)],
    ] as const
    for (const [table, key] of slots) {
      if (writer.read(table, key) !== undefined) throw unavailable()
    }
  }

  async function stageOriginal(
    courseId: string,
    { source, mediaType }: PreparedMaterial,
    { open, copy }: SourceProof,
  ) {
    if (!open) return
    const type =
      source.kind === 'chat-text' ? 'text/plain' : (source.mediaType ?? 'application/octet-stream')
    const staged = await stageCourseFile(directory, courseId, open(), {
      role: ORIGINAL,
      audience: 'browser',
      fileName: 'material',
      mediaType: mediaType ?? type,
    })
    if (staged.file.checksum !== copy?.sum) throw unavailable()
    return staged
  }

  const stageContent = (courseId: string, content: Content, alreadyPrepared?: Uint8Array) =>
    stageCourseFile(
      directory,
      courseId,
      Readable.from([alreadyPrepared ?? Buffer.from(JSON.stringify(content))]),
      {
        role: RESULT,
        audience: 'server',
        fileName: 'result.json',
        mediaType: 'application/json',
      },
    )

  /**
   * Retire staging links only after the final deciding write acknowledges.
   * @param metadata Validated add fields and initial state.
   * @param location Protected source location, not passed to the response.
   * @param version Immutable first version describing the owned copy.
   * @param result Immutable first result, possibly wholly unread.
   * @param staged The file proofs that this publication alone can retire.
   * @param signal The current course write lifetime.
   * @returns The acknowledged view, or pre-dispatch cancellation.
   */
  async function commitFirst(
    metadata: NewMetadata,
    location: string | null,
    version: MaterialVersionRecord,
    result: ProcessingResultRecord,
    staged: readonly (StagedFile | undefined)[],
    signal: AbortSignal,
  ) {
    const { courseId, materialId, createdAt } = version
    const current = result.includedPartCount > 0 ? FIRST : null
    const material: Material = {
      ...metadata,
      courseId,
      materialId,
      firstReadVersion: current,
      acceptedVersions: [],
      packageTransfer: 'undecided',
      packagedState: null,
      sourceLocation: location,
      transcriptOf: null,
      addedAt: createdAt,
    }
    for (const copy of staged) {
      if (copy && !(await files.confirm(copy.file, signal))) return aborted
    }
    const key = materialKey(courseId, materialId)
    const versionKey = materialVersionKey(courseId, materialId, FIRST)
    const resultKey = processingResultKey(courseId, materialId, FIRST, FIRST)
    const writes = [
      () =>
        write(writer, signal, 'material_versions', versionKey, version, materialVersionsContract),
      () =>
        write(writer, signal, 'processing_results', resultKey, result, processingResultsContract),
      () => write(writer, signal, 'materials', key, material, materialsContract),
    ]
    for (const put of writes) {
      if (!(await put())) return aborted
    }
    for (const copy of staged) copy?.retire()
    return {
      kind: 'acknowledged',
      value: view({ material, versions: [version], results: [result], planned: null, current }, []),
    } as const
  }

  return {
    within,
    snapshot(courseId: string) {
      const current = capture(store, writer, courseId)
      if (!current) return { kind: 'unreadable', reason: 'missing' } as const
      return {
        kind: 'readable',
        items: current.entries.map((entry) => view(entry, current.choices)),
      } as const
    },
  }
}
