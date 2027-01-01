import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

import { appendModelData, type CourseToolAnswers, CourseToolError } from '../library/index.ts'
import type {
  LearnMaterialDecideGapsRequest,
  LearnMaterialReadListRequest,
  LearnMaterialReadTextRequest,
  LearnMaterialWriteAddRequest,
  LearnMaterialWriteUpdateRequest,
} from '../types.ts'
import {
  type BuildPart,
  type BuildSource,
  currentBuild,
  type KnowledgeBaseBuild,
} from './model/knowledge-base.ts'
import { answeringBuild } from './model/knowledge-base-view.ts'
import { selectedLocalSearchModel, supportsHistoricalLocalSearch } from './model/local-portion.ts'
import { addMaterial, type MaterialPublication } from './service/add-material.ts'
import { decideMaterialGaps, type GapDecisionPorts } from './service/decide-material-gaps.ts'
import { listMaterials, type MaterialListReader } from './service/list-materials.ts'
import { knowledgeBaseBasis, KnowledgeBasePreviews } from './service/preview-knowledge-base.ts'
import { unfinishedBuilds } from './service/read-build-operations.ts'
import { inspectReconciliation } from './service/reconcile-knowledge-base.ts'
import { prepareIndexedSearch } from './service/resolve-indexed-hits.ts'
import type { MaterialSearchRequest, ReadEligibleMaterials } from './service/search-materials.ts'
import type { BuildAdmissionPorts } from './service/start-knowledge-base.ts'
import type { bindBuildExecutors, BuildTurn } from './service/stop-knowledge-base.ts'
import { type MaterialUpdate, updateMaterial } from './service/update-material.ts'
import type { bindKnowledgeBaseRecords } from './storage/knowledge-base-records.ts'
import type { MaterialChatTextPorts } from './storage/material-chat-snapshot.ts'
import {
  type KnowledgeBasePreviewRequest,
  type KnowledgeBaseStartRequest,
  type LocalSearchObservationSource,
  observePair,
  readKnowledgeBasePreview,
  startKnowledgeBaseTool,
} from './tools/knowledge-base-requests.ts'
import { bindBuildPortions, exactSource, guardFrozenSource } from './tools/local-search-results.ts'
import { bindMaterialContinuation } from './tools/material-continuation.ts'
import { prepareMaterialGapQuestion } from './tools/material-gap-question.ts'
import { bindMaterialTextRead } from './tools/material-recipient.ts'
import { readMaterialSearch } from './tools/material-search.ts'
import { BASE_RETIREMENT_NEXT, bindBaseRetirement } from './tools/native-base-retirement.ts'
import { bindIndexedMaterialSearch } from './tools/native-indexed-search.ts'
import { localSearchPreviews } from './tools/native-local-search.ts'
import {
  learnerSupplied,
  type MaterialCaller,
  prepareMaterialSource,
} from './tools/prepare-material-source.ts'
import type { VectorStore } from './tools/vector-store.ts'

export { prepareLocalPortion } from './model/local-portion.ts'
export type { MaterialSnapshot } from './service/material-ports.ts'
export { bindReadBuildOperations } from './service/read-build-operations.ts'
export type CourseBuildSummary = ReturnType<typeof unfinishedBuilds>[number]
export { MATERIAL_SEARCH_HELP } from './service/search-materials.ts'
export { createSourceService } from './service/source.ts'
export {
  bindBuildExecutors,
  bindInterruptedKnowledgeBases,
  bindStopKnowledgeBase,
} from './service/stop-knowledge-base.ts'
export {
  bindKnowledgeBaseRecords,
  hasCompletedRetirementSuccessor,
  inspectKnowledgeBaseInventory,
  scopeKnowledgeBaseOperationReads,
} from './storage/knowledge-base-records.ts'
export { bindMaterialChatSnapshots } from './storage/material-chat-snapshot.ts'
export { bindMaterialGapPublication } from './storage/material-gap-publication.ts'
export { readConfirmedMaterialGapDecisions } from './storage/material-gap-snapshot.ts'
export { bindMaterialListSnapshot } from './storage/material-list-snapshot.ts'
export { bindMaterialPublication } from './storage/material-publication.ts'
export { bindMaterialSearchSnapshot } from './storage/material-search-snapshot.ts'
export { bindMaterialUpdate } from './storage/material-update.ts'
export { bindSourceSnapshot, inspectSourceInventory } from './storage/source-snapshot.ts'
export { captureUnpublishedMaterials } from './storage/unpublished-material.ts'
export {
  knowledgeBaseRequests,
  type KnowledgeBaseStopRequest,
  LEARN_PREVIEW,
  LEARN_STOP,
  LEARN_WORK_START,
  LOCAL_SEARCH_OBSERVATION,
  type LocalSearchObservationSource,
} from './tools/knowledge-base-requests.ts'
export {
  MATERIAL_DECIDE,
  MATERIAL_READ,
  MATERIAL_WRITE,
  materialRequests,
} from './tools/material-tool-requests.ts'
export { registerLocalSearchCommands } from './tools/native-local-search.ts'
export { qdrantVectorStore } from './tools/qdrant-vector-store.ts'
export type { IndexDeletionWire, IndexReply } from './tools/vector-store.ts'

type Agent = MaterialCaller['agent']
type Session = Agent['session']
type WorkingDirectory = { get(session: Session): string; host(session: Session): unknown }
type QualifiedLocalStore = {
  readonly workspace: string
  readonly turn: AbortSignal
  current(): boolean
  matches(command: { readonly port: number; readonly header: string | undefined }): boolean
}
type CourseAddress = { courseId: string; title: string; state: 'draft' | 'active' }
type SearchSnapshot = Extract<Awaited<ReturnType<ReadEligibleMaterials>>, { kind: 'readable' }>
interface MaterialPorts {
  vectorStore: VectorStore
  publication: MaterialPublication
  update: MaterialUpdate
  list: MaterialListReader
  text: MaterialChatTextPorts
  search: ReadEligibleMaterials
  build: BuildAdmissionPorts &
    Parameters<typeof bindBuildPortions>[0] &
    Pick<
      ReturnType<typeof bindKnowledgeBaseRecords>,
      'readUnsettledAnswering' | 'recordRetirement' | 'hasRetirement'
    >
  captureTurn(caller: MaterialCaller): Promise<BuildTurn | undefined>
  execution: Pick<
    ReturnType<typeof bindBuildExecutors>,
    'admit' | 'capture' | 'commit' | 'interruptedStart' | 'readable' | 'settleUnwritten'
  >
  previewHistory: BuildAdmissionPorts['read']
  localSearchObservation: () => LocalSearchObservationSource | undefined
  gaps(callId: string): GapDecisionPorts
  requireTranscriptSettled: (courseId: string) => void
  isLive(agent: Agent): boolean
  lifetime: AbortSignal
}

/**
 * @param snapshot The verified current source and gap-choice basis.
 * @returns Whether first admission can index text not covered by a saved choice to continue.
 */
function hasNeededFragments(snapshot: SearchSnapshot) {
  return snapshot.value.sources.some((source) =>
    source.fragments.some((fragment) => snapshot.planNeedsFragment?.(source, fragment) !== false),
  )
}

const pinKey = ({ materialId, materialVersion }: BuildSource['version'], resultNumber: number) =>
  `${materialId}/${materialVersion.toString()}/${resultNumber.toString()}`

/**
 * Index pending ranges by the joined immutable source, never the latest result's numbering.
 * @param build The checked history of one acknowledged active build.
 * @returns Only admitted sources with unfinished ranges.
 */
function pendingRanges(build: KnowledgeBaseBuild) {
  type Admitted = { pin: BuildSource; ranges: BuildPart['fragmentRange'][] }
  const admitted = new Map<string, Admitted>()
  for (const pin of build.base.sources)
    admitted.set(pinKey(pin.version, pin.resultNumber), { pin, ranges: [] })
  const pending = new Set<Admitted>()
  for (const { state, version, fragmentRange } of build.parts) {
    if (state === 'read') continue
    const source = admitted.get(pinKey(version, fragmentRange.resultNumber))
    // History joins each owned part to its original exact source before releasing the build.
    assert(source, 'Pending knowledge-base range has no admitted source')
    source.ranges.push(fragmentRange)
    pending.add(source)
  }
  return pending
}

/**
 * Use the same frozen authority as execution, even when search already sees a newer result.
 * @param snapshot The verified current source and gap-choice basis.
 * @param build The running decision with its original pins and ranges.
 * @param signal The lifetime of the ordered read.
 * @returns Whether at least one still-eligible unfinished fragment is needed for the plan.
 */
async function waitsForRunningBuild(
  snapshot: SearchSnapshot,
  build: KnowledgeBaseBuild,
  signal: AbortSignal,
) {
  const current = guardFrozenSource(snapshot, build)
  if (!current()) return false
  for (const { pin, ranges } of pendingRanges(build)) {
    const source = await exactSource(snapshot, pin, signal)
    signal.throwIfAborted()
    if (!source) continue
    const needed = source.fragments.some((fragment) => {
      const { position } = fragment
      const inRange = ranges.some(({ first, last }) => first <= position && position <= last)
      return inRange && snapshot.planNeedsFragment?.(source, fragment) !== false
    })
    if (needed) return current()
  }
  return false
}

function localWorkspace(agent: Agent): string | undefined {
  // The native registry already rejects remote dispatch for this non-host-bound tool.
  // A local preview must also refuse observations for a remote session workspace.
  const { ctx, session } = agent
  try {
    const directory = ctx.get('workingDirectory') as WorkingDirectory | undefined
    if (!directory || directory.host(session) !== undefined) return
    return directory.get(session)
  } catch {
    // A native workspace failure withholds local work, not an already acknowledged reply.
    return undefined
  }
}

function confirmation(outcome: Awaited<ReturnType<typeof decideMaterialGaps>>) {
  const { kind } = outcome
  if (kind !== 'applied' && kind !== 'no-answer' && kind !== 'consequences-changed')
    throw new CourseToolError(outcome)
  return {
    result: kind,
    confirmationId: kind === 'applied' ? outcome.confirmationId : null,
    changeNumber: null,
    approvedParts: kind === 'applied' ? (['main'] as const) : ([] as const),
    proposal: null,
    operation: null,
    queue: null,
    practice: null,
    processingEnvironment: null,
    gapChoice: kind === 'applied' ? outcome.gapChoice : null,
    learnerText: kind === 'no-answer' ? (outcome.learnerText ?? null) : null,
    failedSessions: [],
  }
}

/**
 * Join material workflows under native caller liveness without creating another storage path.
 * @param ports Confirmed storage operations and native caller liveness for this opening.
 * @returns Material operations with course-scoped text reads and guarded material continuations.
 */
export function bindMaterialOperations(ports: MaterialPorts) {
  const previews = new KnowledgeBasePreviews()
  const nativeSearch = localSearchPreviews(ports.lifetime, ports.vectorStore)
  function readAnsweringHistory(courseId: string) {
    try {
      return ports.previewHistory(courseId)
    } catch (error) {
      ports.requireTranscriptSettled(courseId)
      const prior = ports.build.readUnsettledAnswering(courseId)
      if (prior && ports.execution.readable(courseId)) return prior
      throw error
    }
  }
  const indexed = bindIndexedMaterialSearch(readAnsweringHistory, ports.vectorStore)
  const retirement = bindBaseRetirement(
    { ...ports.build, read: ports.previewHistory },
    ports.vectorStore,
  )
  const preparePortion = bindBuildPortions(ports.build, ports.execution, ports.lifetime)
  type Repair = NonNullable<Parameters<typeof preparePortion>[1]['repair']>
  type Receipt = { session: object; courseId: string; previewId: string; repair: Repair }
  const observedRepairs = new WeakMap<AbortSignal, Map<string, Receipt>>()
  function live(caller: MaterialCaller) {
    if (!ports.isLive(caller.agent))
      throw new CourseToolError({ kind: 'confirmation-unavailable', reason: 'no-live-agent' })
    const signal = AbortSignal.any([caller.signal, ports.lifetime])
    signal.throwIfAborted()
    return { ...caller, signal, conversation: caller.agent.session.id }
  }
  const observation = (agent: Agent, reuse?: true | BuildTurn) => {
    const source = ports.localSearchObservation()
    return {
      source,
      native: source
        ? undefined
        : {
            read: (...args: Parameters<LocalSearchObservationSource['read']>) =>
              nativeSearch.read(...args, reuse),
          },
      workspace: () => localWorkspace(agent),
      opening: ports.lifetime,
    }
  }
  /**
   * Capture the native Agent, Session, turn and workspace independently of command arguments.
   * @param caller The current native command or read invocation.
   * @returns The original identity and a revocable guard, never a new workspace from replay.
   */
  async function localCommandScope(caller: MaterialCaller) {
    const { agent, signal } = live(caller)
    const { session } = agent
    const turn = caller.toolStep ? await ports.captureTurn(caller) : undefined
    const workspace = localWorkspace(agent)
    if (!turn || !workspace) return
    const authorized = () => {
      try {
        return (
          !signal.aborted &&
          ports.isLive(agent) &&
          agent.session === session &&
          localWorkspace(agent) === workspace
        )
      } catch {
        return false
      }
    }
    return { session, workspace, turn, authorized }
  }
  async function localPairScope(caller: MaterialCaller) {
    const scope = await localCommandScope(caller)
    if (!scope) return
    const { session, turn, workspace, authorized } = scope
    return { ...scope, pair: nativeSearch.qualifiedPair(session, turn, workspace, authorized) }
  }
  type LocalPairScope = NonNullable<Awaited<ReturnType<typeof localPairScope>>>
  /**
   * Bind only the already answering, supported preparation identity to a private native probe.
   * @param scope Original caller and workspace of the addressed search.
   * @param snapshot Eligible saved material and its release guards.
   * @param courseId The independently admitted course of the search.
   * @param agent The original native Agent owning that workspace.
   * @returns An exact earlier pair or the model-only hint for qualifying that same pair.
   */
  function prepareAnswering(
    scope: LocalPairScope,
    snapshot: SearchSnapshot,
    courseId: string,
    agent: Agent,
  ) {
    const { session, turn, workspace, authorized } = scope
    const answer = () => answeringBuild(readAnsweringHistory(courseId))?.answering.base
    try {
      const base = answer()
      if (!base || !supportsHistoricalLocalSearch(base.model)) return
      const { model, baseNumber } = base
      const selected = selectedLocalSearchModel()
      if (isDeepStrictEqual(model, selected)) return
      const prior = nativeSearch.qualifiedPair(session, turn, workspace, authorized, true)
      if (prior?.courseId === courseId && isDeepStrictEqual(prior.model, model))
        return { pair: prior }
      const basis = knowledgeBaseBasis(
        { courseId, generation: snapshot.previewBasis.generation },
        snapshot.value,
      )
      const boundWorkspace = () => workspaceHeld(agent, session, workspace)
      const previewId = nativeSearch.prepareAnswering({
        session,
        turn,
        workspace,
        boundWorkspace,
        previewId: randomUUID(),
        basis: { ...basis, model },
        authorized() {
          try {
            if (!boundWorkspace() || !snapshot.previewBasis.isCurrent() || snapshot.checkCurrent())
              return false
            const current = answer()
            return current?.baseNumber === baseNumber && isDeepStrictEqual(current.model, model)
          } catch {
            return false
          }
        },
      })
      return { probe: { previewId, model: model.modelName } }
    } catch {
      // An unreadable answering base supplies neither native authority nor a guessed recipe.
    }
  }
  async function prepareBuildPortion(
    address: Parameters<typeof preparePortion>[0],
    caller: MaterialCaller,
    turn: BuildTurn,
  ) {
    const { agent, signal } = live(caller)
    const { session } = agent
    const workspace = () => {
      if (ports.isLive(agent) && agent.session === session) return localWorkspace(agent)
    }
    const receipt = observedRepairs.get(turn.identity)?.get(address.operationId)
    const same = receipt?.session === session && receipt.courseId === address.courseId
    return preparePortion(address, {
      session,
      workspace,
      turn,
      signal,
      repair: same && receipt.previewId === address.previewId ? receipt.repair : undefined,
    })
  }
  type Handoff = NonNullable<ReturnType<typeof nativeSearch.install>>
  function renderPortion<T extends { text: string }>(started: T, next: Handoff | undefined) {
    if (!next?.current()) return started
    for (let limit = 16; limit >= 1; limit /= 2) {
      const frame = appendModelData(
        started,
        { localPortion: next.page(limit) },
        'follow the admitted local portion instructions in the course onboarding skill',
      )
      if (frame) return frame
    }
    return started
  }
  type StartedRepair = Awaited<ReturnType<typeof startKnowledgeBaseTool>>['reconciliation']
  function rememberRepair(
    session: object,
    turn: BuildTurn,
    address: Parameters<typeof preparePortion>[0],
    repair: StartedRepair,
  ) {
    if (!repair) return
    const receipts = observedRepairs.get(turn.identity) ?? new Map<string, Receipt>()
    receipts.set(address.operationId, {
      session,
      courseId: address.courseId,
      previewId: address.previewId,
      repair: {
        observed: repair.observed,
        retained: repair.retained,
        obsolete: repair.obsolete,
        cleanupCurrent: () => repair.cleanupCurrent(),
      },
    })
    observedRepairs.set(turn.identity, receipts)
  }
  async function nextPortion(
    session: Session,
    address: Parameters<typeof preparePortion>[0],
    caller: MaterialCaller,
    turn: BuildTurn,
  ) {
    const already = nativeSearch.continuation(session, address, turn)
    if (already) return already.next
    const work = await prepareBuildPortion(address, caller, turn).catch(() => undefined)
    if (work?.kind === 'prepared') return nativeSearch.install(work)
  }
  function workspaceHeld(agent: Agent, session: Session, workspace: string | undefined) {
    try {
      return ports.isLive(agent) && agent.session === session && localWorkspace(agent) === workspace
    } catch {
      return false
    }
  }
  async function waitsForFirstBuild(
    courseId: string,
    snapshot: SearchSnapshot,
    agent: Agent,
    signal: AbortSignal,
  ) {
    if (!hasNeededFragments(snapshot)) return false
    const basis = knowledgeBaseBasis(
      { courseId, generation: snapshot.previewBasis.generation },
      snapshot.value,
    )
    const { session } = agent
    const observationAtRelease = await observePair(observation(agent, true), session, basis, signal)
    signal.throwIfAborted()
    const facts = observationAtRelease?.()
    if (!facts?.modelVerified || !facts.storeVerified) return false
    if (!workspaceHeld(agent, session, facts.workspace)) return false
    return snapshot.previewBasis.isCurrent() && !snapshot.checkCurrent()
  }
  async function courseBuildsInScope(
    agent: Agent,
    { courseId, title, state }: CourseAddress,
    active: AbortSignal,
  ) {
    const history = ports.previewHistory(courseId)
    const operations = unfinishedBuilds(history.builds, title, agent.session.id)
    const latest = currentBuild(history)
    if (state !== 'draft' || (latest && latest.operation.state !== 'running'))
      return { operations, waitsForBase: false }
    const snapshot = await ports.build.eligible({ courseId }, active)
    const waitsForBase =
      snapshot.kind === 'readable' &&
      (latest
        ? await waitsForRunningBuild(snapshot, latest, active)
        : await waitsForFirstBuild(courseId, snapshot, agent, active))
    return { operations, waitsForBase }
  }
  return {
    /**
     * @param agent The live chat, used only for the existing scoped readiness observation.
     * @param course The admitted course snapshot facts.
     * @param signal The calling tool's cancellation signal.
     * @returns Acknowledged operations and whether the draft's plan needs indexing now.
     */
    courseBuilds: courseBuildsInScope,
    async qualifiedLocalStore(caller: MaterialCaller): Promise<QualifiedLocalStore | undefined> {
      const scope = await localPairScope(caller).catch(() => undefined)
      const pair = scope?.pair
      if (pair)
        return {
          workspace: pair.workspace,
          turn: scope.turn.identity,
          current: pair.current,
          matches: pair.matchesStore,
        }
    },
    async captureLocalCommand(
      caller: MaterialCaller,
      command: Parameters<typeof nativeSearch.capture>[3],
    ) {
      const scope = await localCommandScope(caller)
      if (!scope) return
      const { session, workspace, turn, authorized } = scope
      const retire = retirement.capture(session, turn.identity, workspace, command, authorized)
      if (retire) return retire
      const query = indexed.capture(session, turn, workspace, command, authorized)
      if (query) return query
      return nativeSearch.capture(caller, turn, workspace, command, authorized)
    },
    async add(request: LearnMaterialWriteAddRequest, caller: MaterialCaller) {
      const checked = live(caller)
      const supplied = await learnerSupplied(request, checked)
      const active = live(caller)
      let warning: string | undefined
      const prepare = prepareMaterialSource(request, active, (message) => {
        warning = message
      })
      const result = await addMaterial(
        ports.publication,
        { ...request, addedBy: supplied ? 'learner' : 'agent' },
        prepare,
        active.signal,
      )
      if (result.kind === 'material-unavailable')
        throw new CourseToolError({ ...result, address: '', subject: 'material' })
      if (result.kind !== 'acknowledged') throw new CourseToolError(result)
      return { answer: result.value, warning }
    },
    async update(request: LearnMaterialWriteUpdateRequest, caller: MaterialCaller) {
      const result = await updateMaterial(ports.update, request, live(caller).signal)
      if (result.kind !== 'acknowledged') throw new CourseToolError(result)
      return result.value
    },
    async list(request: LearnMaterialReadListRequest, caller: MaterialCaller) {
      const { signal } = live(caller)
      const { courseId } = request
      const result = await ports.build.within(
        courseId,
        (active) =>
          listMaterials(ports.list, request, async () => {
            const history = ports.previewHistory(courseId)
            const snapshot = await ports.build.eligible({ courseId }, active)
            if (snapshot.kind !== 'readable') throw new CourseToolError(snapshot)
            return prepareIndexedSearch(history, snapshot.value, undefined).view(false, true)
          }),
        signal,
      )
      signal.throwIfAborted()
      assert(result, 'The same invocation and store lifetimes govern the scoped list read')
      if (result.kind !== 'page') throw new CourseToolError(result)
      return result.page
    },
    text(
      request: LearnMaterialReadTextRequest,
      caller: MaterialCaller,
      answers: CourseToolAnswers,
    ) {
      return bindMaterialTextRead(ports.text, answers)(request, live(caller))
    },
    /**
     * Keep optional retirement outside rank and require the same final read admission for both.
     * @param request The existing addressed search request.
     * @param caller The native conversation and turn.
     * @returns The bounded result with at most one exact retirement command, when it fits.
     */
    async search(request: MaterialSearchRequest, caller: MaterialCaller) {
      const signal = live(caller).signal
      const scope = await localPairScope(caller).catch(() => undefined)
      const pair = scope?.pair
      let work: Awaited<ReturnType<typeof retirement.prepare>>
      let historic: ReturnType<typeof prepareAnswering>
      const searched = await readMaterialSearch(
        async (address, active) => {
          const snapshot = await ports.search(address, active)
          if (snapshot.kind === 'readable' && pair) {
            // The search revalidates the original snapshot after this independent scoped read.
            work = await retirement
              .prepare(scope.session, scope.turn.identity, pair, address.courseId, active)
              .catch(() => undefined)
          }
          return snapshot
        },
        request,
        signal,
        () => live(caller),
        (input, snapshot, cutoff) => {
          if (scope)
            historic = prepareAnswering(scope, snapshot, input.scope.courseId, caller.agent)
          const queryScope = historic?.pair && scope ? { ...scope, pair: historic.pair } : scope
          return indexed.prepare(input, snapshot, queryScope, cutoff)
        },
      )
      const retirementOffer = work
      const supplement = historic?.probe
        ? {
            data: { localAnsweringProbe: historic.probe },
            next: 'qualify only the exact existing answering model as described in Search the answering base',
            release: () => true,
          }
        : retirementOffer && {
            data: { localBaseRetirement: retirementOffer.command },
            next: BASE_RETIREMENT_NEXT,
            release: () => retirementOffer.release(),
          }
      if (!supplement) return searched
      const framed = appendModelData(searched, supplement.data, supplement.next)
      return framed && supplement.release() ? framed : searched
    },
    /**
     * Add the prepared data to the existing native frame without changing the confirmed start.
     * @param request The exact displayed build request.
     * @param caller The current native conversation and observed invocation.
     * @returns The admitted result, with one bounded command handoff when available.
     */
    async start(request: KnowledgeBaseStartRequest, caller: MaterialCaller) {
      const { agent, signal } = live(caller)
      const { session } = agent
      const workspace = localWorkspace(agent)
      const { courseId, previewId } = request
      const turnPromise = ports.captureTurn(caller)
      const { reply: started, reconciliation } = await startKnowledgeBaseTool(
        {
          ports: { ...ports.build, finalize: ports.build },
          previews,
          get observation() {
            return observation(agent)
          },
          live: () => ({ session: live(caller).agent.session }),
          turn: turnPromise,
          execution: ports.execution,
        },
        request,
        signal,
      )
      if (started.answer.operation.state !== 'running') return started
      const { operationId } = started.answer.operation
      const turn = await turnPromise
      if (!turn) return started
      if (started.answer.result === 'applied')
        rememberRepair(session, turn, { courseId, operationId, previewId }, reconciliation)
      const sameCaller = () => !signal.aborted && workspaceHeld(agent, session, workspace)
      if (!sameCaller() || !nativeSearch.canPrepare(session, turn)) return started
      const address = { courseId, previewId, operationId }
      const next = await nextPortion(session, address, caller, turn)
      const framed = renderPortion(started, next)
      const eligible = sameCaller()
      // Rendering rechecks the native workspace; let any withdrawal notified there settle.
      await Promise.resolve()
      return eligible && sameCaller() && next?.current() ? framed : started
    },
    /**
     * Publish no course data while collecting the exact local qualification scope.
     * @param request The existing addressed preview request.
     * @param caller The native conversation's current observed invocation.
     * @returns The normal preview frame, including only qualified readiness facts.
     */
    async preview(request: KnowledgeBasePreviewRequest, caller: MaterialCaller) {
      const requireLive = () => {
        const { agent } = live(caller)
        return {
          session: agent.session,
          chatModelProvider: agent.model.current()?.provider ?? null,
        }
      }
      const turn = caller.toolStep ? await ports.captureTurn(caller) : undefined
      const { agent } = live(caller)
      return readKnowledgeBasePreview(
        {
          read: ports.search,
          previews,
          requireLive,
          observation: observation(agent, turn),
          history: ports.previewHistory,
          /**
           * @param snapshot Just-verified current and historical material authority.
           * @param history Settled acknowledged history from the same opening.
           * @param basis Exact model and source selection of the displayed preview.
           * @returns A qualified reconciliation plan or its next bounded native handoff.
           */
          async reconcile(snapshot, history, basis) {
            // The readiness-only injection does not supply or impersonate native index evidence.
            if (ports.localSearchObservation()) return
            const inspection = await inspectReconciliation(
              history,
              snapshot,
              basis.model,
              caller.signal,
            )
            if (!inspection) return
            const { lookup } = inspection
            const { courseId } = lookup.address
            if (lookup.expected.size === 0) {
              if (turn?.live()) indexed.discardReconciliation(agent.session, turn, courseId)
              return {
                plan: inspection.plan(new Map(), indexed.historyGuard(courseId, history)),
              }
            }
            const scope = await localPairScope(caller).catch(() => undefined)
            const result = indexed.reconcile(lookup, snapshot, scope, history)
            if (result.observed)
              return { plan: inspection.plan(result.observed, () => result.current()) }
            return result.handoff ? { blocked: true, handoff: result.handoff } : { blocked: true }
          },
          /**
           * Capture workspace and result authority without changing the read-only preview.
           * @param previewId The exact displayed preview.
           * @param basis Its model and eligible material basis.
           * @param requireCurrent Guard for that original basis, not a new preview.
           */
          prepared(previewId, basis, requireCurrent) {
            if (!turn?.live()) return
            try {
              const workspace = localWorkspace(agent)
              if (!workspace) return
              const { session } = agent
              const boundWorkspace = () => workspaceHeld(agent, session, workspace)
              nativeSearch.prepare({
                previewId,
                basis,
                workspace,
                turn,
                session,
                boundWorkspace,
                authorized() {
                  try {
                    requireCurrent()
                    return boundWorkspace()
                  } catch {
                    return false
                  }
                },
              })
            } catch {
              // Losing the workspace can withhold new authority, not turn a read-only preview into a failure.
            }
          },
        },
        request,
        live(caller).signal,
      )
    },
    more(cursor: string, caller: MaterialCaller, answers: CourseToolAnswers) {
      const more = bindMaterialContinuation(answers, (address) => {
        ports.requireTranscriptSettled(address.courseId)
        ports.text.requireReplayAuthority(address)
      })
      return Promise.resolve(more(cursor, live(caller)))
    },
    async decide(request: LearnMaterialDecideGapsRequest, caller: MaterialCaller) {
      const { agent, callId, signal, conversation: sessionId } = live(caller)
      if (agent.session.header.origin === 'subagent')
        throw new CourseToolError({ kind: 'confirmation-unavailable', reason: 'subagent' })
      const result = await decideMaterialGaps(ports.gaps(callId), request, {
        sessionId,
        signal,
        isCurrent: (id) => id === sessionId && ports.isLive(agent),
        prepareQuestion: (preview) =>
          prepareMaterialGapQuestion({
            agent,
            preview,
            signal,
            userQuestions: agent.ctx.get('userQuestions') as Parameters<
              typeof prepareMaterialGapQuestion<Agent>
            >[0]['userQuestions'],
          }),
      })
      return confirmation(result)
    },
  }
}

export type MaterialOperations = Omit<ReturnType<typeof bindMaterialOperations>, 'courseBuilds'>
