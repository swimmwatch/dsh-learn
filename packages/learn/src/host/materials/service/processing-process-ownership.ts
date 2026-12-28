import type { ProcessLaunch } from './processing-process-launch.ts'

export type ProcessIdentity = Readonly<{ port: number }> &
  (
    | Readonly<{ kind: 'native'; pid: number; executable: string; instance: string }>
    | Readonly<{ kind: 'container'; name: string; image: string; containerId: string }>
  )

export type ProcessExit = Readonly<{ code: number | null; signal: string | null }>
export type ProcessObservation =
  | 'absent'
  | 'unknown'
  | Readonly<{ identity: ProcessIdentity; listener: 'owned' | 'pending' | 'foreign' }>
  | Readonly<{ identity: ProcessIdentity; exit: ProcessExit }>

/** An exclusive physical directory/volume slot, held until every process using it is retired. */
export type ProcessSlot = Readonly<{
  read(): Promise<ProcessIdentity | 'empty' | 'unknown'>
  // Persist the launch fence before dispatch. A crash without an identity reads as unknown.
  begin(): Promise<void>
  save(identity: ProcessIdentity): Promise<void>
  clear(): Promise<void>
  release(): void
}>

export type ProcessStopMethod = 'terminate-handle' | 'SIGTERM' | 'stop-container'
type OwnershipPort = Readonly<{
  platform: NodeJS.Platform
  observe(identity: ProcessIdentity, signal?: AbortSignal): Promise<ProcessObservation>
  // Observe and mutate on the same pinned OS handle/immutable container ID. If this
  // cannot be done, return false. Success means exit/absence, not signal delivery.
  terminate(identity: ProcessIdentity, method: ProcessStopMethod): Promise<boolean>
}>

const validPort = (port: number) => Number.isInteger(port) && port > 0 && port <= 65_535
const present = (value: string) => value.trim().length > 0

function validIdentity(identity: ProcessIdentity): boolean {
  if (!validPort(identity.port)) return false
  if (identity.kind === 'native') {
    return (
      Number.isSafeInteger(identity.pid) &&
      identity.pid > 0 &&
      present(identity.instance) &&
      present(identity.executable)
    )
  }
  return [identity.name, identity.image, identity.containerId].every(present)
}

/**
 * Correlate immutable incarnation evidence, not just a reusable PID, port, path or name.
 * @param expected Previously validated launch or journal evidence.
 * @param actual Fresh observation of the exact target.
 * @returns Whether both identify the same incarnation.
 */
export function sameProcess(expected: ProcessIdentity, actual: ProcessIdentity): boolean {
  if (expected.port !== actual.port) return false
  if (expected.kind === 'native' && actual.kind === 'native') {
    return (
      expected.pid === actual.pid &&
      expected.executable === actual.executable &&
      expected.instance === actual.instance
    )
  }
  if (expected.kind === 'container' && actual.kind === 'container') {
    return (
      expected.name === actual.name &&
      expected.image === actual.image &&
      expected.containerId === actual.containerId
    )
  }
  return false
}

/**
 * Blank or mismatched launch reports do not become authority to contact or stop anything.
 * @param command Exact launch just dispatched by the runner.
 * @param identity Platform observation tied to that dispatch.
 * @returns Whether the platform issued usable identity evidence for this command.
 */
export function matchesLaunch(command: ProcessLaunch, identity: ProcessIdentity): boolean {
  if (!validIdentity(identity) || command.endpoint.port !== identity.port) return false
  if (command.kind === 'native' && identity.kind === 'native') {
    return command.executable === identity.executable
  }
  if (command.kind === 'container' && identity.kind === 'container') {
    return command.name === identity.name && command.image === identity.image
  }
  return false
}

/**
 * Windows termination needs a process handle, not taskkill or a numeric PID fallback.
 * @param port Process inspector and conditional termination on a pinned handle.
 * @param identity Identity from the private slot or the current launch acknowledgement.
 * @returns Whether absence of the expected incarnation is confirmed.
 */
export async function retireProcess(
  port: OwnershipPort,
  identity: ProcessIdentity,
): Promise<boolean> {
  if (!validIdentity(identity)) return false
  const observed = await port.observe(identity)
  if (observed === 'absent') return true
  if (observed === 'unknown') return false
  if (!sameProcess(identity, observed.identity)) return false
  if ('exit' in observed) return true
  const method =
    identity.kind === 'container'
      ? 'stop-container'
      : port.platform === 'win32'
        ? 'terminate-handle'
        : 'SIGTERM'
  return port.terminate(identity, method)
}

// Windows STATUS_ILLEGAL_INSTRUCTION (unsigned NTSTATUS), or the POSIX signal name.
const WINDOWS_ILLEGAL_INSTRUCTION = 0xc000001d
const POSIX_ILLEGAL_INSTRUCTION = /^SIGILL$/u

/**
 * Do not infer a requirement from potentially sensitive or misleading process output.
 * @param exit The platform's observed termination status, not a signal to send.
 * @param platform Host OS that reported the exit.
 * @returns Whether the host reported a missing-instructions termination.
 */
export function isIllegalInstruction(exit: ProcessExit, platform: NodeJS.Platform): boolean {
  if (platform !== 'win32')
    return exit.signal !== null && POSIX_ILLEGAL_INSTRUCTION.test(exit.signal)
  if (exit.code === null) return false
  return exit.code >>> 0 === WINDOWS_ILLEGAL_INSTRUCTION
}
