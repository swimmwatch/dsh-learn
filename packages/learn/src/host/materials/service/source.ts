import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import type { StorageUnavailableReason } from '../../types.ts'
import {
  type CopyFileEvidence,
  type MaterialVersionBasis,
  selectedMaterialVersion,
  sourceAvailability,
} from '../model/source-availability.ts'
import {
  exactExcerpt,
  sameSource,
  type SourceFragment,
  type SourceReference,
} from '../model/source-fragment.ts'

type CourseBasis = { courseId: string; changeNumber: number }
type PublishedSources =
  | ({ kind: 'published'; refs: readonly SourceReference[] } & CourseBasis)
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

type MaterialFacts = MaterialVersionBasis & { title: string }
type VersionFacts = {
  erased: boolean
  erasedResultNumber: number | null
  origin: { address: string; readAt: string }
  copyFileIds: readonly string[]
  noCopyReason: string | null
}

type SourceFacts = {
  // One course authority must gate and prove every candidate, including removed history.
  readPublishedSources(
    courseId: string,
    stepId: string,
    signal?: AbortSignal,
  ): Awaitable<PublishedSources>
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
  readFragments(
    basis: CourseBasis,
    pin: Pick<SourceReference, 'materialId' | 'materialVersion'> & { resultNumber: number },
    signal?: AbortSignal,
  ): Awaitable<Classified<readonly SourceFragment[]>>
  // The capability checks same-course placement and browser audience and supplies path-free names.
  readCopyFile(
    basis: CourseBasis,
    fileId: string,
    signal?: AbortSignal,
  ): Awaitable<CopyFileEvidence>
}

const missingMaterial = (id: string) =>
  ({ kind: 'entity-not-found', entity: 'material', id }) as const
const unreadable = (
  entity: 'material' | 'material-version',
  id: string,
  reason: RecordReadReason | 'missing',
) => ({ kind: 'content-unavailable', entity, id, reason }) as const

/**
 * @param facts Course authority, published candidates and classified source evidence.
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

  async function readExcerpt(
    basis: CourseBasis,
    ref: SourceReference,
    erasedThrough: number | null,
    signal?: AbortSignal,
  ) {
    const { materialId, materialVersion, resultNumber } = ref
    if (resultNumber === null) return null
    if (erasedThrough !== null && resultNumber <= erasedThrough) return null
    const result = await facts.readFragments(
      basis,
      { materialId, materialVersion, resultNumber },
      signal,
    )
    signal?.throwIfAborted()
    return result.kind === 'readable' ? exactExcerpt(ref, result.value) : null
  }

  async function readCopies(basis: CourseBasis, version: VersionFacts, signal?: AbortSignal) {
    const copies = []
    for (const fileId of version.copyFileIds) {
      const evidence = await facts.readCopyFile(basis, fileId, signal)
      signal?.throwIfAborted()
      copies.push({ fileId, evidence })
    }
    return sourceAvailability(version.origin.address, version.noCopyReason, copies)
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
      const id = `${ref.materialId}/${String(ref.materialVersion)}`
      return unreadable('material-version', id, reason)
    }
    const { origin, erased, erasedResultNumber } = pinned.value
    const olderVersion = await isOlder(basis, material.value, ref, signal)
    const excerpt = erased ? null : await readExcerpt(basis, ref, erasedResultNumber, signal)
    const access = erased
      ? sourceAvailability(null, 'Версия источника стёрта.', [])
      : await readCopies(basis, pinned.value, signal)
    return {
      kind: 'source' as const,
      source: {
        title: material.value.title,
        ref,
        olderVersion,
        excerpt,
        readAt: origin.readAt,
        ...access,
      },
    }
  }

  return {
    // Reading supplies its already-proved chip references here; requests enter via getSource.
    readProvenSource,
    async getSource(
      { courseId, stepId, ref }: { courseId: string; stepId: string; ref: SourceReference },
      signal?: AbortSignal,
    ) {
      signal?.throwIfAborted()
      const published = await facts.readPublishedSources(courseId, stepId, signal)
      signal?.throwIfAborted()
      if (published.kind !== 'published') return published
      if (published.courseId !== courseId) return missingMaterial(ref.materialId)
      const candidate = published.refs.find((entry) => sameSource(entry, ref))
      if (!candidate) return missingMaterial(ref.materialId)
      return readProvenSource(
        { courseId: published.courseId, changeNumber: published.changeNumber },
        candidate,
        signal,
      )
    },
  }
}
