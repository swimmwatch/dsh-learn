import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

import type { BuildHistory } from '../model/knowledge-base.ts'
import type { AnsweringBaseView } from '../model/knowledge-base-view.ts'
import type { RankPartition } from '../model/vector-store.ts'
import {
  mergeRankedPassages,
  type ObservedPoints,
  prepareIndexedSearch,
  type ScoredPassage,
} from '../service/resolve-indexed-hits.ts'
import {
  type materialSearchInput,
  type ReadEligibleMaterials,
} from '../service/search-materials.ts'
import type { BuildTurn } from '../service/stop-knowledge-base.ts'
import type { localSearchPreviews } from './native-local-search.ts'
import {
  type localSearchCommand,
  type localSearchResponse,
  readEmbeddingReply,
} from './native-local-search-command.ts'
import type { RankStrategy, VectorStore } from './vector-store.ts'

type Search = Extract<ReturnType<typeof materialSearchInput>, { kind: 'valid' }>
type Snapshot = Extract<Awaited<ReturnType<ReadEligibleMaterials>>, { kind: 'readable' }>
type Pair = NonNullable<ReturnType<ReturnType<typeof localSearchPreviews>['qualifiedPair']>>
type Command = NonNullable<ReturnType<typeof localSearchCommand>>
type Reply = ReturnType<typeof localSearchResponse>
type Coverage = ReturnType<typeof prepareIndexedSearch>
type Indexed = NonNullable<Coverage['indexed']>
type Lookup = NonNullable<Coverage['lookup']>
type Scope = { session: object; turn: BuildTurn; pair: Pair }
type Context = Omit<Scope, 'pair'> & { pair: Pair | undefined }
type RankFrame = 'plain' | 'exact-partial' | 'bounded'
type FittingCutoff = (
  base: AnsweringBaseView,
  passages: ScoredPassage[],
  covered: Indexed['covered'],
  frame: RankFrame,
) => number | undefined
type Step =
  | {
      kind: 'coverage'
      offset: number
      matched: Map<string, NonNullable<ReturnType<ObservedPoints['get']>>>
    }
  | { kind: 'verify-vectors' }
  | { kind: 'embed' }
  | {
      kind: 'count'
      batches: ReadonlyArray<readonly [string, number]>
      offset: number
      matched: ObservedPoints
    }
  | {
      kind: 'query'
      vector: number[]
      earlier: ScoredPassage[]
      windows: number
      partition: number
      ranked: ScoredPassage[]
      strategy: RankStrategy
      boundedRank?: true
    }
  | { kind: 'ready'; passages: ScoredPassage[]; lowerRanksUnchecked?: true; boundedRank?: true }
  | { kind: 'words'; observed: ObservedPoints }
  | { kind: 'failed' }
type Work = Scope & {
  identity: symbol
  key: string
  snapshot: Snapshot['value']
  view: Coverage['view'] | undefined
  current(): boolean
  project(points: ObservedPoints): Coverage | undefined
  cutoff: FittingCutoff | undefined
  lookup: Lookup
  ids: string[]
  actual: Coverage | undefined
  partitions: RankPartition[]
  store: VectorStore
  input: Search
  step: Step
}

const queryInput = (query: string) =>
  `Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:${query}`
const body = (reply: Reply): unknown =>
  reply?.kind === 'response' && reply.status === OK ? reply.body : undefined
const failed = { kind: 'failed' } as const
const OK = 200

function queryScope(scope: Context | undefined, index: Lookup): Scope | undefined {
  if (!scope?.pair) return
  const { pair } = scope
  if (pair.courseId === index.address.courseId && isDeepStrictEqual(pair.model, index.model))
    return { ...scope, pair }
}

type CountStep = Extract<Step, { kind: 'count' }>
function currentBatch(step: CountStep) {
  const batch = step.batches[step.offset]
  assert(batch, 'An exact count addresses one known batch')
  return batch
}

function startCounts(work: Work, matched: ObservedPoints): CountStep {
  const batches = new Map<string, number>()
  for (const alternatives of work.lookup.expected.values()) {
    for (const { batchId } of alternatives) batches.set(batchId, 0)
  }
  for (const { batchId } of matched.values()) {
    const seen = batches.get(batchId)
    // observeWindow returned only members of the expected payload alternatives above.
    assert(seen !== undefined, 'A verified point belongs to one known batch')
    batches.set(batchId, seen + 1)
  }
  return { kind: 'count', batches: [...batches], offset: 0, matched }
}

function acceptCounts(work: Work, step: CountStep, reply: Reply): Step {
  const [, expected] = currentBatch(step)
  if (work.store.observeCount(reply) !== expected) return failed
  const offset = step.offset + 1
  if (offset < step.batches.length) return { ...step, offset }
  return completeCoverage(work, step.matched)
}

/**
 * A completed native lookup proves presence only for the exact saved payload; an unknown reply
 * proves neither absence nor any acknowledged portion. Missing IDs in a complete reply are safe.
 * @param work Qualified same-turn lookup and the current answering-base authority.
 * @param step The pending exact ID window.
 * @param ids The exact IDs sent on this dispatch.
 * @param reply The normalized foreground result.
 * @returns The next read window, the verified query stage, or words only.
 */
function acceptCoverage(
  work: Work,
  step: Extract<Step, { kind: 'coverage' }>,
  ids: string[],
  reply: Reply,
): Step {
  const observation = work.store.observeMembership(
    reply,
    work.lookup.address,
    ids,
    work.lookup.expected,
  )
  if (!observation) return failed
  if (observation.kind === 'absent') {
    // A missing collection proves no owned points; it must not preserve prior windows.
    return completeCoverage(work, new Map())
  }
  for (const [id, point] of observation.points) step.matched.set(id, point)
  const offset = step.offset + ids.length
  if (offset < work.ids.length) return { ...step, offset }
  return startCounts(work, step.matched)
}

function completeCoverage(work: Work, observed: ObservedPoints): Step {
  work.actual = work.project(observed)
  const indexed = work.actual?.indexed
  if (!indexed) return { kind: 'words', observed }
  work.partitions = work.store.partitions(indexed.ranking)
  return { kind: 'verify-vectors' }
}

function embedding(work: Work) {
  return {
    model: work.lookup.model.modelName,
    input: [queryInput(work.input.query)],
    encoding_format: 'float',
  }
}

function rankScope(work: Work, partition: number) {
  const scope = work.partitions[partition]
  assert(scope, 'A ranking handoff must address an exact partition')
  return scope
}

function alreadyProved(
  fits: (partial: boolean) => number | undefined,
  passages: ScoredPassage[],
  frontier: number,
  lastWindow: boolean,
) {
  const cutoff = fits(false)
  // Do not turn a genuinely unresolved tie at a full cutoff into a shorter result by adding a hint.
  if (cutoff !== undefined)
    return cutoff > frontier ? ({ kind: 'ready', passages } as const) : undefined
  if (!lastWindow) return
  // A full exact window proves the prefix even when its whole hits occupy the frame before the requested count.
  const partial = fits(true)
  if (partial !== undefined && partial > frontier)
    return { kind: 'ready', passages, lowerRanksUnchecked: true } as const
}

type QueryStep = Extract<Step, { kind: 'query' }>
type Cutoff = (passages: ScoredPassage[], frame: RankFrame) => number | undefined
type Groups = NonNullable<ReturnType<VectorStore['observeRank']>>

function finishPartition(
  step: QueryStep,
  passages: ScoredPassage[],
  partitions: number,
  boundedRank = step.boundedRank,
): Step {
  if (partitions === 1) return { kind: 'ready', passages, ...(boundedRank && { boundedRank }) }
  // An exhausted partition has no unchecked group keys. Every partition of the admitted set
  // still needs its own observation before publishing an aggregate rank.
  const ranked = mergeRankedPassages(step.ranked, passages)
  const partition = step.partition + 1
  if (partition === partitions)
    return { kind: 'ready', passages: ranked, ...(boundedRank && { boundedRank }) }
  return {
    ...step,
    partition,
    ranked,
    earlier: [],
    windows: 0,
    strategy: 'planned',
    ...(boundedRank && { boundedRank }),
  }
}

/**
 * A planner result can rank only its returned groups, never bound an unseen exact score.
 * @param index The same verified index used for ranking.
 * @param partitions Exhaustive disjoint partitions of its admitted points.
 * @param cutoff The fitting page's ranking boundary among the returned groups.
 * @param step The query with its original vector and current partition.
 * @param groups Verified-shaped groups, missing on invalid or uncertain responses.
 * @param limit The exact limit of this planner request.
 * @returns A bounded rank, the next partition, or no usable planner evidence.
 */
function acceptPlannerWindow(
  index: Indexed,
  partitions: readonly RankPartition[],
  cutoff: Cutoff,
  step: QueryStep,
  groups: Groups | undefined,
  limit: number,
): Step | undefined {
  if (groups?.length !== limit) return
  const scope = partitions[step.partition]
  assert(scope, 'The consumed rank partition was captured before dispatch')
  const passages = index.resolve(groups, [], scope.ids)
  if (!passages) return
  if (passages.length === scope.count)
    return finishPartition(step, passages, partitions.length, true)
  if (partitions.length !== 1) return
  const fitting = cutoff(passages, 'bounded')
  const lastSeen = Math.min(...groups.map(({ score }) => score))
  // Refuse a tie at the edge of this window. A gap is enough for the returned set only.
  if (fitting !== undefined && fitting > lastSeen)
    return { kind: 'ready', passages, boundedRank: true }
}

/**
 * Exact point ranking does not guarantee a full grouped response: discovery has a finite budget.
 * Continue with only verified keys excluded, or fall back if coverage/rank cannot be proved.
 * @param index The same originally authorized index.
 * @param partitions The adapter's bounded partitions of verified point IDs.
 * @param cutoff The fitting page's ranking boundary.
 * @param step The query vector and previously ranked groups.
 * @param evidence Exact proved groups and bounds from this command.
 * @param evidence.groups Verified semantic rank evidence from this command only.
 * @param evidence.limit Exact group limit of the captured command.
 * @param evidence.windowLimit Maximum number of exact rank windows for one partition.
 * @returns The next tie window, a complete ranked set, or a failed observation.
 */
function acceptGroups(
  index: Indexed,
  partitions: readonly RankPartition[],
  cutoff: Cutoff,
  step: QueryStep,
  evidence: {
    groups: NonNullable<ReturnType<VectorStore['observeRank']>>
    limit: number
    windowLimit: number
  },
): Step {
  const { groups, limit, windowLimit } = evidence
  const scope = partitions[step.partition]
  assert(scope, 'The consumed rank partition was captured before dispatch')
  const passages = index.resolve(groups, step.earlier, scope.ids)
  if (!passages) return failed
  const split = partitions.length > 1
  if (passages.length === scope.count) return finishPartition(step, passages, partitions.length)
  const windows = step.windows + 1
  if (!split && groups.length === limit) {
    // Only this full window establishes a frontier; a prior short window cannot prove one.
    const frontier = Math.min(...groups.map(({ score }) => score))
    const fits = (partial: boolean) => cutoff(passages, partial ? 'exact-partial' : 'plain')
    const proved = alreadyProved(fits, passages, frontier, windows === windowLimit)
    if (proved) return proved
  }
  return windows < windowLimit ? { ...step, earlier: passages, windows } : failed
}

/**
 * Match only the request for the captured current stage. Unrelated native Bash stays ordinary.
 * @param work The original read authorization and local pair lease.
 * @param step The same stage at capture and result settlement.
 * @param command The immutable direct command decoded by G8.
 * @returns An exact response consumer, or nothing to observe.
 */
function captureRank(work: Work, step: Step, command: Command) {
  const { actual, cutoff } = work
  if (step.kind !== 'query' || !actual?.indexed) return
  const index = actual.indexed
  const partition = rankScope(work, step.partition)
  const excluded = step.earlier.map(({ key }) => key)
  const request = work.store.rank(partition, excluded, step.vector, step.strategy)
  if (step.strategy === 'require-exact' && request.proof !== 'exact') return
  if (!matchesIndexRequest(work, command, request)) return
  // Only a ranked observation can project an index and reach a query step.
  assert(cutoff, 'A verified rank request requires its original response budget')
  return (reply: Reply) => {
    const groups = work.store.observeRank(reply, partition, request.limit)
    const fitting: Cutoff = (passages, frame) =>
      cutoff(actual.view(false), passages, index.covered, frame)
    if (request.proof === 'bounded') {
      const observed = acceptPlannerWindow(
        index,
        work.partitions,
        fitting,
        step,
        groups,
        request.limit,
      )
      // Re-read this exact partition without a second embedding or any exclusions from ANN.
      return observed ?? { ...step, strategy: 'require-exact', earlier: [], windows: 0 }
    }
    if (!groups) return failed
    return acceptGroups(index, work.partitions, fitting, step, {
      groups,
      limit: request.limit,
      windowLimit: work.store.rankWindowLimit,
    })
  }
}

function matchesIndexRequest(
  work: Work,
  command: Command,
  request: { method: string; path: string; body?: object },
) {
  const matches = isDeepStrictEqual(command.body, request.body)
  return (
    command.method === request.method &&
    command.path === request.path &&
    matches &&
    work.pair.matchesStore(command)
  )
}

function captureCoverage(
  work: Work,
  step: Extract<Step, { kind: 'coverage' | 'count' }>,
  command: Command,
) {
  if (step.kind === 'count') {
    const [batchId] = currentBatch(step)
    const request = work.store.count(work.lookup.address, batchId)
    if (!matchesIndexRequest(work, command, request)) return
    return (reply: Reply) => acceptCounts(work, step, reply)
  }
  const ids = work.store.membershipWindow(work.ids, step.offset)
  const request = work.store.membership(work.lookup.address, ids)
  if (!matchesIndexRequest(work, command, request)) return
  return (reply: Reply) => acceptCoverage(work, step, ids, reply)
}

function isCoverage(step: Step) {
  return step.kind === 'count' || step.kind === 'coverage'
}

/**
 * @param work The read-only search and corroborated scope for this turn.
 * @param step The single pending observation.
 * @param command The proposed observed agent command.
 * @returns A consumer only for the exact expected request in the current pair.
 */
function responseFor(work: Work, step: Step, command: Command) {
  if (isCoverage(step)) return captureCoverage(work, step, command)
  if (step.kind === 'verify-vectors') {
    const request = work.store.verifyVectors(work.lookup.address)
    if (command.bodyFile !== undefined || !matchesIndexRequest(work, command, request)) return
    return (reply: Reply): Step => (work.store.observeVectors(reply) ? { kind: 'embed' } : failed)
  }
  if (step.kind !== 'embed') return captureRank(work, step, command)
  if (command.method !== 'POST') return
  const expected = embedding(work)
  const matches = isDeepStrictEqual(command.body, expected)
  if (command.path !== '/v1/embeddings' || !matches || !work.pair.matchesModel(command)) return
  return (reply: Reply): Step => {
    const [entry] = readEmbeddingReply(body(reply), expected.model, expected.input) ?? []
    return entry
      ? {
          kind: 'query',
          vector: entry.vector,
          earlier: [],
          windows: 0,
          partition: 0,
          ranked: [],
          strategy: 'planned',
        }
      : failed
  }
}

function coverageHandoff(work: Work, step: Extract<Step, { kind: 'coverage' | 'count' }>) {
  const { address } = work.lookup
  const collection = work.store.collection(address)
  if (step.kind === 'count') {
    const [batch] = currentBatch(step)
    return { collection, countBody: work.store.count(address, batch).body }
  }
  const ids = work.store.membershipWindow(work.ids, step.offset)
  return { collection, coverageBody: work.store.membership(address, ids).body }
}

/**
 * @param work The current native read and its observed coverage, if complete.
 * @param view The zero-proof view for unknown or pending observations.
 * @returns The next read-only handoff, whole ranked hits, or words only.
 */
function presentWork(work: Work, view: Coverage['view']) {
  const { step, actual } = work
  const collection = work.store.collection(work.lookup.address)
  if (step.kind === 'failed') return { base: view(true) }
  if (isCoverage(step))
    return {
      base: view(true),
      localMeaning: coverageHandoff(work, step),
    }
  // Only the ranked caller reaches this presenter: even words-only has its actual coverage.
  assert(actual, 'Completed search requires observed coverage')
  if (step.kind === 'words') return { base: actual.view(false) }
  assert(actual.indexed, 'Ranked work requires the corroborated index')
  const index = actual.indexed
  if (step.kind === 'verify-vectors')
    return { base: actual.view(true), localMeaning: { collection, verifyVectors: true } }
  if (step.kind === 'ready')
    return {
      base: actual.view(false),
      meaning: { hits: step.passages.map(({ hit }) => hit), covered: index.covered },
      lowerRanksUnchecked: step.lowerRanksUnchecked,
      boundedRank: step.boundedRank,
    }
  const partition = rankScope(work, step.kind === 'embed' ? 0 : step.partition)
  const excluded = step.kind === 'embed' ? [] : step.earlier.map(({ key }) => key)
  const groupBody = work.store.rank(
    partition,
    excluded,
    undefined,
    step.kind === 'embed' ? 'planned' : step.strategy,
  ).body
  const localMeaning =
    step.kind === 'embed'
      ? { collection, embedding: embedding(work), groupBody }
      : { collection, groupBody }
  return { base: actual.view(true), localMeaning }
}

/**
 * Observe read-only agent commands through the existing native hook; never start any commands.
 * @param readHistory The same opening's acknowledged, scoped history reader.
 * @param store Prepares and observes the index operations for the same native wire.
 * @returns A private preparation and result consumer, keyed by object identity of the Session.
 */
export function bindIndexedMaterialSearch(
  readHistory: (courseId: string) => BuildHistory,
  store: VectorStore,
) {
  const pending = new WeakMap<object, Work>()
  function historyFor(courseId: string) {
    try {
      return readHistory(courseId)
    } catch {
      return undefined
    }
  }
  function historyGuard(courseId: string, history: BuildHistory) {
    let unchanged = true
    return () => (unchanged &&= isDeepStrictEqual(historyFor(courseId), history))
  }
  const searchKey = (input: Search, ranking: boolean) => JSON.stringify([input, ranking])

  function existing(input: Search, snapshot: Snapshot, scope: Context, ranking: boolean) {
    const prior = pending.get(scope.session)
    if (!prior || prior.key !== searchKey(input, ranking)) return
    if (prior.turn.identity !== scope.turn.identity) return
    const qualified = queryScope(scope, prior.lookup)
    if (qualified?.pair.workspace !== prior.pair.workspace || !qualified.pair.current()) return
    // The original live fence cannot prove freshly read bytes are the same material projection.
    if (prior.current() && isDeepStrictEqual(prior.snapshot, snapshot.value)) return prior
  }
  /**
   * Bind an input and the original source/history authority once, including across command retries.
   * @param input The normalized native search request.
   * @param snapshot The verified saved content and its original release guard.
   * @param scope The qualified native caller and pair.
   * @param lookup Exact IDs of the only admitted answering base and its acknowledged portions.
   * @param history The originally observed joined history.
   * @param ranking Optional ranking budget; without it the same read protocol stops at coverage.
   * @param view Unknown-coverage presentation for ranked search; not needed by reconciliation.
   * @returns A new, empty native query observation.
   */
  function workFor(
    input: Search,
    snapshot: Snapshot,
    scope: Scope,
    lookup: Lookup,
    history: BuildHistory,
    ranking?: FittingCutoff,
    view?: Coverage['view'],
  ): Work {
    let revoked = false
    const historyCurrent = historyGuard(lookup.address.courseId, history)
    return {
      ...scope,
      identity: Symbol(),
      key: searchKey(input, ranking !== undefined),
      snapshot: snapshot.value,
      view,
      lookup,
      ids: [...lookup.expected.keys()],
      actual: undefined,
      partitions: [],
      store,
      input,
      cutoff: ranking,
      project: (observed) =>
        ranking
          ? prepareIndexedSearch(history, snapshot.value, input.scope.fragmentKind, observed)
          : undefined,
      step: { kind: 'coverage', offset: 0, matched: new Map() },
      current() {
        if (revoked) return false
        const { pair } = scope
        const { previewBasis } = snapshot
        revoked = !pair.current() || !previewBasis.isCurrent()
        if (!revoked) revoked = Boolean(snapshot.checkCurrent())
        if (!revoked) revoked = !historyCurrent()
        return !revoked
      },
    }
  }
  return {
    historyGuard,
    discardReconciliation(session: object, turn: BuildTurn, courseId: string) {
      const prior = pending.get(session)
      if (prior?.cutoff !== undefined || prior?.turn.identity !== turn.identity) return
      if (prior.lookup.address.courseId === courseId) pending.delete(session)
    },
    /**
     * Prepare the next native command or consume one verified set on exact search replay.
     * @param input The validated native search request.
     * @param snapshot The current verified saved fragments.
     * @param scope The original native turn's qualified pair, if available.
     * @param cutoff Measures the last fitting meaning hit of a full page, without exposing scores.
     * @returns Answering-base status and optional model-only work or verified rank.
     */
    prepare(input: Search, snapshot: Snapshot, scope: Context | undefined, cutoff: FittingCutoff) {
      const prior = scope && existing(input, snapshot, scope, true)
      if (prior?.view) {
        if (prior.step.kind === 'ready') pending.delete(prior.session)
        return presentWork(prior, prior.view)
      }
      const history = historyFor(input.scope.courseId)
      const { view, lookup } = prepareIndexedSearch(
        history ?? { builds: [], lastBaseNumber: 0 },
        snapshot.value,
        input.scope.fragmentKind,
        new Map(),
      )
      if (!history) return { base: view(true) }
      if (!lookup) return { base: view(false) }
      const qualified = queryScope(scope, lookup)
      if (!qualified) return { base: view(true) }
      const { session } = qualified
      const work = workFor(input, snapshot, qualified, lookup, history, cutoff, view)
      pending.set(session, work)
      return presentWork(work, view)
    },
    /**
     * Use the same exact native observation for a read-only rebuild preview, without doing a query.
     * @param lookup Previously verified saved identities for the selected same-model base.
     * @param snapshot The current verified admitted material scope.
     * @param scope The same native session, turn and owned local pair.
     * @param history The acknowledged course history from that opening.
     * @returns A bounded native handoff or a revocable verified receipt, never search hits.
     */
    reconcile(
      lookup: Lookup,
      snapshot: Snapshot,
      scope: Context | undefined,
      history: BuildHistory,
    ) {
      const qualified = queryScope(scope, lookup)
      if (!qualified) return {}
      const input = {
        kind: 'valid',
        scope: { courseId: lookup.address.courseId },
        query: '',
        limit: 1,
      } as const
      const prior = existing(input, snapshot, qualified, false)
      // Current text can stay unchanged while a historical file needed for reuse becomes unreadable.
      const work =
        prior && isDeepStrictEqual(prior.lookup, lookup)
          ? prior
          : workFor(input, snapshot, qualified, lookup, history)
      const { session } = qualified
      pending.set(session, work)
      const { step } = work
      if (isCoverage(step)) return { handoff: coverageHandoff(work, step) }
      if (step.kind === 'words') {
        const { identity } = work
        return {
          observed: step.observed,
          current: () => {
            const current = pending.get(session)
            return current?.identity === identity && current.current()
          },
        }
      }
      return {}
    },
    /**
     * Attach one observer to G8's allowed native dispatch, without invoking Bash.
     * @param session The invoking native Session object.
     * @param turn The currently observed model turn.
     * @param workspace The workspace derived from that caller.
     * @param command The immutable direct command decoded by G8.
     * @param authorized Whether that native caller still has the same scope.
     * @returns A consumer of this exact native result, or no match for ordinary Bash.
     */
    capture(
      session: object,
      turn: BuildTurn,
      workspace: string,
      command: Command,
      authorized: () => boolean,
    ) {
      const work = pending.get(session)
      if (!work) return
      if (work.turn.identity !== turn.identity || work.pair.workspace !== workspace) {
        pending.delete(session)
        return
      }
      const { step } = work
      const sameStep = () => pending.get(session) === work && work.step === step
      const current = () => sameStep() && authorized() && work.current()
      if (!current()) return
      const accept = responseFor(work, step, command)
      if (!accept) return
      const cancel = () => {
        if (sameStep()) work.step = failed
      }
      return {
        workspace,
        current,
        cancelled: cancel,
        noLaunch: cancel,
        accept: (reply: Reply) => {
          work.step = accept(reply)
        },
      }
    },
  }
}
