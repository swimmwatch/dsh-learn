import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import type { sourceRef } from '../../authoring/index.ts'
import { isCourseId } from '../../library/index.ts'
import type {
  ExerciseView,
  GetStepRequest as StepRequest,
  StorageUnavailableReason,
  StudiedView,
  ValidationIssue,
} from '../../types.ts'
import type { locateStep } from '../model/step-navigation.ts'

type Authority = { courseId: string; changeNumber: number }
type SourceRef = ReturnType<typeof sourceRef.parse>
export type ReadBlock = { blockId: string; modelSupplement: boolean; sources: SourceRef[] } & (
  | { kind: 'text'; markdown: string }
  | { kind: 'image'; fileId: string | null; altText: string; caption: string | null }
)

export type SnapshotFailure =
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
  | {
      kind: 'content-unavailable'
      entity: 'course' | 'step-version'
      id: string
      reason: RecordReadReason | 'missing' | 'altered' | 'unreadable'
    }

type StepFailure =
  | SnapshotFailure
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'diagnostic-required'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; cleanupFailed: boolean }
  | { kind: 'entity-not-found'; entity: 'step' | 'step-version'; id: string }
  | { kind: 'module-not-prepared'; courseId: string; moduleId: string }

export type StepRead =
  | StepFailure
  | {
      kind: 'snapshot'
      authority: Authority
      courseTitle: string
      stepVersion: number
      presentationRevision: number
      current: ReturnType<typeof locateStep>
      blocks: ReadBlock[]
      studied: StudiedView | null
      exercise?: ExerciseView | undefined
    }

interface Ports<Chip, Link> {
  read: (request: StepRequest, signal?: AbortSignal) => Promise<StepRead>
  projectSource: (
    authority: Authority,
    ref: SourceRef,
    signal?: AbortSignal,
  ) => Chip | Promise<Chip>
  projectFile: (
    courseId: string,
    fileId: string,
    signal?: AbortSignal,
  ) => Link | null | Promise<Link | null>
}

/**
 * @param path Field to report for a malformed version or revision.
 * @param value Present typed number, or an omitted selector.
 * @param min The smallest edition or revision admitted for the field.
 * @returns Path-specific issues without coercing the number.
 */
export function stepNumberIssues(
  path: string,
  value: number | undefined,
  min: number,
): ValidationIssue[] {
  if (value === undefined) return []
  if (!Number.isInteger(value)) return [{ path, reason: 'not-integer', limit: null }]
  if (value < min) return [{ path, reason: 'too-small', limit: min }]
  if (!Number.isSafeInteger(value))
    return [{ path, reason: 'too-large', limit: Number.MAX_SAFE_INTEGER }]
  return []
}

/**
 * @param address The published step identity used by both step and source reads.
 * @returns Independent path-specific issues before any store admission.
 */
export function publishedStepAddressIssues(address: Pick<StepRequest, 'courseId' | 'stepId'>) {
  const { courseId, stepId } = address
  const issues: ValidationIssue[] = []
  if (!isCourseId(courseId)) issues.push({ path: 'courseId', reason: 'format', limit: null })
  if (!isCourseId(stepId)) issues.push({ path: 'stepId', reason: 'format', limit: null })
  return issues
}

/**
 * @param request The addressed published step and optional version selection.
 * @returns Issues with the identity or version selection before looking up the step.
 */
export function stepRequestIssues(request: StepRequest) {
  const { stepVersion, presentationRevision } = request
  const issues = publishedStepAddressIssues(request)
  if (presentationRevision !== undefined && stepVersion === undefined)
    issues.push({ path: 'stepVersion', reason: 'required', limit: null })
  issues.push(...stepNumberIssues('stepVersion', stepVersion, 1))
  issues.push(...stepNumberIssues('presentationRevision', presentationRevision, 0))
  return issues
}

async function projectBlock<Chip, Link>(
  { sources, ...block }: ReadBlock,
  authority: Authority,
  ports: Ports<Chip, Link>,
  signal?: AbortSignal,
) {
  const chips: Chip[] = []
  for (const ref of sources) {
    signal?.throwIfAborted()
    chips.push(await ports.projectSource(authority, ref, signal))
  }
  signal?.throwIfAborted()
  if (block.kind === 'text') return { ...block, sources: chips }
  const { fileId, ...image } = block
  if (fileId === null) return { ...image, file: null, sources: chips }
  const file = await ports.projectFile(authority.courseId, fileId, signal)
  if (file === null) return { ...image, file, fileUnavailable: true as const, sources: chips }
  return { ...image, file, sources: chips }
}

function projectStudy(studied: StudiedView | null, exercise: ExerciseView | undefined) {
  return exercise
    ? ({
        kind: 'exercise',
        completed: exercise.effective.completed,
        studied: null,
        exercise,
      } as const)
    : ({ kind: 'text', completed: studied !== null, studied, exercise: null } as const)
}

/**
 * Only the exact current presentation can advance along the current lesson; opening history takes
 * the learner back to the program instead of treating old content as the next published step.
 * @param snapshot Content and program facts captured before any block projection.
 * @param snapshot.authority Revision used when resolving proved source and file references.
 * @param snapshot.blocks Ordered content to finish before publishing the response.
 * @param snapshot.current Current placement, which can be absent for a removed step.
 * @param snapshot.courseTitle Title from the same authority as the opened step.
 * @param snapshot.stepVersion The opened content version, which may be historical.
 * @param snapshot.presentationRevision The opened presentation within that content version.
 * @param snapshot.studied The first confirmed mark, projected only for the current presentation.
 * @param snapshot.exercise The proved exercise and its separately classified draft, if applicable.
 * @param stepId Identity retained even if the step has no current placement.
 * @param ports Resolves references proved by this snapshot.
 * @param signal Bounds projection and suppresses a late result on cancellation.
 * @returns The opened step with navigation appropriate to the exact presentation.
 */
async function projectStep<Chip, Link>(
  {
    authority,
    blocks,
    current,
    courseTitle,
    stepVersion,
    presentationRevision,
    studied,
    exercise,
  }: Extract<StepRead, { kind: 'snapshot' }>,
  stepId: string,
  ports: Ports<Chip, Link>,
  signal?: AbortSignal,
) {
  const isCurrentVersion = current?.step.stepVersion === stepVersion
  const isCurrent = isCurrentVersion && current.step.presentationRevision === presentationRevision
  // A projection may hold a descriptor in this opening. Do not start siblings that could outlive a failure.
  const material: Awaited<ReturnType<typeof projectBlock<Chip, Link>>>[] = []
  for (const block of blocks) material.push(await projectBlock(block, authority, ports, signal))
  signal?.throwIfAborted()
  return {
    courseId: authority.courseId,
    courseTitle,
    stepId,
    stepVersion,
    presentationRevision,
    isCurrentVersion,
    lesson: current?.lesson ?? null,
    position: current?.position ?? null,
    next: isCurrent ? current.next : ({ kind: 'program' } as const),
    blocks: material,
    video: null,
    ...projectStudy(studied, exercise),
  } as const
}

/**
 * @param ports The published snapshot and projections of its proven source and file references.
 * @returns The owner-panel read workflow, without a write capability.
 */
export function createStepService<Chip, Link>(ports: Ports<Chip, Link>) {
  return {
    getStep: async (request: StepRequest, signal?: AbortSignal) => {
      signal?.throwIfAborted()
      const issues = stepRequestIssues(request)
      if (issues.length) return { kind: 'invalid-input', issues } as const
      const snapshot = await ports.read(request, signal)
      signal?.throwIfAborted()
      if (snapshot.kind !== 'snapshot') return snapshot
      return {
        kind: 'step',
        step: await projectStep(snapshot, request.stepId, ports, signal),
      } as const
    },
  }
}
