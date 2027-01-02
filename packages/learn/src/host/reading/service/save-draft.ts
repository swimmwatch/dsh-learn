import { SHORT_ANSWER_LIMIT, singleLineAnswer } from '../../../shared/fixture-text.ts'
import { recordId } from '../../../shared/record-id.ts'
import type {
  ChoiceAnswer,
  ChoiceVariantView,
  ExerciseView,
  NativeDraftSlot,
  NativeDraftView,
  NativeSaveDraftRequest as SaveDraftRequest,
  ResetDraftRequest,
  StepKind,
  ValidationIssue,
} from '../../types.ts'
import {
  type ChoiceEdition,
  classifyChoiceDraft,
  shownChoiceSpec,
} from '../model/choice-exercise.ts'
import type { CourseWriteScope } from './course-write-scope.ts'
import { stepNumberIssues, type StepRead, stepRequestIssues } from './step.ts'

type StepFailure = Exclude<StepRead, { kind: 'snapshot' }>
export type DraftAddress = Pick<SaveDraftRequest, 'courseId' | 'stepId' | 'stepVersion'>
type Address = DraftAddress
export type ChoiceVariantPorts = {
  latest: (address: DraftAddress, edition: ChoiceEdition) => ChoiceVariantView | undefined
  exact: (
    address: DraftAddress,
    edition: ChoiceEdition,
    variantId: string,
  ) => ChoiceVariantView | undefined
  issue: (
    address: DraftAddress,
    edition: ChoiceEdition,
    signal: AbortSignal,
  ) => Promise<ChoiceVariantView>
}
type ChoiceSubject = ChoiceEdition & {
  kind: 'choice'
  prepareView: () => (draft: NativeDraftView, variant: ChoiceVariantView | null) => ExerciseView
  checking: () => string | undefined
}
type Published = {
  kind: 'current'
  stepKind: StepKind
  stepVersion: number
  proveForm: () => StepFailure | ChoiceSubject | undefined
}
type DraftRecord = NativeDraftView &
  Pick<Address, 'courseId' | 'stepId'> & { resetFromRevision: number | null }

export type SaveDraftPorts = {
  subject: (address: Address, signal: AbortSignal) => Promise<Published | StepFailure>
  read: (
    address: Address,
    kind: 'choice' | 'text',
  ) => NativeDraftSlot & {
    resetFromRevision?: number | null
  }
  put: (draft: DraftRecord, preserve: boolean, signal: AbortSignal) => Promise<boolean>
  publish: (courseId: string, stepId: string, revision: number) => void
  now: () => string
  variants: ChoiceVariantPorts
}

const notOpen = { kind: 'storage-unavailable', reason: 'not-open' } as const
const invalid = (...issues: ValidationIssue[]) => ({ kind: 'invalid-input', issues }) as const
const unknownValue = (path: string): ValidationIssue => ({
  path,
  reason: 'unknown-value',
  limit: null,
})

function choiceIssues(answer: ChoiceAnswer): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  if (answer.kind === 'single-choice' && answer.optionIds.length > 1)
    issues.push({ path: 'answer.optionIds', reason: 'too-large', limit: 1 })
  const seen = new Set<string>()
  for (const [index, id] of answer.optionIds.entries()) {
    const path = `answer.optionIds.${String(index)}`
    if (seen.has(id)) issues.push({ path, reason: 'duplicate', limit: null })
    seen.add(id)
  }
  return issues
}

/**
 * @param request The decoded fixture input; neither type mismatch nor limits are coerced.
 * @returns Address and form issues before opening the store or joining the course queue.
 */
export function saveDraftIssues(request: SaveDraftRequest): ValidationIssue[] {
  const issues = stepRequestIssues(request)
  issues.push(...stepNumberIssues('revision', request.revision, 0))
  if ('optionIds' in request.answer) {
    if (request.variantId !== null) {
      const variant = recordId.safeParse(request.variantId)
      if (!variant.success) issues.push(unknownValue('variantId'))
    }
    return [...issues, ...choiceIssues(request.answer)]
  }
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

function choiceRefusal(
  request: SaveDraftRequest,
  variants: ChoiceVariantPorts,
  form?: ChoiceSubject,
) {
  const { answer, variantId } = request
  if (!form) return 'optionIds' in answer ? invalid(unknownValue('answer.kind')) : undefined
  if (!('optionIds' in answer) || form.spec.form.kind !== answer.kind)
    return invalid(unknownValue('answer.kind'))
  if ((variantId !== null) !== form.spec.hasVariants) return invalid(unknownValue('variantId'))
  const variant = variantId === null ? null : variants.exact(request, form, variantId)
  if (variant === undefined) return invalid(unknownValue('variantId'))
  const shown = shownChoiceSpec(form.spec, variant)
  const ids = new Set(shown.form.options.map(({ itemId }) => itemId))
  const issues = answer.optionIds.flatMap((id, index) =>
    ids.has(id) ? [] : [unknownValue(`answer.optionIds.${String(index)}`)],
  )
  if (issues.length) return invalid(...issues)
}

function sameAnswer(left: NativeDraftView['answer'], right: NativeDraftView['answer']) {
  if (left.kind === 'text') return right.kind === 'text' && left.value === right.value
  if (left.kind !== right.kind || left.optionIds.length !== right.optionIds.length) return false
  const ids = new Set(left.optionIds)
  return right.optionIds.every((id) => ids.has(id))
}

function readChoiceDraft(request: Address, ports: SaveDraftPorts, form: ChoiceEdition) {
  const slot = ports.read(request, 'choice')
  return classifyChoiceDraft(slot, form.spec, (variantId) =>
    ports.variants.exact(request, form, variantId),
  )
}

/**
 * @param request The already admitted current fixture and whole learner input.
 * @param ports Same-opening draft slot and native deciding write.
 * @param signal Course authority through the end of dispatch.
 * @param form Published choice form, when draft contents need condition proof.
 * @returns An acknowledged change, an unchanged replay, or a refusal of the current slot.
 */
async function writeDecidingDraft(
  request: SaveDraftRequest,
  ports: SaveDraftPorts,
  signal: AbortSignal,
  form?: ChoiceEdition,
) {
  const { variantId, revision } = request
  const answer =
    'optionIds' in request.answer
      ? request.answer
      : { kind: 'text' as const, value: request.answer.value }
  const slot = form ? readChoiceDraft(request, ports, form).draft : ports.read(request, 'text')
  const current = slot.state === 'loaded' ? slot.draft : undefined
  if (current?.variantId === variantId && sameAnswer(current.answer, answer))
    return { kind: 'same', value: current } as const
  const prior = current ? current.revision : 0
  const refusal = revisionRefusal(slot, revision, prior)
  if (refusal) return refusal
  const value = await commitDraft(
    ports,
    request,
    answer,
    variantId,
    prior + 1,
    null,
    slot.state === 'failed',
    signal,
  )
  return value ? ({ kind: 'saved', value } as const) : notOpen
}

function revisionRefusal(slot: NativeDraftSlot, revision: number, prior: number) {
  if (slot.state !== 'failed' && revision !== prior)
    return slot.state === 'loaded'
      ? ({ kind: 'draft-conflict', current: slot.draft } as const)
      : invalid({ path: 'revision', reason: 'unknown-value', limit: null })
  if (prior === Number.MAX_SAFE_INTEGER)
    return invalid({ path: 'revision', reason: 'too-large', limit: Number.MAX_SAFE_INTEGER - 1 })
}

async function commitDraft(
  ports: SaveDraftPorts,
  { courseId, stepId, stepVersion }: DraftAddress,
  answer: NativeDraftView['answer'],
  variantId: string | null,
  revision: number,
  resetFromRevision: number | null,
  preserve: boolean,
  signal: AbortSignal,
) {
  const value: NativeDraftView = {
    stepVersion,
    variantId,
    answer,
    revision,
    updatedAt: ports.now(),
  }
  const record = { ...value, courseId, stepId, resetFromRevision }
  if (await ports.put(record, preserve, signal)) return value
  signal.throwIfAborted()
}

function publishDraft(ports: SaveDraftPorts, { courseId, stepId }: DraftAddress, revision: number) {
  try {
    ports.publish(courseId, stepId, revision)
  } catch {
    // An observer cannot undo this confirmed deciding row.
  }
}

/**
 * Save and reset see the same course authority, publication gate and cancellation boundary.
 * @param queue The existing course authority and opening lifetime.
 * @param ports Same-opening publication reader.
 * @param address The addressed step and its seen version.
 * @param signal The caller's lifetime until dispatch.
 * @param use The command after a current exercise has been proved.
 * @returns The admitted command result or the original typed refusal.
 */
async function inDraftScope<T>(
  queue: CourseWriteScope,
  ports: SaveDraftPorts,
  address: Address,
  signal: AbortSignal | undefined,
  use: (active: AbortSignal, form: ChoiceSubject | undefined) => T,
) {
  const outcome = await queue.within(
    address.courseId,
    async (active) => {
      const subject = await ports.subject(address, active)
      if (subject.kind !== 'current') return subject
      active.throwIfAborted()
      const form = formRefusal(address, subject)
      if (form && form.kind !== 'choice') return form
      return use(active, form)
    },
    signal,
  )
  if (outcome !== undefined) return outcome
  signal?.throwIfAborted()
  return notOpen
}

/**
 * @param queue The existing course authority and opening lifetime.
 * @param ports Same-opening publication, draft slot and native acknowledgement.
 * @returns One current-version draft command, without check, submit or progress side effects.
 */
export function createSaveDraft(queue: CourseWriteScope, ports: SaveDraftPorts) {
  return async (request: SaveDraftRequest, signal?: AbortSignal) => {
    const outcome = await inDraftScope(queue, ports, request, signal, async (active, form) => {
      const refusal = choiceRefusal(request, ports.variants, form)
      if (refusal) return refusal
      return writeDecidingDraft(request, ports, active, form)
    })
    if (outcome.kind === 'same') return { kind: 'saved', value: outcome.value } as const
    if (outcome.kind === 'saved') publishDraft(ports, request, outcome.value.revision)
    return outcome
  }
}

/**
 * @param request The decoded choice reset address and last read draft revision.
 * @returns Reset input issues before joining the ready store or reading the version.
 */
export function resetDraftIssues(request: ResetDraftRequest) {
  const issues = [
    ...stepRequestIssues(request),
    ...stepNumberIssues('revision', request.revision, 0),
  ]
  if (request.languageProfileId !== undefined) issues.push(unknownValue('languageProfileId'))
  return issues
}

async function resetChoice(
  request: ResetDraftRequest,
  form: ChoiceSubject,
  ports: SaveDraftPorts,
  signal: AbortSignal,
) {
  const { draft: slot, variant } = readChoiceDraft(request, ports, form)
  const { revision } = request
  if (slot.state === 'loaded' && slot.resetFromRevision === revision) {
    return { kind: 'reset', value: form.prepareView()(slot.draft, variant) } as const
  }
  const activeSubmissionId = form.checking()
  if (activeSubmissionId) return { kind: 'already-checking', activeSubmissionId } as const
  const prior = slot.state === 'loaded' ? slot.draft.revision : 0
  const refusal = revisionRefusal(slot, revision, prior)
  if (refusal) return refusal
  return writeReset(request, form, ports, prior + 1, slot.state === 'failed', signal)
}

/**
 * Capture the unchanged view basis before the two native writes. A refused draft write leaves
 * the previous draft's condition in force; without a draft, the latest confirmed condition is shown.
 * @param request The current published exercise and reset's replay key.
 * @param form The published choice edition and public readback projector.
 * @param ports Same-opening variant and draft writers.
 * @param nextRevision Server-assigned revision of the deciding draft.
 * @param preserve Whether the occupied draft must be preserved before replacement.
 * @param signal The held course write lifetime.
 * @returns The acknowledged reset, or a store refusal without an invalidation.
 */
async function writeReset(
  request: ResetDraftRequest,
  form: ChoiceSubject,
  ports: SaveDraftPorts,
  nextRevision: number,
  preserve: boolean,
  signal: AbortSignal,
) {
  const view = form.prepareView()
  const variant = form.spec.hasVariants ? await ports.variants.issue(request, form, signal) : null
  const answer = { kind: form.spec.form.kind, optionIds: [] }
  const saved = await commitDraft(
    ports,
    request,
    answer,
    variant?.variantId ?? null,
    nextRevision,
    request.revision,
    preserve,
    signal,
  )
  return saved
    ? ({ kind: 'reset-written', value: view(saved, variant), revision: saved.revision } as const)
    : notOpen
}

/**
 * @param queue The same course scope as saveDraft and the first read.
 * @param ports Same-opening draft and variant authority.
 * @returns A repeat-safe reset that publishes only the acknowledged draft change.
 */
export function createResetDraft(queue: CourseWriteScope, ports: SaveDraftPorts) {
  return async (request: ResetDraftRequest, signal?: AbortSignal) => {
    const outcome = await inDraftScope(queue, ports, request, signal, async (active, form) => {
      if (!form)
        return { kind: 'wrong-step-kind', stepId: request.stepId, stepKind: 'exercise' } as const
      return resetChoice(request, form, ports, active)
    })
    if (outcome.kind === 'reset-written') {
      publishDraft(ports, request, outcome.revision)
      return { kind: 'reset', value: outcome.value } as const
    }
    return outcome
  }
}
