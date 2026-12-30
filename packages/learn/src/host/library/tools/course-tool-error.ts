import {
  COURSE_CLEANUP_FAILURE,
  type CourseCleanupFailure,
  type RecordReadReason,
} from '../../../shared/course-read-errors.ts'
import { LEARN_INVALID_INPUT_CODE } from '../../../shared/input-limits.ts'
import {
  isKnowledgeBaseCheck,
  type KnowledgeBaseCheckCode,
  knowledgeBaseChecks,
} from '../../../shared/knowledge-base-checks.ts'
import type {
  EntityKind,
  MaterialUnavailableReason,
  StorageUnavailableReason,
  ValidationIssue,
} from '../../types.ts'
import { safeCourseFieldPath } from './course-requests.ts'

const MAX_ERROR = 4_000
const NATIVE_ERROR_PREFIX = 'Error: '
const REDACTED = '[redacted]'
const UUID = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/u
const MATERIAL_VERSION_NUMBER = /^[1-9]\d{0,15}$/u
const READ_FIRST = 'read authoritative state before retrying'
const SAFE_VERSION = /^\d{1,8}\.\d{1,8}\.\d{1,8}(?:-(?:alpha|beta|rc)\.\d{1,8})?$/u
const CLEANUP_FAILURES = new Map(
  Object.entries({
    'disk-full': 'Storage is full',
    'read-failed': 'Storage could not be read',
    'record-damaged': 'Owned records could not be verified',
    'record-newer': 'A compatible DSH Learn version is required',
    [COURSE_CLEANUP_FAILURE.scope]: 'The approved cleanup scope could not be verified',
    [COURSE_CLEANUP_FAILURE.storage]: 'The last storage change could not be confirmed',
    [COURSE_CLEANUP_FAILURE.stop]: 'Course activity could not be stopped',
    [COURSE_CLEANUP_FAILURE.selection]: 'The last panel selection could not be cleared',
    [COURSE_CLEANUP_FAILURE.file]: 'An owned file could not be removed',
    [COURSE_CLEANUP_FAILURE.record]: 'An owned record could not be removed',
    [COURSE_CLEANUP_FAILURE.authority]: 'The deletion decision could not be retired',
  } satisfies Record<
    CourseCleanupFailure | RecordReadReason | 'disk-full' | 'read-failed',
    string
  >),
)

type ContentFailure = {
  kind: 'content-unavailable'
  entity: EntityKind
  id: string
  reason: 'missing' | 'altered' | 'unreadable' | 'erased' | 'record-damaged' | 'record-newer'
  requiredVersion?: string
  courseBlockAcknowledged?: boolean
}
const diagnosticCheckDetail = {
  'goal-missing': 'Save the learner’s goal.',
  'learner-material-missing': 'Read at least part of a learner-provided material.',
} as const

type PreconditionCode =
  | keyof typeof diagnosticCheckDetail
  | 'main-conversation-taken'
  | 'material-in-plan'
  | KnowledgeBaseCheckCode

type CourseFailure =
  | ContentFailure
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }
  | { kind: 'entity-not-found'; entity: EntityKind; id: string }
  | {
      kind: 'material-unavailable'
      address: string
      reason: MaterialUnavailableReason
      subject?: 'material'
    }
  | {
      kind: 'precondition-failed'
      failedChecks: readonly { code: PreconditionCode }[]
    }
  | { kind: 'confirmation-unavailable'; reason: 'subagent' | 'no-live-agent' | 'no-answerer' }

type OperationConflict = {
  kind: 'operation-state-conflict'
  operationId: string
  state: 'running' | 'stopped' | 'failed' | 'done'
}

type BuildFailure =
  | {
      kind: 'preview-outdated'
      previewId: string
      reason: 'missing' | 'other-conversation' | 'basis-changed'
    }
  | {
      kind: 'processor-unavailable'
      processorId: string
      reason: 'search-model' | 'vector-store' | 'local-pair-unverified'
    }

type DurabilityFailure =
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
  | { kind: 'write-failed'; reason: 'disk-full' | 'backend-error' }
  | { kind: 'ABORTED' | 'TOOL_OUTCOME_UNKNOWN' }
type Failure =
  | DurabilityFailure
  | CourseFailure
  | BuildFailure
  | { kind: 'invalid-input'; issues: readonly ValidationIssue[] }
  | { kind: 'output-too-large' }

const safeId = (id: string) => (UUID.test(id) ? id : REDACTED)

function safeEntityId(entity: EntityKind, id: string): string {
  // Local diagnostic IDs can contain arbitrary input even when shaped like canonical IDs.
  if (entity === 'question' || entity === 'premise') return REDACTED
  if (entity !== 'material-version') return safeId(id)
  const separator = id.indexOf('/')
  if (separator < 0) return REDACTED
  const materialId = id.slice(0, separator)
  if (!UUID.test(materialId)) return REDACTED
  const version = id.slice(separator + 1)
  if (!MATERIAL_VERSION_NUMBER.test(version)) return REDACTED
  return Number.isSafeInteger(Number(version)) ? id : REDACTED
}

function safeIssues(issues: readonly ValidationIssue[]) {
  const distinct = new Map<string, ValidationIssue>()
  for (const { path, reason, limit } of issues) {
    const safePath = safeCourseFieldPath(path)
    const item = { path: safePath, reason, limit }
    distinct.set(JSON.stringify(item), item)
  }
  return [...distinct.values()]
}

function boundedIssues(issues: readonly ValidationIssue[], budget: number) {
  const visible: ValidationIssue[] = []
  for (const item of issues) {
    const pending = {
      issues: [...visible, item],
      issuesOmitted: issues.length - visible.length - 1,
    }
    if (JSON.stringify(pending).length > budget) break
    visible.push(item)
  }
  const issuesOmitted = issues.length - visible.length
  return issuesOmitted ? { issues: visible, issuesOmitted } : { issues: visible }
}

const errorLine = (code: string, problem: string, next: string) =>
  `${code}: ${problem}. Next: ${next}. Details: `

function durability(code: string, failure: DurabilityFailure) {
  switch (failure.kind) {
    case 'storage-unavailable':
      return {
        prefix: errorLine(code, 'Storage is unavailable', READ_FIRST),
        details: { reason: failure.reason },
      }
    case 'write-failed':
      return {
        prefix: errorLine(
          code,
          'The deciding write was rejected; earlier acknowledged changes remain',
          'read if an earlier part may have applied, then retry only the unapplied change',
        ),
        details: { reason: failure.reason },
      }
    default:
      return {
        prefix: errorLine(code, 'The outcome could not be confirmed', READ_FIRST),
        details: {},
      }
  }
}

function contentNext({ entity, reason, requiredVersion }: ContentFailure): string {
  if (entity === 'practice-choice') return practiceChoiceNext(reason)
  if (reason !== 'record-newer') return 'report the unavailable content without guessing'
  if (requiredVersion && SAFE_VERSION.test(requiredVersion)) {
    return `update DSH Learn to ${requiredVersion} or newer without changing the course`
  }
  return 'update DSH Learn without changing the course'
}

function unavailableContent(code: string, failure: ContentFailure) {
  const { courseBlockAcknowledged, entity, id, reason } = failure
  const prefix = courseBlockAcknowledged
    ? errorLine(
        code,
        'The course answers were saved; shared learner context is unreadable',
        'report the saved course answers and the shared readback failure without retrying the write or assuming defaults',
      )
    : errorLine(code, 'The content is unreadable', contentNext(failure))
  return { prefix, details: { entity, id: safeEntityId(entity, id), reason } }
}

const practiceChoiceNext = (reason: ContentFailure['reason']) =>
  reason === 'record-newer'
    ? 'update DSH Learn without changing the saved choice'
    : 'report the saved choice as unknown; only save a complete, explicit reply'

function cleanupMessage(reason: string | null): string | null {
  return reason === null ? null : (CLEANUP_FAILURES.get(reason) ?? 'Cleanup could not complete')
}

const iconNext = (reason: MaterialUnavailableReason) =>
  reason === 'changed-while-reading'
    ? 'retry with a stable icon file'
    : 'choose another accessible icon file'

const ENTITY_NEXT: Partial<Record<EntityKind, string>> = {
  'answer-page':
    'repeat the original read or read the confirmed course by ID; do not repeat a write',
  conversation: 'use an available chat in the current DSH profile',
  diagnostic: 'read learn_course_read:diagnostic',
  premise: 'read learn_course_read:diagnostic',
  question: 'read learn_course_read:diagnostic',
  material: 'find the material with learn_material_read:list',
  'material-version': 'find the material version with learn_material_read:list',
  operation: 'read with learn_course_read:operations without operationId',
}

function acquisitionFailure(code: string, reason: MaterialUnavailableReason, material: boolean) {
  return {
    prefix: material
      ? errorLine(
          code,
          'The material could not be acquired',
          'ask for an accessible file, link or pasted text',
        )
      : errorLine(code, 'The icon file could not be read', iconNext(reason)),
    details: { address: REDACTED, reason },
  }
}

/**
 * Keep operation-specific guidance without copying arbitrary exception detail.
 * @param code Stable precondition error identity.
 * @param failure Classified checks from the acting workflow.
 * @returns Relevant guidance and safe failed checks.
 */
function unmetPrecondition(
  code: string,
  failure: Extract<CourseFailure, { kind: 'precondition-failed' }>,
) {
  const first = failure.failedChecks[0]?.code
  if (isKnowledgeBaseCheck(first)) {
    const codes = new Set(failure.failedChecks.map(({ code }) => code))
    return {
      prefix: errorLine(
        code,
        'The knowledge base cannot be built yet',
        'resolve the failed preview checks',
      ),
      details: { failedChecks: knowledgeBaseChecks(codes) },
    }
  }
  const diagnosticChecks = failure.failedChecks.flatMap(({ code: check }) => {
    if (check !== 'goal-missing' && check !== 'learner-material-missing') return []
    return [{ code: check, detail: diagnosticCheckDetail[check], moduleIds: [], stepIds: [] }]
  })
  if (diagnosticChecks.length)
    return {
      prefix: errorLine(
        code,
        'The draft is not ready to start a diagnostic',
        'resolve the listed checks',
      ),
      details: { failedChecks: diagnosticChecks },
    }
  const inPlan = first === 'material-in-plan'
  const check = inPlan ? 'material-in-plan' : 'main-conversation-taken'
  const detail = inPlan
    ? 'Change the in-force plan to revise this material.'
    : 'offer a new chat or use the additional role'
  return {
    prefix: inPlan
      ? errorLine(
          code,
          'This material is part of the in-force plan',
          'propose a plan change instead',
        )
      : errorLine(code, 'This conversation is already main for another course', detail),
    details: { failedChecks: [{ code: check, detail, moduleIds: [], stepIds: [] }] },
  }
}

/**
 * Give the agent a safe next action without echoing private addresses or raw cleanup failures.
 * @param code Stable error identity used in the model-facing frame.
 * @param failure Classified course or material outcome, still subject to redaction.
 * @returns A bounded-vocabulary lead and allowlisted details for framing.
 */
function courseError(code: string, failure: CourseFailure) {
  switch (failure.kind) {
    case 'entity-not-found': {
      const { entity, id } = failure
      const next = ENTITY_NEXT[entity] ?? 'find the item with learn_course_read:course'
      return {
        prefix: errorLine(code, 'The requested item is unavailable', next),
        details: { entity, id: safeEntityId(entity, id) },
      }
    }
    case 'course-not-found':
      return {
        prefix: errorLine(code, 'The course was not found', 'search with learn_course_read:list'),
        details: { courseId: safeId(failure.courseId) },
      }
    case 'course-deleting': {
      const lastFailure = cleanupMessage(failure.lastFailure)
      return {
        prefix: errorLine(
          code,
          'Course deletion is pending',
          'report the pending cleanup without repeating the deletion',
        ),
        details: { courseId: safeId(failure.courseId), lastFailure },
      }
    }
    case 'content-unavailable':
      return unavailableContent(code, failure)
    case 'material-unavailable':
      return acquisitionFailure(code, failure.reason, failure.subject === 'material')
    case 'precondition-failed':
      return unmetPrecondition(code, failure)
    case 'confirmation-unavailable': {
      const next =
        failure.reason === 'subagent'
          ? 'return the decision to the parent agent'
          : 'ask the learner to use a live chat with an available answerer'
      return {
        prefix: errorLine(code, 'The confirmation question is unavailable', next),
        details: { reason: failure.reason },
      }
    }
  }
}

function operationConflict(code: string, { operationId, state }: OperationConflict) {
  return {
    prefix: errorLine(code, 'The operation is no longer available for this action', READ_FIRST),
    details: { operationId: safeId(operationId), state, executor: 'none', allowedActions: [] },
  }
}

function buildError(code: string, failure: BuildFailure) {
  if (failure.kind === 'preview-outdated')
    return {
      prefix: errorLine(
        code,
        'The knowledge-base preview is not current here',
        'call learn_preview:knowledge-base again',
      ),
      details: { previewId: safeId(failure.previewId), reason: failure.reason },
    }
  return {
    prefix: errorLine(
      code,
      'The local search pair is unavailable',
      'verify or restore the same local pair',
    ),
    details: { processorId: failure.processorId, reason: failure.reason },
  }
}

/**
 * @param code Stable native tool error code.
 * @param failure Classified error, still subject to the model-facing allowlist.
 * @returns A safe error line prefix and its typed details.
 */
function describe(code: string, failure: Failure) {
  switch (failure.kind) {
    case 'output-too-large':
      return {
        prefix: errorLine(
          code,
          'The complete answer does not fit in the tool response',
          'report the size limit without treating an incomplete answer as authority',
        ),
        details: { reason: failure.kind },
      }
    case 'invalid-input': {
      const issues = safeIssues(failure.issues)
      const count = issues.length
      const problem = count === 1 ? '1 field is wrong' : `${count.toString()} fields are wrong`
      const prefix = errorLine(code, problem, 'fix the named fields and call again')
      const remaining = MAX_ERROR - NATIVE_ERROR_PREFIX.length - prefix.length
      return { prefix, details: boundedIssues(issues, remaining) }
    }
    case 'storage-unavailable':
    case 'write-failed':
    case 'ABORTED':
    case 'TOOL_OUTCOME_UNKNOWN':
      return durability(code, failure)
    case 'preview-outdated':
    case 'processor-unavailable':
      return buildError(code, failure)
    default:
      return courseError(code, failure)
  }
}

export class CourseToolError extends Error {
  readonly code: string
  readonly details: object

  constructor(failure: Failure | OperationConflict) {
    const { kind } = failure
    let code: string
    if (kind === 'invalid-input') code = LEARN_INVALID_INPUT_CODE
    // This is a safe diagnostic for the existing tool failure, not a new preview error code.
    else if (kind === 'output-too-large') code = 'TOOL_OUTCOME_UNKNOWN'
    else if (kind === 'ABORTED' || kind === 'TOOL_OUTCOME_UNKNOWN') code = kind
    else code = `dsh-learn/${kind}`
    const { prefix, details } =
      failure.kind === 'operation-state-conflict'
        ? operationConflict(code, failure)
        : describe(code, failure)
    super(`${prefix}${JSON.stringify(details)}`)
    this.name = 'CourseToolError'
    this.code = code
    this.details = details
  }
}
