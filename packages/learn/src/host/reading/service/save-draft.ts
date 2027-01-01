import { SHORT_ANSWER_LIMIT, singleLineAnswer } from '../../../shared/fixture-text.ts'
import type {
  DraftSlot,
  DraftView,
  SaveDraftRequest,
  StepKind,
  ValidationIssue,
} from '../../types.ts'
import type { CourseWriteScope } from './course-write-scope.ts'
import { stepNumberIssues, type StepRead, stepRequestIssues } from './step.ts'

type StepFailure = Exclude<StepRead, { kind: 'snapshot' }>
type Address = Pick<SaveDraftRequest, 'courseId' | 'stepId' | 'stepVersion'>
type Published = {
  kind: 'current'
  stepKind: StepKind
  stepVersion: number
  proveForm: () => StepFailure | undefined
}
type DraftRecord = DraftView & Pick<Address, 'courseId' | 'stepId'> & { resetFromRevision: null }

export type SaveDraftPorts = {
  subject: (address: Address, signal: AbortSignal) => Promise<Published | StepFailure>
  read: (address: Address) => DraftSlot
  put: (draft: DraftRecord, preserve: boolean, signal: AbortSignal) => Promise<boolean>
  publish: (courseId: string, stepId: string, revision: number) => void
  now: () => string
}

const notOpen = { kind: 'storage-unavailable', reason: 'not-open' } as const
const invalid = (...issues: ValidationIssue[]) => ({ kind: 'invalid-input', issues }) as const

/**
 * @param request The decoded fixture input; neither type mismatch nor limits are coerced.
 * @returns Address and form issues before opening the store or joining the course queue.
 */
export function saveDraftIssues(request: SaveDraftRequest): ValidationIssue[] {
  const issues = stepRequestIssues(request)
  issues.push(...stepNumberIssues('revision', request.revision, 0))
  if (request.variantId !== null)
    issues.push({ path: 'variantId', reason: 'unknown-value', limit: null })
  if (request.answer.kind !== 'text')
    issues.push({ path: 'answer.kind', reason: 'unknown-value', limit: null })
  if (!singleLineAnswer.test(request.answer.value))
    issues.push({ path: 'answer.value', reason: 'format', limit: null })
  if (Array.from(request.answer.value).length > SHORT_ANSWER_LIMIT)
    issues.push({ path: 'answer.value', reason: 'too-long', limit: SHORT_ANSWER_LIMIT })
  return issues
}

function formRefusal({ stepId, stepVersion }: Address, subject: Published) {
  if (stepVersion !== subject.stepVersion)
    return {
      kind: 'step-version-outdated',
      stepId,
      requestedVersion: stepVersion,
      currentVersion: subject.stepVersion,
    } as const
  if (subject.stepKind !== 'exercise')
    return { kind: 'wrong-step-kind', stepId, stepKind: subject.stepKind } as const
  return subject.proveForm()
}

/**
 * @param request The already admitted current fixture and whole learner input.
 * @param ports Same-opening draft slot and native deciding write.
 * @param signal Course authority through the end of dispatch.
 * @returns An acknowledged change, an unchanged replay, or a refusal of the current slot.
 */
async function writeDecidingDraft(
  request: SaveDraftRequest,
  ports: SaveDraftPorts,
  signal: AbortSignal,
) {
  const { courseId, stepId, stepVersion, answer, revision } = request
  const slot = ports.read(request)
  const current = slot.state === 'loaded' ? slot.draft : undefined
  if (current?.answer.value === answer.value) return { kind: 'same', value: current } as const
  const prior = current ? current.revision : 0
  if (slot.state !== 'failed' && revision !== prior)
    return current
      ? ({ kind: 'draft-conflict', current } as const)
      : invalid({ path: 'revision', reason: 'unknown-value', limit: null })
  if (prior === Number.MAX_SAFE_INTEGER)
    return invalid({ path: 'revision', reason: 'too-large', limit: Number.MAX_SAFE_INTEGER - 1 })
  const value: DraftView = {
    stepVersion,
    variantId: null,
    answer: { kind: 'text', value: answer.value },
    revision: prior + 1,
    updatedAt: ports.now(),
  }
  const record = { ...value, courseId, stepId, resetFromRevision: null }
  const confirmed = await ports.put(record, slot.state === 'failed', signal)
  if (confirmed) return { kind: 'saved', value } as const
  signal.throwIfAborted()
  return notOpen
}

/**
 * @param queue The existing course authority and opening lifetime.
 * @param ports Same-opening publication, draft slot and native acknowledgement.
 * @returns One current-version draft command, without check, submit or progress side effects.
 */
export function createSaveDraft(queue: CourseWriteScope, ports: SaveDraftPorts) {
  return async (request: SaveDraftRequest, signal?: AbortSignal) => {
    const { courseId, stepId } = request
    const outcome = await queue.within(
      courseId,
      async (active) => {
        const subject = await ports.subject(request, active)
        if (subject.kind !== 'current') return subject
        active.throwIfAborted()
        const refusal = formRefusal(request, subject)
        if (refusal) return refusal
        return writeDecidingDraft(request, ports, active)
      },
      signal,
    )
    if (!outcome) {
      signal?.throwIfAborted()
      return notOpen
    }
    if (outcome.kind === 'same') return { kind: 'saved', value: outcome.value } as const
    if (outcome.kind === 'saved') {
      try {
        ports.publish(courseId, stepId, outcome.value.revision)
      } catch {
        // An observer cannot undo this confirmed deciding row.
      }
    }
    return outcome
  }
}
