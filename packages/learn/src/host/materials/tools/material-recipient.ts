import { boundedToolPage, CourseToolError } from '../../library/index.ts'
import type { LearnMaterialReadTextRequest } from '../../types.ts'
import {
  authorizeMaterialOutput,
  type MaterialOutputEvidence,
} from '../service/authorize-material-output.ts'
import {
  materialPageIssues,
  materialPageWindow,
  type MaterialTextReadPorts,
  readMaterialPage,
} from '../service/read-material-page.ts'

type Caller = { signal: AbortSignal }
const unproved: MaterialOutputEvidence = {
  recipient: { kind: 'unknown', label: null },
  consent: null,
}
const refusal = ({ recipient }: MaterialOutputEvidence) =>
  new CourseToolError({ kind: 'consent-required', recipient: recipient.label })

/**
 * Fit only whole fragments into one authorized data frame; never cache material in the course path.
 * @param window The authorized fragment window and confirmed stored result identity.
 * @returns A framed read or an internal handoff to the future guarded continuation owner.
 */
function fitPage(window: ReturnType<typeof materialPageWindow>) {
  const { fragments, offset, total, gaps, materialVersion, resultNumber } = window
  const minimum = Math.min(1, fragments.length)
  // An empty terminal answer has no fragment carrying the newly confirmed result identity.
  const endHint =
    fragments.length === 0
      ? `compare materialVersion ${String(materialVersion)}, resultNumber ${String(resultNumber)}; restart at offset 0 if either changed`
      : undefined
  for (let count = fragments.length; count >= minimum; count--) {
    const end = offset + count
    const nextOffset = end < total ? end : null
    const answer = {
      fragments: fragments.slice(0, count),
      searchMode: null,
      knowledgeBase: null,
      nextOffset,
      gaps,
    }
    const next =
      nextOffset === null
        ? endHint
        : `use offset ${nextOffset.toString()} for the same version; restart if resultNumber changes`
    const framed = boundedToolPage('learn_material_read:text', answer, next)
    if (framed) return framed
  }
  // Ticket 11 owns guarded material continuations; never put this page in the course cache.
  return { kind: 'needs-continuation' } as const
}

function observe<C extends Caller>(caller: C, evidence: (caller: C) => MaterialOutputEvidence) {
  try {
    return evidence(caller)
  } catch {
    return unproved
  }
}

async function load(
  ports: MaterialTextReadPorts,
  request: LearnMaterialReadTextRequest,
  signal: AbortSignal,
) {
  try {
    return await readMaterialPage(ports, request, signal)
  } catch {
    // Repository exceptions can contain paths or content. Do not retain or propagate them.
    return { kind: 'storage-unavailable', reason: 'read-failed' } as const
  }
}

/**
 * No native proof port exists in the pinned tool context: selection is only a provider notice.
 * @param ports Course-scoped repository callbacks, not consulted without an evidence port.
 * @param evidence Trusted Host lookup for this caller, not a tool input or a captured approval.
 * @returns The unregistered tool handler; the default refuses without loading stored data.
 */
export function bindMaterialTextRead<C extends Caller>(
  ports: MaterialTextReadPorts,
  evidence?: (caller: C) => MaterialOutputEvidence,
) {
  return async (request: LearnMaterialReadTextRequest, caller: C) => {
    if (!evidence) throw refusal(unproved)
    const issues = materialPageIssues(request)
    if (issues.length > 0) throw new CourseToolError({ kind: 'invalid-input', issues })
    const result = await load(ports, request, caller.signal)
    const snapshot = result.kind === 'readable' ? result.value : null
    const current = observe(caller, evidence)
    // No asynchronous work, old authorization or alternative handler between this check and release.
    if (!authorizeMaterialOutput(current, request.courseId, snapshot)) throw refusal(current)
    if (result.kind !== 'readable') throw new CourseToolError(result)
    return fitPage(materialPageWindow(result.value, request))
  }
}
