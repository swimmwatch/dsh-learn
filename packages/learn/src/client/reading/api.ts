import type {
  ExerciseView,
  GetProgramRequest,
  GetSourceRequest,
  GetStepRequest,
  MarkStudiedRequest,
  NativeDraftView,
  NativeStepView,
  ProgramView,
  ResetDraftRequest,
  ResolveSubmissionRequest,
  SavePanelPreferencesRequest,
  SourceView,
  SubmissionView,
  SubmitAnswerRequest,
} from 'dsh-learn/types'

import {
  COURSE_READ_ERROR,
  readRecordReason,
  type RecordReadReason,
} from '../../shared/course-read-errors.ts'
import { SHORT_ANSWER_LIMIT, singleLineAnswer } from '../../shared/fixture-text.ts'
import { LEARN_INVALID_INPUT_CODE } from '../../shared/input-limits.ts'
import { sameSource } from '../../shared/source-reference.ts'
import {
  type ChoiceRemote,
  type DraftRemote,
  GATEWAY_INTERNAL,
  type PlaceRemote,
  type PossibleCarrierFailure,
  type PreferencesRemote,
  type ProgramRemote,
  type ResumeRemote,
  type SourceRemote,
  type StepRemote,
  type StepReply,
  type StudyRemote,
} from '../host-types.ts'

export type ProgramRefreshFailure =
  | { readonly kind: 'unreadable'; readonly reason: RecordReadReason | null }
  | { readonly kind: 'retryable' | 'failed' }

export type ProgramLoadResult =
  { readonly kind: 'ready'; readonly program: ProgramView } | ProgramReadFailure

type ProgramReadFailure =
  ProgramRefreshFailure | { readonly kind: 'missing' } | { readonly kind: 'deleting' }
const MODULE_NOT_PREPARED = 'dsh-learn/module-not-prepared'

function programRefusal({
  code,
  details,
}: Extract<StepReply, { ok: false }>['error']): ProgramReadFailure | PossibleCarrierFailure {
  switch (code) {
    case GATEWAY_INTERNAL:
      return { kind: 'carrier-possible' }
    case COURSE_READ_ERROR.storageUnavailable:
      return { kind: 'retryable' }
    case COURSE_READ_ERROR.unreadable:
      return { kind: 'unreadable', reason: readRecordReason(details) }
    case COURSE_READ_ERROR.missing:
      return { kind: 'missing' }
    case COURSE_READ_ERROR.deleting:
      return { kind: 'deleting' }
    default:
      return { kind: 'failed' }
  }
}

/**
 * @param remote - Scoped program read.
 * @param request - The selected course.
 * @param signal - Request lifetime.
 * @returns Program data, an unavailable structure or an ambiguous carrier outcome, without Remote diagnostics.
 */
export async function loadProgram(
  remote: ProgramRemote['getProgram'],
  request: GetProgramRequest,
  signal: AbortSignal,
): Promise<ProgramLoadResult | PossibleCarrierFailure> {
  try {
    const reply = await remote(request, signal)
    return reply.ok ? { kind: 'ready', program: reply.value } : programRefusal(reply.error)
  } catch {
    return { kind: 'failed' }
  }
}

/**
 * @param remote - Scoped confirmed target read, using the same course refusals as the program.
 * @param courseId - The course selected by Continue.
 * @param signal - The current navigation lifetime.
 * @returns The wire destination or the existing regional course refusal.
 */
export async function loadResumeTarget(
  remote: ResumeRemote['getResumeTarget'],
  courseId: string,
  signal: AbortSignal,
) {
  try {
    const reply = await remote({ courseId }, signal)
    if (reply.ok) return reply.value
    if (reply.error.code === MODULE_NOT_PREPARED) return { kind: 'not-prepared' } as const
    return programRefusal(reply.error)
  } catch {
    return { kind: 'retryable' } as const
  }
}

export type SourceLoadResult =
  | { kind: 'ready'; source: SourceView }
  | { kind: 'retryable' | 'missing' | 'deleting' | 'diagnostic-required' | 'entity-not-found' }

/**
 * @param remote - Scoped profile preference read.
 * @param signal - Window lifetime.
 * @returns Confirmed preferences, or no usable view on refusal.
 */
export async function loadPanelPreferences(
  remote: PreferencesRemote['getPanelPreferences'],
  signal: AbortSignal,
) {
  try {
    const reply = await remote(signal)
    if (reply.ok) return reply.value
  } catch {
    // Keep the window's defaults or most recent local choice, never synthesize a write.
  }
}

/**
 * @param remote - Scoped preference writer.
 * @param request - Only the fields the learner chose.
 * @param signal - Window lifetime.
 * @returns Whether the save was acknowledged.
 */
export async function savePanelPreferences(
  remote: PreferencesRemote['savePanelPreferences'],
  request: SavePanelPreferencesRequest,
  signal: AbortSignal,
) {
  try {
    return (await remote(request, signal)).ok
  } catch {
    return false
  }
}

function detailRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function positiveDraftNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1
}

function choiceConflictAnswer(
  answer: Record<string, unknown>,
  kind: 'single-choice' | 'multiple-choice',
): NativeDraftView['answer'] | undefined {
  const { optionIds } = answer
  if (!Array.isArray(optionIds)) return
  const values: readonly unknown[] = optionIds
  if (kind === 'single-choice' && values.length > 1) return
  const ids = values.filter((id): id is string => typeof id === 'string')
  const distinct = new Set(ids)
  if (ids.length === values.length && distinct.size === ids.length) return { kind, optionIds: ids }
}

type SaveDraftRequest = Parameters<DraftRemote['saveDraft']>[0]
type DraftAddress = Omit<ResetDraftRequest, 'languageProfileId'>

function conflictAnswer(
  answer: unknown,
  kind: NativeDraftView['answer']['kind'],
): NativeDraftView['answer'] | undefined {
  if (!detailRecord(answer) || answer.kind !== kind) return
  if (kind !== 'text') return choiceConflictAnswer(answer, kind)
  if (typeof answer.value !== 'string') return
  const { value } = answer
  const length = Array.from(value).length
  if (length <= SHORT_ANSWER_LIMIT && singleLineAnswer.test(value)) return { kind: 'text', value }
}

/**
 * @param details Remote conflict details, not the native error's display text.
 * @param request Exact edition of the refused command.
 * @param kind Answer kind of the refused command.
 * @returns Only a complete, same-edition draft can authorize a learner's choice.
 */
function conflictDraft(
  details: unknown,
  request: DraftAddress,
  kind: NativeDraftView['answer']['kind'],
): NativeDraftView | undefined {
  if (!detailRecord(details) || !detailRecord(details.current)) return
  const { stepVersion } = request
  const { variantId, revision, updatedAt, answer, stepVersion: version } = details.current
  if (version !== stepVersion) return
  if (variantId !== null && typeof variantId !== 'string') return
  if (!positiveDraftNumber(revision)) return
  const parsed = conflictAnswer(answer, kind)
  if (parsed && typeof updatedAt === 'string')
    return { stepVersion, variantId, revision, updatedAt, answer: parsed }
}

function outdatedVersion(details: unknown, request: DraftAddress): number | undefined {
  if (!detailRecord(details)) return
  const { stepId, requestedVersion, currentVersion } = details
  if (stepId !== request.stepId || requestedVersion !== request.stepVersion) return
  if (positiveDraftNumber(currentVersion) && currentVersion > request.stepVersion)
    return currentVersion
}

/**
 * @param remote Native revision-scoped reset command.
 * @param request The edition and confirmed revision being reset.
 * @param kind Exercise kind of that exact edition.
 * @param signal Window lifetime.
 * @returns The confirmed empty exercise or a scoped refusal without changing the prior revision.
 */
export async function resetChoice(
  remote: ChoiceRemote['resetDraft'],
  request: ResetDraftRequest,
  kind: NativeDraftView['answer']['kind'],
  signal: AbortSignal,
) {
  try {
    const reply = await remote(request, signal)
    if (!reply.ok) return resetRefusal(reply.error, request, kind)
    if (confirmedReset(reply.value, request, kind))
      return { kind: 'reset', exercise: reply.value } as const
  } catch {
    // The same confirmed basis is still eligible for a deliberate, repeat-safe reset.
  }
  return { kind: 'blocked' } as const
}

function confirmedReset(
  { draft, spec, variant }: ExerciseView,
  request: ResetDraftRequest,
  kind: NativeDraftView['answer']['kind'],
): boolean {
  if (draft.state !== 'loaded' || spec.form.kind !== kind) return false
  const { stepVersion, revision, variantId } = draft.draft
  const confirmedVariant = variant?.variantId ?? null
  return (
    stepVersion === request.stepVersion &&
    revision > request.revision &&
    variantId === confirmedVariant
  )
}

function resetRefusal(
  { code, details }: Extract<StepReply, { ok: false }>['error'],
  request: ResetDraftRequest,
  kind: NativeDraftView['answer']['kind'],
) {
  if (
    code === 'dsh-learn/action-not-allowed' &&
    detailRecord(details) &&
    details.reason === 'already-checking' &&
    typeof details.activeSubmissionId === 'string'
  )
    return { kind: 'checking', id: details.activeSubmissionId } as const
  if (code === COURSE_READ_ERROR.unreadable && readRecordReason(details) === 'record-newer')
    return { kind: 'record-newer' } as const
  return scopedDraftRefusal(code, details, request, kind)
}

function scopedDraftRefusal(
  code: string,
  details: unknown,
  request: DraftAddress,
  kind: NativeDraftView['answer']['kind'],
) {
  if (code === 'dsh-learn/draft-conflict') {
    const current = conflictDraft(details, request, kind)
    if (current) return { kind: 'conflict', current } as const
  } else if (code === 'dsh-learn/step-version-outdated') {
    const version = outdatedVersion(details, request)
    if (version !== undefined) return { kind: 'version', version } as const
  } else if (code === COURSE_READ_ERROR.entityNotFound) {
    if (detailRecord(details) && details.entity === 'step' && details.id === request.stepId)
      return { kind: 'removed' } as const
  }
  // Unknown-store acknowledgements and domain refusals do not authorize a retry.
  return { kind: 'blocked' } as const
}

/**
 * @param remote Owner-panel draft command.
 * @param request Whole input captured at dispatch.
 * @param signal Lifetime of this invocation, not of its rendering copy.
 * @returns Confirmed revision or a safe disposition; do not infer durability from carrier errors.
 */
export async function saveDraft(
  remote: DraftRemote['saveDraft'],
  request: SaveDraftRequest,
  signal: AbortSignal,
) {
  try {
    const reply = await remote(request, signal)
    if (reply.ok) {
      const { revision, updatedAt } = reply.value
      return { kind: 'saved', revision, updatedAt } as const
    }
    const { code, details } = reply.error
    switch (code) {
      case WRITE_FAILED:
        return { kind: 'retry' } as const
      case GATEWAY_INTERNAL:
        return { kind: 'unconfirmed' } as const
      case LEARN_INVALID_INPUT_CODE:
        return { kind: 'input' } as const
      case COURSE_READ_ERROR.unreadable:
        if (readRecordReason(details) === 'record-newer') return { kind: 'record-newer' } as const
        break
    }
    return scopedDraftRefusal(code, details, request, request.answer.kind)
  } catch {
    return { kind: 'unconfirmed' } as const
  }
}

/**
 * @param remote Native submission command.
 * @param request Immutable answer bound to one persisted tab ID.
 * @param signal Window lifetime.
 * @returns Only an acknowledgement for the exact submitted ID and step.
 */
export async function sendChoice(
  remote: ChoiceRemote['submitAnswer'],
  request: SubmitAnswerRequest,
  signal: AbortSignal,
) {
  try {
    const reply = await remote(request, signal)
    if (reply.ok) return matchingSubmission(reply.value, request)
  } catch {
    // Transport failure never proves that the Host did not accept the request.
  }
}

function matchingSubmission(value: SubmissionView, request: ResolveSubmissionRequest) {
  if (value.stepId === request.stepId && value.submissionId === request.submissionId) return value
}

/**
 * @param remote Native submission read.
 * @param request The existing submission ID and exact stable step.
 * @param signal Window lifetime.
 * @returns The exact status, a definite end to recovery, or undefined if still unknown.
 */
export async function resolveChoice(
  remote: ChoiceRemote['resolveSubmission'],
  request: ResolveSubmissionRequest,
  signal: AbortSignal,
) {
  try {
    const reply = await remote(request, signal)
    if (reply.ok) return matchingSubmission(reply.value, request)
    const { code, details } = reply.error
    switch (code) {
      case LEARN_INVALID_INPUT_CODE:
        return 'invalid-id'
      case COURSE_READ_ERROR.unreadable:
        return readRecordReason(details) === 'record-newer' ? 'record-newer' : 'unreadable'
      case COURSE_READ_ERROR.missing:
      case COURSE_READ_ERROR.deleting:
      case COURSE_READ_ERROR.entityNotFound:
        return 'gone'
    }
  } catch {
    // Let explicit status or an accepted reopening retry the same ID, never submit again.
  }
}

const sourceRetry = { kind: 'retryable' } as const

function sourceRefusal(code: string): SourceLoadResult {
  switch (code) {
    case COURSE_READ_ERROR.missing:
      return { kind: 'missing' }
    case COURSE_READ_ERROR.deleting:
      return { kind: 'deleting' }
    case COURSE_READ_ERROR.diagnosticRequired:
      return { kind: 'diagnostic-required' }
    case COURSE_READ_ERROR.entityNotFound:
      return { kind: 'entity-not-found' }
    default:
      return sourceRetry
  }
}

/**
 * @param remote - Scoped generated source call.
 * @param request - Shown step address and selected complete pin.
 * @param signal - Selection lifetime.
 * @returns An exact source response or a typed recovery outcome, never Remote diagnostics.
 */
export async function loadSource(
  remote: SourceRemote['getSource'],
  request: GetSourceRequest,
  signal: AbortSignal,
): Promise<SourceLoadResult> {
  try {
    const reply = await remote(request, signal)
    if (!reply.ok) return sourceRefusal(reply.error.code)
    const source = reply.value
    return sameSource(source.ref, request.ref) ? { kind: 'ready', source } : sourceRetry
  } catch {
    return sourceRetry
  }
}

export type StepAddress = Readonly<Pick<GetStepRequest, 'courseId' | 'stepId'>>
export type StepFailure =
  | 'unavailable'
  | 'content-unavailable'
  | 'diagnostic-required'
  | 'not-prepared'
  | 'record-newer'
  | 'removed'
export type StepResult =
  | { readonly kind: 'ready'; readonly view: NativeStepView }
  | { readonly kind: 'failed'; readonly reason: StepFailure }
  | { readonly kind: 'gone'; readonly reason: 'not-found' | 'deleting' }

const stepUnavailable = { kind: 'failed', reason: 'unavailable' } as const
const WRITE_FAILED = 'dsh-learn/write-failed'

/**
 * @param error - Scoped reply error; only its public code and record reason affect recovery.
 * @returns Addressed read or mark refusal, without raw diagnostics.
 */
function stepRefusal(
  error: Extract<StepReply, { ok: false }>['error'],
): Exclude<StepResult, { kind: 'ready' }> {
  const { code, details } = error
  switch (code) {
    case COURSE_READ_ERROR.missing:
      return { kind: 'gone', reason: 'not-found' }
    case COURSE_READ_ERROR.deleting:
      return { kind: 'gone', reason: 'deleting' }
    case COURSE_READ_ERROR.unreadable:
      return {
        kind: 'failed',
        reason:
          readRecordReason(details) === 'record-newer' ? 'record-newer' : 'content-unavailable',
      }
    case COURSE_READ_ERROR.diagnosticRequired:
      return { kind: 'failed', reason: 'diagnostic-required' }
    case MODULE_NOT_PREPARED:
      return { kind: 'failed', reason: 'not-prepared' }
    case COURSE_READ_ERROR.entityNotFound:
      return { kind: 'failed', reason: 'removed' }
    default:
      return stepUnavailable
  }
}

/**
 * @param remote - Scoped step read.
 * @param address - The selected course and step.
 * @param signal - Request lifetime.
 * @returns Addressed material or a typed refusal, without Remote diagnostics.
 */
export async function loadStep(
  remote: StepRemote['getStep'],
  address: Omit<GetStepRequest, 'presentationRevision'>,
  signal: AbortSignal,
): Promise<StepResult> {
  try {
    const reply = await remote(address, signal)
    if (!reply.ok) return stepRefusal(reply.error)
    const view = reply.value
    if (view.courseId !== address.courseId || view.stepId !== address.stepId) return stepUnavailable
    if (address.stepVersion !== undefined) {
      if (view.stepVersion !== address.stepVersion || view.isCurrentVersion) return stepUnavailable
    }
    return { kind: 'ready', view }
  } catch {
    // Rejected calls do not expose Remote diagnostics to the panel.
  }
  return stepUnavailable
}

/**
 * @param remote - Scoped place writer.
 * @param address - Actually displayed opening, not merely a read or a selection.
 * @param signal - Window lifetime.
 * @returns An exact acknowledgement or an actionable refusal; unknown outcomes do not retry.
 */
export async function savePlace(
  remote: PlaceRemote['saveLastPlace'],
  address: StepAddress,
  signal: AbortSignal,
) {
  try {
    const reply = await remote(address, signal)
    if (reply.ok) {
      const { courseId, stepId } = reply.value
      if (!signal.aborted && courseId === address.courseId && stepId === address.stepId)
        return { kind: 'saved' } as const
      return
    }
    if (reply.error.code === WRITE_FAILED) return { kind: 'write-failed' } as const
    const refusal = stepRefusal(reply.error)
    if (refusal !== stepUnavailable) return refusal
  } catch {
    // Transport rejection does not revoke a write already accepted by the Host.
  }
}

/**
 * Separate a definite refusal from a lost acknowledgement. An unfamiliar error does not prove
 * that the durable write failed.
 * @param remote - Scoped native mark call.
 * @param request - Exact explicit intent; the same step remains the repeat identity.
 * @param signal - Window lifetime, not a tab or route lifetime.
 * @returns A confirmed mark, a known refusal, or an outcome that needs readback.
 */
export async function saveStudied(
  remote: StudyRemote['markStudied'],
  request: MarkStudiedRequest,
  signal: AbortSignal,
) {
  try {
    const reply = await remote(request, signal)
    if (reply.ok) {
      return reply.value.lesson.steps.some(({ stepId }) => stepId === request.stepId)
        ? ({ kind: 'saved', value: reply.value } as const)
        : ({ kind: 'unknown' } as const)
    }
    const { code } = reply.error
    if (code === WRITE_FAILED) return { kind: 'write-failed' } as const
    if (code === 'dsh-learn/step-version-outdated') return { kind: 'version' } as const
    if (code === 'dsh-learn/wrong-step-kind')
      return { kind: 'failed', reason: 'content-unavailable' } as const
    const refusal = stepRefusal(reply.error)
    if (refusal !== stepUnavailable) return refusal
  } catch {
    // Transport rejection does not undo a write already accepted by the Host.
  }
  return { kind: 'unknown' } as const
}
