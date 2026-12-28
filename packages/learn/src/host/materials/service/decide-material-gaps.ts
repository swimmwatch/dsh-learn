import { isDeepStrictEqual } from 'node:util'

import type {
  GapChoice,
  GapRef,
  LearnMaterialDecideGapsRequest,
  MaterialView,
  ValidationIssue,
} from '../../types.ts'
import type {
  GapQuestionOutcome,
  MaterialSnapshot,
  MaterialWriteOutcome,
  ShownGapSet,
} from './material-ports.ts'

type VersionRef = Pick<GapRef, 'materialId' | 'materialVersion'>
interface GapVersion extends VersionRef {
  readonly completeness: MaterialView['completeness']
  readonly inForce: boolean
  readonly gaps: ShownGapSet['gaps']
}

type Readable = Extract<MaterialSnapshot, { kind: 'readable' }> & {
  readonly versions: readonly GapVersion[]
  readonly affectedTopics: ShownGapSet['affectedTopics']
}
type Snapshot = Readable | Exclude<MaterialSnapshot, { kind: 'readable' }>
type RequestedVersions = readonly Readonly<VersionRef>[]

export type GapQuestionPreview = ShownGapSet & {
  readonly materials: readonly Readonly<Omit<GapVersion, 'gaps'> & { title: string }>[]
}

export type PreparedGapQuestion =
  | Exclude<GapQuestionOutcome, { kind: 'selected' | 'no-answer' }>
  | Readonly<{
      kind: 'prepared'
      sessionId: string
      questionId: string
      shownText: string
      ask: () => Promise<GapQuestionOutcome>
    }>

interface QuestionContext {
  readonly sessionId: string
  readonly signal: AbortSignal
  readonly isCurrent: (sessionId: string) => boolean
  readonly prepareQuestion: (preview: GapQuestionPreview) => PreparedGapQuestion
}

type Receipt = Readonly<{ confirmationId: string }>
interface GapDecisionScope {
  read(versions: RequestedVersions): Promise<Snapshot>
  publish(
    decision: Readonly<{
      sessionId: string
      questionId: string
      shownText: string
      shown: ShownGapSet
      choice: GapChoice
    }>,
  ): Promise<MaterialWriteOutcome<Receipt>>
}

export interface GapDecisionPorts {
  /** Read metadata only; include each material's default version and any explicitly named versions. */
  read(courseId: string, versions: RequestedVersions): Promise<Snapshot>
  withWrite<T>(
    courseId: string,
    signal: AbortSignal,
    run: (scope: GapDecisionScope) => Promise<T>,
  ): Promise<T | Exclude<MaterialWriteOutcome<Receipt>, { kind: 'acknowledged' }>>
}

const invalid = (path: string, reason: ValidationIssue['reason'], limit: number | null = null) =>
  ({ kind: 'invalid-input', issues: [{ path, reason, limit }] }) as const
const planChange = {
  kind: 'precondition-failed',
  failedChecks: [
    {
      code: 'material-in-plan',
      detail: 'Change the in-force plan to revise this decision.',
      moduleIds: [],
      stepIds: [],
    },
  ],
} as const
const changed = { kind: 'consequences-changed' } as const
const aborted = { kind: 'ABORTED' } as const
const noLiveAgent = { kind: 'confirmation-unavailable', reason: 'no-live-agent' } as const
const allChoices: readonly GapChoice[] = ['continue', 'replace', 'postpone']
const versionKey = ({ materialId, materialVersion }: VersionRef) =>
  JSON.stringify([materialId, materialVersion])
const refKey = ({ materialId, materialVersion, resultNumber, gapId }: GapRef) =>
  JSON.stringify([materialId, materialVersion, resultNumber, gapId])

function bounded<T>(values: readonly T[], path: string, limit: number, key: (value: T) => string) {
  if (values.length < 1) return invalid(path, 'too-small', 1)
  if (values.length > limit) return invalid(path, 'too-large', limit)
  const seen = new Set<string>()
  for (const [index, value] of values.entries()) {
    const id = key(value)
    if (seen.has(id)) return invalid(`${path}.${String(index)}`, 'duplicate')
    seen.add(id)
  }
  return null
}

function selection({ gaps, materialIds }: LearnMaterialDecideGapsRequest) {
  if (gaps !== undefined && materialIds !== undefined)
    return invalid('request.materialIds', 'not-allowed-together')
  if (gaps !== undefined) {
    const problem = bounded(gaps, 'request.gaps', 200, refKey)
    return problem ?? { kind: 'gaps' as const, values: structuredClone(gaps) }
  }
  if (materialIds === undefined) return invalid('request.gaps', 'required')
  const problem = bounded(materialIds, 'request.materialIds', 100, (id) => id)
  return problem ?? { kind: 'materials' as const, values: [...materialIds] }
}

type Selection = Exclude<ReturnType<typeof selection>, { kind: 'invalid-input' }>

function defaultVersion(item: Readonly<MaterialView>) {
  return (
    item.currentVersion ??
    item.versions.reduce((latest, version) => Math.max(latest, version.materialVersion), 0)
  )
}

function requestedGaps(version: GapVersion, value: string | GapRef) {
  if (typeof value === 'string') return version.gaps.filter(({ decision }) => decision === null)
  const key = refKey(value)
  return version.gaps.filter(({ ref }) => refKey(ref) === key)
}

/**
 * Resolve all addresses against this course's latest results or refuse the entire selection.
 * @param selected The validated selector, in request order for field error paths.
 * @param items The course's material metadata, indexed by identity.
 * @param versions The latest gap snapshot for each eligible addressed version.
 * @returns Resolved gaps grouped by selection entry, or a typed refusal.
 */
function selectedGaps(
  selected: Selection,
  items: ReadonlyMap<string, Readonly<MaterialView>>,
  versions: ReadonlyMap<string, GapVersion>,
) {
  const chosen: { version: GapVersion; item: Readonly<MaterialView>; gaps: ShownGapSet['gaps'] }[] =
    []
  for (const [index, value] of selected.values.entries()) {
    const materialId = typeof value === 'string' ? value : value.materialId
    const item = items.get(materialId)
    const path = `${typeof value === 'string' ? 'request.materialIds' : 'request.gaps'}.${String(index)}`
    if (!item) return invalid(path, 'unknown-value')
    const materialVersion = typeof value === 'string' ? defaultVersion(item) : value.materialVersion
    const version = versions.get(versionKey({ materialId, materialVersion }))
    if (!version) return invalid(path, 'unknown-value')
    const gaps = requestedGaps(version, value)
    if (!gaps.length) return invalid(path, 'unknown-value')
    if (version.inForce && gaps.some(({ decision }) => decision !== null)) return planChange
    chosen.push({ version, item, gaps })
  }
  return { kind: 'selected' as const, chosen }
}

/**
 * Capture choice restrictions alongside the visible metadata so they are rechecked together.
 * @param snapshot A readable course snapshot taken at one point in time.
 * @param selected The original selection, insulated from mutation while waiting.
 * @returns The detached question consequences, or the reason they cannot be shown.
 */
function preview(
  snapshot: Readable,
  selected: Selection,
): { kind: 'preview'; shown: GapQuestionPreview } | typeof planChange | ReturnType<typeof invalid> {
  const items = new Map(snapshot.items.map((item) => [item.materialId, item]))
  const versions = new Map(snapshot.versions.map((version) => [versionKey(version), version]))
  const result = selectedGaps(selected, items, versions)
  if (result.kind !== 'selected') return result
  const learners = snapshot.items.filter(
    ({ addedBy, state }) => addedBy === 'learner' && state !== 'excluded',
  )
  const onlyLearnerId = learners.length === 1 ? learners[0]?.materialId : undefined
  const blocksContinue = result.chosen.some(
    ({ item, version }) => item.materialId === onlyLearnerId && version.completeness === 'none',
  )
  const materials = new Map(
    result.chosen.map(({ version, item }) => [
      versionKey(version),
      {
        materialId: version.materialId,
        materialVersion: version.materialVersion,
        completeness: version.completeness,
        inForce: version.inForce,
        title: item.title,
      },
    ]),
  )
  // Retain a detached metadata snapshot while the learner answers; a repository can replace its views.
  const shown = structuredClone({
    gaps: result.chosen.flatMap(({ gaps }) => gaps),
    affectedTopics: snapshot.affectedTopics,
    choices: blocksContinue ? allChoices.slice(1) : allChoices,
    materials: [...materials.values()],
  })
  return { kind: 'preview', shown }
}

function callerFailure({ signal, isCurrent }: QuestionContext, sessionId: string) {
  if (signal.aborted) return aborted
  if (!isCurrent(sessionId)) return noLiveAgent
  return null
}

function readFailure(snapshot: Exclude<Snapshot, Readable>, courseId: string) {
  if (snapshot.reason === 'missing') return { kind: 'course-not-found', courseId } as const
  return { kind: 'storage-unavailable', reason: 'read-failed' } as const
}

/**
 * Reject an answer if it did not come from this invocation's question and offered choices.
 * @param context The actual caller's native question and liveness hooks.
 * @param sessionId The conversation bound before the first read.
 * @param shown The exact consequences to which the learner can respond.
 * @returns The bound native choice or a non-deciding outcome.
 */
async function ask(context: QuestionContext, sessionId: string, shown: GapQuestionPreview) {
  const question = context.prepareQuestion(shown)
  if (question.kind !== 'prepared') return question.kind === 'aborted' ? aborted : question
  if (question.sessionId !== sessionId) return noLiveAgent
  const { questionId, shownText } = question
  const answer = await question.ask()
  const afterAsk = callerFailure(context, sessionId)
  if (afterAsk) return afterAsk
  if (answer.kind !== 'selected') return answer.kind === 'aborted' ? aborted : answer
  const offered = shown.choices.includes(answer.choice)
  if (!offered || questionId !== answer.questionId) return { kind: 'no-answer' } as const
  return { kind: 'selected', questionId, shownText, choice: answer.choice } as const
}

/**
 * Ask outside the course write scope; a native answer is evidence only for the exact shown consequences.
 * @param ports Metadata snapshots and the acknowledged publisher, supplied by the owning store.
 * @param request Only addresses to resolve; it never includes a choice, receipt or caller identity.
 * @param context Actual invocation liveness and the native question adapter.
 * @returns A typed decision outcome for the composition to frame, without returning the preview.
 */
export async function decideMaterialGaps(
  ports: GapDecisionPorts,
  request: LearnMaterialDecideGapsRequest,
  context: QuestionContext,
) {
  const { courseId } = request
  const { sessionId, signal } = context
  const stopped = callerFailure(context, sessionId)
  if (stopped) return stopped
  const selected = selection(request)
  if (selected.kind === 'invalid-input') return selected
  const versions =
    selected.kind === 'gaps'
      ? selected.values.map(({ materialId, materialVersion }) => ({ materialId, materialVersion }))
      : []
  const snapshot = await ports.read(courseId, versions)
  const beforeAsk = callerFailure(context, sessionId)
  if (beforeAsk) return beforeAsk
  if (snapshot.kind !== 'readable') return readFailure(snapshot, courseId)
  const prepared = preview(snapshot, selected)
  if (prepared.kind !== 'preview') return prepared
  const answer = await ask(context, sessionId, prepared.shown)
  if (answer.kind !== 'selected') return answer
  return ports.withWrite(courseId, signal, async (scope) => {
    const current = await scope.read(versions)
    const beforeWrite = callerFailure(context, sessionId)
    if (beforeWrite) return beforeWrite
    if (current.kind !== 'readable') return readFailure(current, courseId)
    const refreshed = preview(current, selected)
    if (refreshed.kind === 'precondition-failed') return refreshed
    if (refreshed.kind !== 'preview') return changed
    if (!isDeepStrictEqual(refreshed.shown, prepared.shown)) return changed
    const receipt = await scope.publish({
      sessionId,
      questionId: answer.questionId,
      shownText: answer.shownText,
      shown: prepared.shown,
      choice: answer.choice,
    })
    if (receipt.kind !== 'acknowledged') return receipt
    return {
      kind: 'applied',
      confirmationId: receipt.value.confirmationId,
      gapChoice: answer.choice,
    } as const
  })
}
