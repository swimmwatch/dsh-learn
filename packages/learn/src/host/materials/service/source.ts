import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import type { GetSourceRequest, SourceChip, StorageUnavailableReason } from '../../types.ts'
import {
  type CopyFileEvidence,
  type MaterialVersionBasis,
  selectedMaterialVersion,
  sourceAvailability,
} from '../model/source-availability.ts'
import {
  exactExcerpt,
  isErasedResult,
  sameSource,
  type SourceFragment,
  type SourceReference,
} from '../model/source-fragment.ts'

export type CourseBasis = { courseId: string; changeNumber: number }
export type ResultPin = Pick<SourceReference, 'materialId' | 'materialVersion'> & {
  resultNumber: number
}
type PublishedSource =
  | ({ kind: 'published'; ref: SourceReference } & CourseBasis)
  | { kind: 'unmatched' }
  | { kind: 'course-not-found' | 'diagnostic-required'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; cleanupFailed: boolean }
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
  | {
      kind: 'content-unavailable'
      entity: 'course' | 'step-version'
      id: string
      reason: RecordReadReason | 'missing' | 'altered' | 'unreadable'
    }
  | { kind: 'entity-not-found'; entity: 'step'; id: string }

type Awaitable<T> = T | Promise<T>
type Classified<T> =
  | { kind: 'readable'; value: T }
  | { kind: 'missing' }
  | { kind: 'unreadable'; reason: RecordReadReason }
type FragmentRead = Classified<readonly SourceFragment[]> | { kind: 'erased' }

type MaterialFacts = MaterialVersionBasis & { title: string }
type VersionFacts = {
  erased: boolean
  erasedResultNumber: number | null
  origin: { address: string; readAt: string }
  copyFileIds: readonly string[]
  noCopyReason: string | null
}

export type SourceFacts = {
  // Reading gates one course snapshot and searches only published candidates, including removed history.
  findPublishedSource(
    courseId: string,
    stepId: string,
    matches: (candidate: SourceReference) => boolean,
    signal?: AbortSignal,
  ): Awaitable<PublishedSource>
  readMaterial(
    basis: CourseBasis,
    materialId: string,
    signal?: AbortSignal,
  ): Awaitable<Classified<MaterialFacts>>
  readVersion(
    basis: CourseBasis,
    materialId: string,
    number: number,
    signal?: AbortSignal,
  ): Awaitable<Classified<VersionFacts>>
  readFragments(basis: CourseBasis, pin: ResultPin, signal?: AbortSignal): Awaitable<FragmentRead>
  // The capability checks same-course placement and browser audience and supplies path-free names.
  readCopyFile(basis: CourseBasis, fileId: string, signal: AbortSignal): Awaitable<CopyFileEvidence>
}

const missingMaterial = (id: string) =>
  ({ kind: 'entity-not-found', entity: 'material', id }) as const
const unreadable = (
  entity: 'material' | 'material-version',
  id: string,
  reason: RecordReadReason | 'missing',
) => ({ kind: 'content-unavailable', entity, id, reason }) as const
const unavailableVersion = (ref: SourceReference, reason: RecordReadReason | 'missing') => {
  const id = `${ref.materialId}/${String(ref.materialVersion)}`
  return unreadable('material-version', id, reason)
}

function projectContent(
  ref: SourceReference,
  version: VersionFacts,
  content: FragmentRead,
  copies: ReadonlyMap<string, CopyFileEvidence>,
) {
  if (version.erased || content.kind === 'erased') {
    return { excerpt: null, ...sourceAvailability(null, 'Версия источника стёрта.', []) }
  }
  const resultErased = isErasedResult(ref.resultNumber, version.erasedResultNumber)
  const excerpt =
    content.kind === 'readable' && !resultErased ? exactExcerpt(ref, content.value) : null
  // Only still-associated copies with verified evidence can produce opening actions.
  const currentCopies = version.copyFileIds.map((fileId) => ({
    fileId,
    evidence: copies.get(fileId) ?? { kind: 'missing' as const, fileName: null },
  }))
  return {
    excerpt,
    ...sourceAvailability(version.origin.address, version.noCopyReason, currentCopies),
  }
}

/**
 * @param facts Course authority, exact published proof lookup and classified source evidence.
 * @returns The source proof workflow and projection for a previously proved reference.
 */
export function createSourceService(facts: SourceFacts) {
  async function isOlder(
    basis: CourseBasis,
    material: MaterialFacts,
    ref: SourceReference,
    signal?: AbortSignal,
  ) {
    const effective = selectedMaterialVersion(material, basis.changeNumber)
    if (effective === null || effective <= ref.materialVersion) return false
    const result = await facts.readVersion(basis, ref.materialId, effective, signal)
    signal?.throwIfAborted()
    return result.kind === 'readable' && !result.value.erased
  }

  async function readResult(
    basis: CourseBasis,
    ref: SourceReference,
    erasedThrough: number | null,
    signal?: AbortSignal,
  ): Promise<FragmentRead> {
    const { materialId, materialVersion, resultNumber } = ref
    if (resultNumber === null || isErasedResult(resultNumber, erasedThrough)) {
      return { kind: 'missing' }
    }
    return facts.readFragments(basis, { materialId, materialVersion, resultNumber }, signal)
  }

  async function readCopies(
    basis: CourseBasis,
    ids: readonly string[],
    signal = new AbortController().signal,
  ) {
    const copies = new Map<string, CopyFileEvidence>()
    for (const fileId of ids) {
      const evidence = await facts.readCopyFile(basis, fileId, signal)
      signal.throwIfAborted()
      copies.set(fileId, evidence)
    }
    return copies
  }

  /**
   * A published reference proves what to look up, not that retained content is still available.
   * @param basis The course revision from the proved publication.
   * @param ref Exact published reference, including its result pin.
   * @param material Facts used to compare against the effective newer version.
   * @param pinned Initially selected version and copy associations, rechecked before projection.
   * @param signal Bounds all asynchronous evidence reads.
   * @returns Source details that honor erasure during verification, or a classified read failure.
   */
  async function projectProvenSource(
    basis: CourseBasis,
    ref: SourceReference,
    material: MaterialFacts,
    pinned: VersionFacts,
    signal?: AbortSignal,
  ) {
    const olderVersion = await isOlder(basis, material, ref, signal)
    const content = pinned.erased
      ? ({ kind: 'erased' } as const)
      : await readResult(basis, ref, pinned.erasedResultNumber, signal)
    signal?.throwIfAborted()
    if (content.kind === 'unreadable') return unavailableVersion(ref, content.reason)
    const copyIds = content.kind === 'erased' ? [] : pinned.copyFileIds
    const copies = await readCopies(basis, copyIds, signal)
    // The exact version may be erased while either verification is in flight.
    const check = facts.readVersion(basis, ref.materialId, ref.materialVersion, signal)
    const current = 'then' in check ? await check : check
    signal?.throwIfAborted()
    if (current.kind !== 'readable') {
      return unavailableVersion(ref, current.kind === 'missing' ? 'missing' : current.reason)
    }
    return {
      kind: 'source' as const,
      source: {
        title: material.title,
        ref,
        olderVersion,
        readAt: current.value.origin.readAt,
        ...projectContent(ref, current.value, content, copies),
      },
    }
  }

  async function readProvenSource(basis: CourseBasis, ref: SourceReference, signal?: AbortSignal) {
    signal?.throwIfAborted()
    const material = await facts.readMaterial(basis, ref.materialId, signal)
    signal?.throwIfAborted()
    if (material.kind === 'missing') return missingMaterial(ref.materialId)
    if (material.kind === 'unreadable')
      return unreadable('material', ref.materialId, material.reason)
    const pinned = await facts.readVersion(basis, ref.materialId, ref.materialVersion, signal)
    signal?.throwIfAborted()
    if (pinned.kind !== 'readable') {
      const reason = pinned.kind === 'missing' ? 'missing' : pinned.reason
      return unavailableVersion(ref, reason)
    }
    return projectProvenSource(basis, ref, material.value, pinned.value, signal)
  }

  return {
    // Reading supplies its already-proved chip references here; requests enter via getSource.
    async projectSourceChip(
      basis: CourseBasis,
      ref: SourceReference,
      signal?: AbortSignal,
    ): Promise<SourceChip> {
      const result = await readProvenSource(basis, ref, signal)
      if (result.kind !== 'source') {
        return { ref, title: 'Источник недоступен', olderVersion: false, available: false }
      }
      const { title, olderVersion, availability } = result.source
      return { ref, title, olderVersion, available: availability !== 'unavailable' }
    },
    async getSource({ courseId, stepId, ref }: GetSourceRequest, signal?: AbortSignal) {
      signal?.throwIfAborted()
      const matches = (entry: SourceReference) => sameSource(entry, ref)
      const published = await facts.findPublishedSource(courseId, stepId, matches, signal)
      signal?.throwIfAborted()
      if (published.kind === 'unmatched') return missingMaterial(ref.materialId)
      if (published.kind !== 'published') return published
      if (published.courseId !== courseId) return missingMaterial(ref.materialId)
      return readProvenSource(
        { courseId: published.courseId, changeNumber: published.changeNumber },
        published.ref,
        signal,
      )
    },
  }
}
