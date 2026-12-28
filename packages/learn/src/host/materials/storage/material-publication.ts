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
import { selectedMaterialVersion } from '../model/source-availability.ts'
import { isErasedResult } from '../model/source-fragment.ts'
import type { MaterialPublication, PreparedMaterial } from '../service/add-material.ts'
import type { AuthorizedMaterialSource } from '../service/material-ports.ts'
import { bindGapDecisionRecords } from './gap-decision-record.ts'
import {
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
type SourceProof = { open: ReturnType<typeof acquiredBytes>; sum: string | null }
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
  if (source.kind === 'link' && extraction.fragments.length === 0) {
    if (extraction.gaps.some(({ reason }) => reason === 'no-access')) return null
  }
  return acquiredBytes(source)
}

async function checksum(open: ReturnType<typeof acquiredBytes>, signal: AbortSignal) {
  if (!open) return null
  const hash = createHash('sha256')
  for await (const chunk of open()) {
    signal.throwIfAborted()
    hash.update(chunk)
  }
  return formatChecksum(hash.digest('hex'))
}

function repeat(entries: readonly Entry[], source: AuthorizedMaterialSource, sum: string | null) {
  return entries.find(({ material, versions }) =>
    versions.some((version) => {
      if (version.storedState === 'erased') return false
      if (sum) return version.checksum === sum && version.copyState === 'full'
      const storedAddress = material.sourceLocation ?? version.origin.address
      return (
        source.kind === 'link' &&
        material.kind === 'link' &&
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
  if (!original) return { copyState: 'none', noCopyReason: 'Копия недоступна.' } as const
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

function firstVersion(
  { courseId, materialId, materialVersion, createdAt }: ProcessingResultRecord,
  checksum: string | null,
  original: StagedFile | undefined,
  partialCopy: boolean | undefined,
): MaterialVersionRecord {
  return {
    courseId,
    materialId,
    materialVersion,
    createdAt,
    checksum,
    ...copyStatus(original, partialCopy),
    origin: { address: '', readAt: createdAt },
    storedState: 'received',
    erasedResultNumber: null,
    copyFileIds: original ? [original.file.fileId] : [],
    volume: original
      ? { byteSize: original.file.byteSize, pages: null, durationSeconds: null }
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
 * @returns Scoped material writes and an authoritative metadata snapshot.
 */
export function bindMaterialPublication(
  store: PublishedCourseStore,
  writer: Writer,
  directory: OwnedDirectory,
  queue: Pick<CourseWriteQueue, 'within'>,
  canChangeCourse: (courseId: string) => boolean,
) {
  const files = createCourseFileRepository(directory, writer)

  const entryInCourse = (courseId: string, id: string) =>
    capture(store, writer, courseId)?.entries.find(({ material }) => material.materialId === id)

  async function reusable(
    grant: NonNullable<PreparedMaterial['authorizedReuse']>,
    kind: Material['kind'],
    sum: string,
  ) {
    const entry = entryInCourse(grant.courseId, grant.materialId)
    if (!entry || entry.material.kind !== kind) return
    const result = reusableResult(entry, sum)
    if (!result?.contentFileId) return
    const file = files.read(grant.courseId, result.contentFileId)
    if (file.role !== RESULT) throw unavailable()
    const bytes = await readCourseFile(directory, grant.courseId, file)
    if (!portableReadyContent(bytes)) return
    // Recheck the confirmed result after I/O: authorization cannot resurrect an erased result.
    const now = entryInCourse(grant.courseId, grant.materialId)
    const rechecked = now ? reusableResult(now, sum) : undefined
    if (rechecked?.contentFileId === file.fileId) return { result, bytes }
  }

  function chooseReuse(prepared: PreparedMaterial, courseId: string, sum: string | null) {
    const grant = prepared.authorizedReuse
    if (!grant || grant.courseId === courseId || !sum || prepared.partialCopy) return
    return reusable(grant, prepared.source.kind, sum)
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
    let activeSignal = signal
    try {
      return (
        (await queue.within(
          courseId,
          async (active) => {
            activeSignal = active
            const captured = capture(store, writer, courseId)
            if (!captured) return missing('course', courseId)
            if (!canChangeCourse(courseId)) throw unavailable()
            writer.requireCourseMutation(courseId)
            return operation(
              {
                stage: (prepared, transcriptOf) =>
                  stage(courseId, captured, prepared, transcriptOf, active),
              },
              active,
            )
          },
          signal,
        )) ?? aborted
      )
    } catch (error) {
      if (isUnknownWriteFailure(error)) return { kind: 'TOOL_OUTCOME_UNKNOWN' }
      if (error instanceof StoreError && error.outcome.kind !== 'content-unavailable')
        return error.outcome
      if (activeSignal?.aborted) return aborted
      return { kind: 'storage-unavailable', reason: 'read-failed' }
    }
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
    const open = admittedBytes(prepared)
    const sum = await checksum(open, signal)
    const prior = prepared.partialCopy ? undefined : repeat(captured.entries, prepared.source, sum)
    if (prior)
      return {
        publish: (metadata: NewMetadata) =>
          publishRepeat(prior, captured, prepared.source, metadata, signal),
      }
    return stageFirst(courseId, prepared, content, { open, sum }, signal)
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
    if (signal.aborted) return aborted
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
   * @param proof.sum Digest computed from that stream, never from the request.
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
    const { sum } = proof
    const reused = await chooseReuse(prepared, courseId, sum)
    const result = firstResult(identity, prepared, content, at, reused?.result)
    if (!result) return invalid('source')
    signal.throwIfAborted()
    const original = await stageOriginal(courseId, prepared, proof)
    const ready =
      result.includedPartCount > 0
        ? await stageContent(courseId, content, reused?.bytes)
        : undefined
    const version = firstVersion(result, sum, original, prepared.partialCopy)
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
    if (writer.read('materials', materialKey(courseId, id)) !== undefined) throw unavailable()
    if (writer.read('material_versions', materialVersionKey(courseId, id, FIRST)) !== undefined)
      throw unavailable()
    if (
      writer.read('processing_results', processingResultKey(courseId, id, FIRST, FIRST)) !==
      undefined
    )
      throw unavailable()
  }

  async function stageOriginal(
    courseId: string,
    { source, mediaType }: PreparedMaterial,
    { open, sum }: SourceProof,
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
    if (staged.file.checksum !== sum) throw unavailable()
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
    const versionKey = materialVersionKey(courseId, materialId, FIRST)
    if (
      !(await write(
        writer,
        signal,
        'material_versions',
        versionKey,
        version,
        materialVersionsContract,
      ))
    )
      return aborted
    const resultKey = processingResultKey(courseId, materialId, FIRST, FIRST)
    if (
      !(await write(
        writer,
        signal,
        'processing_results',
        resultKey,
        result,
        processingResultsContract,
      ))
    )
      return aborted
    const key = materialKey(courseId, materialId)
    if (!(await write(writer, signal, 'materials', key, material, materialsContract)))
      return aborted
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
