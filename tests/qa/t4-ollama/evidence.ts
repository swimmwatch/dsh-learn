import { z } from 'zod'

const version = z.object({ materialId: z.string(), materialVersion: z.number() })
const locator = z.object({
  kind: z.string(),
  label: z.string(),
  start: z.number().nullable(),
  end: z.number().nullable(),
})
const hit = z.object({
  version,
  resultNumber: z.number(),
  position: z.number(),
  text: z.string(),
  foundBy: z.enum(['words', 'meaning']),
  title: z.string(),
  locator,
  fragmentKind: z.string(),
  processingKind: z.string().nullable(),
  recognised: z.boolean(),
  checkOriginal: z.boolean(),
  imageId: z.string().nullable(),
})
const knowledgeBase = z.object({
  state: z.string(),
  model: z
    .object({ processorId: z.string(), location: z.literal('local'), modelName: z.string() })
    .nullable(),
  operationId: z.string().nullable(),
  expectedSeconds: z.null(),
  reason: z.string().nullable(),
  sources: z.array(
    z.object({ version, title: z.string(), fragmentCount: z.number(), indexedCount: z.number() }),
  ),
})
const gap = z.object({
  ref: version.extend({ resultNumber: z.number(), gapId: z.string() }),
  locator,
  reason: z.string(),
  remedy: z.string().nullable(),
  decision: z.string().nullable(),
})
const searchAnswer = z.object({
  searchMode: z.enum(['meaning', 'words']),
  fragments: z.array(hit).max(5),
  nextOffset: z.null(),
  knowledgeBase,
  gaps: z.array(gap),
})

const available = <T>(schema: z.ZodType<T>) =>
  z.unknown().transform((value) => schema.safeParse(value).data)
const publicHit = hit.extend({ foundBy: available(z.string()) }).partial()
const publicFrame = z.object({
  searchMode: available(z.string()),
  fragments: available(z.array(available(publicHit))),
  nextOffset: available(z.number().nullable()),
  knowledgeBase: available(knowledgeBase),
  gaps: available(z.array(available(gap))),
})
// Learn already frames answers to 40,000 characters; this absolute byte bound also applies
// to malformed evidence without ever serializing fields outside the public allowlist.
const maxPublicBytes = 160_000

function capturePublicAnswer(value: unknown) {
  const frame = publicFrame.safeParse(value).data ?? publicFrame.parse({})
  if (Buffer.byteLength(JSON.stringify(frame)) <= maxPublicBytes) return frame
  return { fragments: undefined, evidenceOmitted: 'public-frame-too-large' } as const
}

/**
 * @param value Only the native public answer, never its supplemental working frame.
 * @returns Complete allowlisted public evidence and a separate scoring projection.
 */
export function searchEvidence(value: unknown) {
  const publicAnswer = capturePublicAnswer(value)
  const checked = searchAnswer.safeParse(value)
  if (!checked.success) {
    const validationIssues = checked.error.issues.map(({ code, path }) => ({ code, path }))
    return { publicAnswer, answer: null, validationIssues }
  }
  const { searchMode, fragments } = checked.data
  const scoring = fragments.map(({ version: address, resultNumber, position, text, foundBy }) => ({
    version: address,
    resultNumber,
    position,
    text,
    foundBy,
  }))
  return { publicAnswer, answer: { searchMode, fragments: scoring } }
}

const nativeError = z.object({
  info: z.object({ code: z.string() }).optional(),
  message: z.string(),
})
const check = z.object({
  code: z.string(),
  detail: z.string(),
  moduleIds: z.array(z.string()),
  stepIds: z.array(z.string()),
})
const publicDetails = z.object({
  reason: z.string().optional(),
  entity: z.string().optional(),
  id: z.string().optional(),
  courseId: z.string().optional(),
  lastFailure: z.string().nullable().optional(),
  previewId: z.string().optional(),
  processorId: z.string().optional(),
  issues: z
    .array(z.object({ path: z.string(), reason: z.string(), limit: z.number().nullable() }))
    .optional(),
  issuesOmitted: z.number().optional(),
  failedChecks: z.array(check).optional(),
})

/**
 * @param raw Native Learn error envelope. Arbitrary Bash and vendor error text is never persisted.
 * @returns The classified code and Learn's allowlisted, already-public diagnostic details.
 */
export function publicLearnError(raw: unknown) {
  const error = nativeError.safeParse(raw).data
  const code = error?.info?.code
  if (!code || !/^(?:dsh-learn\/[\w-]+|TOOL_OUTCOME_UNKNOWN|ABORTED)$/u.test(code))
    return { kind: 'unclassified-native-error' }
  return readLearnDetails(error.message, code)
}

function readLearnDetails(message: string, code: string) {
  const guidance = message.match(/^([^\n]+)\. Details: (\{[^\n]*\})$/u)
  const line = guidance?.[1]
  const detail = guidance?.[2]
  if (!line?.startsWith(`${code}: `) || !detail) return { code }
  try {
    return { code, guidance: line, details: publicDetails.parse(JSON.parse(detail) as unknown) }
  } catch {
    return { code }
  }
}

export class LearnEvidenceFailure extends Error {
  readonly evidence: ReturnType<typeof publicLearnError>
  constructor(raw: unknown) {
    super('Native Learn operation failed')
    this.evidence = publicLearnError(raw)
  }
}

/**
 * @param error An unknown caught exception from a native QA row.
 * @returns A safe test-stage failure or the original public Learn classification without private frames.
 */
export function failureEvidence(error: unknown) {
  return error instanceof LearnEvidenceFailure ? error.evidence : { kind: 'qa-workflow-error' }
}

/**
 * @param run One supplementary sample, never a scored attempt.
 * @param requireLive Throws if the deadline or one of the owned endpoints has been lost.
 * @returns Public sample evidence or a separately labelled non-gating failure.
 */
export async function nonGating<T>(run: () => Promise<T>, requireLive: () => void) {
  requireLive()
  try {
    return { status: 'observed' as const, result: await run() }
  } catch (error) {
    return { status: 'failed' as const, error: failureEvidence(error) }
  } finally {
    requireLive()
  }
}
