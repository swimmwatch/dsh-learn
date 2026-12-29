import {
  boundedToolPage,
  type CourseToolAnswers,
  CourseToolError,
  MATERIAL_TEXT,
} from '../../library/index.ts'
import type { LearnMaterialReadTextRequest } from '../../types.ts'
import {
  authorizeMaterialOutput,
  materialDataScope,
  type MaterialOutputEvidence,
} from '../service/authorize-material-output.ts'
import {
  materialPageIssues,
  materialPageWindow,
  type MaterialTextReadPorts,
  readMaterialPage,
} from '../service/read-material-page.ts'

export type MaterialTextCaller = { conversation: string; signal: AbortSignal }
export type ObserveMaterialEvidence<C> = (caller: C) => MaterialOutputEvidence

const unproved: MaterialOutputEvidence = {
  recipient: { kind: 'unknown', label: null },
  consent: null,
}
const refusal = ({ recipient }: MaterialOutputEvidence) =>
  new CourseToolError({ kind: 'consent-required', recipient: recipient.label })

/**
 * Prefer whole fragments and offset pagination; only an indivisible oversized page needs a cursor.
 * @param window The authorized fragment window and confirmed stored result identity.
 * @param overflow The guarded snapshot writer for this authorized result.
 * @returns A complete page or the first frame of the guarded snapshot.
 */
function fitPage(
  window: ReturnType<typeof materialPageWindow>,
  overflow: (
    answer: object,
    next?: string,
  ) => ReturnType<CourseToolAnswers['materialTextOverflow']>,
) {
  const { fragments, offset, total, gaps, materialVersion, resultNumber } = window
  const minimum = Math.min(1, fragments.length)
  // An empty terminal answer has no fragment carrying the newly confirmed result identity.
  const endHint =
    fragments.length === 0
      ? `compare materialVersion ${String(materialVersion)}, resultNumber ${String(resultNumber)}; restart at offset 0 if either changed`
      : undefined
  for (let count = fragments.length; ; count--) {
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
    const framed = boundedToolPage(MATERIAL_TEXT, answer, next)
    if (framed) return framed
    if (count === minimum) return overflow(answer, next)
  }
}

function observe<C>(caller: C, evidence?: ObserveMaterialEvidence<C>) {
  try {
    return evidence?.(caller) ?? unproved
  } catch {
    return unproved
  }
}

/**
 * Use only current proof; return a safe refusal without evidence, data scope or lookup errors.
 * @param caller The current trusted caller for this release.
 * @param evidence The proof lookup, if supplied by the Host.
 * @param dataScope The exact scope of the data being released, if available.
 * @returns A content-free error or null for authorization of this reply only.
 */
export function materialReleaseRefusal<C>(
  caller: C,
  evidence: ObserveMaterialEvidence<C> | undefined,
  dataScope: () => string | null,
) {
  const current = observe(caller, evidence)
  return authorizeMaterialOutput(current, dataScope) ? null : refusal(current)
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
 * @param answers The existing answer owner shared with the guarded and ordinary continuations.
 * @returns The unregistered tool handler; the default refuses without loading stored data.
 */
export function bindMaterialTextRead<C extends MaterialTextCaller>(
  ports: MaterialTextReadPorts,
  evidence: ObserveMaterialEvidence<C> | undefined,
  answers: Pick<CourseToolAnswers, 'materialTextOverflow'>,
) {
  return async (request: LearnMaterialReadTextRequest, caller: C) => {
    if (!evidence) throw refusal(unproved)
    const issues = materialPageIssues(request)
    if (issues.length > 0) throw new CourseToolError({ kind: 'invalid-input', issues })
    const result = await load(ports, request, caller.signal)
    let data: string | undefined
    const dataScope = (snapshot: Parameters<typeof materialDataScope>[1]) =>
      (data ??= materialDataScope(request.courseId, snapshot))
    // No asynchronous work, old authorization or alternative handler between this check and release.
    const denied = materialReleaseRefusal(caller, evidence, () =>
      result.kind === 'readable' ? dataScope(result.value) : null,
    )
    if (denied) throw denied
    if (result.kind !== 'readable') throw new CourseToolError(result)
    return fitPage(materialPageWindow(result.value, request), (answer, next) =>
      answers.materialTextOverflow(
        caller.conversation,
        answer,
        { courseId: request.courseId, data: dataScope(result.value) },
        next,
      ),
    )
  }
}
