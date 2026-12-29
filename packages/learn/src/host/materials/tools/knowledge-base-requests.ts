import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import { recordId } from '../../../shared/record-id.ts'
import { boundedToolPage, CourseToolError, requestBoundary } from '../../library/index.ts'
import {
  type KnowledgeBaseBasis,
  knowledgeBaseBasis,
  type KnowledgeBasePreviews,
  projectKnowledgeBasePreview,
} from '../service/preview-knowledge-base.ts'
import type { ReadEligibleMaterials } from '../service/search-materials.ts'

export const LEARN_PREVIEW = 'learn_preview'
export const LOCAL_SEARCH_OBSERVATION = 'dshLearnLocalSearchObservation'
const MAX_OBSERVATION_AGE_MS = 5 * 60 * 1_000
const preview = z.strictObject({ view: z.literal('knowledge-base'), courseId: recordId })
export type KnowledgeBasePreviewRequest = z.infer<typeof preview>
export const knowledgeBaseRequests = {
  preview: requestBoundary(
    z.strictObject({ request: preview }),
    new Set(Object.keys(preview.shape)),
  ),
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
  workspace(): string | undefined
  opening: AbortSignal
}

type PreviewOpening = {
  read: ReadEligibleMaterials
  previews: KnowledgeBasePreviews
  requireLive: () => { session: object; chatModelProvider: string | null }
  observation?: ObservationPort
}

const observation = z.strictObject({
  session: z.unknown(),
  workspace: z.string(),
  opening: z.unknown(),
  basis: z.unknown(),
  observedAt: z.number().min(0),
  modelVerified: z.literal(true),
  storeVerified: z.literal(true),
  measurement: z.unknown().optional(),
})
const measured = z.strictObject({ fragments: z.number(), seconds: z.number() })

function verifiedFacts(raw: unknown, scope: ObservationScope, port: ObservationPort) {
  const decoded = observation.safeParse(raw)
  if (!decoded.success) return
  const { session, workspace, opening, basis, observedAt, measurement } = decoded.data
  if (session !== scope.session || workspace !== scope.workspace || opening !== scope.opening)
    return
  const age = performance.now() - observedAt
  if (age < 0 || age > MAX_OBSERVATION_AGE_MS) return
  if (!isDeepStrictEqual(basis, scope.basis)) return
  if (port.workspace() !== workspace) return
  const sample = measured.safeParse(measurement)
  return { selected: true, modelVerified: true, storeVerified: true, measurement: sample.data }
}

/**
 * @param port Optional native Host reader; lack of a supported reader does not establish readiness.
 * @param session The live native conversation, not its address in the model's transcript.
 * @param basis The exact admitted course/model/result pins.
 * @param signal The current invocation and store lifetime.
 * @returns A scoped release check for a read observation, never shell text or caller fields.
 */
async function observePair(
  port: ObservationPort | undefined,
  session: object,
  basis: KnowledgeBaseBasis,
  signal: AbortSignal,
) {
  if (!port?.source) return
  try {
    const workspace = port.workspace()
    if (!workspace) return
    const scope = { session, workspace, opening: port.opening, basis }
    // The dependency can look up the admitted pins but cannot change the comparison target.
    const raw = await port.source.read({ ...scope, basis: structuredClone(basis) }, signal)
    return () => {
      try {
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
  const preview = projectKnowledgeBasePreview(scope, value, current.chatModelProvider, observed?.())
  const frame = boundedToolPage(`${LEARN_PREVIEW}:${view}`, preview.answer)
  if (!frame) throw new CourseToolError({ kind: 'output-too-large' })
  previews.remember(session, preview)
  return frame
}
