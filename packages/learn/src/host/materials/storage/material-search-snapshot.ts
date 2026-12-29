import { isDeepStrictEqual } from 'node:util'

import { CourseToolError, type PublishedCourseStore } from '../../library/index.ts'
import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import { storageUnavailable, StoreError } from '../../storage/store-error.ts'
import type {
  EligibleMaterialSnapshot,
  ReadEligibleMaterials,
} from '../service/search-materials.ts'
import { readConfirmedMaterialGapDecisions } from './material-gap-snapshot.ts'
import {
  captureMaterialAuthority,
  latestMaterialResult,
  type MaterialEntry,
  projectMaterialEntry,
} from './material-list-snapshot.ts'
import { type bindSourceSnapshot, hasPinnedMaterialText } from './source-snapshot.ts'

const unavailable = () => storageUnavailable('read-failed', 'Хранилище недоступно.')
type Fragments = ReturnType<typeof bindSourceSnapshot>['readPinnedFragments']
type Content = Awaited<ReturnType<Fragments>>
type ReadFragments = Extract<Content, { kind: 'readable' }>['value']
type Candidate = ReturnType<typeof eligible>[number]
type Version = Pick<Candidate['version'], 'materialId' | 'materialVersion'>
const sameVersion = (left: Version | null, right: Version) =>
  left?.materialId === right.materialId && left.materialVersion === right.materialVersion
const resultPin = ({ result: { materialId, materialVersion, resultNumber } }: Candidate) => ({
  materialId,
  materialVersion,
  resultNumber,
})
const missingMaterial = (id: string) =>
  new CourseToolError({ kind: 'entity-not-found', entity: 'material', id })

function eligible(entry: MaterialEntry, state: 'draft' | 'active') {
  if (!eligibleMaterial(entry, state)) return []
  const { current } = entry
  // An initial, wholly unread result can explain its gaps but can never publish searchable text.
  const version =
    current === null
      ? unreadInitialVersion(entry)
      : entry.versions.find(({ materialVersion }) => materialVersion === current)
  if (!version || version.storedState === 'declined') return []
  const result = latestMaterialResult(entry, version)
  if (!result) return []
  if (current === null && result.includedPartCount !== 0) return []
  return [{ entry, version, result, current }]
}

function eligibleMaterial({ material, planned }: MaterialEntry, state: 'draft' | 'active') {
  if (material.storedState === 'excluded') return false
  return state === 'draft' || planned !== null || material.storedState === 'recorded'
}

const unreadInitialVersion = (entry: MaterialEntry) =>
  entry.selected === null ? entry.versions.at(-1) : undefined

const hasReadContent = ({ current, result }: Candidate) =>
  current !== null && result.includedPartCount > 0

/**
 * A settled link and manifest identify the pair, but never prove that the copied cues are present.
 * @param subtitle The verified standalone cues of the exact current subtitle result.
 * @param video The exact eligible video result's verified fragments.
 * @returns Whether every subtitle cue is already represented by actual video speech.
 */
function carriesSpeech(subtitle: ReadFragments, video: ReadFragments) {
  const cueKey = ({ text, locator }: ReadFragments[number]) =>
    JSON.stringify([locator.kind, locator.start, locator.end, text])
  const speech = new Set(
    video
      .filter(
        ({ fragmentKind, processingKind, locator }) =>
          fragmentKind === 'verbatim' && processingKind === 'speech' && locator.kind === 'time',
      )
      .map(cueKey),
  )
  return subtitle.length > 0 && subtitle.every((cue) => speech.has(cueKey(cue)))
}

function readFailure(candidate: Candidate, content: Content) {
  const { materialId, materialVersion } = candidate.version
  const reason =
    content.kind === 'readable'
      ? 'record-damaged'
      : content.kind === 'unreadable'
        ? content.reason
        : content.kind
  return new CourseToolError({
    kind: 'content-unavailable',
    entity: 'material-version',
    id: `${materialId}/${String(materialVersion)}`,
    reason,
  })
}

function verifiedText(candidate: Candidate, content: Content, materialId?: string) {
  if (content.kind !== 'readable') throw readFailure(candidate, content)
  if (!content.value.length) {
    // A frames-only result can be valid but does not make an explicitly addressed source searchable.
    if (!candidate.result.imageFileIds.length) throw readFailure(candidate, content)
    if (materialId !== undefined) throw missingMaterial(materialId)
  }
  return content.value
}

/**
 * Retain original positions and actual image/processor provenance even under a kind filter.
 * @param content The decoded fragments in stored read order.
 * @param kind An optional requested fragment kind.
 * @returns Exact response fragments, excluding the private content and file metadata.
 */
function projectFragments(
  content: ReadFragments,
  kind: Parameters<ReadEligibleMaterials>[0]['fragmentKind'],
) {
  return content.flatMap(
    (
      { locator, fragmentKind, processingKind, recognised, checkOriginal, text, imageFileId },
      position,
    ) => {
      if (kind !== undefined && fragmentKind !== kind) return []
      return [
        {
          locator,
          fragmentKind,
          processingKind,
          recognised,
          checkOriginal,
          text,
          imageId: imageFileId,
          position,
        },
      ]
    },
  )
}

/**
 * @param candidates The in-course scope eligible by confirmed metadata, before opening files.
 * @param scope Restrictions from the native call; no query participates in this stage.
 * @param choices Confirmed gap decisions for this opening.
 * @param read Verified content read keyed only by the selected result pins.
 * @returns The searched basis, its unread places, and the pins whose file authority it depends on.
 */
async function loadScope(
  candidates: readonly Candidate[],
  scope: Parameters<ReadEligibleMaterials>[0],
  choices: ReturnType<typeof readConfirmedMaterialGapDecisions>,
  read: (pin: ReturnType<typeof resultPin>) => Promise<Content>,
) {
  const { materialId, fragmentKind } = scope
  const addressable = candidates.filter(hasReadContent)
  const selected =
    materialId === undefined
      ? candidates
      : addressable.filter(({ version }) => version.materialId === materialId)
  if (materialId !== undefined && !selected.length) throw missingMaterial(materialId)
  const sources: EligibleMaterialSnapshot['sources'][number][] = []
  const gaps: EligibleMaterialSnapshot['gaps'][number][] = []
  const reads = new Map<Candidate, Content>()
  async function load(candidate: Candidate) {
    const prior = reads.get(candidate)
    if (prior) return prior
    const content = await read(resultPin(candidate))
    reads.set(candidate, content)
    return content
  }
  async function redundant(candidate: Candidate, cues: ReadFragments) {
    const { entry, version: subtitle } = candidate
    const { transcriptOf } = entry.material
    if (!transcriptOf || transcriptOf.materialId === subtitle.materialId) return false
    const video = addressable.find(
      ({ version, result }) =>
        sameVersion(transcriptOf, version) && sameVersion(result.manifest.transcriptFrom, subtitle),
    )
    if (!video) return false
    const witness = await load(video)
    return witness.kind === 'readable' && carriesSpeech(cues, witness.value)
  }
  for (const candidate of selected) {
    const {
      entry,
      version: { materialId: sourceId, materialVersion },
      result,
    } = candidate
    const { title } = entry.material
    const { resultNumber } = result
    if (hasReadContent(candidate)) {
      const content = verifiedText(candidate, await load(candidate), materialId)
      if (await redundant(candidate, content)) {
        if (materialId !== undefined) throw missingMaterial(materialId)
        continue
      }
      const fragments = projectFragments(content, fragmentKind)
      if (fragments.length)
        sources.push({
          version: { materialId: sourceId, materialVersion },
          title,
          resultNumber,
          fragments,
        })
    }
    gaps.push(...projectMaterialEntry({ ...entry, current: materialVersion }, choices).gaps)
  }
  return { sources, gaps, reads }
}

/**
 * Capture one current search basis, never the explicit historical text-read scope. A read holds
 * the course queue so native version, result or deletion writes cannot interleave with file I/O.
 * @param store The confirmed native opening of this profile.
 * @param queue The same course order used by publication and deletion.
 * @param readFragments The existing verified owned-result reader.
 * @param requireTranscriptSettled The opening's transcript authority fence.
 * @param pendingDeletion The current deletion authority, including unknown decisions.
 * @returns A reusable read-only port for search consumers.
 */
export function bindMaterialSearchSnapshot(
  store: PublishedCourseStore,
  queue: Pick<CourseWriteQueue, 'within'>,
  readFragments: Fragments,
  requireTranscriptSettled: (courseId: string) => void,
  pendingDeletion: (courseId: string) => { lastFailure: string | null } | undefined,
): ReadEligibleMaterials {
  function capture(courseId: string) {
    const pending = pendingDeletion(courseId)
    if (pending)
      throw new CourseToolError({
        kind: 'course-deleting',
        courseId,
        lastFailure: pending.lastFailure,
      })
    const current = captureMaterialAuthority(store, courseId)
    if (current) requireTranscriptSettled(courseId)
    return current
  }
  return async (scope, signal) => {
    const { courseId } = scope
    try {
      const snapshot = await queue.within(
        courseId,
        async (active) => {
          const authority = capture(courseId)
          if (!authority) throw new CourseToolError({ kind: 'course-not-found', courseId })
          const choices = readConfirmedMaterialGapDecisions(store, courseId)
          const candidates = authority.entries.flatMap((entry) => eligible(entry, authority.state))
          const read = async (pin: ReturnType<typeof resultPin>) => {
            active.throwIfAborted()
            const content = await readFragments(courseId, pin, active)
            active.throwIfAborted()
            return content
          }
          const { sources, gaps, reads } = await loadScope(candidates, scope, choices, read)
          // Reconfirm the metadata basis after file verification; do not repair stale scope with old bytes.
          if (!isDeepStrictEqual(capture(courseId), authority)) throw unavailable()
          for (const [candidate, content] of reads) {
            if (content.kind !== 'readable') continue
            const pin = resultPin(candidate)
            if (!hasPinnedMaterialText(store, courseId, pin)) throw unavailable()
          }
          active.throwIfAborted()
          return { sources, gaps }
        },
        signal,
      )
      signal.throwIfAborted()
      if (!snapshot) throw unavailable()
      return snapshot
    } catch (error) {
      signal.throwIfAborted()
      if (error instanceof CourseToolError || error instanceof StoreError) throw error
      throw unavailable()
    }
  }
}
