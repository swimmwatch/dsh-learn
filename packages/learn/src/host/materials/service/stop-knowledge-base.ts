import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

import {
  type BuildBasis,
  buildBasis,
  type BuildHistory,
  type BuildOperation,
  type BuildPart,
  countBuildParts,
  currentBuild,
  type KnowledgeBaseBuild,
  matchesBuildBasis,
} from '../model/knowledge-base.ts'
import { buildOperationDetails } from './read-build-operations.ts'
import type { BuildAdmissionPorts } from './start-knowledge-base.ts'

type Address = { courseId: string; operationId: string }
type StopReason = NonNullable<BuildOperation['stopReason']>
type StopPorts = Pick<BuildAdmissionPorts, 'within' | 'title' | 'read' | 'decide'>
type Caller = {
  sessionId: string
  signal: AbortSignal
  admitProfile(): Promise<void>
  requireLive(): void
}
export type BuildTurn = { identity: AbortSignal; live(): boolean }
type Execution = {
  turn: BuildTurn
  cancel: AbortController
  signal: AbortSignal
  live: () => boolean
  basisCurrent: () => boolean
  accepted: KnowledgeBaseBuild
  admission: symbol
  basis: BuildBasis
}

type UnwrittenMark = {
  admission: symbol
  build: KnowledgeBaseBuild
  row: BuildPart & { state: 'processing' }
  stillUnwritten(): boolean
}

const missing = (id: string) => ({ kind: 'entity-not-found', entity: 'operation', id }) as const
const conflict = ({ operationId, state }: BuildOperation) =>
  ({ kind: 'operation-state-conflict', operationId, state }) as const
const addressed = (ports: Pick<StopPorts, 'read'>, { courseId, operationId }: Address) =>
  ports.read(courseId).builds.find((row) => row.operation.operationId === operationId)
const running = (build: KnowledgeBaseBuild) => build.operation.state === 'running'

async function acknowledgeStop(
  ports: Pick<StopPorts, 'decide'>,
  build: KnowledgeBaseBuild,
  stopReason: StopReason,
  signal: AbortSignal,
) {
  const { operation, parts } = build
  const stopped: BuildOperation = {
    ...operation,
    state: 'stopped',
    stopReason,
    processingCounts: countBuildParts(parts),
    updatedAt: new Date().toISOString(),
  }
  await ports.decide(stopped, signal)
  return { ...build, operation: stopped }
}

/**
 * Read the addressed decision under the existing course order. Only its ACK makes a stop real.
 * @param ports Same-opening course authority, history and deciding record writer.
 * @param requireTranscriptSettled Existing transcript authority before using build records.
 * @param retire Revoke just the acknowledged attempt after its stop rather than killing a chat.
 * @returns Addressed stop, including an unchanged replay of stopped and failed builds.
 */
export function bindStopKnowledgeBase(
  ports: StopPorts,
  requireTranscriptSettled: (courseId: string) => void,
  retire: (operation: BuildOperation) => void,
) {
  return async ({ courseId, operationId }: Address, caller: Caller) => {
    const outcome = await ports.within(
      courseId,
      async (signal) => {
        await caller.admitProfile()
        caller.requireLive()
        const course = ports.title(courseId)
        if (course.kind === 'course-not-found') return missing(operationId)
        if (course.kind !== 'admitted') return course
        requireTranscriptSettled(courseId)
        const build = addressed(ports, { courseId, operationId })
        if (!build) return missing(operationId)
        const { operation } = build
        if (operation.state === 'done' || operation.closure) return conflict(operation)
        const decided =
          operation.state === 'running'
            ? await acknowledgeStop(ports, build, 'learner', signal)
            : build
        retire(operation)
        return {
          kind: 'result',
          answer: {
            operation: buildOperationDetails(decided, course.title, caller.sessionId),
            queue: null,
          },
        } as const
      },
      caller.signal,
    )
    return outcome ?? ({ kind: 'ABORTED' } as const)
  }
}

/**
 * Order interruption recovery with the same course decisions, without reviving an executor.
 * @param ports Same-opening write and independently validated candidate and course reads.
 * @param requireTranscriptSettled Existing transcript authority before using build records.
 * @returns The existing pre-ready recovery action for this local operation kind.
 */
export function bindInterruptedKnowledgeBases(
  ports: Pick<StopPorts, 'within' | 'decide'> & {
    interrupted(): Iterable<BuildOperation>
    readForRecovery(
      courseId: string,
      requireTranscriptSettled: (id: string) => void,
    ): BuildHistory | undefined
  },
  requireTranscriptSettled: (courseId: string) => void,
) {
  return async (signal: AbortSignal) => {
    for (const operation of ports.interrupted()) {
      signal.throwIfAborted()
      const { courseId } = operation
      await ports.within(
        courseId,
        async (active) => {
          const history = ports.readForRecovery(courseId, requireTranscriptSettled)
          if (!history) return
          const build = history.builds.find(
            (row) => row.operation.operationId === operation.operationId,
          )
          assert(build, 'The interrupted operation must resolve to its exact owned record')
          assert(
            exactAttempt(operation, build.operation),
            'The interrupted attempt changed before readiness',
          )
          if (running(build)) {
            await acknowledgeStop(ports, build, 'host-restarted', active)
          } else if (finishedReplacement(build, history)) {
            // The joined base already decided the switch. Recovery only settles its technical mark.
            await ports.decide(build.operation, active)
          }
        },
        signal,
      )
    }
  }
}

function finishedReplacement(build: KnowledgeBaseBuild, history: BuildHistory) {
  if (build.operation.state !== 'done' || build.published === false || !build.base.completedAt)
    return false
  if (build.base.sources.some(({ indexedCount, fragmentCount }) => indexedCount !== fragmentCount))
    return false
  // Only the first finishing pointer of a new model slot changes answering authority.
  if (build.operation.reconciliationSources) return false
  return history.builds.some(({ base, published }) => {
    if (published === false || base.baseNumber >= build.base.baseNumber) return false
    return !isDeepStrictEqual(base.model, build.base.model)
  })
}

function exactAttempt(prior: BuildOperation, current: BuildOperation) {
  const { operationId, courseId, starts, baseNumber } = current
  const sameSlot =
    prior.operationId === operationId &&
    prior.courseId === courseId &&
    prior.baseNumber === baseNumber
  if (!sameSlot) return false
  return isDeepStrictEqual(prior.starts.at(-1), starts.at(-1))
}

const ownsTurn = (owner: Execution, turn: BuildTurn) =>
  owner.live() && turn.live() && owner.turn.identity === turn.identity

function canPublish(build: KnowledgeBaseBuild, owner: Execution, turn: BuildTurn) {
  if (!ownsTurn(owner, turn)) return false
  return (
    exactAttempt(owner.accepted.operation, build.operation) &&
    matchesBuildBasis(build, owner.basis) &&
    owner.basisCurrent()
  )
}

/**
 * Own the in-memory executor only for the current opening. Native lifecycle loss and an acknowledged
 * learner stop retire it; durable state, model and basis are checked again for every deciding write.
 * @param ports Same-opening build authority and course ordering.
 * @param requireTranscriptSettled Source authority used by start, stop and continuation.
 * @param lifetime The private opening's signal, never used to cancel a native chat.
 * @returns Admission, revocation and the guarded dispatch for the portion publisher.
 */
export function bindBuildExecutors(
  ports: StopPorts,
  requireTranscriptSettled: (courseId: string) => void,
  lifetime: AbortSignal,
) {
  const owners = new Map<string, Execution>()
  function release(owner: Execution) {
    owners.delete(owner.accepted.operation.courseId)
    owner.cancel.abort()
  }
  function retire(operation: BuildOperation) {
    const owner = owners.get(operation.courseId)
    if (owner && exactAttempt(owner.accepted.operation, operation)) release(owner)
  }
  async function settleLoss(owner: Execution, build: KnowledgeBaseBuild, signal: AbortSignal) {
    // Only the second ACK retires this dead fence; even visible stopped bytes may be provisional.
    owner.accepted = build
    try {
      const stopped = await acknowledgeStop(ports, build, 'executor-lost', signal)
      release(owner)
      return stopped
    } catch {
      // A failure here can neither revoke the confirmed start nor prove this separate stop.
    }
  }
  async function lost(owner: Execution) {
    const { operation } = owner.accepted
    const { courseId } = operation
    await ports.within(
      courseId,
      async (active) => {
        if (owners.get(courseId) !== owner) return
        if (ports.title(courseId).kind === 'admitted') {
          requireTranscriptSettled(courseId)
          const current = addressed(ports, operation)
          if (current && running(current) && exactAttempt(operation, current.operation)) {
            await settleLoss(owner, current, active)
            return
          }
        }
        release(owner)
      },
      lifetime,
    )
  }
  function interrupted(courseId: string) {
    const owner = owners.get(courseId)
    if (owner && !owner.live()) return owner
  }
  function deletionQuiescent(courseId: string) {
    // The confirmed tombstone prevents any new admission; the old stored state still binds approval.
    if (owners.has(courseId)) return false
    return ports.title(courseId).kind === 'course-deleting'
  }
  return {
    retire,
    deletionQuiescent,
    retireDeletingCourse(courseId: string) {
      // The confirmed deletion already owns the course and fenced ordinary writes under its queue.
      // Recovery can have removed build rows already; only this opening's live owner can be stopped.
      const owner = owners.get(courseId)
      if (owner) release(owner)
    },
    // Do not display a lost executor while its stop is pending or could not be acknowledged.
    readable: (courseId: string) => !interrupted(courseId),
    interruptedStart(courseId: string, previewId: string, sessionId: string) {
      const owner = interrupted(courseId)
      if (!owner) return
      // Only a receipt already acknowledged for this exact caller may bypass the unproved stop.
      const { accepted } = owner
      const ours = accepted.operation.starts.some(
        (start) => start.previewId === previewId && start.sessionId === sessionId,
      )
      return { receipt: ours ? accepted : undefined }
    },
    /**
     * Restore only an acknowledged mark that the native producer still knows never reached upsert.
     * Stop retires execution, not the proof of that exact row. A new attempt, an unreadable history,
     * a changed row or an uncertain external write cannot use this path.
     * @param mark The original admission, exact persisted row and still-unwritten observation.
     * @param restore The ordinary acknowledged write of the premark row, not publication.
     * @returns True only after that precise restoration was acknowledged in this opening.
     */
    async settleUnwritten(mark: UnwrittenMark, restore: (signal: AbortSignal) => Promise<void>) {
      const { operation, base } = mark.build
      const { courseId } = operation
      return ports.within(
        courseId,
        async (active) => {
          const owner = owners.get(courseId)
          if (owner && owner.admission !== mark.admission) return false
          if (ports.title(courseId).kind !== 'admitted') return false
          requireTranscriptSettled(courseId)
          const build = currentBuild(ports.read(courseId))
          if (!build || !exactAttempt(operation, build.operation)) return false
          if (!matchesBuildBasis(build, buildBasis(base))) return false
          const recorded = build.parts.find(({ partId }) => partId === mark.row.partId)
          if (!isDeepStrictEqual(recorded, mark.row) || !mark.stillUnwritten()) return false
          await restore(active)
          return true
        },
        lifetime,
      )
    },
    /**
     * Take the exact admitted authority before doing local work, not when it returns.
     * @param address The addressed local build, from the acknowledged admission.
     * @param turn The original native turn.
     * @param previewId The specific accepted attempt; a resume has a different one.
     * @returns Opening-local authority for one attempt, or no authority.
     */
    capture(address: Address, turn: BuildTurn, previewId: string) {
      const owner = owners.get(address.courseId)
      if (!owner || !ownsTurn(owner, turn)) return
      const { operation } = owner.accepted
      if (operation.operationId !== address.operationId) return
      if (operation.starts.at(-1)?.previewId === previewId) return owner.admission
    },
    /**
     * Attach execution only after the start has confirmed, and settle loss at that boundary.
     * @param build The joined acknowledged start and its immutable pins.
     * @param turn The original native turn identity, never reconstructed on replay.
     * @param signal The original invocation cancellation.
     * @param basisCurrent The opening's material revision guard, independent of title or progress.
     * @returns The last acknowledged build, or no readback when the separate stop failed.
     */
    admit: async (
      build: KnowledgeBaseBuild,
      turn: BuildTurn,
      signal: AbortSignal,
      basisCurrent: () => boolean,
    ) => {
      const { courseId } = build.operation
      const cancel = new AbortController()
      const until = AbortSignal.any([lifetime, cancel.signal, signal, turn.identity])
      const owner: Execution = {
        accepted: build,
        admission: Symbol(),
        basis: buildBasis(build.base),
        turn,
        cancel,
        signal: until,
        basisCurrent,
        live: () => !until.aborted && turn.live(),
      }
      const previous = owners.get(courseId)
      if (previous) release(previous)
      owners.set(courseId, owner)
      // A late start ACK still installs its authority, even when already dead. Hold the same
      // course scope for the separate stop; neither failure mode may revive or erase this start.
      if (!owner.live()) {
        // A subsequent native observation may become readable, but cannot revive this admission.
        cancel.abort()
        return await settleLoss(owner, build, lifetime)
      }
      until.addEventListener(
        'abort',
        () => {
          // On failed or unknown settlement the dead owner still fences this opening. Reopen settles it.
          if (!lifetime.aborted && owners.get(courseId) === owner) void lost(owner).catch(() => {})
        },
        { once: true },
      )
      return build
    },
    /**
     * Check exact scope at dispatch while still holding the ordinary course order.
     * @param address A single addressed build, not a resolved command argument.
     * @param turn The invoking native turn's current authority.
     * @param admission The authority captured before the producer began its local work.
     * @param write Ordered acknowledged writes under this scope; no external command here.
     * @param signal Cancellation of the requesting continuation.
     * @returns The acknowledged write result or refusal; this does not authorize another write.
     */
    commit: async <T>(
      address: Address,
      turn: BuildTurn,
      admission: symbol,
      write: (
        build: KnowledgeBaseBuild,
        signal: AbortSignal,
        requireCurrent: () => void,
        attempt: AbortSignal,
      ) => Promise<T>,
      signal: AbortSignal,
    ) => {
      const { courseId, operationId } = address
      return ports.within(
        courseId,
        async (active) => {
          const course = ports.title(courseId)
          if (course.kind !== 'admitted') return course
          requireTranscriptSettled(courseId)
          const history = ports.read(courseId)
          const build = history.builds.find((row) => row.operation.operationId === operationId)
          if (!build) return missing(operationId)
          const owner = owners.get(courseId)
          const current = build === currentBuild(history) && running(build)
          if (!current || owner?.admission !== admission || !canPublish(build, owner, turn))
            return conflict(build.operation)
          const release = AbortSignal.any([active, owner.signal, turn.identity])
          const requireCurrent = () => {
            release.throwIfAborted()
            // The course queue still prevents other durable decisions between these writes.
            if (!canPublish(build, owner, turn))
              throw new Error('Build execution is no longer current')
          }
          requireCurrent()
          return {
            kind: 'committed',
            value: await write(build, release, requireCurrent, owner.signal),
          } as const
        },
        signal,
      )
    },
  }
}
