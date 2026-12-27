import { existsSync, lstatSync, readFileSync, realpathSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

import { SAMPLE_RUN_FLAG } from './layout.ts'
import { StandOperatorError } from './operator-error.ts'
import { sampleEndpoint, sampleReply, sendSampleRequest } from './sample-course-ipc.ts'

interface StandCommand {
  find(): { pid: number; sampleRun?: string } | undefined
  alive(pid: number): boolean
  owns(pid: number, run: string): boolean
  send(run: string): Promise<string>
}

function ownedSampleRun(stand: StandCommand): string {
  const target = stand.find()
  if (!target || !Number.isSafeInteger(target.pid) || target.pid <= 0 || !stand.alive(target.pid))
    throw new StandOperatorError('The disposable stand is not running.')
  if (!isSampleRun(target.sampleRun))
    throw new StandOperatorError('The running stand has no sample fixture.')
  if (!stand.owns(target.pid, target.sampleRun))
    throw new StandOperatorError('The sample fixture is not owned.')
  return target.sampleRun
}

/**
 * @param disposable Whether this is the disposable stand.
 * @param options Arguments after the command; a target override is not accepted.
 * @param stand Ownership checks and private handoff to the already-running fixture.
 * @returns A fixed operator message for a confirmed result.
 */
export async function changeSampleCourse(
  disposable: boolean,
  options: readonly string[],
  stand: StandCommand,
): Promise<string> {
  if (!disposable) throw new StandOperatorError('change-sample is only for the disposable stand')
  if (options.length > 0) throw new StandOperatorError('change-sample takes no arguments')
  const run = ownedSampleRun(stand)
  const result = await stand.send(run).catch(() => undefined)
  if (result === sampleReply.changed) return 'Sample course changed.'
  if (result === sampleReply.alreadyChanged)
    return 'Sample course was already changed; no write dispatched.'
  if (result === sampleReply.alreadyRequested)
    throw new StandOperatorError('A sample change was already requested on this start.')
  if (result === sampleReply.refused)
    throw new StandOperatorError('The sample fixture refused the change.')
  throw new StandOperatorError(
    'No confirmed sample response. Verify the course before another request.',
  )
}

/**
 * @param value A possible stand-local run identifier.
 * @returns Whether it is a run ID and not a pathname.
 */
export function isSampleRun(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length === 36 &&
    /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value)
  )
}

/**
 * @param run Launch ID, present only for a sample-enabled disposable start.
 * @returns The sample argument pair, or no arguments on an ordinary start.
 */
export function sampleRunArguments(run?: string): string[] {
  return run === undefined ? [] : [SAMPLE_RUN_FLAG, run]
}

const isPrivate = (mode: number) => (mode & 0o077) === 0

/** @param directory The expected run directory of the disposable stand. */
export function assertPrivateSampleRun(directory: string): void {
  const info = lstatSync(directory)
  if (
    !info.isDirectory() ||
    info.uid !== process.getuid?.() ||
    !isPrivate(info.mode) ||
    realpathSync(directory) !== directory
  )
    throw new StandOperatorError('The sample fixture needs a private disposable run directory.')
}

/**
 * @param directory The expected run directory, checked before reading state.
 * @param path The existing stand state file within that directory.
 * @returns The recorded runner and optional sample activation.
 */
export function readSampleState(directory: string, path: string): ReturnType<StandCommand['find']> {
  if (!existsSync(path)) return
  assertPrivateSampleRun(directory)
  const info = lstatSync(path)
  if (
    !info.isFile() ||
    info.nlink !== 1 ||
    info.uid !== process.getuid?.() ||
    !isPrivate(info.mode)
  )
    throw new StandOperatorError('The disposable stand state is not owned.')
  let state: unknown
  try {
    state = JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    throw new StandOperatorError('The disposable stand state is not readable.')
  }
  return parseSampleState(state)
}

function parseSampleState(state: unknown): ReturnType<StandCommand['find']> {
  if (!state || typeof state !== 'object' || !('pid' in state) || typeof state.pid !== 'number')
    return
  return {
    pid: state.pid,
    ...('sampleRun' in state && isSampleRun(state.sampleRun) ? { sampleRun: state.sampleRun } : {}),
  }
}

interface SampleProcessOwnership {
  pid: number
  runner: string
  root: string
  sampleRun: string
}

/**
 * @param ownership The recorded PID, exact checkout runner and disposable root, and launch ID.
 * @param commandLine Read the owned runner's argument list without inspecting its environment.
 * @returns Whether the live runner matches this checkout and this sample launch.
 */
export function ownsSampleProcess(
  ownership: SampleProcessOwnership,
  commandLine = ownedCommandLine,
): boolean {
  const { pid, runner, root, sampleRun } = ownership
  const args = commandLine(pid)?.split('\0')
  if (args === undefined) return false
  const expected = [runner, root, ...sampleRunArguments(sampleRun), '--']
  return expected.every((value, index) => args[index + 1] === value)
}

function ownedCommandLine(pid: number): string | undefined {
  if (process.platform !== 'linux') return
  const processDirectory = join('/proc', String(pid))
  try {
    if (lstatSync(processDirectory).uid === process.getuid?.())
      return readFileSync(join(processDirectory, 'cmdline'), 'utf8')
  } catch {
    // The prospective runner may have stopped since its PID was read.
    return
  }
}

/**
 * @param disposable Whether this command is stopping the disposable stand.
 * @param directory The stand-local run directory.
 * @param run Launch ID after the runner has stopped, to remove a socket left by a crash.
 */
export function removeSampleSocket(disposable: boolean, directory: string, run?: string): void {
  if (!disposable || !isSampleRun(run)) return
  const path = sampleEndpoint(directory, run)
  if (!existsSync(path)) return
  assertPrivateSampleRun(directory)
  const info = lstatSync(path)
  if (info.isSocket() && info.uid === process.getuid?.()) unlinkSync(path)
}

/**
 * @param directory The private run directory, already verified when reading the state.
 * @param run The run ID bound to the owned runner.
 * @returns The reply from one connection to the recorded fixture.
 */
export async function deliverSampleRequest(directory: string, run: string): Promise<string> {
  const path = sampleEndpoint(directory, run)
  const info = lstatSync(path)
  if (!info.isSocket() || info.uid !== process.getuid?.())
    throw new Error('Sample socket not owned')
  return sendSampleRequest(path)
}
