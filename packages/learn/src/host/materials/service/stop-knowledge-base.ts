import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

import {
  type BuildBasis,
  buildBasis,
  type BuildOperation,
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
  operation: BuildOperation
  basis: BuildBasis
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
  ports: Omit<StopPorts, 'title'> & {
    readTitle: StopPorts['title']
    interrupted(): Iterable<BuildOperation>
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
          if (ports.readTitle(courseId).kind !== 'admitted') return
          requireTranscriptSettled(courseId)
          const build = addressed(ports, operation)
          assert(build, 'The interrupted operation must resolve to its exact owned record')
          if (!running(build)) return
          assert(
            exactAttempt(operation, build.operation),
            'The interrupted attempt changed before readiness',
          )
          await acknowledgeStop(ports, build, 'host-restarted', active)
        },
        signal,
      )
    }
  }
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

function canPublish(build: KnowledgeBaseBuild, owner: Execution, turn: BuildTurn) {
  if (!owner.live() || !turn.live() || owner.turn.identity !== turn.identity) return false
  return (
    exactAttempt(owner.operation, build.operation) &&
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
  function retire(operation: BuildOperation) {
    const { courseId } = operation
    const owner = owners.get(courseId)
    if (!owner || !exactAttempt(owner.operation, operation)) return
    owners.delete(courseId)
    owner.cancel.abort()
  }
  async function lost(owner: Execution) {
    const { operation } = owner
    const { courseId } = operation
    await ports.within(
      courseId,
      async (active) => {
        if (owners.get(courseId) !== owner) return
        if (ports.title(courseId).kind === 'admitted') {
          requireTranscriptSettled(courseId)
          const current = addressed(ports, operation)
          if (current && running(current) && exactAttempt(operation, current.operation))
            await acknowledgeStop(ports, current, 'executor-lost', active)
        }
        retire(operation)
      },
      lifetime,
    )
  }
  return {
    retire,
    readable(courseId: string) {
      // Do not display a lost executor while its stop is pending or could not be acknowledged.
      return owners.get(courseId)?.live() ?? true
    },
    /**
     * Attach execution only after the start has confirmed, and settle loss at that boundary.
     * @param build The joined acknowledged start and its immutable pins.
     * @param turn The original native turn identity, never reconstructed on replay.
     * @param signal The original invocation cancellation.
     * @param basisCurrent The opening's material revision guard, independent of title or progress.
     */
    admit: async (
      build: KnowledgeBaseBuild,
      turn: BuildTurn,
      signal: AbortSignal,
      basisCurrent: () => boolean,
    ) => {
      // Start's own deciding ACK may arrive after its invocation has been cancelled.
      if (signal.aborted || !turn.live()) {
        await acknowledgeStop(ports, build, 'executor-lost', lifetime)
        return
      }
      const { operation } = build
      const { courseId } = operation
      const cancel = new AbortController()
      const until = AbortSignal.any([lifetime, cancel.signal, signal, turn.identity])
      const owner: Execution = {
        operation,
        basis: buildBasis(build.base),
        turn,
        cancel,
        signal: until,
        basisCurrent,
        live: () => !until.aborted && turn.live(),
      }
      const previous = owners.get(courseId)
      if (previous) retire(previous.operation)
      owners.set(courseId, owner)
      until.addEventListener(
        'abort',
        () => {
          // On failed or unknown settlement the dead owner still fences this opening. Reopen settles it.
          if (!lifetime.aborted && owners.get(courseId) === owner) void lost(owner).catch(() => {})
        },
        { once: true },
      )
    },
    /**
     * Check exact scope at dispatch while still holding the ordinary course order.
     * @param address A single addressed build, not a resolved command argument.
     * @param turn The invoking native turn's current authority.
     * @param write One immediate acknowledged record dispatch; no command or preparation here.
     * @param signal Cancellation of the requesting continuation.
     * @returns The acknowledged write result or refusal; this does not authorize another write.
     */
    commit: async <T>(
      address: Address,
      turn: BuildTurn,
      write: (build: KnowledgeBaseBuild, signal: AbortSignal) => Promise<T>,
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
          if (!current || !owner || !canPublish(build, owner, turn))
            return conflict(build.operation)
          // No await separates the final check from the supplied single acknowledged record write.
          const release = AbortSignal.any([active, owner.signal, turn.identity])
          release.throwIfAborted()
          return { kind: 'committed', value: await write(build, release) } as const
        },
        signal,
      )
    },
  }
}
