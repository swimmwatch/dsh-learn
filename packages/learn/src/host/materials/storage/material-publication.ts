import { createHash, randomUUID } from 'node:crypto'
import { Readable } from 'node:stream'
import { ReadableStream } from 'node:stream/web'

import type { PublishedCourseStore } from '../../library/index.ts'
import { createCourseFileRepository } from '../../reading/index.ts'
import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { readCourseFile } from '../../storage/read-course-file.ts'
import type { RecordContract } from '../../storage/record-envelope.ts'
import { formatChecksum } from '../../storage/record-formats.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { stageCourseFile } from '../../storage/stage-course-file.ts'
import { storageUnavailable, StoreError } from '../../storage/store-error.ts'
import { isUnknownWriteFailure } from '../../storage/store-write-errors.ts'
import { repeatMaterialState } from '../model/material-view.ts'
import { isClosedPageGap } from '../model/read-static-page.ts'
import type { MaterialPublication, PreparedMaterial } from '../service/add-material.ts'
import type { AuthorizedMaterialSource } from '../service/material-ports.ts'
import { readConfirmedMaterialGapDecisions } from './material-gap-snapshot.ts'
import {
  captureMaterialAuthority,
  latestMaterialResult,
  type MaterialEntry,
  projectMaterialEntry,
} from './material-list-snapshot.ts'
import { bindMaterialTranscripts } from './recover-material-transcripts.ts'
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
} from './source-snapshot.ts'
import { isSubtitleType } from './video-transcript-results.ts'

type Writer = ReturnType<typeof createRecordWriter>
type Material = NonNullable<ReturnType<typeof parseMaterialRecord>>

function repeatChanges(before: Material, after: Material) {
  return {
    ...(before.addedBy !== after.addedBy && { addedBy: after.addedBy }),
    ...(before.sourceLocation !== after.sourceLocation && { sourceLocation: after.sourceLocation }),
    ...(before.storedState !== after.storedState && { state: 'candidate' as const }),
  }
}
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

/**
 * @param store The selected ready native opening.
 * @param writer Lookup of authority through that opening's existing writer.
 * @param courseId The publication's exact course.
 * @returns The admitted metadata and prior choices for the existing publication snapshot.
 */
function capture(store: PublishedCourseStore, writer: Writer, courseId: string) {
  const captured = captureMaterialAuthority(store, courseId, writer.read)
  if (!captured) return
  const choices = readConfirmedMaterialGapDecisions(store, courseId)
  return { ...captured, choices }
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
  entries: readonly MaterialEntry[],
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
  return 'sourceLocation' in source ? source.sourceLocation : source.address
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

function reusableResult(entry: MaterialEntry, sum: string) {
  const version = entry.versions.find((candidate) => candidate.materialVersion === entry.current)
  if (!version || version.checksum !== sum || version.copyState !== 'full') return
  const result = latestMaterialResult(entry, version)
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
 * @param pages Document volume from the ready PDF reader, if known.
 * @returns The first immutable version and its independent copy state.
 */
function firstVersion(
  result: ProcessingResultRecord,
  fingerprint: Fingerprint | null,
  original: StagedFile | undefined,
  partialCopy: boolean | undefined,
  pages: number | null,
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
    volume: fingerprint ? { byteSize: fingerprint.byteSize, pages, durationSeconds: null } : null,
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
  const transcripts = bindMaterialTranscripts(store, writer, directory)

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

  // A grant admits reuse of confirmed bytes, not of the source course's choices.
  const entryInCourse = (courseId: string, id: string) =>
    captureMaterialAuthority(store, courseId, writer.read)?.entries.find(
      ({ material }) => material.materialId === id,
    )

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
    entries: readonly MaterialEntry[],
  ) {
    if (id === undefined) return
    const { source, mediaType } = prepared
    if (source.kind !== 'file' || !isSubtitleType(mediaType)) return invalid('transcriptOf')
    const target = transcripts.validateTarget(entries, id)
    if ('kind' in target) return target
    const invalidCue = prepared.extraction.fragments.some(
      ({ locator, recognised, checkOriginal }) =>
        locator.kind !== 'time' || recognised || checkOriginal,
    )
    if (invalidCue) return invalid('transcriptOf')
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
            transcripts.requireSettled(courseId)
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
    if (prior && transcriptOf !== undefined && !transcripts.subtitleResult(prior))
      return invalid('transcriptOf')
    if (prior)
      return {
        publish: (metadata: NewMetadata) =>
          publishRepeat(prior, captured, prepared.source, metadata, signal, transcriptOf),
      }
    const initial = await stageFirst(courseId, prepared, content, proof, signal)
    if (!('publish' in initial)) return initial
    return withTranscript(courseId, initial, transcriptOf, signal)
  }

  /**
   * Never start a video effect before the ordinary subtitle publication acknowledges.
   * @param courseId The already-held write scope.
   * @param initial Ordinary first publication.
   * @param initial.publish Await the original deciding write before extending the operation.
   * @param transcriptOf The validated same-course video, if requested.
   * @param signal The admitting scope's lifetime.
   * @returns The ordered continuation; a wholly unread file remains standalone.
   */
  function withTranscript(
    courseId: string,
    initial: { publish(metadata: NewMetadata): ReturnType<typeof commitFirst> },
    transcriptOf: string | undefined,
    signal: AbortSignal,
  ) {
    if (transcriptOf === undefined) return initial
    return {
      async publish(metadata: NewMetadata) {
        const result = await initial.publish(metadata)
        if (result.kind !== 'acknowledged' || result.value.currentVersion === null) return result
        return transcripts.change(courseId, result.value.materialId, transcriptOf, {}, signal)
      },
    }
  }

  /**
   * A repeat can replace only deciding metadata; it never rewrites retained bytes or results.
   * @param prior The matching material already published in this course.
   * @param captured The acting course state and its confirmed choices.
   * @param source The present independently authorized input.
   * @param metadata The add intent; only learner supply affects provenance on repeats.
   * @param signal A cancellation before the deciding put leaves the old material intact.
   * @param transcriptOf A selected video, if this repeat explicitly links a subtitle.
   * @returns The acknowledged projection or a refusal.
   */
  async function publishRepeat(
    prior: MaterialEntry,
    captured: NonNullable<ReturnType<typeof capture>>,
    source: AuthorizedMaterialSource,
    metadata: NewMetadata,
    signal: AbortSignal,
    transcriptOf: string | undefined,
  ) {
    const before = prior.material
    const { courseId, materialId } = before
    const location = before.kind === source.kind ? sourceLocation(source) : null
    const material = {
      ...before,
      ...repeatMaterialState(before, metadata.addedBy, captured.state),
      sourceLocation: location ?? before.sourceLocation,
    }
    const changed = repeatChanges(before, material)
    const returnsToVideo = before.storedState === 'excluded' && before.transcriptOf !== null
    if (transcriptOf !== undefined || returnsToVideo)
      return transcripts.change(courseId, materialId, transcriptOf, changed, signal)
    if (Object.keys(changed).length > 0) {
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
    return {
      kind: 'acknowledged',
      value: projectMaterialEntry({ ...prior, material }, captured.choices),
    } as const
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
    const version = firstVersion(
      result,
      fingerprint,
      original,
      prepared.partialCopy,
      prepared.pages ?? null,
    )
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
      value: projectMaterialEntry(
        {
          material,
          versions: [version],
          results: [result],
          planned: null,
          current,
          selected: current,
          previous: new Set(),
        },
        [],
      ),
    } as const
  }

  return {
    within,
    transcripts,
    snapshot(courseId: string) {
      const current = capture(store, writer, courseId)
      if (!current) return { kind: 'unreadable', reason: 'missing' } as const
      return {
        kind: 'readable',
        items: current.entries.map((entry) => projectMaterialEntry(entry, current.choices)),
      } as const
    },
  }
}
