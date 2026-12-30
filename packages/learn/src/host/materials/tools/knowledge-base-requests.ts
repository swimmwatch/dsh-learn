import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import { recordId } from '../../../shared/record-id.ts'
import {
  appendModelData,
  boundedToolPage,
  CourseToolError,
  requestBoundary,
} from '../../library/index.ts'
import {
  buildActivity,
  countBuildParts,
  KNOWLEDGE_BASE,
  type SearchModel,
} from '../model/knowledge-base.ts'
import {
  type KnowledgeBaseBasis,
  knowledgeBaseBasis,
  type KnowledgeBasePreviews,
  projectKnowledgeBasePreview,
} from '../service/preview-knowledge-base.ts'
import type { ReadEligibleMaterials } from '../service/search-materials.ts'
import {
  type BuildAdmissionPorts,
  remainingBuild,
  startKnowledgeBase,
} from '../service/start-knowledge-base.ts'

export const LEARN_PREVIEW = 'learn_preview'
export const LEARN_WORK_START = 'learn_work_start'
export const LEARN_STOP = 'learn_stop'
export const LOCAL_SEARCH_OBSERVATION = 'dshLearnLocalSearchObservation'
const MAX_OBSERVATION_AGE_MS = 5 * 60 * 1_000
const preview = z.strictObject({ view: z.literal(KNOWLEDGE_BASE), courseId: recordId })
const start = z.strictObject({
  kind: z.literal(KNOWLEDGE_BASE),
  courseId: recordId,
  previewId: recordId,
})
const stop = z.strictObject({
  kind: z.literal('operation'),
  courseId: recordId,
  operationId: recordId,
})
export type KnowledgeBasePreviewRequest = z.infer<typeof preview>
export type KnowledgeBaseStartRequest = z.infer<typeof start>
export type KnowledgeBaseStopRequest = z.infer<typeof stop>
export const knowledgeBaseRequests = {
  preview: requestBoundary(
    z.strictObject({ request: preview }),
    new Set(Object.keys(preview.shape)),
  ),
  start: requestBoundary(z.strictObject({ request: start }), new Set(Object.keys(start.shape))),
  stop: requestBoundary(z.strictObject({ request: stop }), new Set(Object.keys(stop.shape))),
}

type ObservationScope = {
  session: object
  workspace: string
  opening: AbortSignal
  basis: KnowledgeBaseBasis
}

/**
 * Read facts keyed by scope. The returned scope must come from the owned observations, not be
 * filled from the lookup input. Use the same Host's monotonic clock. Never dispatch commands here.
 */
export interface LocalSearchObservationSource {
  read(scope: Readonly<ObservationScope>, signal: AbortSignal): unknown
}

type ObservationPort = {
  source: LocalSearchObservationSource | undefined
  native?:
    | {
        read(
          scope: Readonly<ObservationScope>,
          signal: AbortSignal,
        ): { facts: unknown; current(): boolean } | undefined
      }
    | undefined
  workspace(): string | undefined
  opening: AbortSignal
}
type ReadSnapshot = Extract<Awaited<ReturnType<ReadEligibleMaterials>>, { kind: 'readable' }>

type PreviewOpening = {
  read: ReadEligibleMaterials
  previews: KnowledgeBasePreviews
  requireLive: () => { session: object; chatModelProvider: string | null }
  observation?: ObservationPort
  history?: BuildAdmissionPorts['read']
  reconcile?: (
    snapshot: ReadSnapshot,
    history: ReturnType<BuildAdmissionPorts['read']>,
    basis: KnowledgeBaseBasis & { model: SearchModel },
  ) => Promise<
    | (NonNullable<Parameters<typeof projectKnowledgeBasePreview>[5]> & { handoff?: object })
    | undefined
  >
  prepared?: (
    previewId: string,
    basis: KnowledgeBaseBasis & { model: SearchModel },
    requireCurrent: () => void,
  ) => void
}

async function previewRemainder(
  opening: PreviewOpening,
  snapshot: ReadSnapshot,
  basis: KnowledgeBaseBasis & { model: SearchModel },
) {
  const prior = opening.history?.(basis.courseId)
  if (!prior) return {}
  return {
    first: prior.builds.length === 0,
    remainder: remainingBuild(prior, basis),
    reconciliation: await opening.reconcile?.(snapshot, prior, basis),
  }
}

function renderCoverage<T extends { text: string }>(frame: T, handoff: object | undefined) {
  if (!handoff) return frame
  return (
    appendModelData(
      frame,
      { localCoverage: handoff },
      'follow the existing local coverage lookup instructions before another preview',
    ) ?? frame
  )
}

/**
 * @param snapshot The verified eligible material and existing plan authority.
 * @param readyFirstBuild Whether this is an eligible preview and no build has begun.
 * @returns An agent instruction, not a new request field or start authority.
 */
function firstBuildNext(snapshot: ReadSnapshot, readyFirstBuild: boolean) {
  if (!readyFirstBuild) return
  if (snapshot.firstBuildWithoutRequest?.())
    return 'admit the first build in the current course-creation flow without a second learner request'
  return 'offer the first build; start it only on the learner’s request'
}

const observation = z.strictObject({
  session: z.unknown(),
  workspace: z.string(),
  opening: z.unknown(),
  basis: z.unknown(),
  observedAt: z.number().min(0),
  modelVerified: z.boolean(),
  storeVerified: z.boolean(),
  measurement: z.unknown().optional(),
})
const measured = z.strictObject({ fragments: z.number(), seconds: z.number() })

function verifiedFacts(raw: unknown, scope: ObservationScope, port: ObservationPort) {
  const decoded = observation.safeParse(raw)
  if (!decoded.success) return
  const {
    session,
    workspace,
    opening,
    basis,
    observedAt,
    measurement,
    modelVerified,
    storeVerified,
  } = decoded.data
  if (session !== scope.session || workspace !== scope.workspace || opening !== scope.opening)
    return
  const age = performance.now() - observedAt
  if (age < 0 || age > MAX_OBSERVATION_AGE_MS) return
  if (!isDeepStrictEqual(basis, scope.basis)) return
  if (port.workspace() !== workspace) return
  const sample = measured.safeParse(measurement)
  return { selected: true, modelVerified, storeVerified, measurement: sample.data, workspace }
}

/**
 * @param port Optional native Host reader; lack of a supported reader does not establish readiness.
 * @param session The live native conversation, not its address in the model's transcript.
 * @param basis The exact admitted course/model/result pins.
 * @param signal The current invocation and store lifetime.
 * @returns A scoped release check for a read observation, never shell text or caller fields.
 */
export async function observePair(
  port: ObservationPort | undefined,
  session: object,
  basis: KnowledgeBaseBasis,
  signal: AbortSignal,
) {
  if (!port) return
  const { native, source } = port
  try {
    const workspace = port.workspace()
    if (!workspace) return
    const scope = { session, workspace, opening: port.opening, basis }
    // The dependency can look up the admitted pins but cannot change the comparison target.
    const lookup = { ...scope, basis: structuredClone(basis) }
    const sample = native?.read(lookup, signal)
    const raw = native ? sample?.facts : await source?.read(lookup, signal)
    return () => {
      try {
        // Native readiness belongs to the exact pending binding, not merely its facts and age.
        if (sample?.current() === false) return
        return verifiedFacts(raw, scope, port)
      } catch {
        // The native workspace can become unavailable between observation and release.
        return undefined
      }
    }
  } catch {
    // An unsupported workspace or failed read never supplies readiness or a synthetic estimate.
    return undefined
  }
}

/**
 * @param opening The settled reader, live conversation, retained displays and observation source.
 * @param request Closed native preview variant.
 * @param signal Combined tool and store lifetime.
 * @returns A native read-only preview; approval and execution are not part of this variant.
 */
export async function readKnowledgeBasePreview(
  opening: PreviewOpening,
  request: KnowledgeBasePreviewRequest,
  signal: AbortSignal,
) {
  const { read, previews, requireLive, observation } = opening
  const { view, courseId } = request
  const { session } = requireLive()
  const sameConversation = () => {
    const current = requireLive()
    if (current.session !== session)
      throw new CourseToolError({ kind: 'confirmation-unavailable', reason: 'no-live-agent' })
    return current
  }
  const snapshot = await read({ courseId }, signal)
  signal.throwIfAborted()
  sameConversation()
  if (snapshot.kind !== 'readable') throw new CourseToolError(snapshot)
  const { previewBasis, value } = snapshot
  const requireCurrent = () => {
    const failure = snapshot.checkCurrent()
    if (failure) throw new CourseToolError(failure)
    if (!previewBasis.isCurrent())
      throw new CourseToolError({ kind: 'storage-unavailable', reason: 'read-failed' })
  }
  requireCurrent()
  const scope = { courseId, generation: previewBasis.generation }
  const basis = knowledgeBaseBasis(scope, value)
  const observed = await observePair(observation, session, basis, signal)
  signal.throwIfAborted()
  const current = sameConversation()
  requireCurrent()
  const { first, remainder, reconciliation } = await previewRemainder(opening, snapshot, basis)
  requireCurrent()
  const facts = observed?.()
  const preview = projectKnowledgeBasePreview(
    scope,
    value,
    current.chatModelProvider,
    facts,
    remainder,
    reconciliation,
  )
  const readyFirstBuild = first === true && preview.answer.failedChecks.length === 0
  const next = firstBuildNext(snapshot, readyFirstBuild)
  const frame = boundedToolPage(`${LEARN_PREVIEW}:${view}`, preview.answer, next)
  if (!frame) throw new CourseToolError({ kind: 'output-too-large' })
  previews.remember(session, preview, facts?.workspace)
  opening.prepared?.(preview.answer.previewId, basis, requireCurrent)
  return renderCoverage(frame, reconciliation?.handoff)
}

type Started = Extract<
  Awaited<ReturnType<typeof startKnowledgeBase>>,
  { kind: 'applied' | 'already-applied' }
>

/**
 * @param started The acknowledged operation with its confirmed portions.
 * @param sessionId The live calling conversation, never returned as data.
 * @returns The contracted start outcome without stored source/part internals.
 */
function startAnswer(started: Started, sessionId: string) {
  const { operation, kind, title, parts, executionUnavailable } = started
  const {
    state,
    operationId,
    courseId,
    subject,
    stopReason,
    failure,
    outcome,
    createdAt,
    updatedAt,
  } = operation
  // A start receipt may be confirmed even when neither the stop nor a live owner can be shown.
  const activity = executionUnavailable
    ? { executor: 'none' as const, allowedActions: [] }
    : buildActivity(operation, sessionId)
  return {
    result: kind,
    confirmationId: null,
    changeNumber: null,
    approvedParts: ['main'],
    proposal: null,
    operation: {
      operationId,
      kind: KNOWLEDGE_BASE,
      courseId,
      subject,
      title,
      state,
      stopReason,
      failure,
      closeReason: null,
      parts: [],
      partCounts: countBuildParts(parts),
      ...activity,
      actualCost: null,
      outcome,
      exportedPackage: null,
      createdAt,
      updatedAt,
    },
    queue: null,
    practice: null,
    processingEnvironment: null,
    gapChoice: null,
    learnerText: null,
    failedSessions: [],
  }
}

/**
 * Reuse the preview's live observation reader; a start cannot qualify its own request.
 * @param opening The native caller and admission collaborators of this store opening.
 * @param request The closed native start variant.
 * @param signal Combined caller and store lifetime.
 * @returns The normal bounded response, only after confirmation or acknowledged replay.
 */
export async function startKnowledgeBaseTool(
  opening: Pick<PreviewOpening, 'previews' | 'observation'> & {
    ports: BuildAdmissionPorts
    live: () => { session: { id: string } }
    turn: Parameters<typeof startKnowledgeBase>[3]['turn']
    execution: Parameters<typeof startKnowledgeBase>[3]['execution']
  },
  request: KnowledgeBaseStartRequest,
  signal: AbortSignal,
) {
  const { session } = opening.live()
  const { id: sessionId } = session
  const frame = (started: Started) =>
    boundedToolPage(`${LEARN_WORK_START}:${request.kind}`, startAnswer(started, sessionId))
  const started = await startKnowledgeBase(opening.ports, opening.previews, request, {
    sessionId,
    conversation: session,
    signal,
    turn: opening.turn,
    execution: opening.execution,
    requireLive() {
      if (opening.live().session !== session)
        throw new CourseToolError({ kind: 'confirmation-unavailable', reason: 'no-live-agent' })
    },
    observe: (basis, active) => observePair(opening.observation, session, basis, active),
    answerFits: (candidate) => frame(candidate) !== null,
  })
  if (!('operation' in started)) throw new CourseToolError(started)
  const reply = frame(started)
  if (!reply) throw new CourseToolError({ kind: 'output-too-large' })
  return { reply, reconciliation: started.reconciliation }
}
