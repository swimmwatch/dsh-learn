import { recordId } from '../../../shared/record-id.ts'
import type { LearnMaterialWriteUpdateRequest, MaterialView, ValidationIssue } from '../../types.ts'
import { materialTitleIssue, type MaterialWriteOutcome } from './material-ports.ts'

export type MaterialChanges = Pick<
  LearnMaterialWriteUpdateRequest,
  'title' | 'purpose' | 'packageTransfer'
> & {
  state?: 'candidate' | 'excluded'
}
type Outcome =
  | MaterialWriteOutcome<MaterialView>
  | typeof inForce
  | ReturnType<typeof invalid>
  | {
      kind: 'entity-not-found'
      entity: 'course' | 'material'
      id: string
    }

type Scope = {
  current: Readonly<MaterialView>
  write: (changes: MaterialChanges) => Promise<boolean>
  // Ticket 18 binds validation and ordered video/link effects inside this same course scope.
  updateTranscript?: (
    video: string | undefined,
    changes: Readonly<MaterialChanges>,
  ) => Promise<Outcome>
}

export type MaterialUpdate = {
  within(
    courseId: string,
    materialId: string,
    run: (scope: Scope, active: AbortSignal) => Promise<Outcome>,
    signal?: AbortSignal,
  ): Promise<Outcome>
}

const invalid = (path: string, reason: ValidationIssue['reason']) =>
  ({ kind: 'invalid-input', issues: [{ path, reason, limit: null }] }) as const
const inForce = {
  kind: 'precondition-failed',
  failedChecks: [
    {
      code: 'material-in-plan',
      detail: 'Предложите изменение действующего плана без этого материала.',
      moduleIds: [],
      stepIds: [],
    },
  ],
} as const

function metadataIssue({
  title,
  purpose,
  excluded,
  packageTransfer,
}: LearnMaterialWriteUpdateRequest) {
  if (title !== undefined && typeof title !== 'string')
    return invalid('request.title', 'unknown-value')
  if (purpose !== undefined && !['basis', 'fact-check'].includes(purpose))
    return invalid('request.purpose', 'unknown-value')
  if (excluded !== undefined && typeof excluded !== 'boolean')
    return invalid('request.excluded', 'unknown-value')
  if (packageTransfer !== undefined && !['allowed', 'forbidden'].includes(packageTransfer))
    return invalid('request.packageTransfer', 'unknown-value')
  return materialTitleIssue(title)
}

function validate(request: LearnMaterialWriteUpdateRequest) {
  const { courseId, materialId, title, purpose, excluded, packageTransfer, transcriptOf } = request
  if (!recordId.safeParse(courseId).success) return invalid('request.courseId', 'format')
  if (!recordId.safeParse(materialId).success) return invalid('request.materialId', 'format')
  if (
    [title, purpose, excluded, packageTransfer, transcriptOf].every((field) => field === undefined)
  )
    return invalid('request', 'required')
  if (transcriptOf !== undefined) {
    if (!recordId.safeParse(transcriptOf).success)
      return invalid('request.transcriptOf', 'unknown-value')
  }
  return metadataIssue(request)
}

function participationChange(excluded: boolean | undefined, state: MaterialView['state']) {
  if (excluded === true && state !== 'excluded') return 'excluded'
  if (excluded === false && state === 'excluded') return 'candidate'
}

function changedFields(request: LearnMaterialWriteUpdateRequest, current: Readonly<MaterialView>) {
  const { title, purpose, packageTransfer, excluded } = request
  const changes: MaterialChanges = {}
  if (title !== undefined && title !== current.title) changes.title = title
  if (purpose !== undefined && purpose !== current.purpose) changes.purpose = purpose
  if (packageTransfer !== undefined && packageTransfer !== current.packageTransfer)
    changes.packageTransfer = packageTransfer
  const state = participationChange(excluded, current.state)
  if (state !== undefined) changes.state = state
  return changes
}

/**
 * @param repository The same profile's course write scope.
 * @param request The exact material address and requested metadata.
 * @param signal The calling tool's cancellation lifetime.
 * @returns The acknowledged safe view or the classified refusal.
 */
export async function updateMaterial(
  repository: MaterialUpdate,
  request: LearnMaterialWriteUpdateRequest,
  signal?: AbortSignal,
) {
  const issue = validate(request)
  if (issue) return issue
  const { courseId, materialId } = request
  const requested = { ...request }
  return repository.within(
    courseId,
    materialId,
    async ({ current, write, updateTranscript }, active) => {
      if (active.aborted) return { kind: 'ABORTED' }
      if (requested.excluded === true && current.state === 'approved') return inForce
      const changes = changedFields(requested, current)
      const linkedParticipationChanged =
        current.transcriptOf !== null && changes.state !== undefined
      if (requested.transcriptOf !== undefined || linkedParticipationChanged) {
        if (!updateTranscript) return invalid('request.transcriptOf', 'unknown-value')
        return updateTranscript(requested.transcriptOf, changes)
      }
      if (Object.keys(changes).length > 0) {
        if (!(await write(changes))) return { kind: 'ABORTED' }
      }
      // Reuse the confirmed projection; a second read must not turn a durable ACK into a refusal.
      return { kind: 'acknowledged', value: { ...current, ...changes } }
    },
    signal,
  )
}
