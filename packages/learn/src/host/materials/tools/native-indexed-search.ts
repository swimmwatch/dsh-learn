import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import type { BuildHistory } from '../model/knowledge-base.ts'
import type { AnsweringBaseView } from '../model/knowledge-base-view.ts'
import { prepareIndexedSearch, type ScoredPassage } from '../service/resolve-indexed-hits.ts'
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
  | { kind: 'coverage'; offset: number; matched: Set<string> }
  | { kind: 'embed' }
  | { kind: 'query'; vector: number[]; earlier: ScoredPassage[]; windows: number }
  | { kind: 'ready'; passages: ScoredPassage[]; lowerRanksUnchecked?: true }
  | { kind: 'words' }
  | { kind: 'failed' }
type Work = Scope & {
  key: string
  current(): boolean
  project(points: ReadonlySet<string>): Coverage
  cutoff: FittingCutoff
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
  reply?.kind === 'response' && reply.status === 200 ? reply.body : undefined
const failed = { kind: 'failed' } as const
const MAX_GROUP_WINDOWS = 8
const POINT_WINDOW = 32
const retrieved = z.object({
  result: z.array(z.object({ id: z.string(), payload: z.unknown() })).max(POINT_WINDOW),
})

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
  const points = retrieved.safeParse(body(reply)).data?.result
  if (!points) return failed
  const requested = new Set(ids)
  for (const { id, payload } of points) {
    if (!requested.delete(id)) return failed
    const expected = work.lookup.expected.get(id)
    if (!isDeepStrictEqual(expected, payload)) return failed
    step.matched.add(id)
  }
  const offset = step.offset + ids.length
  if (offset < work.ids.length) return { ...step, offset }
  work.actual = work.project(step.matched)
  return work.actual.indexed ? { kind: 'embed' } : { kind: 'words' }
}

function embedding(work: Work) {
  return {
    model: work.lookup.model.modelName,
    input: [queryInput(work.input.query)],
    encoding_format: 'float',
  }
}

function grouped(index: Indexed, earlier: ScoredPassage[]) {
  const exclude = earlier.map(({ key }) => key)
  return {
    group_by: 'fragmentKey',
    group_size: 1,
    limit: Math.min(MAX_SEARCH_MATCHES, index.count - exclude.length),
    with_payload: true,
    with_vector: false,
    params: { exact: true },
    filter:
      exclude.length === 0
        ? index.filter
        : {
            ...index.filter,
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
  const { limit } = grouped(index, step.earlier)
  const groups = verifiedWindow(reply, limit)
  if (!groups) return failed
  const passages = index.resolve(groups, step.earlier)
  if (!passages) return failed
  if (passages.length === index.count) return { kind: 'ready', passages }
  const windows = step.windows + 1
  if (groups.length === limit) {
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
  const actual = work.actual
  if (step.kind !== 'query' || !actual?.indexed) return
  const index = actual.indexed
  const path = `/collections/${index.collection}/points/query/groups`
  const expected = { query: step.vector, ...grouped(index, step.earlier) }
  const matches = isDeepStrictEqual(command.body, expected)
  if (command.path !== path || !matches || !work.pair.matchesStore(command)) return
  return (reply: Reply) =>
    acceptGroups(
      index,
      (passages, partial) => work.cutoff(actual.view(false), passages, index.covered, partial),
      step,
      reply,
    )
}

function responseFor(work: Work, step: Step, command: Command) {
  if (command.method !== 'POST') return
  if (step.kind === 'coverage') {
    const path = `/collections/${work.lookup.collection}/points`
    const expected = coverageBody(work, step.offset)
    const matches = isDeepStrictEqual(command.body, expected)
    if (command.path !== path || !matches || !work.pair.matchesStore(command)) return
    return (reply: Reply) => acceptCoverage(work, step, expected.ids, reply)
  }
  if (step.kind !== 'embed') return captureRank(work, step, command)
  const expected = embedding(work)
  const matches = isDeepStrictEqual(command.body, expected)
  if (command.path !== '/v1/embeddings' || !matches || !work.pair.matchesModel(command)) return
  return (reply: Reply): Step => {
    const [entry] = readEmbeddingReply(body(reply), expected.model, expected.input) ?? []
    return entry ? { kind: 'query', vector: entry.vector, earlier: [], windows: 0 } : failed
  }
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
  if (step.kind === 'coverage')
    return {
      base: view(true),
      localMeaning: { collection, coverageBody: coverageBody(work, step.offset) },
    }
  if (!actual?.indexed) return { base: actual?.view(false) ?? view(true) }
  const index = actual.indexed
  if (step.kind === 'ready')
    return {
      base: actual.view(false),
      meaning: { hits: step.passages.map(({ hit }) => hit), covered: index.covered },
      lowerRanksUnchecked: step.lowerRanksUnchecked,
    }
  if (step.kind === 'words') return { base: actual.view(false) }
  const localMeaning =
    step.kind === 'embed'
      ? { collection, embedding: embedding(work), groupBody: grouped(index, []) }
      : { collection, groupBody: grouped(index, step.earlier) }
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
  /**
   * Bind an input and the original source/history authority once, including across command retries.
   * @param input The normalized native search request.
   * @param snapshot The verified saved content and its original release guard.
   * @param scope The qualified native caller and pair.
   * @param lookup Exact IDs of the only admitted answering base and its acknowledged portions.
   * @param history The originally observed joined history.
   * @param cutoff The same final page budget and ranking that the native answer will use.
   * @returns The same authorized work or a new, empty native query observation.
   */
  function workFor(
    input: Search,
    snapshot: Snapshot,
    scope: Scope,
    lookup: Lookup,
    history: BuildHistory,
    cutoff: FittingCutoff,
  ): Work {
    const key = JSON.stringify(input)
    const prior = pending.get(scope.session)
    if (prior?.key === key && prior.turn.identity === scope.turn.identity && prior.current())
      return prior
    let revoked = false
    return {
      ...scope,
      key,
      lookup,
      ids: [...lookup.expected.keys()],
      actual: undefined,
      input,
      cutoff,
      project: (observed) =>
        prepareIndexedSearch(history, snapshot.value, input.scope.fragmentKind, observed),
      step: { kind: 'coverage', offset: 0, matched: new Set<string>() },
      current() {
        if (revoked) return false
        const { pair } = scope
        const { previewBasis } = snapshot
        revoked = !pair.current() || !previewBasis.isCurrent()
        if (!revoked) revoked = Boolean(snapshot.checkCurrent())
        if (!revoked) revoked = !isDeepStrictEqual(historyFor(lookup.courseId), history)
        return !revoked
      },
    }
  }
  return {
    /**
     * Prepare the next native command or consume one verified set on exact search replay.
     * @param input The validated native search request.
     * @param snapshot The current verified saved fragments.
     * @param scope The original native turn's qualified pair, if available.
     * @param cutoff Measures the last fitting meaning hit of a full page, without exposing scores.
     * @returns Answering-base status and optional model-only work or verified rank.
     */
    prepare(input: Search, snapshot: Snapshot, scope: Context | undefined, cutoff: FittingCutoff) {
      const history = historyFor(input.scope.courseId)
      const { view, lookup } = prepareIndexedSearch(
        history ?? { builds: [], lastBaseNumber: 0 },
        snapshot.value,
        input.scope.fragmentKind,
        new Set(),
      )
      if (!history) return { base: view(true) }
      if (!lookup) return { base: view(false) }
      const qualified = queryScope(scope, lookup)
      if (!qualified) return { base: view(true) }
      const { session } = qualified
      const work = workFor(input, snapshot, qualified, lookup, history, cutoff)
      if (work.step.kind === 'ready') pending.delete(session)
      else pending.set(session, work)
      return presentWork(work, view)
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
