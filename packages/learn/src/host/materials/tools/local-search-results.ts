import { isDeepStrictEqual } from 'node:util'

import {
  buildBasis,
  type BuildPart,
  type BuildSource,
  type KnowledgeBaseBuild,
  matchesBuildBasis,
} from '../model/knowledge-base.ts'
import { prepareLocalPortion } from '../model/local-portion.ts'
import { knowledgeBaseBasis } from '../service/preview-knowledge-base.ts'
import {
  failLocalPortion,
  type LocalPortionFailure,
  publishKnowledgeBasePortion,
} from '../service/publish-knowledge-base-portion.ts'
import type { IndexPoint, ObservedPoints } from '../service/resolve-indexed-hits.ts'
import type { BuildAdmissionPorts } from '../service/start-knowledge-base.ts'
import type { bindBuildExecutors, BuildTurn } from '../service/stop-knowledge-base.ts'
const unverified = { kind: 'unverified' } as const
type Ports = Pick<BuildAdmissionPorts, 'eligible'> &
  Parameters<typeof publishKnowledgeBasePortion>[0]
type PortionOutcome =
  | Awaited<ReturnType<typeof publishKnowledgeBasePortion | typeof failLocalPortion>>
  | { kind: 'unexpected-portion' }
type Executor = Pick<
  ReturnType<typeof bindBuildExecutors>,
  'capture' | 'commit' | 'settleUnwritten'
>
type Address = { courseId: string; operationId: string; previewId: string }
type Caller = {
  session: { id: string }
  turn: BuildTurn
  workspace: () => string | undefined
  signal: AbortSignal
  repair?:
    | {
        observed: ObservedPoints
        retained: IndexPoint[]
        obsolete: IndexPoint[]
        cleanupCurrent(): boolean
      }
    | undefined
}

const matchesVersion = (selected: { version: object }) => (source: { version: object }) =>
  isDeepStrictEqual(source.version, selected.version)

type Snapshot = Extract<Awaited<ReturnType<Ports['eligible']>>, { kind: 'readable' }>
/**
 * @param snapshot The current eligibility view and its immutable-pin reader.
 * @param pin The exact original version and result required by the admission.
 * @param signal The read lifetime.
 * @returns The admitted source, never the newest result as a substitute.
 */
export function exactSource(snapshot: Snapshot, pin: BuildSource, signal: AbortSignal) {
  const source = snapshot.value.sources.find(matchesVersion(pin))
  if (source?.resultNumber === pin.resultNumber) return source
  return snapshot.readPinned?.(pin, signal)
}

/**
 * @param snapshot The current eligibility view that can reprove frozen coverage.
 * @param build The original acknowledged build scope.
 * @returns The reusable authority check for its admitted pins.
 */
export function guardFrozenSource(snapshot: Snapshot, build: KnowledgeBaseBuild) {
  const basis = buildBasis(build.base)
  if (snapshot.buildCurrent) {
    const buildCurrent = snapshot.buildCurrent.bind(snapshot)
    return () => buildCurrent(basis.sources)
  }
  const { courseId } = build.base
  const current = knowledgeBaseBasis(
    { courseId, generation: snapshot.previewBasis.generation },
    snapshot.value,
  )
  return () =>
    matchesBuildBasis(build, current) &&
    snapshot.previewBasis.isCurrent() &&
    !snapshot.checkCurrent()
}

/**
 * @param snapshot The verified live saved content, restricted to the current course.
 * @param build The one acknowledged operation deciding this portion.
 * @param repair Exact inherited index identities from the admitted preview.
 * @param signal The current ordered preparation scope.
 * @returns Inherited and already acknowledged points for the final publication check.
 */
async function finalProof(
  snapshot: Snapshot,
  build: KnowledgeBaseBuild,
  repair: Caller['repair'],
  signal: AbortSignal,
) {
  if (!repair) return []
  const unfinished = build.parts.filter(({ state }) => state !== 'read')
  if (unfinished.length !== 1) return []
  const expected = new Map(repair.retained.map((point) => [point.id, point]))
  for (const part of build.parts) {
    if (part.state !== 'read') continue
    const pin = build.base.sources.find(matchesVersion(part))
    const source = pin && (await exactSource(snapshot, pin, signal))
    const prepared = prepareLocalPortion(build.base, part, source)
    if (!prepared) return
    for (const { point } of prepared.passages) expected.set(point.id, point)
  }
  return [...expected.values()]
}

/**
 * @param snapshot The verified current source scope with access to admitted numbered results.
 * @param build The one acknowledged operation deciding this portion.
 * @param selected The exact frozen numbered portion.
 * @param repair Exact inherited proof for the deliberate admission, if required.
 * @param isCurrent Guard of its original frozen pins.
 * @param signal Cancellation within the ordered preparation scope.
 * @returns Bounded vector input, prior cleanup evidence and final readback identities.
 */
async function prepareWork(
  snapshot: Snapshot,
  build: KnowledgeBaseBuild,
  selected: BuildPart,
  repair: Caller['repair'],
  isCurrent: () => boolean,
  signal: AbortSignal,
) {
  const { base } = build
  const pin = base.sources.find(matchesVersion(selected))
  const source = pin && (await exactSource(snapshot, pin, signal))
  const data = prepareLocalPortion(base, selected, source)
  if (!data) return { kind: 'unbounded-portion' } as const
  const verify = await finalProof(snapshot, build, repair, signal)
  if (!verify) return unverified
  const last = build.parts.filter(({ state }) => state !== 'read').length === 1
  const obsolete = last ? (repair?.obsolete ?? []) : []
  return {
    kind: 'work',
    partId: selected.partId,
    model: base.model.modelName,
    data,
    verify,
    obsolete,
    setupAdmission: setupAdmission(build),
    basis: { courseId: base.courseId, ...buildBasis(base) },
    isCurrent: () => isCurrent() && (!obsolete.length || repair?.cleanupCurrent() === true),
  } as const
}

function setupAdmission({ base, operation, parts }: KnowledgeBaseBuild) {
  // Only an explicit continuation of the original unused reservation can finish its setup.
  const unused =
    base.completedAt === null && base.sources.every(({ indexedCount }) => indexedCount === 0)
  const mayResumeUnused =
    unused &&
    operation.starts.length > 1 &&
    operation.reconciliationSources === undefined &&
    operation.outcome === null &&
    parts.every(({ state }) => state === 'not-started')
  return { operationId: operation.operationId, mayResumeUnused }
}

const ownsRepair = (operation: KnowledgeBaseBuild['operation'], repair: Caller['repair']) =>
  !operation.reconciliationSources || repair !== undefined

/**
 * Prepare from the original joined admission and reuse its fence when a verified result returns.
 * This Host-only consumer opens no result route and never invokes the agent or its local tools.
 * @param ports Same-opening verified source reader and acknowledged record writes.
 * @param execution The existing per-admission executor.
 * @param opening The private storage opening lifetime.
 * @returns The scoped preparation and result consumer, for an internal verified producer only.
 */
export function bindBuildPortions(ports: Ports, execution: Executor, opening: AbortSignal) {
  return async (requested: Address, caller: Caller) => {
    const address = Object.freeze({ ...requested })
    const { courseId, previewId } = address
    const { session, workspace, turn, signal } = caller
    const directory = workspace()
    const captured = execution.capture(address, turn, previewId)
    if (!directory || !captured) return unverified
    const admission = captured
    const staysLocal = () => !opening.aborted && !signal.aborted && workspace() === directory
    const result = await execution.commit(
      address,
      turn,
      admission,
      async (build, active, check) => {
        const { operation, parts } = build
        if (operation.starts.at(-1)?.sessionId !== session.id) return unverified
        if (!ownsRepair(operation, caller.repair)) return unverified
        const selected = parts.find(({ state }) => state !== 'read')
        if (selected?.state !== 'not-started') return { kind: 'no-portion' } as const
        const snapshot = await ports.eligible({ courseId }, active)
        if (snapshot.kind !== 'readable') return snapshot
        check()
        const failure = snapshot.checkCurrent()
        if (failure) return failure
        const currentBasis = guardFrozenSource(snapshot, build)
        const admitted = currentBasis()
        if (!staysLocal() || !admitted) return unverified
        return prepareWork(snapshot, build, selected, caller.repair, currentBasis, active)
      },
      signal,
    )
    if (result?.kind !== 'committed') return result
    const work = result.value
    if (work.kind !== 'work') return work
    const { data, partId, model, basis, isCurrent, verify, obsolete, setupAdmission } = work
    const observationScope = Object.freeze({
      session,
      workspace: directory,
      turn: turn.identity,
      admission,
      address,
      basisKey: JSON.stringify(basis),
      partId,
    })
    let revoked = false
    let published: { kind: 'committed'; value: { kind: 'published'; partId: string } } | undefined
    let marked = false
    let failed = false
    let restored = false
    let unwritten:
      | (Omit<Parameters<Executor['settleUnwritten']>[0], 'stillUnwritten'> & {
          restore: (signal: AbortSignal) => Promise<void>
          release(): void
        })
      | undefined
    const scopeCurrent = () => {
      if (!staysLocal() || !isCurrent()) revoked = true
      return !revoked
    }
    const current = () =>
      scopeCurrent() && execution.capture(address, turn, previewId) === admission
    /**
     * Join the exact part under admission order once and pass only that row to the writer.
     * @param signal The current native result lifetime.
     * @param authorized Recheck the native result beside each storage dispatch.
     * @param failure An observed and classified failure, if any.
     * @returns The acknowledged policy result or the existing admission refusal.
     */
    function decide(signal: AbortSignal, authorized: () => boolean, failure?: LocalPortionFailure) {
      return execution.commit<PortionOutcome>(
        address,
        turn,
        admission,
        (build, active, check) => {
          const requireCurrent = () => {
            check()
            if (!scopeCurrent() || !authorized())
              throw new Error('Local scope changed during publication')
          }
          const next = build.parts.find(({ state }) => state !== 'read')
          const pending = next?.partId === partId ? next : undefined
          // A confirmed row may still need its separately acknowledged base update.
          const part =
            failure !== undefined || pending?.state === 'processing'
              ? pending
              : build.parts.find((part) => part.partId === partId && part.state === 'read')
          if (!part) return Promise.resolve({ kind: 'unexpected-portion' } as const)
          if (!failure)
            return publishKnowledgeBasePortion(ports, build, part, active, requireCurrent)
          return settlePortionFailure(build, part, failure, active, requireCurrent)
        },
        signal,
      )
    }
    function settlePortionFailure(
      build: KnowledgeBaseBuild,
      part: BuildPart,
      failure: LocalPortionFailure,
      signal: AbortSignal,
      requireCurrent: () => void,
    ) {
      if (failure.effect !== 'not-dispatched' && part.state !== 'processing')
        return Promise.resolve({ kind: 'unexpected-portion' } as const)
      return failLocalPortion(ports, build, part, failure, signal, requireCurrent)
    }
    return {
      kind: 'prepared',
      observationScope,
      handoff: {
        ...structuredClone(data),
        model,
        observed: caller.repair?.observed,
        verify,
        obsolete,
        setupAdmission,
      },
      current,
      /**
       * Mark only on allowed dispatch; roll back the exact original row for a known no-launch.
       * @param signal The allowed command's native lifetime.
       * @param authorized Whether the native dispatch still belongs to the qualified attempt.
       * @param retired Notify the native producer when the marked attempt closes.
       * @returns True only after the current portion has a usable processing acknowledgement.
       */
      async begin(signal: AbortSignal, authorized = current, retired?: () => void) {
        if (!authorized() || !current() || failed || signal.aborted) return false
        if (marked) return true
        const outcome = await execution.commit(
          address,
          turn,
          admission,
          async (build, active, check, attempt) => {
            const part = build.parts.find(({ state }) => state !== 'read')
            if (part?.partId !== partId || part.state !== 'not-started') return false
            check()
            if (!scopeCurrent() || !authorized()) return false
            const started = {
              ...part,
              state: 'processing',
              updatedAt: new Date().toISOString(),
            } as const
            await ports.recordPart(started, active)
            // A late mark ACK is not launch authority. Restore only this known unwritten part
            // while we still hold the course order, even when the command has been cancelled.
            if (active.aborted || !authorized() || !current()) {
              await ports.recordPart(part, opening)
              restored = true
              return false
            }
            if (retired) attempt.addEventListener('abort', retired, { once: true })
            unwritten = {
              admission,
              build,
              row: started,
              restore: (signal) => ports.recordPart(part, signal),
              release: () => {
                if (retired) attempt.removeEventListener('abort', retired)
              },
            }
            return true
          },
          signal,
        )
        marked = outcome?.kind === 'committed' && outcome.value
        return marked
      },
      async noLaunch(stillUnwritten: () => boolean) {
        const original = unwritten
        if (!original) return restored
        const acknowledged = await execution.settleUnwritten(
          {
            ...original,
            stillUnwritten: () => unwritten === original && stillUnwritten(),
          },
          original.restore,
        )
        if (acknowledged) {
          marked = false
          original.release()
          unwritten = undefined
          restored = true
        }
        return restored
      },
      fail(failure: LocalPortionFailure, signal: AbortSignal, authorized = current) {
        failed = true
        return decide(signal, authorized, failure)
      },
      /**
       * Confirm only this prepared portion. The native producer owns raw command/response
       * validation; this private capability accepts no serialized observation or point data.
       * @param signal The current result delivery's cancellation in addition to the admission's.
       * @param authorized Whether the native observation still belongs to the qualified attempt.
       * @returns The acknowledged result or a scoped refusal, never a new attempt.
       */
      async confirm(signal: AbortSignal, authorized = scopeCurrent) {
        if (!marked || failed || !authorized()) return unverified
        signal.throwIfAborted()
        // A replay of this confirmed result is not another guarded write on a now-done base.
        if (published) {
          return execution.capture(address, turn, previewId) === admission ? published : unverified
        }
        const outcome = await decide(signal, authorized)
        rememberPublication(outcome)
        return outcome
      },
    } as const
    function rememberPublication(outcome: Awaited<ReturnType<typeof decide>>) {
      if (outcome?.kind !== 'committed' || outcome.value.kind === 'unexpected-portion') return
      unwritten?.release()
      unwritten = undefined
      if (outcome.value.kind === 'published') {
        published = { kind: 'committed', value: outcome.value }
      }
    }
  }
}
