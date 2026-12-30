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
type Indexed = NonNullable<ReturnType<typeof prepareIndexedSearch>['indexed']>
type Scope = { session: object; turn: BuildTurn; pair: Pair }
type Context = Omit<Scope, 'pair'> & { pair: Pair | undefined }
type FittingCutoff = (
  base: AnsweringBaseView,
  passages: ScoredPassage[],
  covered: Indexed['covered'],
  partial: boolean,
) => number | undefined
type Step =
  | { kind: 'embed' }
  | { kind: 'query'; vector: number[]; earlier: ScoredPassage[]; windows: number }
  | { kind: 'ready'; passages: ScoredPassage[]; lowerRanksUnchecked?: true }
  | { kind: 'failed' }
type Work = Scope & {
  key: string
  current(): boolean
  cutoff(passages: ScoredPassage[], partial: boolean): number | undefined
  index: Indexed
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

function queryScope(scope: Context | undefined, index: Indexed): Scope | undefined {
  if (!scope?.pair) return
  const { pair } = scope
  if (pair.courseId === index.courseId && isDeepStrictEqual(pair.model, index.model))
    return { ...scope, pair }
}

function embedding(work: Work) {
  return {
    model: work.index.model.modelName,
    input: [queryInput(work.input.query)],
    encoding_format: 'float',
  }
}

function grouped(work: Work, earlier: ScoredPassage[]) {
  const { index } = work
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
  work: Work,
  passages: ScoredPassage[],
  frontier: number,
  lastWindow: boolean,
) {
  const cutoff = work.cutoff(passages, false)
  // Do not turn a genuinely unresolved tie at a full cutoff into a shorter result by adding a hint.
  if (cutoff !== undefined)
    return cutoff > frontier ? ({ kind: 'ready', passages } as const) : undefined
  if (!lastWindow) return
  // A full exact window proves the prefix even when its whole hits occupy the frame before the requested count.
  const partial = work.cutoff(passages, true)
  if (partial !== undefined && partial > frontier)
    return { kind: 'ready', passages, lowerRanksUnchecked: true } as const
}

/**
 * Exact point ranking does not guarantee a full grouped response: discovery has a finite budget.
 * Continue with only verified keys excluded, or fall back if coverage/rank cannot be proved.
 * @param work The same originally authorized index and query.
 * @param step The query vector and previously ranked groups.
 * @param reply The normalized foreground result of this command only.
 * @returns The next tie window, a complete ranked set, or a failed observation.
 */
function acceptGroups(work: Work, step: Extract<Step, { kind: 'query' }>, reply: Reply): Step {
  const { limit } = grouped(work, step.earlier)
  const groups = verifiedWindow(reply, limit)
  if (!groups) return failed
  const passages = work.index.resolve(groups, step.earlier)
  if (!passages) return failed
  if (passages.length === work.index.count) return { kind: 'ready', passages }
  const windows = step.windows + 1
  if (groups.length === limit) {
    // Only this full window establishes a frontier; a prior short window cannot prove one.
    const frontier = Math.min(...groups.map(({ hits: [hit] }) => hit.score))
    const proved = alreadyProved(work, passages, frontier, windows === MAX_GROUP_WINDOWS)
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
function responseFor(work: Work, step: Step, command: Command) {
  if (command.method !== 'POST') return
  if (step.kind === 'embed') {
    const expected = embedding(work)
    const matches = isDeepStrictEqual(command.body, expected)
    if (command.path !== '/v1/embeddings' || !matches || !work.pair.matchesModel(command)) return
    return (reply: Reply): Step => {
      const [entry] = readEmbeddingReply(body(reply), expected.model, expected.input) ?? []
      return entry ? { kind: 'query', vector: entry.vector, earlier: [], windows: 0 } : failed
    }
  }
  if (step.kind !== 'query') return
  const path = `/collections/${work.index.collection}/points/query/groups`
  const expected = { query: step.vector, ...grouped(work, step.earlier) }
  const matches = isDeepStrictEqual(command.body, expected)
  if (command.path !== path || !matches || !work.pair.matchesStore(command)) return
  return (reply: Reply) => acceptGroups(work, step, reply)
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
   * @param index The only admitted answering base and confirmed coverage.
   * @param history The originally observed joined history.
   * @param cutoff The same final page budget and ranking that the native answer will use.
   * @returns The same authorized work or a new, empty native query observation.
   */
  function workFor(
    input: Search,
    snapshot: Snapshot,
    scope: Scope,
    index: Indexed,
    history: BuildHistory,
    cutoff: Work['cutoff'],
  ): Work {
    const key = JSON.stringify(input)
    const prior = pending.get(scope.session)
    if (prior?.key === key && prior.turn.identity === scope.turn.identity && prior.current())
      return prior
    let revoked = false
    return {
      ...scope,
      key,
      index,
      input,
      cutoff,
      step: { kind: 'embed' },
      current() {
        if (revoked) return false
        const { pair } = scope
        const { previewBasis } = snapshot
        revoked = !pair.current() || !previewBasis.isCurrent()
        if (!revoked) revoked = Boolean(snapshot.checkCurrent())
        if (!revoked) revoked = !isDeepStrictEqual(historyFor(index.courseId), history)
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
      const { view, indexed } = prepareIndexedSearch(
        history ?? { builds: [], lastBaseNumber: 0 },
        snapshot.value,
        input.scope.fragmentKind,
      )
      if (!history) return { base: view(true) }
      if (!indexed) return { base: view(false) }
      const qualified = queryScope(scope, indexed)
      if (!qualified) return { base: view(true) }
      const { session } = qualified
      const work = workFor(input, snapshot, qualified, indexed, history, (passages, partial) =>
        cutoff(view(false), passages, indexed.covered, partial),
      )
      const { step } = work
      if (step.kind === 'ready') {
        pending.delete(session)
        return {
          base: view(false),
          meaning: { hits: step.passages.map(({ hit }) => hit), covered: indexed.covered },
          lowerRanksUnchecked: step.lowerRanksUnchecked,
        }
      }
      if (step.kind === 'failed') return { base: view(true) }
      pending.set(session, work)
      const localMeaning =
        step.kind === 'embed'
          ? {
              collection: indexed.collection,
              embedding: embedding(work),
              groupBody: grouped(work, []),
            }
          : { collection: indexed.collection, groupBody: grouped(work, step.earlier) }
      return { base: view(true), localMeaning }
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
