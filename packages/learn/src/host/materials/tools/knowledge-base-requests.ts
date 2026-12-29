import { z } from 'zod'

import { recordId } from '../../../shared/record-id.ts'
import { boundedToolPage, CourseToolError, requestBoundary } from '../../library/index.ts'
import {
  type KnowledgeBasePreviews,
  projectKnowledgeBasePreview,
} from '../service/preview-knowledge-base.ts'
import type { ReadEligibleMaterials } from '../service/search-materials.ts'

export const LEARN_PREVIEW = 'learn_preview'
const preview = z.strictObject({ view: z.literal('knowledge-base'), courseId: recordId })
export type KnowledgeBasePreviewRequest = z.infer<typeof preview>
export const knowledgeBaseRequests = {
  preview: requestBoundary(
    z.strictObject({ request: preview }),
    new Set(Object.keys(preview.shape)),
  ),
}

/**
 * @param read Current profile's settled material search basis.
 * @param request Closed native preview variant.
 * @param signal Combined tool and store lifetime.
 * @param previews In-memory displays for this store opening.
 * @param requireLive Recheck native liveness and take the Session and chat label at release.
 * @returns A native read-only preview; approval and execution are not part of this variant.
 */
export async function readKnowledgeBasePreview(
  read: ReadEligibleMaterials,
  request: KnowledgeBasePreviewRequest,
  signal: AbortSignal,
  previews: KnowledgeBasePreviews,
  requireLive: () => { session: object; chatModelProvider: string | null },
) {
  const { view, courseId } = request
  const snapshot = await read({ courseId }, signal)
  signal.throwIfAborted()
  const { session, chatModelProvider } = requireLive()
  if (snapshot.kind !== 'readable') throw new CourseToolError(snapshot)
  const failure = snapshot.checkCurrent()
  if (failure) throw new CourseToolError(failure)

  // The installed native shell result proves command completion, not the origin of its output.
  // Until the ordinary scoped producer exists, the selected pin supplies no readiness or timing.
  const preview = projectKnowledgeBasePreview(courseId, snapshot.value, chatModelProvider)
  const frame = boundedToolPage(`${LEARN_PREVIEW}:${view}`, preview.answer)
  if (!frame) throw new CourseToolError({ kind: 'TOOL_OUTCOME_UNKNOWN' })
  previews.remember(session, preview)
  return frame
}
