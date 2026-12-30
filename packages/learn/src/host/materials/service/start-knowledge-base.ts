import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

import { numberedPartId } from '../../../shared/processing-part-id.ts'
import {
  type BuildAdmission,
  buildBasis,
  type BuildHistory,
  type BuildOperation,
  type BuildPart,
  type BuildSource,
  type BuildStart,
  countBuildParts,
  currentBuild,
  KNOWLEDGE_BASE,
  type KnowledgeBaseBuild,
  matchesBuildBasis,
  MAX_PORTION_FRAGMENTS,
  SEARCH_DATA,
} from '../model/knowledge-base.ts'
import { answeringBuild } from '../model/knowledge-base-view.ts'
import {
  type KnowledgeBaseBasis,
  knowledgeBaseBasis,
  type KnowledgeBasePreviews,
} from './preview-knowledge-base.ts'
import { publishKnowledgeBasePortion } from './publish-knowledge-base-portion.ts'
import { exactRemaining, type ReconciliationPlan } from './reconcile-knowledge-base.ts'
import type {
  EligibleMaterialSnapshot,
  ReadEligibleMaterials,
  SearchReadFailure,
} from './search-materials.ts'
import type { bindBuildExecutors, BuildTurn } from './stop-knowledge-base.ts'

type Address = { courseId: string; previewId: string }
type Pair = { modelVerified: boolean; storeVerified: boolean; workspace: string }
type Observe = (
  basis: KnowledgeBaseBasis,
  signal: AbortSignal,
) => Promise<(() => Pair | undefined) | undefined>
type Caller = {
  conversation: object
  sessionId: string
  requireLive(): void
  observe: Observe
  answerFits(started: ReturnType<typeof accepted>): boolean
  turn: Promise<BuildTurn | undefined>
  execution: Pick<ReturnType<typeof bindBuildExecutors>, 'admit' | 'interruptedStart' | 'readable'>
  signal: AbortSignal
}
export interface BuildAdmissionPorts {
  within<T>(
    courseId: string,
    work: (signal: AbortSignal) => Promise<T>,
    signal: AbortSignal,
  ): Promise<T | undefined>
  title(
    courseId: string,
  ):
    | { kind: 'admitted'; title: string }
    | { kind: 'course-not-found'; courseId: string }
    | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }
  read: (courseId: string) => BuildHistory
  eligible: ReadEligibleMaterials
  prepare(admission: BuildAdmission, signal: AbortSignal): Promise<void>
  decide(operation: BuildOperation, signal: AbortSignal): Promise<void>
  finalize?: Parameters<typeof publishKnowledgeBasePortion>[0]
}
const stale = (previewId: string, reason: 'missing' | 'other-conversation' | 'basis-changed') =>
  ({ kind: 'preview-outdated', previewId, reason }) as const
type Snapshot = Extract<Awaited<ReturnType<ReadEligibleMaterials>>, { kind: 'readable' }>
const frozenBasisCurrent = (snapshot: Snapshot, candidate: BuildAdmission) =>
  snapshot.buildCurrent?.(buildBasis(candidate.base).sources) ?? snapshot.previewBasis.isCurrent()
const afterPriorStart = (build: KnowledgeBaseBuild | undefined) =>
  new Date(
    Math.max(Date.now(), build ? Date.parse(build.operation.createdAt) + 1 : 0),
  ).toISOString()
const declinedPair = (pair: Pair) => {
  if (!pair.modelVerified && !pair.storeVerified) return 'local-pair-unverified'
  if (!pair.modelVerified) return 'search-model'
  if (!pair.storeVerified) return 'vector-store'
}
const accepted = (
  kind: 'applied' | 'already-applied',
  build: KnowledgeBaseBuild,
  title: string,
  executionUnavailable = false,
  reconciliation?: ReconciliationPlan,
) =>
  ({
    kind,
    operation: build.operation,
    parts: build.parts,
    title,
    executionUnavailable,
    reconciliation,
  }) as const

const replayRunning = (
  running: KnowledgeBaseBuild,
  basis: KnowledgeBaseBasis,
  previewId: string,
  title: string,
) =>
  isDeepStrictEqual(running.base.model, basis.model)
    ? accepted('already-applied', running, title)
    : stale(previewId, 'basis-changed')

/**
 * @param history The acknowledged local builds of this course.
 * @param basis Its current verified model and numbered source pins.
 * @returns Exact remaining work of the same basis, not a projection from an older course revision.
 */
export function remainingBuild(history: BuildHistory, basis: KnowledgeBaseBasis) {
  const current = currentBuild(history)
  if (!current || current.operation.closure || !matchesBuildBasis(current, basis)) return
  const pending = current.parts.filter(({ state }) => state !== 'read')
  const unindexed = new Set(pending.map(({ version }) => version.materialId))
  const materials = basis.sources
    .map(({ version }) => version)
    .filter(({ materialId }) => unindexed.has(materialId))
  const count = pending.reduce(
    (total, { fragmentRange: { first, last } }) => total + last - first + 1,
    0,
  )
  const { operationId, state, starts } = current.operation
  // A read of a running build never becomes consent to resume it after a stop.
  const attempt = starts.at(-1)
  assert(attempt, 'An acknowledged build has an admitted start')
  const pendingParts = pending.map(({ partId }) => partId).join(',')
  const key = `${operationId}/${attempt.previewId}/${state}/${pendingParts}`
  return { materials, count, key }
}

/**
 * Each part addresses a contiguous portion of one exact numbered result, never copied content.
 * @param operation Exact owner of each planned part.
 * @param operation.operationId New immutable build identifier.
 * @param operation.courseId Admitted course identifier.
 * @param operation.processorId The local processor selected for this build.
 * @param sources The same ordered, pinned results shown in the display.
 * @param at Timestamp shared by the new records.
 * @param delta Only the observed missing/changed positions for a same-base continuation.
 * @returns Numbered ranges, never a copy of the input text.
 */
function planParts(
  operation: { operationId: string; courseId: string; processorId: string },
  sources: EligibleMaterialSnapshot['sources'],
  at: string,
  delta?: ReconciliationPlan,
) {
  const parts: BuildPart[] = []
  for (const { version, resultNumber, fragments } of sources) {
    const ranges = delta
      ? delta.slots.filter((slot) => slot.version.materialId === version.materialId)
      : [{ first: 0, last: fragments.length - 1 }]
    for (const { first: start, last: end } of ranges)
      for (let first = start; first <= end; first += MAX_PORTION_FRAGMENTS) {
        const last = Math.min(end, first + MAX_PORTION_FRAGMENTS - 1)
        const fragment = fragments[first]
        assert(fragment, 'A planned range addresses a saved source fragment')
        parts.push({
          ...operation,
          partId: numberedPartId(parts.length + 1),
          version,
          locator: fragment.locator,
          fragmentRange: { resultNumber, first, last },
          processingKind: SEARCH_DATA,
          state: 'not-started',
          unreadReason: null,
          sends: [],
          repeatConfirmationId: null,
          contentFileId: null,
          imageFileIds: [],
          innerGaps: [],
          cost: null,
          updatedAt: at,
        })
      }
  }
  return parts
}

/**
 * The unacknowledged candidate begins with zero confirmed portions and no executor or sends.
 * @param history Existing acknowledged builds and occupied base numbers.
 * @param scope The preview's shown quantity.
 * @param begin Exact acknowledged-request candidate.
 * @param basis The newly verified, selected model and source pins.
 * @param snapshot Verified full sources of this first build.
 * @param reconcile Optional precise work admitted in the existing same-model base.
 * @param reconcile.baseNumber The existing course/base slot, not a model replacement.
 * @param reconcile.plan The checked missing or changed fragment positions.
 * @returns The unpublished local start candidate.
 */
function newBuild(
  history: BuildHistory,
  scope: string,
  begin: BuildStart,
  basis: KnowledgeBaseBasis & { model: NonNullable<KnowledgeBaseBasis['model']> },
  snapshot: EligibleMaterialSnapshot,
  reconcile?: { baseNumber: number; plan: ReconciliationPlan },
): BuildAdmission {
  const { courseId, model } = basis
  const at = begin.requestedAt
  const operationId = randomUUID()
  const baseNumber = reconcile?.baseNumber ?? history.lastBaseNumber + 1
  const identity = { courseId, operationId, baseNumber }
  const sources = basis.sources.map((source) => ({ ...source, indexedCount: 0 }))
  const parts = planParts(
    { courseId, operationId, processorId: model.processorId },
    snapshot.sources,
    at,
    reconcile?.plan,
  )
  return {
    kind: 'new',
    parts,
    base: { ...identity, model, sources, completedAt: null, updatedAt: at },
    operation: {
      ...identity,
      kind: KNOWLEDGE_BASE,
      ...(reconcile && { reconciliationSources: [...basis.sources] satisfies BuildSource[] }),
      starts: [begin],
      subject: {
        kind: KNOWLEDGE_BASE,
        model,
        materials: sources.map(({ version }) => version),
        scope,
      },
      state: 'running',
      executorSessionId: null,
      lessons: [],
      repairs: [],
      processingCounts: countBuildParts(parts),
      stopReason: null,
      failure: null,
      outcome: null,
      closure: null,
      actualCost: null,
      createdAt: at,
      updatedAt: at,
      finishedAt: null,
    },
  }
}

function resume(build: KnowledgeBaseBuild, begin: BuildStart): BuildAdmission {
  const { operation, parts } = build
  return {
    ...build,
    kind: 'resume',
    operation: {
      ...operation,
      state: 'running',
      stopReason: null,
      failure: null,
      starts: [...operation.starts, begin],
      updatedAt: begin.requestedAt,
      processingCounts: countBuildParts(parts),
    },
  }
}

/**
 * Serialize new authority and replay with the same course order and native write acknowledgements.
 * @param ports Same-opening course order and acknowledged repositories.
 * @param previews Retained displays of this opening.
 * @param address Exact course and preview requested.
 * @param caller Live conversation, observations and reply boundary.
 * @returns A confirmed new or existing operation, or a scoped refusal.
 */
export async function startKnowledgeBase(
  ports: BuildAdmissionPorts,
  previews: KnowledgeBasePreviews,
  address: Address,
  caller: Caller,
) {
  const { courseId, previewId } = address
  const outcome = await ports.within(
    courseId,
    async (signal) => {
      caller.requireLive()
      const course = ports.title(courseId)
      if (course.kind !== 'admitted') return course
      const { title } = course
      const interrupted = caller.execution.interruptedStart(courseId, previewId, caller.sessionId)
      if (interrupted) {
        const { receipt } = interrupted
        return receipt
          ? accepted('already-applied', receipt, title, true)
          : ({ kind: 'storage-unavailable', reason: 'read-failed' } as const)
      }
      const history = ports.read(courseId)
      const previous = history.builds.find(({ operation }) =>
        operation.starts.some((start) => start.previewId === previewId),
      )
      if (previous) {
        const ours = previous.operation.starts.some(
          (start) => start.previewId === previewId && start.sessionId === caller.sessionId,
        )
        return ours
          ? accepted('already-applied', previous, title)
          : stale(previewId, 'other-conversation')
      }
      const lookup = previews.lookup(caller.conversation, previewId, courseId)
      if (lookup.kind !== 'retained') return lookup
      return admitNew(ports, previews, address, caller, history, title, signal)
    },
    caller.signal,
  )
  // A confirming ACK decides the operation even if the caller can no longer receive it.
  if (outcome?.kind === 'applied') return outcome
  caller.signal.throwIfAborted()
  caller.requireLive()
  assert(outcome, 'Course scope ended without a start outcome')
  return outcome
}

/**
 * Decide against a fresh snapshot; running replay never changes the admitted operation.
 * @param ports Same-opening course order and record access.
 * @param previews Retained displays of this opening.
 * @param address Exact course and preview requested.
 * @param caller Live conversation and observation source.
 * @param history The acknowledged course history already inspected in this scope.
 * @param title The course title for the reply, not scope authority.
 * @param signal Combined cancellation while holding the course queue.
 * @returns A confirmed or existing operation, or an exact refusal.
 */
async function admitNew(
  ports: BuildAdmissionPorts,
  previews: KnowledgeBasePreviews,
  address: Address,
  caller: Caller,
  history: BuildHistory,
  title: string,
  signal: AbortSignal,
) {
  const { courseId, previewId } = address
  const snapshot = await ports.eligible({ courseId }, signal)
  if (snapshot.kind !== 'readable') return snapshot
  const scope = { courseId, generation: snapshot.previewBasis.generation }
  const basis = knowledgeBaseBasis(scope, snapshot.value)
  const current = () => {
    signal.throwIfAborted()
    caller.requireLive()
    // The entire admission still owns the course queue. The captured revision is compared to
    // the display, while the placement guard independently rechecks facts before dispatch.
    return snapshot.checkCurrent()
  }
  const retained = previews.match(caller.conversation, previewId, basis)
  if (retained.kind !== 'retained') return retained
  const running = history.builds.find(({ operation }) => operation.state === 'running')
  if (running) return replayRunning(running, basis, previewId, title)
  const last = currentBuild(history)
  const unsettled = last?.parts.some(({ state }) => state === 'processing')
  const { failedChecks, shown, workspace, remainderKey, reconciliation } = retained.value
  // A prior interrupted portion may already have reached Qdrant. Reconciliation, not another
  // admission, must establish its state before issuing external work for that same slot.
  if (unsettled && !reconciliation)
    return { kind: 'storage-unavailable', reason: 'read-failed' } as const
  if (failedChecks.length) return { kind: 'precondition-failed', failedChecks } as const
  const { model } = basis
  const begin = {
    sessionId: caller.sessionId,
    previewId,
    requestedAt: afterPriorStart(last),
    shown,
    planVersion: null,
    estimate: null,
  }
  const candidate = planAdmission(
    history,
    { begin, remainderKey, scope: retained.value.scope, reconciliation },
    { ...basis, model },
    snapshot.value,
  )
  if (candidate.kind === 'preview-outdated') return candidate
  const check = () => {
    if (reconciliation && !reconciliation.current()) return stale(previewId, 'basis-changed')
    return current() ?? refreshedDisplay(previews, caller, basis, previewId)
  }
  return confirmAdmission(ports, caller, candidate, {
    model,
    basis,
    workspace,
    previewId,
    title,
    check,
    signal,
    basisCurrent: () => frozenBasisCurrent(snapshot, candidate),
    finish: reconciliation?.finish === true,
    reconciliation,
  })
}

/**
 * A continuation can reuse only this build's exact acknowledged remainder, without a new base.
 * @param history The acknowledged history for this course.
 * @param display The exact retained work display.
 * @param display.begin The start history entry prepared for the latest request.
 * @param display.remainderKey Identity of the unfinished portions at preview time.
 * @param display.scope The original display scope.
 * @param display.reconciliation Same-base scoped index evidence retained by this native preview.
 * @param basis Verified ordered model and source pins.
 * @param snapshot Exact verified fragments for a first build.
 * @returns A candidate that preserves any confirmed portions, or stale scope.
 */
function planAdmission(
  history: BuildHistory,
  display: BuildDisplay,
  basis: KnowledgeBaseBasis & { model: NonNullable<KnowledgeBaseBasis['model']> },
  snapshot: EligibleMaterialSnapshot,
) {
  const last = currentBuild(history)
  const { begin, scope } = display
  if (!last) return newBuild(history, scope, begin, basis, snapshot)
  if (isDeepStrictEqual(last.base.model, basis.model))
    return planSameBase(last, history, display, basis, snapshot)
  const answering = answeringBuild(history)?.answering
  // A different intent cannot consume a third slot or relabel an unconfirmed replacement.
  return answering?.base.baseNumber === last.base.baseNumber
    ? newBuild(history, scope, begin, basis, snapshot)
    : stale(begin.previewId, 'basis-changed')
}

type BuildDisplay = {
  begin: BuildStart
  remainderKey: string | undefined
  scope: string
  reconciliation: ReconciliationPlan | undefined
}

function planSameBase(
  last: KnowledgeBaseBuild,
  history: BuildHistory,
  display: BuildDisplay,
  basis: KnowledgeBaseBasis & { model: NonNullable<KnowledgeBaseBasis['model']> },
  snapshot: EligibleMaterialSnapshot,
) {
  const { begin, remainderKey, scope, reconciliation } = display
  const remainder = remainingBuild(history, basis)
  if (reconciliation) {
    if (remainder && exactRemaining(last.parts, reconciliation)) return resume(last, begin)
    return newBuild(history, scope, begin, basis, snapshot, {
      baseNumber: last.base.baseNumber,
      plan: reconciliation,
    })
  }
  return remainder && remainderKey === remainder.key
    ? resume(last, begin)
    : stale(begin.previewId, 'basis-changed')
}

function refreshedDisplay(
  previews: KnowledgeBasePreviews,
  caller: Caller,
  basis: KnowledgeBaseBasis,
  id: string,
) {
  const display = previews.match(caller.conversation, id, basis)
  if (display.kind !== 'retained') return display
}

type AdmissionCheck = {
  model: NonNullable<KnowledgeBaseBasis['model']>
  basis: KnowledgeBaseBasis
  workspace: string | undefined
  previewId: string
  title: string
  check: () => SearchReadFailure | ReturnType<typeof stale> | undefined
  signal: AbortSignal
  basisCurrent: () => boolean
  finish: boolean
  reconciliation: ReconciliationPlan | undefined
}

/**
 * Finish an already acknowledged exact portion only on this deliberately admitted retry.
 * @param ports Same-opening regular write and readback authority.
 * @param candidate The exact re-admitted operation with complete observed points.
 * @param admission The original scope, cancellation and response guards.
 * @param current The deciding invocation, observed pair and frozen source authority.
 * @returns The acknowledged publication or the existing native write error.
 */
async function finishExisting(
  ports: BuildAdmissionPorts,
  candidate: BuildAdmission,
  admission: AdmissionCheck,
  current: () => boolean,
) {
  const { courseId, operationId } = candidate.operation
  const part = candidate.parts.at(-1)
  const writer = ports.finalize
  assert(
    writer && part?.state === 'read',
    'A publication retry needs its acknowledged exact portion',
  )
  const lost = new Error('The saved publication authority changed')
  const requireCurrent = () => {
    if (!current()) throw lost
  }
  try {
    await publishKnowledgeBasePortion(writer, candidate, part, admission.signal, requireCurrent)
  } catch (error) {
    // Unknown write results remain unknown; only our own authority check proves no next launch.
    if (error !== lost) throw error
  }
  const published = ports
    .read(courseId)
    .builds.find(({ operation }) => operation.operationId === operationId)
  if (published?.operation.state === 'done') return accepted('applied', published, admission.title)
  assert(!current(), 'A successful publication must have its exact deciding record')
}

/**
 * @param caller The original deciding caller, not a later replay.
 * @param turn The original native turn.
 * @param signal The ordered deciding signal.
 * @param checks Pair and frozen source checks bound before dispatch.
 * @returns A monotonic guard for zero-work publication after the start acknowledgement.
 */
function finalizationGuard(
  caller: Caller,
  turn: BuildTurn,
  signal: AbortSignal,
  checks: () => boolean,
) {
  let active = true
  return () => {
    try {
      caller.requireLive()
      active &&= turn.live() && !signal.aborted && checks()
    } catch {
      active = false
    }
    return active
  }
}

/**
 * @param ports Same-opening write and publication authority.
 * @param caller The original deciding caller.
 * @param candidate The acknowledged start and its immutable coverage pins.
 * @param admission The original release scope.
 * @param turn The same native turn as the deciding dispatch.
 * @param pairCurrent Recheck of the qualified pair captured before the start write.
 * @returns The last acknowledged operation after publication or separate executor-loss settlement.
 */
async function admitDecided(
  ports: BuildAdmissionPorts,
  caller: Caller,
  candidate: BuildAdmission,
  admission: AdmissionCheck,
  turn: BuildTurn,
  pairCurrent: () => boolean,
) {
  const { signal, basisCurrent, title, basis } = admission
  let executor = turn
  if (admission.finish) {
    const current = finalizationGuard(caller, turn, signal, () => pairCurrent() && basisCurrent())
    const finished = current() && (await finishExisting(ports, candidate, admission, current))
    if (finished) return finished
    // The start is durable, but a lost deciding scope cannot release the old publication.
    executor = { identity: turn.identity, live: () => false }
  }
  // The start ACK is final even when the separate executor-loss stop cannot be acknowledged.
  const decided = await caller.execution.admit(candidate, executor, caller.signal, basisCurrent)
  const unavailable = !caller.execution.readable(basis.courseId)
  // Carry the accepted display proof through the ACK; do not resolve its UUID again afterwards.
  return accepted('applied', decided ?? candidate, title, unavailable, admission.reconciliation)
}

/**
 * Keep the same display and qualified observation through the actual deciding dispatch.
 * @param ports Open repository and acknowledgement paths.
 * @param caller Live registered conversation and reply boundary.
 * @param candidate Exact prerequisite records and deciding intent.
 * @param admission Rechecks bound to the admitted scope and display.
 * @returns The acknowledged joined decision or a typed refusal.
 */
async function confirmAdmission(
  ports: BuildAdmissionPorts,
  caller: Caller,
  candidate: BuildAdmission,
  admission: AdmissionCheck,
) {
  const {
    model: { processorId },
    basis,
    workspace,
    previewId,
    title,
    check,
    signal,
  } = admission
  function pairFailure(observation: Awaited<ReturnType<Observe>>) {
    const pair = observation?.()
    if (!pair)
      return {
        kind: 'processor-unavailable',
        processorId,
        reason: 'local-pair-unverified',
      } as const
    const reason = declinedPair(pair)
    if (reason) return { kind: 'processor-unavailable', processorId, reason } as const
    if (pair.workspace !== workspace) return stale(previewId, 'basis-changed')
  }
  const turn = await caller.turn
  const observation = await caller.observe(basis, signal)
  const refusal = check() ?? pairFailure(observation)
  if (refusal) return refusal
  if (!caller.answerFits(accepted('applied', candidate, title)))
    return { kind: 'output-too-large' } as const
  const noExecutor = { kind: 'confirmation-unavailable', reason: 'no-live-agent' } as const
  if (!turn?.live()) return noExecutor
  await ports.prepare(candidate, signal)
  // Prerequisite ACKs may outlive the observed pair. Rebind it, then check release synchronously.
  signal.throwIfAborted()
  const decidingPair = await caller.observe(basis, signal)
  const beforeDeciding = check() ?? pairFailure(decidingPair)
  if (beforeDeciding) return beforeDeciding
  if (!turn.live()) return noExecutor
  await ports.decide(candidate.operation, signal)
  return admitDecided(ports, caller, candidate, admission, turn, () => !pairFailure(decidingPair))
}
