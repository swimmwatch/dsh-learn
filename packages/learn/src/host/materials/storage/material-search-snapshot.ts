import { isDeepStrictEqual } from 'node:util'

import { readPlanVersion } from '../../authoring/index.ts'
import type { PublishedCourseStore } from '../../library/index.ts'
import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import { materialBasisGeneration } from '../../storage/record-writer.ts'
import { StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { BuildSource } from '../model/knowledge-base.ts'
import { planNeedsFragment } from '../model/material-gap-decisions.ts'
import type {
  EligibleMaterialSnapshot,
  ReadEligibleMaterials,
  SearchReadFailure,
} from '../service/search-materials.ts'
import { readConfirmedMaterialGapDecisions } from './material-gap-snapshot.ts'
import {
  captureMaterialAuthority,
  latestMaterialResult,
  type MaterialEntry,
  projectMaterialEntry,
} from './material-list-snapshot.ts'
import { type bindSourceSnapshot, hasPinnedMaterialText } from './source-snapshot.ts'

const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' } as const
const readError = (error: unknown) =>
  error instanceof StoreError && error.outcome.kind === 'storage-unavailable'
    ? error.outcome
    : unavailable
type Fragments = ReturnType<typeof bindSourceSnapshot>['readPinnedFragments']
type Content = Awaited<ReturnType<Fragments>>
type ReadFragments = Extract<Content, { kind: 'readable' }>['value']
type Candidate = ReturnType<typeof searchCandidates>[number]
type Version = Pick<Candidate['version'], 'materialId' | 'materialVersion'>
const sameVersion = (left: Version | null, right: Version) =>
  left?.materialId === right.materialId && left.materialVersion === right.materialVersion
const resultPin = ({ result: { materialId, materialVersion, resultNumber } }: Candidate) => ({
  materialId,
  materialVersion,
  resultNumber,
})
type ResultPin = ReturnType<typeof resultPin>
type VerifiedSource = {
  candidate: Candidate
  source: EligibleMaterialSnapshot['sources'][number]
  video?: Candidate
}
const exactResult = (entry: MaterialEntry, { materialVersion, resultNumber }: ResultPin) =>
  entry.results.find(
    (result) => result.materialVersion === materialVersion && result.resultNumber === resultNumber,
  )
const candidateFacts = ({ entry: { planned, material }, version, result }: Candidate) => ({
  planned,
  transcriptOf: material.transcriptOf,
  version,
  result,
})
const missingMaterial = (id: string) =>
  ({ kind: 'entity-not-found', entity: 'material', id }) as const

function searchCandidates(entry: MaterialEntry, state: 'draft' | 'active') {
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

function subtitleWitness(candidate: Candidate, scope: readonly Candidate[]) {
  const { entry, version: subtitle } = candidate
  const { transcriptOf } = entry.material
  if (!transcriptOf || transcriptOf.materialId === subtitle.materialId) return
  return scope.find(
    ({ version, result }) =>
      sameVersion(transcriptOf, version) && sameVersion(result.manifest.transcriptFrom, subtitle),
  )
}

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
  return {
    kind: 'content-unavailable',
    entity: 'material-version',
    id: `${materialId}/${String(materialVersion)}`,
    reason,
  } as const
}

function verifiedText(candidate: Candidate, content: Content, materialId?: string) {
  if (content.kind !== 'readable') return readFailure(candidate, content)
  if (content.value.length > 0) return content
  // Image IDs alone do not prove a frames-only result; require the decoded, pinned frame entries.
  const { includedPartCount, imageFileIds } = candidate.result
  const { frameIds } = content
  const framesOnly =
    frameIds.length === includedPartCount && frameIds.every((id) => imageFileIds.includes(id))
  if (!framesOnly) return readFailure(candidate, content)
  return materialId === undefined ? content : missingMaterial(materialId)
}

/**
 * Retain every original position for search ranking, exact provenance and build ranges.
 * @param content The decoded fragments in stored read order.
 * @returns Exact response fragments, excluding the private content and file metadata.
 */
const placedFragments = new WeakMap<
  ReadFragments,
  EligibleMaterialSnapshot['sources'][number]['fragments']
>()
function projectFragments(content: ReadFragments) {
  const existing = placedFragments.get(content)
  if (existing) return existing
  const placed = content.map(
    (
      { locator, fragmentKind, processingKind, recognised, checkOriginal, text, imageFileId },
      position,
    ) => ({
      locator,
      fragmentKind,
      processingKind,
      recognised,
      checkOriginal,
      text,
      imageId: imageFileId,
      position,
    }),
  )
  placedFragments.set(content, placed)
  return placed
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
  const { materialId } = scope
  const addressable = candidates.filter(hasReadContent)
  const selected =
    materialId === undefined
      ? candidates
      : addressable.filter(({ version }) => version.materialId === materialId)
  if (materialId !== undefined && !selected.length) return missingMaterial(materialId)
  const confirmed: VerifiedSource[] = []
  const cleanupOnly: VerifiedSource[] = []
  const gaps: EligibleMaterialSnapshot['gaps'][number][] = []
  const reads = new Map<Candidate, Content>()
  async function load(candidate: Candidate) {
    const prior = reads.get(candidate)
    if (prior) return prior
    const content = await read(resultPin(candidate))
    reads.set(candidate, content)
    return content
  }
  async function redundantVideo(candidate: Candidate, cues: ReadFragments) {
    const video = subtitleWitness(candidate, addressable)
    if (!video) return
    const witness = await load(video)
    if (witness.kind === 'readable' && carriesSpeech(cues, witness.value)) return video
  }
  function recordSource(candidate: Candidate, content: ReadFragments, video?: Candidate) {
    const { materialId, materialVersion } = candidate.version
    const source = {
      version: { materialId, materialVersion },
      title: candidate.entry.material.title,
      resultNumber: candidate.result.resultNumber,
      fragmentCount: content.length,
      fragments: projectFragments(content),
    }
    // Keep the exact originating candidate with the admitted source, not a second version lookup.
    if (video) cleanupOnly.push({ candidate, source, video })
    else if (content.length) confirmed.push({ candidate, source })
    else if (!hasReadContent(candidate)) cleanupOnly.push({ candidate, source })
  }
  async function recordEmpty(candidate: Candidate) {
    // Unread initial material and unavailable or inconsistent content confer no cleanup authority.
    if (candidate.current === null) return
    const empty = await load(candidate)
    if (empty.kind === 'readable' && !empty.value.length && !empty.frameIds.length)
      recordSource(candidate, empty.value)
  }
  for (const candidate of selected) {
    const {
      entry,
      version: { materialVersion },
    } = candidate
    if (hasReadContent(candidate)) {
      const verified = verifiedText(candidate, await load(candidate), materialId)
      if (verified.kind !== 'readable') return verified
      const content = verified.value
      const video = await redundantVideo(candidate, content)
      recordSource(candidate, content, video)
      if (video) {
        if (materialId !== undefined) return missingMaterial(materialId)
        continue
      }
    } else await recordEmpty(candidate)
    gaps.push(...projectMaterialEntry({ ...entry, current: materialVersion }, choices).gaps)
  }
  return { kind: 'loaded', confirmed, cleanupOnly, gaps, reads } as const
}

/**
 * Capture one current search basis, never the explicit historical text-read scope. A read holds
 * the course queue so native version, result or deletion writes cannot interleave with file I/O.
 * @param store The confirmed native opening of this profile.
 * @param queue The same course order used by publication and deletion.
 * @param readFragments The existing verified owned-result reader.
 * @param requireTranscriptSettled The opening's transcript authority fence.
 * @param pendingDeletion The current deletion authority, including unknown decisions.
 * @returns The verified basis and a synchronous guard for its use after queue handoff.
 */
export function bindMaterialSearchSnapshot(
  store: PublishedCourseStore,
  queue: Pick<CourseWriteQueue, 'within'>,
  readFragments: Fragments,
  requireTranscriptSettled: (courseId: string) => void,
  pendingDeletion: (courseId: string) => { lastFailure: string | null } | undefined,
) {
  function capture(courseId: string) {
    const pending = pendingDeletion(courseId)
    if (pending)
      return {
        kind: 'course-deleting',
        courseId,
        lastFailure: pending.lastFailure,
      } as const
    const value = captureMaterialAuthority(store, courseId)
    if (!value) return { kind: 'course-not-found', courseId } as const
    requireTranscriptSettled(courseId)
    return { kind: 'captured', value } as const
  }
  /**
   * Use the caller's existing course scope; do not enter the queue again during admission.
   * @param scope The already ordered course and optional material restriction.
   * @param active Cancellation while holding that exact course scope.
   * @returns Verified source content and its original placement guard.
   */
  const inScope: ReadEligibleMaterials = async (scope, active) => {
    const { courseId } = scope
    try {
      const authority = capture(courseId)
      if (authority.kind !== 'captured') return authority
      const generation = materialBasisGeneration(store, courseId)
      const choices = readConfirmedMaterialGapDecisions(store, courseId)
      const { entries, state } = authority.value
      const candidates = entries.flatMap((entry) => searchCandidates(entry, state))
      const read = async (pin: ReturnType<typeof resultPin>) => {
        active.throwIfAborted()
        const content = await readFragments(courseId, pin, active)
        active.throwIfAborted()
        return content
      }
      const loaded = await loadScope(candidates, scope, choices, read)
      active.throwIfAborted()
      if (loaded.kind !== 'loaded') return loaded
      const { confirmed, cleanupOnly, gaps, reads } = loaded
      const sources = confirmed.map(({ source }) => source)
      const cleanupSources = new Map(
        [...confirmed, ...cleanupOnly].map((proof) => [proof.source.version.materialId, proof]),
      )
      const excluded = new Map(
        entries.flatMap((entry) => {
          const { storedState, materialId } = entry.material
          return storedState === 'excluded' ? [[materialId, entry] as const] : []
        }),
      )
      const eligibility = new Map(
        entries.map(({ material: { materialId } }) => [
          materialId,
          materialBasisGeneration(store, courseId, materialId),
        ]),
      )
      // A deciding write may start as soon as the queue hands off. Reconfirm this very basis
      // at release, never repairing stale scope by matching old bytes from a different result.
      function checkCurrent(): SearchReadFailure | undefined {
        try {
          const current = capture(courseId)
          if (current.kind === 'course-deleting') return current
          if (!isDeepStrictEqual(current, authority)) return unavailable
          const currentChoices = readConfirmedMaterialGapDecisions(store, courseId)
          if (!isDeepStrictEqual(currentChoices, choices)) return unavailable
          for (const [candidate, content] of reads) {
            if (content.kind !== 'readable') continue
            if (!hasPinnedMaterialText(store, courseId, resultPin(candidate))) return unavailable
          }
        } catch (error) {
          return readError(error)
        }
      }
      function subtitleProof(original: Candidate, candidate: Candidate, admitted: Candidate[]) {
        const video = subtitleWitness(candidate, admitted)
        if (!video) return true
        const prior = subtitleWitness(original, candidates.filter(hasReadContent))
        // A new cue stream or copy cannot inherit an earlier non-redundancy proof.
        if (!prior) return false
        const sameVideo = isDeepStrictEqual(resultPin(prior), resultPin(video))
        const sameCues = candidate.result.resultNumber === original.result.resultNumber
        if (!sameVideo || !sameCues) return false
        return hasPinnedMaterialText(store, courseId, resultPin(video))
      }
      /**
       * The subset stays frozen across unrelated additions and newer numbered results.
       * Exclusion followed by restoration still revokes it, even between these checks.
       * @param pins The original confirmed version and result numbers.
       * @returns Whether every frozen pin is still eligible and readable.
       */
      function buildCurrent(pins: readonly BuildSource[]) {
        try {
          const current = capture(courseId)
          if (current.kind !== 'captured' || current.value.state !== state) return false
          const admitted = current.value.entries
            .flatMap((entry) => searchCandidates(entry, state))
            .filter(hasReadContent)
          return pins.every(({ version, resultNumber, fragmentCount }) => {
            const { materialId } = version
            if (
              eligibility.get(materialId) !== materialBasisGeneration(store, courseId, materialId)
            )
              return false
            const retained = confirmed.find(({ source }) => sameVersion(source.version, version))
            if (!retained) return false
            const { candidate: original, source } = retained
            if (source.resultNumber === resultNumber && source.fragmentCount !== fragmentCount)
              return false
            const currentCandidate = admitted.find((candidate) =>
              sameVersion(candidate.version, version),
            )
            if (!currentCandidate || original.entry.planned !== currentCandidate.entry.planned)
              return false
            if (!subtitleProof(original, currentCandidate, admitted)) return false
            return hasPinnedMaterialText(store, courseId, { ...version, resultNumber })
          })
        } catch {
          return false
        }
      }
      /**
       * Compare only the candidates that justified this deletion, not the next build's scope.
       * @param pins The immutable result provenance of the exact obsolete points observed.
       * @returns Whether their historical, current and (when attached) speech evidence still holds.
       */
      function cleanupCurrent(pins: readonly ResultPin[]) {
        try {
          const current = capture(courseId)
          if (current.kind !== 'captured' || current.value.state !== state) return false
          const admitted = new Map(
            current.value.entries.flatMap((entry) =>
              searchCandidates(entry, state).map((candidate) => [
                entry.material.materialId,
                candidate,
              ]),
            ),
          )
          const liveEntries = new Map(
            current.value.entries.map((entry) => [entry.material.materialId, entry]),
          )
          const exactHistory = (
            prior: MaterialEntry,
            live: MaterialEntry,
            historical: ResultPin,
          ) => {
            const result = exactResult(prior, historical)
            const currentResult = exactResult(live, historical)
            if (!isDeepStrictEqual(result, currentResult)) return false
            return hasPinnedMaterialText(store, courseId, historical)
          }
          const sameEligibility = (id: string) =>
            eligibility.get(id) === materialBasisGeneration(store, courseId, id)
          function witnessCurrent(prior: Candidate, historical = resultPin(prior)) {
            const pin = resultPin(prior)
            const live = admitted.get(pin.materialId)
            if (!live || !sameEligibility(pin.materialId)) return false
            const sameCandidate = isDeepStrictEqual(candidateFacts(live), candidateFacts(prior))
            if (!sameCandidate || !hasPinnedMaterialText(store, courseId, pin)) return false
            return exactHistory(prior.entry, live.entry, historical)
          }
          return pins.every((pin) => {
            const { materialId } = pin
            const hidden = excluded.get(materialId)
            if (hidden) {
              const live = liveEntries.get(materialId)
              // Restoring this source, even if excluded again between checks, ends its lease.
              if (!live || live.material.storedState !== 'excluded' || !sameEligibility(materialId))
                return false
              return exactHistory(hidden, live, pin)
            }
            const proof = cleanupSources.get(materialId)
            if (!proof || !witnessCurrent(proof.candidate, pin)) return false
            return !proof.video || witnessCurrent(proof.video)
          })
        } catch {
          return false
        }
      }
      async function exactHistorical(pin: BuildSource, signal: AbortSignal, title: string) {
        const { version, resultNumber, fragmentCount } = pin
        const content = await readFragments(courseId, { ...version, resultNumber }, signal)
        signal.throwIfAborted()
        if (content.kind !== 'readable' || content.value.length !== fragmentCount) return
        return { ...pin, title, fragments: projectFragments(content.value) }
      }
      function readCleanupSource(pin: BuildSource, signal: AbortSignal) {
        const { version, resultNumber } = pin
        const { materialId } = version
        const replacement = cleanupSources.get(materialId)
        const witness = excluded.get(materialId) ?? replacement?.candidate.entry
        // The retiring version is not searchable; a captured exclusion or verified successor
        // still needs this exact historical result, never merely an absent search candidate.
        if (!witness || !exactResult(witness, { ...version, resultNumber }))
          return Promise.resolve(undefined)
        return exactHistorical(pin, signal, witness.material.title)
      }
      return {
        kind: 'readable',
        value: { sources, gaps },
        firstBuildWithoutRequest() {
          const { origin, currentPlanVersion, withoutFullBase } = authority.value
          if (state === 'draft') return true
          if (origin !== 'created' || currentPlanVersion === null) return false
          // Only the first approved plan owns this choice, even after a later plan supersedes it.
          if (currentPlanVersion === 1) return withoutFullBase
          try {
            const first = readPlanVersion(
              (table, key) => readConfirmed(() => store.table(table).get(key)),
              courseId,
              1,
            ).record
            return first.kind === 'readable' && first.data.withoutFullBase
          } catch {
            // Unavailable historical proof withholds unrequested work, not the ordinary offer.
            return false
          }
        },
        planNeedsFragment: (source, fragment) =>
          planNeedsFragment(source.version, source.resultNumber, fragment.locator, choices),
        checkCurrent,
        buildCurrent,
        cleanupCurrent,
        readPinned(pin: BuildSource, signal: AbortSignal, purpose?: 'cleanup' | 'retirement') {
          const { version } = pin
          // Retirement may use immutable results no longer eligible to search.
          if (purpose === 'retirement') return exactHistorical(pin, signal, '')
          if (purpose === 'cleanup') return readCleanupSource(pin, signal)
          const source = confirmed.find(({ source }) =>
            sameVersion(source.version, version),
          )?.source
          // Hidden results supply exact cleanup identities, never search or reuse evidence.
          if (!source) return Promise.resolve(undefined)
          return exactHistorical(pin, signal, source.title)
        },
        // Only preview requires continuity across awaits, not just current search authority.
        previewBasis: {
          generation,
          isCurrent: () => generation === materialBasisGeneration(store, courseId),
        },
      } as const
    } catch (error) {
      active.throwIfAborted()
      return readError(error)
    }
  }
  const read: ReadEligibleMaterials = async (scope, signal) => {
    try {
      const snapshot = await queue.within(
        scope.courseId,
        (active) => inScope(scope, active),
        signal,
      )
      signal.throwIfAborted()
      return snapshot ?? unavailable
    } catch (error) {
      signal.throwIfAborted()
      return readError(error)
    }
  }
  // Admission already owns the same course queue; entering it recursively cannot make progress.
  return Object.assign(read, { inScope })
}
