import type { RecordReadReason } from '../../../shared/course-read-errors.ts'
import type {
  LearnMaterialReadTextRequest,
  StorageUnavailableReason,
  ValidationIssue,
} from '../../types.ts'
import type { MaterialTextSnapshot } from './material-ports.ts'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 50

type Request = LearnMaterialReadTextRequest
type UnavailableReason = RecordReadReason | 'erased' | 'missing' | 'altered' | 'unreadable'
type Missing = { kind: 'entity-not-found'; entity: 'material' | 'material-version'; id: string }
type CourseFailure =
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
type Placement = { kind: 'placed'; currentVersion: number | null; versions: readonly number[] }
type SnapshotRead =
  | { kind: 'readable'; value: MaterialTextSnapshot }
  | { kind: 'unavailable'; reason: UnavailableReason }

type Awaitable<T> = T | Promise<T>
export type MaterialTextReadPorts = {
  readPlacement(
    request: Pick<Request, 'courseId' | 'materialId'>,
    signal: AbortSignal,
  ): Awaitable<Placement | Missing | CourseFailure>
  readSnapshot(
    request: Pick<Request, 'courseId' | 'materialId'> & { materialVersion: number },
    signal: AbortSignal,
  ): Awaitable<SnapshotRead>
}

function integerIssue(
  value: number | undefined,
  field: string,
  min: number,
  max = Infinity,
): ValidationIssue[] {
  if (value === undefined) return []
  const path = `request.${field}`
  if (!Number.isSafeInteger(value)) return [{ path, reason: 'format', limit: null }]
  if (value < min) return [{ path, reason: 'too-small', limit: min }]
  if (value > max) return [{ path, reason: 'too-large', limit: max }]
  return []
}

/**
 * @param request The typed tool input, before consulting the repository.
 * @returns Only numeric contract violations, without the input values.
 */
export function materialPageIssues(request: Request): ValidationIssue[] {
  const { materialVersion, offset, limit } = request
  return [
    ...integerIssue(materialVersion, 'materialVersion', 1),
    ...integerIssue(offset, 'offset', 0),
    ...integerIssue(limit, 'limit', 1, MAX_LIMIT),
  ]
}

/**
 * Resolve only in the requested course and never fall back from an explicit or current version.
 * @param ports Authoritative course placement and verified result reads.
 * @param request The validated page request.
 * @param signal The calling tool's cancellation signal.
 * @returns An internal snapshot or a classified read failure; neither authorizes release.
 */
export async function readMaterialPage(
  ports: MaterialTextReadPorts,
  request: Request,
  signal: AbortSignal,
) {
  const { courseId, materialId } = request
  const address = { courseId, materialId }
  const placement = await ports.readPlacement(address, signal)
  if (placement.kind !== 'placed') return placement
  const { currentVersion, versions } = placement
  const materialVersion =
    request.materialVersion ??
    currentVersion ??
    versions.reduce((max, number) => Math.max(max, number), 0)
  if (!versions.includes(materialVersion)) {
    const id = materialVersion > 0 ? `${materialId}/${materialVersion.toString()}` : materialId
    return { kind: 'entity-not-found', entity: 'material-version', id } as const
  }
  const result = await ports.readSnapshot({ ...address, materialVersion }, signal)
  if (result.kind === 'readable') {
    if (result.value.materialId === materialId && result.value.materialVersion === materialVersion)
      return result
  }
  const reason = result.kind === 'unavailable' ? result.reason : 'altered'
  const id = `${materialId}/${materialVersion.toString()}`
  return { kind: 'content-unavailable', entity: 'material-version', id, reason } as const
}

/**
 * @param snapshot The verified result for exactly one version.
 * @param request The original validated request.
 * @returns The offset window, whose tail the framing owner can shorten without losing any gaps.
 */
export function materialPageWindow(snapshot: MaterialTextSnapshot, request: Request) {
  const { offset = 0, limit = DEFAULT_LIMIT } = request
  const { materialId, materialVersion, resultNumber, title, fragments, gaps } = snapshot
  const version = { materialId, materialVersion }
  return {
    materialVersion,
    resultNumber,
    fragments: fragments
      .slice(offset, offset + limit)
      .map(({ locator, fragmentKind, recognised, checkOriginal, text }, index) => ({
        version,
        title,
        resultNumber,
        position: offset + index,
        locator,
        fragmentKind,
        recognised,
        checkOriginal,
        text,
        // The ready-text handoff has no processor or image reference to expose.
        processingKind: null,
        imageId: null,
        foundBy: null,
      })),
    offset,
    total: fragments.length,
    gaps,
  }
}
