import type { CourseIcon, CourseIconFailure } from '../service/update-course.ts'
import { courseIconFormat } from './course-icon-format.ts'

const MAX_ICON_BYTES = 1024 * 1024

type AgentWithSession = { session: unknown }
type TargetIdentity = { targetKey: string }
interface NativeInfo {
  type: 'file' | 'directory' | 'other'
  version: string
  size?: number
}
interface NativeServices<Agent extends AgentWithSession, Target extends TargetIdentity> {
  workingDirectory:
    | {
        ensure(agent: Agent, signal: AbortSignal): Promise<string>
        get(session: Agent['session']): string
        host(session: Agent['session']): unknown
      }
    | undefined
  fs:
    | {
        resolve(path: string, options: { cwd: string; signal: AbortSignal }): Promise<Target>
        contains(root: Target, target: Target): boolean
        stat(target: Target, signal: AbortSignal): Promise<NativeInfo | undefined>
        readBytes(target: Target, signal: AbortSignal, maxBytes: number): Promise<Uint8Array>
      }
    | undefined
}

type MaterialFailure = Extract<CourseIconFailure, { kind: 'material-unavailable' }>
const unavailable = (address: string, reason: MaterialFailure['reason']): MaterialFailure => ({
  kind: 'material-unavailable',
  address,
  reason,
})
const invalid = (reason: 'too-large' | 'format'): CourseIconFailure => ({
  kind: 'invalid-input',
  issues: [
    { path: 'request.iconPath', reason, limit: reason === 'too-large' ? MAX_ICON_BYTES : null },
  ],
})

const nativeRefusals = new Map<string, MaterialFailure['reason']>([
  ['FS_NOT_FOUND', 'not-found'],
  ['FS_NOT_REGULAR_FILE', 'not-a-file'],
  ['FS_PERMISSION_DENIED', 'access-denied'],
  ['FS_SANDBOX_DENIED', 'access-denied'],
  ['FS_STALE_VERSION', 'changed-while-reading'],
])

function failedRead(address: string, error: unknown) {
  const code = error instanceof Error && 'code' in error ? error.code : undefined
  if (code === 'FS_TOO_LARGE') return invalid('too-large')
  const reason = typeof code === 'string' ? nativeRefusals.get(code) : undefined
  return unavailable(address, reason ?? 'unreachable')
}

/**
 * The first permitted lookup is not enough: compare the workspace identity, resolved target key,
 * and file version observed before and after the read.
 * @param services The native directory and file services from this call.
 * @param services.fs Resolves the execution-world address without falling back to the Host.
 * @param services.workingDirectory Supplies the current conversation workspace identity.
 * @param agent Trusted caller used to obtain that workspace.
 * @param address Requested path to resolve again after reading.
 * @param signal Cancellation for the same caller and read sequence.
 * @returns Bytes in a supported image format after the rechecks, or the classified refusal.
 */
async function scopedRead<Agent extends AgentWithSession, Target extends TargetIdentity>(
  { fs, workingDirectory }: RequiredNative<Agent, Target>,
  agent: Agent,
  address: string,
  signal: AbortSignal,
) {
  const cwd = await workingDirectory.ensure(agent, signal)
  const options = { cwd, signal }
  const root = await fs.resolve(cwd, options)
  const target = await fs.resolve(address, options)
  if (!fs.contains(root, target)) return unavailable(address, 'access-denied')
  const before = inspectMetadata(address, await fs.stat(target, signal))
  if (before.kind !== 'stable') return before
  if (!sameWorkspace(workingDirectory, agent.session, cwd))
    return unavailable(address, 'access-denied')
  const bytes = await fs.readBytes(target, signal, MAX_ICON_BYTES)
  const resolvedAgain = await fs.resolve(address, options)
  if (resolvedAgain.targetKey !== target.targetKey)
    return unavailable(address, 'changed-while-reading')
  const after = await fs.stat(resolvedAgain, signal)
  if (!sameVersion(before, after)) return unavailable(address, 'changed-while-reading')
  if (!sameWorkspace(workingDirectory, agent.session, cwd))
    return unavailable(address, 'access-denied')
  return classifyImage(bytes)
}

type RequiredNative<Agent extends AgentWithSession, Target extends TargetIdentity> = {
  [Key in keyof NativeServices<Agent, Target>]: NonNullable<NativeServices<Agent, Target>[Key]>
}

function sameWorkspace<Session>(
  workingDirectory: { get(session: Session): string; host(session: Session): unknown },
  session: Session,
  cwd: string,
) {
  return workingDirectory.host(session) === undefined && workingDirectory.get(session) === cwd
}

const sameVersion = (before: { version: string }, after: NativeInfo | undefined) =>
  after?.type === 'file' && before.version === after.version

function inspectMetadata(address: string, before: NativeInfo | undefined) {
  if (!before) return unavailable(address, 'not-found')
  if (before.type !== 'file') return unavailable(address, 'not-a-file')
  if (!before.version) return unavailable(address, 'changed-while-reading')
  if (before.size !== undefined && before.size > MAX_ICON_BYTES) return invalid('too-large')
  return { kind: 'stable' as const, version: before.version }
}

function classifyImage(bytes: Uint8Array) {
  if (bytes.byteLength > MAX_ICON_BYTES) return invalid('too-large')
  const format = courseIconFormat(bytes)
  return format ? { bytes, format } : invalid('format')
}

/**
 * @param services Native file and conversation-directory services obtained for this call.
 * @param agent The calling DSH agent, never caller-supplied identity.
 * @param address The exact requested path, resolved only inside the caller's native workspace.
 * @param signal The calling tool's cancellation signal.
 * @returns Stable icon bytes or a classified refusal, without writing the source.
 */
export async function readCourseIcon<Agent extends AgentWithSession, Target extends TargetIdentity>(
  services: NativeServices<Agent, Target>,
  agent: Agent | undefined,
  address: string,
  signal: AbortSignal,
): Promise<CourseIcon | CourseIconFailure> {
  signal.throwIfAborted()
  const { fs, workingDirectory } = services
  if (!agent || !fs || !workingDirectory) return unavailable(address, 'access-denied')
  try {
    // rc.4's local sandbox fences mutations, not reads. Contain the native target ourselves;
    // a selected remote workspace cannot authorize a read through this local service.
    if (workingDirectory.host(agent.session) !== undefined)
      return unavailable(address, 'access-denied')
    return await scopedRead({ fs, workingDirectory }, agent, address, signal)
  } catch (error) {
    signal.throwIfAborted()
    return failedRead(address, error)
  }
}
