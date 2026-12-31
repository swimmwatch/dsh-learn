import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import type { BuildHistory } from '../model/knowledge-base.ts'
import type { AnsweringBaseView } from '../model/knowledge-base-view.ts'
import {
  mergeRankedPassages,
  type ObservedPoints,
  prepareIndexedSearch,
  type ScoredPassage,
} from '../service/resolve-indexed-hits.ts'
import {
  type materialSearchInput,
  MAX_SEARCH_MATCHES,
  type ReadEligibleMaterials,
} from '../service/search-materials.ts'
import type { BuildTurn } from '../service/stop-knowledge-base.ts'
import type { localSearchPreviews } from './native-local-search.ts'
import {
  type localSearchCommand,
  type localSearchResponse,
  readEmbeddingReply,
} from './native-local-search-command.ts'

type Search = Extract<ReturnType<typeof materialSearchInput>, { kind: 'valid' }>
type Snapshot = Extract<Awaited<ReturnType<ReadEligibleMaterials>>, { kind: 'readable' }>
type Pair = NonNullable<ReturnType<ReturnType<typeof localSearchPreviews>['qualifiedPair']>>
type Command = NonNullable<ReturnType<typeof localSearchCommand>>
type Reply = ReturnType<typeof localSearchResponse>
type Coverage = ReturnType<typeof prepareIndexedSearch>
type Indexed = NonNullable<Coverage['indexed']>
type RankScope = Indexed['scopes'][number]
type Lookup = NonNullable<Coverage['lookup']>
type Scope = { session: object; turn: BuildTurn; pair: Pair }
type Context = Omit<Scope, 'pair'> & { pair: Pair | undefined }
type FittingCutoff = (
  base: AnsweringBaseView,
  passages: ScoredPassage[],
  covered: Indexed['covered'],
  partial: boolean,
) => number | undefined
type Step =
  | {
      kind: 'coverage'
      offset: number
      matched: Map<string, NonNullable<ReturnType<ObservedPoints['get']>>>
    }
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
    }
  | { kind: 'ready'; passages: ScoredPassage[]; lowerRanksUnchecked?: true }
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
  input: Search
  step: Step
}

const queryInput = (query: string) =>
  `Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery:${query}`
const groupReply = z.object({
  result: z.object({
    groups: z
      .array(
        z.object({
          id: z.string(),
          hits: z.tuple([z.object({ id: z.string(), score: z.number(), payload: z.unknown() })]),
        }),
      )
      .max(MAX_SEARCH_MATCHES),
  }),
})
const body = (reply: Reply): unknown =>
  reply?.kind === 'response' && reply.status === OK ? reply.body : undefined
const failed = { kind: 'failed' } as const
const OK = 200
const NOT_FOUND = 404
const MAX_GROUP_WINDOWS = 8
const POINT_WINDOW = 32
const retrieved = z.object({
  result: z.array(z.object({ id: z.string(), payload: z.unknown() })).max(POINT_WINDOW),
})
const counted = z.object({ result: z.object({ count: z.number().int().nonnegative() }) })

function queryScope(scope: Context | undefined, index: Lookup): Scope | undefined {
  if (!scope?.pair) return
  const { pair } = scope
  if (pair.courseId === index.courseId && isDeepStrictEqual(pair.model, index.model))
    return { ...scope, pair }
}

const coverageBody = (work: Work, offset: number) => ({
  ids: work.ids.slice(offset, offset + POINT_WINDOW),
  with_payload: true,
  with_vector: false,
})

const lookupError = z.object({
  result: z.undefined().optional(),
  status: z.strictObject({ error: z.string() }),
  time: z.number().nonnegative(),
})

function collectionMissing(reply: Reply, collection: string) {
  if (reply?.kind !== 'response' || reply.status !== NOT_FOUND) return false
  // Qdrant 1.21 resolves this exact collection before lookup. A bare 404 is not that proof.
  const error = lookupError.safeParse(reply.body).data?.status.error
  return error === `Not found: Collection \`${collection}\` doesn't exist!`
}

type CountStep = Extract<Step, { kind: 'count' }>
function currentBatch(step: CountStep) {
  const batch = step.batches[step.offset]
  assert(batch, 'An exact count addresses one known batch')
  return batch
}

function exactCounts(step: CountStep) {
  const [id] = currentBatch(step)
  return {
    exact: true,
    filter: { must: [{ key: 'batchId', match: { value: id } }] },
  }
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
  if (counted.safeParse(body(reply)).data?.result.count !== expected) return failed
  const offset = step.offset + 1
  if (offset < step.batches.length) return { ...step, offset }
  return completeCoverage(work, step.matched)
}

function observeWindow(
  work: Work,
  ids: string[],
  points: NonNullable<ReturnType<typeof retrieved.safeParse>['data']>['result'],
  matched: Map<string, NonNullable<ReturnType<ObservedPoints['get']>>>,
) {
  const requested = new Set(ids)
  for (const { id, payload } of points) {
    if (!requested.delete(id)) return false
    const expected = work.lookup.expected.get(id)
    const witness = expected?.find((candidate) => isDeepStrictEqual(candidate, payload))
    if (!witness) return false
    matched.set(id, witness)
  }
  return true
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
  if (collectionMissing(reply, work.lookup.collection)) {
    // A missing collection proves no owned points; it must not preserve prior windows.
    return completeCoverage(work, new Map())
  }
  const points = retrieved.safeParse(body(reply)).data?.result
  if (!points || !observeWindow(work, ids, points, step.matched)) return failed
  const offset = step.offset + ids.length
  if (offset < work.ids.length) return { ...step, offset }
  return startCounts(work, step.matched)
}

function completeCoverage(work: Work, observed: ObservedPoints): Step {
  work.actual = work.project(observed)
  return work.actual?.indexed ? { kind: 'embed' } : { kind: 'words', observed }
}

function embedding(work: Work) {
  return {
    model: work.lookup.model.modelName,
    input: [queryInput(work.input.query)],
    encoding_format: 'float',
  }
}

function rankScope(index: Indexed, partition: number) {
  const scope = index.scopes[partition]
  assert(scope, 'A ranking handoff must address an exact partition')
  return scope
}

function grouped(scope: RankScope, earlier: ScoredPassage[]) {
  const exclude = earlier.map(({ key }) => key)
  return {
    group_by: 'fragmentKey',
    group_size: 1,
    limit: Math.min(MAX_SEARCH_MATCHES, scope.count - exclude.length),
    with_payload: true,
    with_vector: false,
    params: { exact: true },
    filter:
      exclude.length === 0
        ? scope.filter
        : {
            ...scope.filter,
            must_not: [{ key: 'fragmentKey', match: { any: exclude } }],
          },
  }
}

function verifiedWindow(reply: Reply, limit: number) {
  const groups = groupReply.safeParse(body(reply)).data?.result.groups
  if (groups?.length && groups.length <= limit) return groups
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

/**
 * Exact point ranking does not guarantee a full grouped response: discovery has a finite budget.
 * Continue with only verified keys excluded, or fall back if coverage/rank cannot be proved.
 * @param index The same originally authorized index.
 * @param cutoff The fitting page's ranking boundary.
 * @param step The query vector and previously ranked groups.
 * @param reply The normalized foreground result of this command only.
 * @returns The next tie window, a complete ranked set, or a failed observation.
 */
function acceptGroups(
  index: Indexed,
  cutoff: (passages: ScoredPassage[], partial: boolean) => number | undefined,
  step: Extract<Step, { kind: 'query' }>,
  reply: Reply,
): Step {
  const scope = rankScope(index, step.partition)
  const { limit } = grouped(scope, step.earlier)
  const groups = verifiedWindow(reply, limit)
  if (!groups) return failed
  const passages = index.resolve(groups, step.earlier, scope.ids)
  if (!passages) return failed
  const split = index.scopes.length > 1
  if (passages.length === scope.count) {
    if (!split) return { kind: 'ready', passages }
    // An exhausted partition has no unchecked frontier. Never publish from a prefix of the
    // partitions, even when that prefix already contains enough hits for the answer frame.
    const ranked = mergeRankedPassages(step.ranked, passages)
    const partition = step.partition + 1
    if (partition === index.scopes.length) return { kind: 'ready', passages: ranked }
    return { ...step, partition, ranked, earlier: [], windows: 0 }
  }
  const windows = step.windows + 1
  if (!split && groups.length === limit) {
    // Only this full window establishes a frontier; a prior short window cannot prove one.
    const frontier = Math.min(...groups.map(({ hits: [hit] }) => hit.score))
    const fits = (partial: boolean) => cutoff(passages, partial)
    const proved = alreadyProved(fits, passages, frontier, windows === MAX_GROUP_WINDOWS)
    if (proved) return proved
  }
  return windows < MAX_GROUP_WINDOWS ? { ...step, earlier: passages, windows } : failed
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
  const path = `/collections/${index.collection}/points/query/groups`
  const expected = {
    query: step.vector,
    ...grouped(rankScope(index, step.partition), step.earlier),
  }
  const matches = isDeepStrictEqual(command.body, expected)
  if (command.path !== path || !matches || !work.pair.matchesStore(command)) return
  // Only a ranked observation can project an index and reach a query step.
  assert(cutoff, 'A verified rank request requires its original response budget')
  return (reply: Reply) =>
    acceptGroups(
      index,
      (passages, partial) => cutoff(actual.view(false), passages, index.covered, partial),
      step,
      reply,
    )
}

function captureCoverage(
  work: Work,
  step: Extract<Step, { kind: 'coverage' | 'count' }>,
  command: Command,
) {
  if (step.kind === 'count') {
    const path = `/collections/${work.lookup.collection}/points/count`
    const matches = isDeepStrictEqual(command.body, exactCounts(step))
    if (command.path !== path || !matches || !work.pair.matchesStore(command)) return
    return (reply: Reply) => acceptCounts(work, step, reply)
  }
  const path = `/collections/${work.lookup.collection}/points`
  const expected = coverageBody(work, step.offset)
  const matches = isDeepStrictEqual(command.body, expected)
  if (command.path !== path || !matches || !work.pair.matchesStore(command)) return
  return (reply: Reply) => acceptCoverage(work, step, expected.ids, reply)
}

function isCoverage(step: Step) {
  return step.kind === 'count' || step.kind === 'coverage'
}

function responseFor(work: Work, step: Step, command: Command) {
  if (command.method !== 'POST') return
  if (isCoverage(step)) return captureCoverage(work, step, command)
  if (step.kind !== 'embed') return captureRank(work, step, command)
  const expected = embedding(work)
  const matches = isDeepStrictEqual(command.body, expected)
  if (command.path !== '/v1/embeddings' || !matches || !work.pair.matchesModel(command)) return
  return (reply: Reply): Step => {
    const [entry] = readEmbeddingReply(body(reply), expected.model, expected.input) ?? []
    return entry
      ? { kind: 'query', vector: entry.vector, earlier: [], windows: 0, partition: 0, ranked: [] }
      : failed
  }
}

function coverageHandoff(work: Work, step: Extract<Step, { kind: 'coverage' | 'count' }>) {
  const { collection } = work.lookup
  return step.kind === 'count'
    ? { collection, countBody: exactCounts(step) }
    : { collection, coverageBody: coverageBody(work, step.offset) }
}

/**
 * @param work The current native read and its observed coverage, if complete.
 * @param view The zero-proof view for unknown or pending observations.
 * @returns The next read-only handoff, whole ranked hits, or words only.
 */
function presentWork(work: Work, view: Coverage['view']) {
  const { step, actual } = work
  const { collection } = work.lookup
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
  if (step.kind === 'ready')
    return {
      base: actual.view(false),
      meaning: { hits: step.passages.map(({ hit }) => hit), covered: index.covered },
      lowerRanksUnchecked: step.lowerRanksUnchecked,
    }
  const groupBody =
    step.kind === 'embed'
      ? grouped(rankScope(index, 0), [])
      : grouped(rankScope(index, step.partition), step.earlier)
  const localMeaning =
    step.kind === 'embed'
      ? { collection, embedding: embedding(work), groupBody }
      : { collection, groupBody }
  return { base: actual.view(true), localMeaning }
}

/**
 * Observe read-only agent commands through the existing native hook; never start any commands.
 * @param readHistory The same opening's acknowledged, scoped history reader.
 * @returns A private preparation and result consumer, keyed by object identity of the Session.
 */
export function bindIndexedMaterialSearch(readHistory: (courseId: string) => BuildHistory) {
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
    const historyCurrent = historyGuard(lookup.courseId, history)
    return {
      ...scope,
      identity: Symbol(),
      key: searchKey(input, ranking !== undefined),
      snapshot: snapshot.value,
      view,
      lookup,
      ids: [...lookup.expected.keys()],
      actual: undefined,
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
      if (prior.lookup.courseId === courseId) pending.delete(session)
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
        scope: { courseId: lookup.courseId },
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
