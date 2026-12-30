import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import type {
  BaseRetirement,
  BuildHistory,
  BuildSource,
  KnowledgeBase,
  KnowledgeBaseBuild,
} from '../model/knowledge-base.ts'
import { compareBuildOrder } from '../model/knowledge-base.ts'
import { answeringBuild } from '../model/knowledge-base-view.ts'
import {
  localCollection,
  localCollectionSlot,
  prepareLocalPortion,
} from '../model/local-portion.ts'
import { type IndexPoint, sameBaseBuilds } from '../service/resolve-indexed-hits.ts'
import type { ReadEligibleMaterials } from '../service/search-materials.ts'
import type { BuildAdmissionPorts } from '../service/start-knowledge-base.ts'
import type { localSearchPreviews } from './native-local-search.ts'
import type { localSearchCommand, localSearchResponse } from './native-local-search-command.ts'

type Pair = NonNullable<ReturnType<ReturnType<typeof localSearchPreviews>['qualifiedPair']>>
type Command = NonNullable<ReturnType<typeof localSearchCommand>>
type Reply = ReturnType<typeof localSearchResponse>
type Ports = Pick<BuildAdmissionPorts, 'within' | 'eligible' | 'read'> & {
  hasRetirement(address: TargetSlot): boolean
  recordRetirement(
    target: KnowledgeBase,
    receipt: BaseRetirement,
    signal: AbortSignal,
  ): Promise<boolean>
}
type TargetSlot = Pick<KnowledgeBase, 'courseId' | 'baseNumber'>
type Snapshot = Extract<Awaited<ReturnType<ReadEligibleMaterials>>, { kind: 'readable' }>
type ReadPinned = NonNullable<Snapshot['readPinned']>
type Expected = Map<string, IndexPoint['payload'][]>
type Target = { old: KnowledgeBase; replacement: KnowledgeBase; answering: KnowledgeBase }
type Deferred = { old: TargetSlot; answeringBaseNumber: number; turn: AbortSignal }
type Step = 'points' | 'count' | 'delete' | 'readback' | 'finished' | 'unproved'
type Work = Target & {
  pair: Pair
  turn: AbortSignal
  expected: Expected
  ids: string[]
  count: number
  witness?: IndexPoint
  offset: number
  step: Step
  attempted?: BaseRetirement
  busy: boolean
}
const POINT_WINDOW = 32
const HTTP_OK = 200
const points = z.object({
  result: z.array(z.object({ id: z.string(), payload: z.unknown() })).max(POINT_WINDOW),
})
const counted = z.object({ result: z.object({ count: z.number().int().nonnegative() }) })
const absent = z.object({ result: z.strictObject({ exists: z.literal(false) }) })

export const BASE_RETIREMENT_NEXT =
  'An older collection is superseded. Only in this already qualified local store, follow localBaseRetirement using the existing scoped curl form and authorization header file. Send its exact method, path and optional JSON body. Then repeat this search for the next step. Do not start a service, redirect, or repeat its DELETE. Do not show these working identifiers to the learner.'

function continuationAfter(answering: KnowledgeBase, deferred: Deferred | undefined) {
  if (deferred?.old.courseId !== answering.courseId) return
  if (deferred.answeringBaseNumber === answering.baseNumber) return deferred
}

function* retirementTargets(history: BuildHistory, answering: KnowledgeBase) {
  const published = history.builds
    .filter(({ published }) => published !== false)
    .sort(compareBuildOrder)
  for (const { base, operation } of published) {
    if (base.retirement || operation.state === 'running' || base.baseNumber >= answering.baseNumber)
      continue
    // A later return to the same exact model does not undo its original supersession.
    const successor = published.find(
      ({ base: next, operation: build }) =>
        next.baseNumber > base.baseNumber &&
        next.baseNumber <= answering.baseNumber &&
        build.state === 'done' &&
        next.completedAt !== null &&
        !isDeepStrictEqual(next.model, base.model),
    )
    if (successor) yield { old: base, replacement: successor.base, answering }
  }
}

/**
 * Resume the ordinal scan after one deferred slot without treating it as absent.
 * @param history Strict acknowledged course history.
 * @param turn Current native turn; only a new turn may wrap the scan.
 * @param deferred Last unproved slot of this Session, not a proof or listener identity.
 * @returns One independently superseded candidate for this explicit search.
 */
function nextTarget(history: BuildHistory, turn: AbortSignal, deferred: Deferred | undefined) {
  const answering = answeringBuild(history)?.answering.base
  if (!answering?.completedAt) return
  const after = continuationAfter(answering, deferred)
  let first: Target | undefined
  for (const target of retirementTargets(history, answering)) {
    if (!after || target.old.baseNumber > after.old.baseNumber) return target
    first ??= target
  }
  if (after?.turn !== turn) return first
}

/**
 * Derive every permissible point from acknowledged parts and immutable course results.
 * @param ports Same-opening snapshot reader.
 * @param history Strict records admitted under the course queue.
 * @param old The superseded collection's exact owner.
 * @param signal The bounded course queue operation.
 * @returns Exact metadata alternatives at known IDs, or no collection authority.
 */
async function expectedPoints(
  ports: Ports,
  history: BuildHistory,
  old: KnowledgeBase,
  signal: AbortSignal,
) {
  const { courseId } = old
  const snapshot = await ports.eligible({ courseId }, signal)
  if (snapshot.kind !== 'readable' || !snapshot.readPinned) return
  const readPinned = snapshot.readPinned.bind(snapshot)
  const expected: Expected = new Map()
  for (const build of sameBaseBuilds(history, old)) {
    if (build.parts.some(({ state }) => state === 'processing')) return
    for (const pin of build.base.sources) {
      if (!(await collectSource(expected, build, pin, readPinned, signal))) return
    }
  }
  if (expected.size && !snapshot.checkCurrent()) return expected
}

/**
 * @param expected Collection point identities corroborated so far.
 * @param build The one exact original operation and its numbered part ranges.
 * @param pin The source result that originally supplied the points.
 * @param readPinned Re-reads immutable owned bytes without admitting them to search.
 * @param signal The original queue lifetime.
 * @returns Whether every acknowledged portion of this pin was generated exactly.
 */
async function collectSource(
  expected: Expected,
  build: KnowledgeBaseBuild,
  pin: BuildSource,
  readPinned: ReadPinned,
  signal: AbortSignal,
) {
  const { version, resultNumber } = pin
  const parts = build.parts.filter(
    (part) =>
      part.state === 'read' &&
      part.fragmentRange.resultNumber === resultNumber &&
      isDeepStrictEqual(part.version, version),
  )
  if (!parts.length) return true
  const source = await readPinned(pin, signal, 'retirement')
  if (!source) return false
  for (const part of parts) {
    const portion = prepareLocalPortion(build.base, part, source)
    if (!portion) return false
    for (const {
      point: { id, payload },
    } of portion.passages) {
      const known = expected.get(id) ?? []
      known.push(payload)
      expected.set(id, known)
    }
  }
  return true
}

function commandFor(work: Work) {
  const path = `/collections/${localCollection(work.old)}`
  switch (work.step) {
    case 'points': {
      const ids = work.ids.slice(work.offset, work.offset + POINT_WINDOW)
      return {
        method: 'POST',
        path: `${path}/points`,
        body: { ids, with_payload: true, with_vector: false },
      }
    }
    case 'count':
      return { method: 'POST', path: `${path}/points/count`, body: { exact: true } }
    case 'delete':
      return { method: 'DELETE', path }
    case 'readback':
      return { method: 'GET', path: `${path}/exists` }
    case 'finished':
    case 'unproved':
      return
  }
}

function acceptPoints(work: Work, ids: string[], body: unknown) {
  const result = points.safeParse(body).data?.result
  if (!result) return false
  const requested = new Set(ids)
  for (const { id, payload } of result) {
    const known = work.expected.get(id)?.find((item) => isDeepStrictEqual(item, payload))
    if (!known || !requested.delete(id)) return false
    work.count++
    work.witness ??= { id, payload: known }
  }
  work.offset += ids.length
  if (work.offset === work.expected.size) work.step = 'count'
  return true
}

function retirementReceipt(work: Work): BaseRetirement {
  const { baseNumber, operationId } = work.replacement
  const point = work.witness
  // Only an exact positive count enters the destructive stage; its first matched point exists.
  assert(point, 'A verified nonempty retirement has a point witness')
  return {
    replacementBaseNumber: baseNumber,
    replacementOperationId: operationId,
    pointId: point.id,
    pointChecksum: `sha256:${createHash('sha256').update(JSON.stringify(point)).digest('hex')}`,
    phase: 'attempted',
  }
}

/**
 * Reserve exactly one destructive dispatch after every extant point has been proved owned.
 * Readback stays bound to its original lease; after a reopen an attempted receipt grants no effect.
 * @param ports Same-opening queue, approved records and verified historical text.
 * @returns A private handoff and consumer of the existing direct native command route.
 */
export function bindBaseRetirement(ports: Ports) {
  const pending = new WeakMap<object, Work>()
  // Keep one ordinal for this Session, across turns. It neither records absence nor grants DELETE.
  const deferred = new WeakMap<object, Deferred>()
  function defer(session: object, target: Target, turn: AbortSignal) {
    const { courseId, baseNumber } = target.old
    deferred.set(session, {
      old: { courseId, baseNumber },
      answeringBaseNumber: target.answering.baseNumber,
      turn,
    })
  }
  function current(work: Work) {
    if (!work.pair.current()) return false
    try {
      const history = ports.read(work.old.courseId)
      const answering = answeringBuild(history)?.answering.base
      const replacement = history.builds.find(
        ({ base }) => base.operationId === work.replacement.operationId,
      )?.base
      const old = history.builds.find(({ base }) => base.operationId === work.old.operationId)?.base
      if (
        !old ||
        !isDeepStrictEqual(answering, work.answering) ||
        !isDeepStrictEqual(replacement, work.replacement)
      )
        return false
      const { retirement, ...pinned } = old
      return isDeepStrictEqual(pinned, work.old) && isDeepStrictEqual(retirement, work.attempted)
    } catch {
      return false
    }
  }
  function offer(session: object, work: Work) {
    const command = commandFor(work)
    if (!command) return
    return {
      command,
      release() {
        if (!current(work)) return false
        pending.set(session, work)
        return true
      },
    }
  }
  function continuing(session: object, turn: AbortSignal, courseId: string) {
    const work = pending.get(session)
    if (work?.old.courseId !== courseId || work.turn !== turn || work.step === 'unproved') return
    if (current(work)) return work
  }
  /**
   * Capture one exact retirement from an already qualified same-turn search.
   * @param session Native conversation identity.
   * @param turn Native turn identity.
   * @param pair Its qualified model and store, not a caller-provided endpoint.
   * @param courseId The addressed course.
   * @param signal The original caller's lifetime.
   * @returns A command that is armed only when its hint fits the original search result.
   */
  async function prepare(
    session: object,
    turn: AbortSignal,
    pair: Pair,
    courseId: string,
    signal: AbortSignal,
  ) {
    if (pair.courseId !== courseId || !pair.current()) return
    const prior = continuing(session, turn, courseId)
    if (prior) return offer(session, prior)
    return ports.within(
      courseId,
      async (active) => {
        const history = ports.read(courseId)
        const target = nextTarget(history, turn, deferred.get(session))
        if (!target || !isDeepStrictEqual(target.answering.model, pair.model)) return
        const expected = await expectedPoints(ports, history, target.old, active).catch(
          () => undefined,
        )
        if (!expected) {
          if (!active.aborted && pair.current()) defer(session, target, turn)
          return
        }
        const work: Work = {
          ...target,
          pair,
          turn,
          expected,
          ids: [...expected.keys()],
          count: 0,
          offset: 0,
          step: 'points',
          busy: false,
        }
        if (!current(work)) return
        const existing = continuing(session, turn, courseId)
        if (existing) return offer(session, existing)
        return offer(session, work)
      },
      signal,
    )
  }

  async function change(work: Work, receipt: BaseRetirement, signal: AbortSignal) {
    return ports.within(
      work.old.courseId,
      async (active) => {
        if (!current(work)) return false
        return ports.recordRetirement(work.old, receipt, active)
      },
      signal,
    )
  }

  async function begin(work: Work, signal: AbortSignal) {
    // Even a lost receipt ACK cannot grant a second attempt from this opening.
    work.step = 'finished'
    const receipt = retirementReceipt(work)
    const acknowledged = await change(work, receipt, signal).catch(() => false)
    if (!acknowledged) return false
    work.attempted = receipt
    return true
  }

  function advanceProof(work: Work, stage: Step, body: unknown) {
    if (stage === 'points') {
      const ids = work.ids.slice(work.offset, work.offset + POINT_WINDOW)
      if (!acceptPoints(work, ids, body)) work.step = 'unproved'
    }
    if (stage === 'count') {
      // The unfiltered exact count excludes any extra, unowned points from deletion authority.
      const count = counted.safeParse(body).data?.result.count
      work.step = count && count === work.count ? 'delete' : 'unproved'
    }
  }

  async function accept(
    session: object,
    work: Work,
    stage: Step,
    reply: Reply,
    signal: AbortSignal,
  ) {
    const body = reply?.kind === 'response' && reply.status === HTTP_OK ? reply.body : undefined
    if (stage !== 'readback') {
      advanceProof(work, stage, body)
      if (work.step === 'unproved') defer(session, work, work.turn)
      return
    }
    assert(work.attempted, 'Readback follows an acknowledged retirement attempt')
    const provedAbsent = absent.safeParse(body).success
    if (!provedAbsent) return
    work.step = 'finished'
    await change(work, { ...work.attempted, phase: 'absent' }, signal)
  }

  const collectionPath = '/collections/'
  /**
   * @param work Previously armed work, which may have lost its authorization.
   * @param session Native conversation identity owning the bounded cursor.
   * @param command Literal direct native request.
   * @param stillBound Recheck of captured caller identity, turn and workspace.
   * @returns The exact protocol hook, retaining recognition of a revoked destructive request.
   */
  function captureArmed(work: Work, session: object, command: Command, stillBound: () => boolean) {
    const destructive =
      command.method === 'DELETE' &&
      command.path === `${collectionPath}${localCollection(work.old)}`
    const desired = commandFor(work)
    const matches =
      desired && isDeepStrictEqual([command.method, command.path], [desired.method, desired.path])
    if (!matches && !destructive) return
    const stage = work.step
    const allowed = matches && !command.bodyFile && isDeepStrictEqual(command.body, desired.body)
    const stillCurrent = () => stillBound() && work.pair.matchesStore(command) && current(work)
    return {
      workspace: work.pair.workspace,
      original: () => destructive,
      current: stillCurrent,
      claim() {
        if (work.busy || work.step !== stage) return false
        work.busy = true
        return true
      },
      release() {
        // The native registry releases only after a successful claim.
        work.busy = false
      },
      before: destructive ? (signal: AbortSignal) => begin(work, signal) : undefined,
      dispatched() {
        if (destructive) work.step = 'readback'
      },
      accept: allowed
        ? (reply: Reply, signal: AbortSignal) => accept(session, work, stage, reply, signal)
        : undefined,
    }
  }
  /**
   * @param session Native conversation identity owning the retirement progress.
   * @param turn Current native turn independently captured at dispatch.
   * @param workspace The current caller's native workspace.
   * @param command Exact decoded direct invocation.
   * @param authorized Recheck of the caller and workspace before using any native observation.
   * @returns Only an armed stage or a denial for an exact previously known address.
   */
  function capture(
    session: object,
    turn: AbortSignal,
    workspace: string,
    command: Command,
    authorized: () => boolean,
  ) {
    const work = pending.get(session)
    const armed =
      work &&
      captureArmed(
        work,
        session,
        command,
        () => pending.get(session) === work && work.turn === turn && authorized(),
      )
    if (armed) return armed
    if (command.method !== 'DELETE' || !command.path.startsWith(collectionPath)) return
    const address = localCollectionSlot(command.path.slice(collectionPath.length))
    // A receipt does not identify a listener or grant another command in this opening.
    if (!address) return
    const skipped = deferred.get(session)?.old
    if (isDeepStrictEqual(address, skipped) || ports.hasRetirement(address))
      return { workspace, current: () => false, original: () => true }
  }
  return { prepare, capture }
}
