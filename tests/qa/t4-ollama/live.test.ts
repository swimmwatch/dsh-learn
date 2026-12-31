import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import {
  appendFile,
  copyFile,
  mkdir,
  mkdtemp,
  open,
  readFile,
  realpath,
  statfs,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { promisify } from 'node:util'

import { test, vi } from 'vitest'
import { z } from 'zod'

import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import { courseId as fixtureCourse } from '../../fixtures/storage/course-crash-profile.ts'
import { endBuildTurn, mounted } from '../../integration/fixtures/material-chat.ts'
import { observeOllama, ollamaCorpusProvenance, openOllamaBridge, wireAlias } from './bridge.ts'
import { type Access, RejectedCache, runCorpusFixture, withCorpusCache } from './cache.ts'
import {
  captureLearn,
  publishedCorpusPoints,
  readCachedLearn,
  restoreLearn,
  validateCorpusCapsule,
} from './cached-learn.ts'
import {
  cloneCourse,
  crossLanguageSamples,
  fixedScheduleBlock,
  freezeMapping,
  languages,
  loadCorpus,
  seedReadResult,
} from './corpus.ts'
import { failureEvidence, nonGating } from './evidence.ts'
import { bindOllamaTransport, type OllamaTransport } from './loopback.ts'
import {
  build,
  nativeCommands,
  openCourse,
  saveMaterial,
  search,
  sha256,
  snapshotCollection,
  verifyPublished,
  withNativeBash,
} from './native.ts'
import { startQdrant, verifyQdrant } from './qdrant.ts'
import {
  collectBlockResources,
  type Comparison,
  type Language,
  schedule,
  selectConcurrency,
} from './schedule.ts'
import { workerResources } from './worker-guard.ts'

const paired = vi.hoisted(() => ({ exact: false }))
vi.mock('../../../packages/learn/src/host/materials/tools/qdrant-vector-store.ts', async (load) => {
  const actual =
    await load<
      typeof import('../../../packages/learn/src/host/materials/tools/qdrant-vector-store.ts')
    >()
  return {
    ...actual,
    qdrantVectorStore() {
      const adapter = actual.qdrantVectorStore()
      return {
        ...adapter,
        rank: (...args: Parameters<typeof adapter.rank>) =>
          paired.exact
            ? adapter.rank(args[0], args[1], args[2], 'require-exact')
            : adapter.rank(...args),
      }
    },
  }
})

const hour = 60 * 60 * 1000
const benchmarkBudgetMs = 30 * 60 * 1000
const mode = process.env.LEARN_T4_MODE
type Native = ReturnType<typeof nativeCommands>
type Agent = Parameters<typeof endBuildTurn>[0]
type Note = (kind: string, value: object) => Promise<void>
type Corpus = Awaited<ReturnType<typeof loadCorpus>>
type Mount = Parameters<Parameters<typeof mounted>[0]>
type Address = { courseId: string; materialId: string }
type SearchResult = Awaited<ReturnType<typeof search>>
type Found = NonNullable<SearchResult['answer']>['fragments'][number]

const owns = (hit: Found, address: Address) =>
  hit.version.materialId === address.materialId &&
  hit.version.materialVersion === 1 &&
  hit.resultNumber === 2
const received = (hit: Found, expected: { position: number; sourceTextSha256: string }) =>
  hit.foundBy === 'meaning' &&
  hit.position === expected.position &&
  sha256(hit.text) === expected.sourceTextSha256

function wrongScopeOf(result: SearchResult, address: Address) {
  if (result.answer) return result.answer.fragments.some((hit) => !owns(hit, address))
  return (
    result.publicAnswer.fragments?.some((hit) => {
      const version = hit?.version
      if (version && (version.materialId !== address.materialId || version.materialVersion !== 1))
        return true
      return hit?.resultNumber !== undefined && hit.resultNumber !== 2
    }) ?? false
  )
}

type CrossSample = ReturnType<typeof crossLanguageSamples>[number]

function crossMatch(result: SearchResult | undefined, sample: CrossSample) {
  if (!result) return { wrongScope: false, match: false, rank: null }
  const wrongScope = wrongScopeOf(result, sample.expected)
  const fragments = result.answer?.fragments ?? []
  const index = fragments.findIndex(
    (hit) =>
      owns(hit, sample.expected) &&
      received(hit, {
        position: sample.expected.position,
        sourceTextSha256: sample.sourceTextSha256,
      }),
  )
  return { wrongScope, match: !wrongScope && index >= 0, rank: index < 0 ? null : index + 1 }
}

/**
 * @param agent Original committed native caller.
 * @param native Wrapper for that caller's actual registry and current endpoints.
 * @param courseId Exact corpus course to qualify, query, and release.
 * @returns One non-retrying native turn per question and requested rank mode.
 */
function nativeRun(agent: Agent, native: Native, courseId: string) {
  return async (query: string, mode: 'auto' | 'exact' = 'auto') => {
    native.requireLive()
    const began = performance.now()
    const priorCalls = native.calls()
    if (mode === 'exact') paired.exact = true
    try {
      await native.qualify(courseId, false, 'search')
      const qualificationMs = Math.round(performance.now() - began)
      const answer = await search(native, courseId, query)
      native.requireLive()
      return {
        ...answer,
        qualificationMs,
        totalMs: Math.round(performance.now() - began),
        totalCurlCalls: native.calls() - priorCalls,
      }
    } catch (error) {
      native.requireLive()
      throw error
    } finally {
      if (mode === 'exact') paired.exact = false
      endBuildTurn(agent)
    }
  }
}

type Run = ReturnType<typeof nativeRun>

/**
 * @param address The only admissible material/course for returned whole hits.
 * @param language The current fixed language data and its independent timing questions.
 * @param frozen The shared distractor corpus underlying the expected timing places.
 * @param run One fresh native turn per automatic or exact attempt.
 * @param note Private append-only evidence writer.
 * @returns Wall durations for automatic ranks including qualification.
 */
async function pilot(
  address: Address,
  language: Corpus['ru'],
  frozen: Corpus,
  run: Run,
  note: Note,
) {
  assert.equal(language.probes.length, 2)
  const samples = []
  for (const { q: query, gold } of language.probes) {
    assert(
      !language.queries.some((row) => row.query === query),
      'Timing query overlaps scored corpus',
    )
    const expected = gold.map((index) => {
      const row = frozen.distractors[index]
      assert(row && row.id === index)
      return { position: language.passages.length + index, sourceTextSha256: sha256(row.text) }
    })
    assert(expected.length > 0)
    const automatic = await run(query, 'auto')
    const exact = await run(query, 'exact')
    await note('paired-preflight', {
      ...address,
      querySha256: sha256(query),
      expected,
      automatic,
      exact,
      orderedMatches:
        JSON.stringify(automatic.publicAnswer.fragments) ===
        JSON.stringify(exact.publicAnswer.fragments),
    })
    assert(
      automatic.vectorSha256 && automatic.vectorSha256 === exact.vectorSha256,
      'Paired vectors differ',
    )
    assert.equal(automatic.rankModes[0], 'auto')
    assert.equal(exact.rankModes[0], 'exact')
    assert(exact.rankModes.every((rank) => rank === 'exact'))
    for (const result of [automatic, exact]) {
      assert(result.answer, 'Malformed Learn response during paired preflight')
      const { searchMode, fragments } = result.answer
      assert.equal(searchMode, 'meaning')
      assert(fragments.every((hit) => owns(hit, address)))
      assert(
        fragments.some((hit) => expected.some((place) => received(hit, place))),
        'Expected fixed timing place not found',
      )
    }
    samples.push(automatic.totalMs)
  }
  return samples
}

type Mapped = Awaited<ReturnType<typeof freezeMapping>>['mapped']
type Timeline = (query: string, signal: AbortSignal) => Promise<SearchResult & { totalMs: number }>

function scoredMatch(result: SearchResult, address: Address, row: Mapped[number]) {
  const wrongScope = wrongScopeOf(result, address)
  const { answer } = result
  if (!answer) return { rank: -1, hit: false, wrongScope, invalid: true }
  const { expected, sourceTextSha256 } = row.mapping
  const rank = answer.fragments.findIndex(
    (hit) => received(hit, { ...expected, sourceTextSha256 }) && hit.text === row.text,
  )
  return {
    rank,
    hit: answer.searchMode === 'meaning' && !wrongScope && rank >= 0,
    wrongScope,
    invalid: false,
  }
}

type CourseLane = { address: Address; timeline: Timeline; requireLive(): void }

/**
 * @param lang Frozen source language and associated independent Session.
 * @param lane Scoped native search authority.
 * @param row One distinct scored query and its fixed expected whole place.
 * @param note Existing append-only evidence format.
 * @param signal Deadline or sibling abort, also passed to the native turn.
 * @returns Exactly one score outcome; an endpoint loss remains fatal after it is recorded.
 */
async function scoreRow(
  lang: Language,
  lane: CourseLane,
  row: Mapped[number],
  note: Note,
  signal: AbortSignal,
) {
  lane.requireLive()
  const { query, mapping } = row
  const { id, expected, querySha256 } = mapping
  const address = { lang, id, ...lane.address }
  await note('query-attempts', { ...address, querySha256 })
  let outcome
  try {
    const result = await lane.timeline(query, signal)
    const { rank, ...match } = scoredMatch(result, lane.address, row)
    outcome = { ...match, rank: rank < 0 ? null : rank + 1, ...result }
  } catch (error) {
    outcome = { invalid: true, hit: false, wrongScope: false, error: failureEvidence(error) }
  }
  await note('whole-hits', { ...address, expected, ...outcome })
  lane.requireLive()
  signal.throwIfAborted()
  return { invalid: outcome.invalid, hit: outcome.hit, wrongScope: outcome.wrongScope }
}

/**
 * @param agent Original qualified native Agent.
 * @param native Same agent's registered Bash and Learn calls.
 * @param courseId Exact ordinary control course, never a scored corpus.
 * @param workspace New private workspace for model and store commands.
 * @param note Private evidence writer.
 * @param wrongKey Whether to prove wrong-header rejection in addition to the missing-header flow.
 */
async function shortNative(
  agent: Agent,
  native: Native,
  courseId: string,
  workspace: string,
  note: Note,
  wrongKey: boolean,
) {
  const text = 'Saturn has wide rings made of ice and rock.'
  await openCourse(native, courseId)
  const materialId = await saveMaterial(native, courseId, 'Rings of Saturn', text)
  const measured = await build(native, workspace, courseId, 1, wrongKey)
  endBuildTurn(agent)
  const query = 'What is the composition of the rings around Saturn?'
  const result = await nativeRun(agent, native, courseId)(query)
  await note('probe', {
    query,
    courseId,
    result,
    measured,
    sourceCharacters: text.length,
    fragmentsPerSecond: measured.fragments / (measured.elapsedMs / 1000),
    extrapolation: {
      label: '300-page extrapolation, not a measured book',
      assumedCharactersPerPage: 2000,
      seconds: (measured.elapsedMs * 600_000) / (1000 * text.length),
    },
  })
  const hit = result.answer?.fragments[0]
  assert(result.answer?.searchMode === 'meaning' && hit)
  assert.deepEqual(
    { ...hit.version, position: hit.position, resultNumber: hit.resultNumber, text: hit.text },
    { materialId, materialVersion: 1, position: 0, resultNumber: 1, text },
  )
}

type Full = {
  store: Mount[4]
  home: string
  workspace: string
  evidence: string
  note: Note
  began: number
  frozen: Corpus
  signal: AbortSignal
  ollama: OllamaTransport
  index: Awaited<ReturnType<typeof startQdrant>>
  indexEvidence: string
  cache: Access
  restored?: Awaited<ReturnType<typeof readCachedLearn>>
  callers: readonly [{ agent: Agent; native: Native }, { agent: Agent; native: Native }]
}

/** @param run Full fixture; table/formula samples use a separate unscored course. */
async function tableAndFormula(run: Full) {
  const { agent, native } = run.callers[0]
  const courseId = '74255199-d7e7-4e31-b8d9-8c515da024c2'
  const requireLive = () => {
    native.requireLive()
  }
  const prepared = await nonGating(() => prepareTable(run, agent, native, courseId), requireLive)
  if (prepared.status === 'failed') {
    await run.note('non-gating', {
      kind: 'table-or-formula',
      courseId,
      stage: 'prepare',
      ...prepared,
    })
    return
  }
  const materialId = prepared.result
  const verify = nativeRun(agent, native, courseId)
  for (const query of [
    'What is the melting point of iron?',
    'How does kinetic energy depend on velocity?',
  ]) {
    const outcome = await nonGating(() => verify(query), requireLive)
    const wrongScope =
      outcome.status === 'observed' && wrongScopeOf(outcome.result, { courseId, materialId })
    await run.note('non-gating', {
      kind: 'table-or-formula',
      courseId,
      materialId,
      query,
      wrongScope,
      ...outcome,
    })
  }
}

async function prepareTable(run: Full, agent: Agent, native: Native, courseId: string) {
  await cloneCourse(run.store, fixtureCourse, courseId)
  await openCourse(native, courseId)
  const materialId = await saveMaterial(
    native,
    courseId,
    'Separate table and formula examples',
    'T4 table and formula samples.',
  )
  await seedReadResult(run.store, run.home, courseId, materialId, [
    '| Metal | Melting point |\n| Iron | 1538 °C |\n| Aluminium | 660 °C |',
    'Kinetic energy equals one half mass times velocity squared: Eₖ = mv² / 2.',
  ])
  try {
    await build(native, run.workspace, courseId, 2)
    return materialId
  } finally {
    endBuildTurn(agent)
  }
}

/**
 * @param run Full fixture instance without any existing CPU or GPU index state.
 * @param lang The independently addressed language corpus.
 * @param restored Previously verified deciding record, never an authorization token.
 * @returns Frozen place evidence and a native query function for this index only.
 */
async function buildLanguage(
  run: Full,
  lang: 'ru' | 'en',
  restored?: Awaited<ReturnType<typeof readCachedLearn>>[Language],
) {
  const { agent, native } = run.callers[lang === 'ru' ? 0 : 1]
  const courseId = corpusCourses[lang]
  if (lang === 'en' && !restored) await cloneCourse(run.store, fixtureCourse, courseId)
  await openCourse(native, courseId)
  const materialId =
    restored?.materialId ??
    (await saveMaterial(
      native,
      courseId,
      `T4 fixed ${lang.toUpperCase()} corpus`,
      'T4 imported independent corpus manifest.',
    ))
  const address = { courseId, materialId }
  const language = run.frozen[lang]
  const texts = [
    ...language.passages.map(({ text }) => text),
    ...run.frozen.distractors.map(({ text }) => text),
  ]
  if (!restored) await seedReadResult(run.store, run.home, courseId, materialId, texts)
  const mapping = await freezeMapping(
    language,
    address,
    join(run.evidence, `${lang}-mapping.jsonl`),
  )
  await run.note('manifest', {
    lang,
    ...address,
    indexedPlaces: texts.length,
    inputDigests: run.frozen.digests,
    mappingSha256: mapping.mappingSha256,
  })
  const operationId =
    restored?.operationId ?? (await buildFreshLanguage(run, { agent, native }, address, lang))
  return {
    address,
    operationId,
    mapping,
    language,
    run: nativeRun(agent, native, courseId),
    timeline: (query: string, signal: AbortSignal) =>
      nativeRun(agent, native.withSignal(signal), courseId)(query),
    requireLive: () => {
      native.requireLive()
    },
  }
}

const corpusCourses = { ru: fixtureCourse, en: '859e4dd1-76c1-4daf-a45e-ea409cf6d44a' }

async function buildFreshLanguage(
  run: Full,
  caller: Full['callers'][number],
  address: Address,
  lang: Language,
) {
  const built = await build(caller.native, run.workspace, address.courseId, 2240)
  endBuildTurn(caller.agent)
  assert(built.created && built.reused)
  await run.note('corpus-built', { lang, ...address, ...built })
  return built.operationId
}

type Published = Awaited<ReturnType<typeof buildLanguage>>
const publishedAddress = ({ address, operationId }: Published) => ({ ...address, operationId })

/**
 * @param run Current private fixture with fresh native endpoint authority.
 * @param lang The language that owns this expected corpus.
 * @param address Exact synthetic material and deciding operation pins.
 * @returns The verified synthetic collection name.
 */
async function provePublished(
  run: Full,
  lang: Language,
  address: ReturnType<typeof publishedAddress>,
) {
  const { agent, native } = run.callers[lang === 'ru' ? 0 : 1]
  if (address.courseId !== corpusCourses[lang])
    throw new RejectedCache('Cached Learn course differs')
  const texts = [...run.frozen[lang].passages, ...run.frozen.distractors].map(({ text }) => text)
  const expected = await publishedCorpusPoints(run.home, run.store, address, texts)
  await openCourse(native, address.courseId)
  try {
    const collection = await verifyPublished(
      native,
      address.courseId,
      address.operationId,
      expected,
    )
    await run.note('corpus-proof', {
      lang,
      ...address,
      collection,
      materialVersion: 1,
      resultNumber: 2,
      wholeFragments: texts.length,
      exactPoints: expected.size,
      vectorBearingPoints: expected.size,
    })
    return collection
  } finally {
    endBuildTurn(agent)
  }
}

async function captureCorpora(run: Full, ru: Published, en: Published) {
  const addresses = { ru: publishedAddress(ru), en: publishedAddress(en) }
  const collections = {
    ru: await provePublished(run, 'ru', addresses.ru),
    en: await provePublished(run, 'en', addresses.en),
  }
  await run.cache.capture(async (staging) => {
    await captureLearn(run.home, run.store, addresses, join(staging, 'learn'))
    await mkdir(join(staging, 'index'), { mode: 0o700 })
    for (const [ordinal, lang] of languages.entries()) {
      const { agent, native } = run.callers[ordinal] ?? run.callers[0]
      // Snapshot files are closed by Qdrant before an acknowledged synchronous reply.
      const name = await snapshotCollection(native, collections[lang]).finally(() => {
        endBuildTurn(agent)
      })
      const source = join(run.indexEvidence, 'qdrant-snapshots', collections[lang], name)
      assert.equal(await realpath(source), source)
      await copyFile(source, join(staging, 'index', `${lang}.snapshot`))
    }
  })
  await run.note('corpus-cache', { decision: 'captured', addresses })
}

function observeWorker(signal: AbortSignal, record = false) {
  const samples: ReturnType<typeof workerResources>[] = []
  let lastAt = -Infinity
  let breach: ReturnType<typeof workerResources> | undefined
  const sample = (force = false) => {
    signal.throwIfAborted()
    const now = performance.now()
    if (!breach && (force || now - lastAt >= 1000)) {
      const current = workerResources()
      lastAt = now
      if (record) samples.push(current)
      if (!current.safe) breach = current
    }
    return !breach
  }
  return { sample, samples, breach: () => breach }
}
const percentile = (values: number[], fraction: number) =>
  [...values].sort((a, b) => a - b)[Math.ceil(values.length * fraction) - 1] ??
  Number.POSITIVE_INFINITY

type Probe = ReturnType<typeof fixedScheduleBlock>['ru'][number]

function wholeOrder(result: SearchResult | undefined) {
  const fragments = result?.publicAnswer.fragments
  if (!fragments) return
  return sha256(JSON.stringify(fragments))
}

async function observeProbe(lane: CourseLane, row: Probe, signal: AbortSignal) {
  const began = performance.now()
  const outcome = await nonGating(
    () => lane.timeline(row.query, signal),
    () => {
      signal.throwIfAborted()
      lane.requireLive()
    },
  )
  const result = outcome.status === 'observed' ? outcome.result : undefined
  const expectedMatch = Boolean(
    result?.answer?.fragments.some((hit) => row.expected.some((place) => received(hit, place))),
  )
  const wrongScope = result ? wrongScopeOf(result, lane.address) : false
  return {
    outcome,
    expectedMatch,
    wrongScope,
    elapsedMs: Math.round(performance.now() - began),
    valid: result?.answer?.searchMode === 'meaning' && expectedMatch && !wrongScope,
    ordered: wholeOrder(result),
  }
}

type ProbeResult = Awaited<ReturnType<typeof observeProbe>>

/**
 * @param level Total native concurrency for this controlled block.
 * @param block Declared repeat ordinal for the same approved sample set.
 * @param rows The fixed disjoint supplemental in both languages.
 * @param lanes Independently authorized native callers, one per language.
 * @param run Run lifetime and independent resource evidence.
 * @param signal Bound shared timeline including the explicit benchmark cap.
 * @returns Timings, gate findings, and both ordered result lists for comparison.
 */
async function timedBlock(
  level: 1 | 2,
  block: number,
  rows: ReturnType<typeof fixedScheduleBlock>,
  lanes: Record<Language, CourseLane>,
  run: Full,
  signal: AbortSignal,
) {
  const worker = observeWorker(signal, true)
  {
    const began = performance.now()
    const results = await schedule(
      level,
      rows,
      signal,
      (lang, row, scoped) => observeProbe(lanes[lang], row, scoped),
      worker.sample,
    )
    const wallMs = performance.now() - began
    signal.throwIfAborted()
    const resourcesSafe = worker.sample(true)
    const resources = resourcesSafe
      ? await collectBlockResources(signal, run.ollama, run.index.snapshot)
      : undefined
    const observed = [...results.ru, ...results.en]
    const elapsed = observed.map(({ elapsedMs }) => elapsedMs)
    const metrics = {
      wallMs,
      completed: observed.length,
      errors: observed.filter(({ valid }) => !valid).length,
      wrongScope: observed.some(({ wrongScope }) => wrongScope),
      completedQueriesPerMinute: (observed.length * 60_000) / wallMs,
      p50Ms: percentile(elapsed, 0.5),
      p95Ms: percentile(elapsed, 0.95),
      resourcesSafe,
    }
    await run.note('schedule-block', {
      level,
      block,
      ...metrics,
      ...resources,
      worker: worker.samples,
      resourceBreach: worker.breach(),
      samples: Object.fromEntries(
        languages.map((lang) => [
          lang,
          results[lang].map((result, ordinal) => ({ ordinal, ...result })),
        ]),
      ),
    })
    return { ...metrics, results }
  }
}

function stableOrder(left: readonly ProbeResult[], right: readonly ProbeResult[]) {
  if (left.length !== right.length) return false
  return left.every((row, index) => {
    const sameOrder = row.ordered === right[index]?.ordered
    return row.valid && sameOrder
  })
}

/**
 * @param run Authorized full fixture.
 * @param lanes The two fixed native Session timelines.
 * @param pairedProjectionMs The original paired pilot's independent time gate.
 * @returns One fixed score decision. No online scoring starts during measurement.
 */
async function benchmark(
  run: Full,
  lanes: Record<Language, CourseLane>,
  pairedProjectionMs: number,
) {
  const began = performance.now()
  const signal = AbortSignal.any([run.signal, AbortSignal.timeout(benchmarkBudgetMs)])
  const rows = fixedScheduleBlock(run.frozen)
  await run.note('schedule-plan', {
    rows,
    observationsPerLanguagePerLevel: 16,
    uniqueQuestionsPerLanguage: 8,
    order: [1, 2, 2, 1],
    benchmarkBudgetMs,
    caveat: 'Two declared repeats of the same approved block, not independent samples.',
    levelFour:
      'Not tested: exact GPU residency does not attest spare GPU capacity or safe four-agent headroom.',
  })
  const first = await timedBlock(1, 1, rows, lanes, run, signal)
  assert(first.resourcesSafe, 'Worker resource guard blocked the serial benchmark')
  const second = await timedBlock(2, 1, rows, lanes, run, signal)
  const third = second.resourcesSafe ? await timedBlock(2, 2, rows, lanes, run, signal) : undefined
  if (!third)
    await run.note('schedule-disqualified', {
      level: 2,
      blockedAfter: 1,
      reason: 'worker-resource-guard',
      completed: second.completed,
    })
  const fourth = await timedBlock(1, 2, rows, lanes, run, signal)
  const combine = (a: typeof first, b: typeof first): Comparison => ({
    wallMs: Math.max(a.wallMs, b.wallMs),
    completed: Math.min(a.completed, b.completed),
    p95Ms: Math.max(a.p95Ms, b.p95Ms),
    errors: a.errors + b.errors,
    wrongScope: a.wrongScope || b.wrongScope,
    comparable: languages.every(
      (lang) =>
        stableOrder(first.results[lang], a.results[lang]) &&
        stableOrder(first.results[lang], b.results[lang]),
    ),
    resourcesSafe: a.resourcesSafe && b.resourcesSafe,
  })
  const one = combine(first, fourth)
  const two = third ? combine(second, third) : { ...combine(second, second), resourcesSafe: false }
  const elapsedMs = Math.round(performance.now() - run.began)
  const decision = selectConcurrency(one, two, { elapsedMs, pairedProjectionMs, questions: 2380 })
  await run.note('schedule-decision', {
    one,
    two,
    elapsedMs,
    capMs: 12 * hour,
    aggregate: {
      one: aggregateTimings(first, fourth),
      two: aggregateTimings(...(third ? [second, third] : [second])),
    },
    benchmarkBudgetMs,
    benchmarkElapsedMs: Math.round(performance.now() - began),
    ...decision,
  })
  signal.throwIfAborted()
  return decision
}

function aggregateTimings(...blocks: Awaited<ReturnType<typeof timedBlock>>[]) {
  const durations = blocks.flatMap(({ results }) =>
    [...results.ru, ...results.en].map(({ elapsedMs }) => elapsedMs),
  )
  const wallMs = blocks.reduce((sum, block) => sum + block.wallMs, 0)
  return {
    wallMs,
    completed: durations.length,
    errors: blocks.reduce((sum, block) => sum + block.errors, 0),
    completedQueriesPerMinute: (durations.length * 60_000) / wallMs,
    p50Ms: percentile(durations, 0.5),
    p95Ms: percentile(durations, 0.95),
  }
}

async function prepareCorpora(run: Full) {
  await tableAndFormula(run)
  const ru = await buildLanguage(run, 'ru', run.restored?.ru)
  const en = await buildLanguage(run, 'en', run.restored?.en)
  if (!run.restored) await captureCorpora(run, ru, en)
  return { ru, en }
}

/** @param run Fresh fixture including the absolute deadline and fixed independent corpus. */
async function full(run: Full) {
  const { ru, en } = await prepareCorpora(run)
  const corpora = { ru, en }
  const cross = crossLanguageSamples({ ru: ru.mapping.mapped, en: en.mapping.mapped })
  await run.note('cross-language-plan', { samples: cross })
  const sampleMs = []
  for (const lang of languages) {
    const corp = corpora[lang]
    sampleMs.push(...(await pilot(corp.address, corp.language, run.frozen, corp.run, run.note)))
  }
  await run.note('gpu', await observeOllama('gpu', run.ollama, run.signal))
  const setupMs = Math.round(performance.now() - run.began)
  const projectedMs = setupMs + 2380 * Math.max(...sampleMs)
  await run.note('throughput', {
    sampleMs,
    setupMs,
    projectedMs,
    accepted: projectedMs < 11 * hour,
  })
  assert(projectedMs < 11 * hour, 'Preflight projects at least 11 hours; no scored queries started')
  const decision = await benchmark(run, corpora, projectedMs)
  assert(decision.admitted, 'Measured schedule did not admit scored queries')
  const worker = observeWorker(run.signal)
  const outcomes = await schedule(
    decision.concurrency,
    { ru: ru.mapping.mapped, en: en.mapping.mapped },
    run.signal,
    (lang, row, signal) => scoreRow(lang, corpora[lang], row, run.note, signal),
    worker.sample,
  )
  const resourcesSafe = worker.sample(true)
  if (!resourcesSafe)
    await run.note('score-disqualified', {
      concurrency: decision.concurrency,
      reason: 'worker-resource-guard',
      breach: worker.breach(),
      ru: outcomes.ru.length,
      en: outcomes.en.length,
    })
  const gates = []
  for (const lang of languages) {
    const rows = outcomes[lang]
    const hits = rows.filter(({ hit }) => hit).length
    const isolationFindings = rows.filter(({ wrongScope }) => wrongScope).length
    const failures = rows.filter(({ invalid }) => invalid).length
    const metGate = resourcesSafe && rows.length === 1190 && hits >= 1071 && isolationFindings === 0
    await run.note('summary', {
      lang,
      questions: rows.length,
      hits,
      failures,
      isolationFindings,
      metGate,
    })
    gates.push(metGate)
  }
  assert(resourcesSafe, 'Worker resource guard halted scoring without switching modes')
  for (const sample of cross) {
    const target = corpora[sample.target]
    const outcome = await nonGating(() => target.run(sample.query), target.requireLive)
    const result = outcome.status === 'observed' ? outcome.result : undefined
    await run.note('non-gating', {
      kind: 'cross-language',
      ...sample,
      ...crossMatch(result, sample),
      ...outcome,
    })
  }
  assert(
    gates.every(Boolean),
    'At least one language missed 1071/1190 or showed isolation findings',
  )
}

const readPath = async (name: string) => {
  const value = process.env[name]
  assert(value && isAbsolute(value), `Supply absolute ${name}`)
  return realpath(value)
}

async function cleanSource(root: string) {
  const git = async (...args: string[]) =>
    (await promisify(execFile)('git', args, { cwd: root, timeout: 5000 })).stdout.trim()
  assert.equal(
    await git('status', '--porcelain'),
    '',
    'Run QA on an exact clean published checkout',
  )
  const commit = await git('rev-parse', 'HEAD')
  assert.equal(
    commit,
    process.env.LEARN_T4_SOURCE_SHA,
    'Expected published source SHA does not match the checkout',
  )
  return { commit, tree: await git('rev-parse', 'HEAD^{tree}') }
}

async function configuration(root: string, signal: AbortSignal) {
  assert.equal(process.platform, 'linux')
  assert.equal(process.arch, 'x64')
  const source = await cleanSource(root)
  const anchor = await readPath('LEARN_T4_DSH_MANIFEST')
  const runtime = z
    .object({ name: z.literal('@deepseek-ai/dsh'), version: z.literal('0.3.0-rc.4') })
    .parse(JSON.parse(await readFile(anchor, 'utf8')) as unknown)
  const binary = await readPath('LEARN_T4_QDRANT')
  const qdrant = await verifyQdrant(binary)
  const ollama = bindOllamaTransport(process.env.LEARN_T4_OLLAMA_ORIGIN)
  const installed = await observeOllama('installed', ollama, signal)
  const frozen =
    mode === 'full' ? await loadCorpus(root, await readPath('LEARN_T4_INPUTS')) : undefined
  return { source, anchor, runtime, binary, qdrant, ollama, installed, frozen }
}

type Inputs = Awaited<ReturnType<typeof configuration>>
type CacheRun = { access: Access; restoredFrom?: string }

/**
 * @param inputs Effective pinned services and frozen input identities.
 * @returns A conservative complete identity; the exact source SHA fences preprocessing and ranking changes.
 */
function corpusIdentity(inputs: Inputs) {
  return {
    source: inputs.source,
    dsh: inputs.runtime,
    qdrant: inputs.qdrant,
    installed: inputs.installed,
    model: ollamaCorpusProvenance,
    wireAlias,
    files: inputs.frozen?.digests,
    learn: {
      domain: nativeDomain.version,
      formats: Object.fromEntries(
        Object.entries(nativeDomain.tables).map(([table, schema]) => [table, schema.recordVersion]),
      ),
    },
    indexing: {
      datatype: 'float32',
      metric: 'Cosine',
      hnsw: [16, 100, 10000],
      optimizer: 10000,
      quantization: null,
      exactPaired: true,
    },
  }
}

/**
 * Create new disposable endpoint keys, workspace and process for every materialized pair.
 * @param inputs Validated pinned services and frozen data.
 * @param evidence Private output, separate from restored state.
 * @param note This run's evidence writer.
 * @param began Start of the entire run budget.
 * @param signal Absolute fixture deadline.
 * @param cache Optional cache operation and verified private copy.
 */
async function attempt(
  inputs: Inputs,
  evidence: string,
  note: Note,
  began: number,
  signal: AbortSignal,
  cache?: CacheRun,
) {
  const instance = await mkdtemp(join(evidence, 'instance-'))
  const workspace = join(instance, 'workspace')
  await mkdir(workspace, { mode: 0o700 })
  const close: (() => Promise<void>)[] = []
  try {
    const modelKey = randomBytes(32).toString('hex')
    const storeKey = randomBytes(32).toString('hex')
    await writePrivateHeaders(workspace, modelKey, storeKey)
    const model = await openOllamaBridge(modelKey, inputs.ollama)
    close.push(model.close)
    const snapshots = cache?.restoredFrom
      ? languages.map(
          (lang) =>
            `${join(cache.restoredFrom ?? '', 'index', `${lang}.snapshot`)}:dsh_learn__${corpusCourses[lang]}__1`,
        )
      : []
    const index = await startQdrant(inputs.binary, storeKey, workspace, instance, signal, snapshots)
    close.push(index.close)
    await runMounted(
      inputs,
      { model, store: index },
      workspace,
      evidence,
      instance,
      note,
      began,
      signal,
      cache,
    )
    await note('embedding-wire', model.measure())
  } finally {
    try {
      const outcomes = await Promise.allSettled(close.reverse().map((stop) => stop()))
      await note('lifecycle', {
        stage: 'owned-listeners-closed',
        outcomes: outcomes.map(({ status }) => status),
      })
      assert(
        outcomes.every(({ status }) => status === 'fulfilled'),
        'Owned listener cleanup failed',
      )
    } finally {
      await clearPrivateFiles(workspace)
    }
  }
}

/**
 * Try one whole restored pair, otherwise construct and publish one new pair.
 * @param inputs Validated pinned services and frozen data.
 * @param evidenceRoot Private QA-only parent that owns cache and run directories.
 * @param evidence Private output directory for this one run.
 * @param note This run's evidence writer.
 * @param began Start of the entire run budget.
 * @param signal Absolute fixture deadline.
 * @returns Once the admitted fixture and its owned listeners have closed.
 */
async function withFixture(
  inputs: Inputs,
  evidenceRoot: string,
  evidence: string,
  note: Note,
  began: number,
  signal: AbortSignal,
) {
  const { frozen } = inputs
  if (!frozen) return attempt(inputs, evidence, note, began, signal)
  const texts = (lang: Language) =>
    [...frozen[lang].passages, ...frozen.distractors].map(({ text }) => text)
  return withCorpusCache(
    join(evidenceRoot, 'corpus-cache'),
    corpusIdentity(inputs),
    signal,
    (access) =>
      runCorpusFixture(
        access,
        join(evidence, 'corpus-copy'),
        (restoredFrom) =>
          attempt(
            inputs,
            evidence,
            note,
            began,
            signal,
            restoredFrom ? { access, restoredFrom } : { access },
          ),
        (decision) => note('corpus-cache', decision),
        signal,
        (copy) => validateCorpusCapsule(copy, corpusCourses, { ru: texts('ru'), en: texts('en') }),
      ),
  )
}

/**
 * @param root The committed source checkout.
 * @param began Start of the entire wall-clock budget, including initialization.
 * @param signal Absolute fixture deadline, also bound to native actions.
 */
async function lifecycle(root: string, began: number, signal: AbortSignal) {
  signal.throwIfAborted()
  const prebuild = mode === 'full' ? workerResources() : undefined
  if (prebuild) {
    assert(prebuild.safe, `Worker resource guard refused setup: ${JSON.stringify(prebuild)}`)
  }
  const inputs = await configuration(root, signal)
  const evidenceRoot = join(root, '.local', 't4-ollama-qa')
  await mkdir(evidenceRoot, { recursive: true, mode: 0o700 })
  assert.equal(await realpath(evidenceRoot), evidenceRoot)
  const disk = await statfs(evidenceRoot)
  assert(disk.bavail * disk.bsize >= 2_000_000_000, 'Insufficient space for isolated QA evidence')
  const evidence = await mkdtemp(join(evidenceRoot, `${String(mode)}-`))
  const lockPath = join(evidenceRoot, 'full-running')
  const lock = mode === 'full' ? await open(lockPath, 'wx', 0o600) : undefined
  let written = Promise.resolve()
  const note: Note = (kind, value) => {
    written = written.then(() =>
      appendFile(join(evidence, `${kind}.jsonl`), `${JSON.stringify(value)}\n`, { mode: 0o600 }),
    )
    return written
  }
  const scratch = join(evidence, 'fixture-tmp')
  const priorTmp = process.env.TMPDIR
  try {
    if (prebuild) await note('worker-prebuild', prebuild)
    await mkdir(scratch, { mode: 0o700 })
    process.env.TMPDIR = scratch
    await note('identity', {
      mode,
      source: inputs.source,
      dsh: inputs.runtime,
      qdrant: inputs.qdrant,
      backend: 'ollama-private-lan-gpu-qa-only',
      ollama: inputs.installed,
      wireAlias,
      node: process.version,
    })
    await withFixture(inputs, evidenceRoot, evidence, note, began, signal)
    await note('lifecycle', { stage: 'completed' })
  } finally {
    {
      if (priorTmp === undefined) delete process.env.TMPDIR
      else process.env.TMPDIR = priorTmp
      if (lock) {
        await lock.close()
        await unlink(lockPath)
      }
    }
  }
}

async function writePrivateHeaders(workspace: string, modelKey: string, storeKey: string) {
  const entries = {
    'model.headers': `Authorization: Bearer ${modelKey}\n`,
    'wrong.headers': `Authorization: Bearer ${randomBytes(32).toString('hex')}\n`,
    'store.headers': `api-key: ${storeKey}\n`,
  }
  await Promise.all(
    Object.entries(entries).map(([name, value]) =>
      writeFile(join(workspace, name), value, { mode: 0o600, flag: 'wx' }),
    ),
  )
}

async function clearPrivateFiles(workspace: string) {
  for (const name of ['model.headers', 'wrong.headers', 'store.headers', 'qdrant.yaml']) {
    await unlink(join(workspace, name)).catch((error: unknown) => {
      if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error
    })
  }
}

/**
 * @param inputs Validated pinned source, artifacts and optional full corpus.
 * @param endpoints The two newly owned local endpoints.
 * @param endpoints.model The ephemeral authenticated bridge to the pinned model.
 * @param endpoints.store The disposable Qdrant process and its measured storage.
 * @param workspace Temporary native shell home.
 * @param evidence Private run output directory.
 * @param indexEvidence Owned Qdrant process and snapshots for this attempt.
 * @param note Append-only receipt writer for this run.
 * @param began Start of the entire wall-clock budget.
 * @param signal Absolute native run deadline.
 * @param cache Optional full-only capsule authority or private restored copy.
 */
async function runMounted(
  inputs: Awaited<ReturnType<typeof configuration>>,
  endpoints: {
    model: Awaited<ReturnType<typeof openOllamaBridge>>
    store: Awaited<ReturnType<typeof startQdrant>>
  },
  workspace: string,
  evidence: string,
  indexEvidence: string,
  note: Note,
  began: number,
  signal: AbortSignal,
  cache?: CacheRun,
) {
  const restoredFrom = cache?.restoredFrom
  await mounted(
    async (ctx, agent, sibling, home, store) => {
      await withNativeBash(ctx, workspace, inputs.anchor, async () => {
        const native = nativeCommands(ctx, agent, endpoints, signal)
        const second = nativeCommands(ctx, sibling, endpoints, signal)
        const fullRun =
          inputs.frozen && cache
            ? {
                store,
                home,
                workspace,
                evidence,
                indexEvidence,
                note,
                began,
                frozen: inputs.frozen,
                signal,
                ollama: inputs.ollama,
                index: endpoints.store,
                cache: cache.access,
                callers: [
                  { agent, native },
                  { agent: sibling, native: second },
                ] as const,
              }
            : undefined
        const restored =
          fullRun && restoredFrom ? await proveCachedPair(fullRun, restoredFrom) : undefined
        const before = await endpoints.store.measure(signal)
        const ordinaryCourse = inputs.frozen
          ? '6dfad8af-9fab-4bd9-bb82-511ead10e171'
          : fixtureCourse
        if (inputs.frozen) await cloneCourse(store, fixtureCourse, ordinaryCourse)
        const acceptedBefore = endpoints.model.measure().accepted
        await shortNative(agent, native, ordinaryCourse, workspace, note, mode === 'probe')
        assert(
          endpoints.model.measure().accepted - acceptedBefore >= 4,
          'Probe did not observe real qualification, build and query vectors',
        )
        const after = await endpoints.store.measure(signal)
        const { gpu } = await collectBlockResources(signal, inputs.ollama, endpoints.store.snapshot)
        await note('ordinary-resources', { before, after, gpu })
        if (fullRun) await full(restored ? { ...fullRun, restored } : fullRun)
      })
    },
    undefined,
    inputs.anchor,
    restoredFrom
      ? (home, store) => restoreLearn(home, store, join(restoredFrom, 'learn'))
      : undefined,
  )
}

async function proveCachedPair(run: Full, restoredFrom: string) {
  const restored = await readCachedLearn(join(restoredFrom, 'learn'))
  for (const lang of languages) await provePublished(run, lang, restored[lang])
  await run.note('corpus-cache', {
    decision: 'restored-and-proved',
    addresses: { ru: restored.ru, en: restored.en },
  })
  return restored
}

test(
  'opt-in Ollama T4 QA through real native Learn Bash, SQLite and Qdrant',
  async () => {
    assert(mode === 'probe' || mode === 'full')
    const budget = mode === 'probe' ? 5 * 60 * 1000 : 12 * hour
    const began = performance.now()
    await lifecycle(await realpath(process.cwd()), began, AbortSignal.timeout(budget - 15_000))
  },
  12 * hour,
)
