import { existsSync, lstatSync, readFileSync, realpathSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

import { SAMPLE_RUN_FLAG } from './layout.ts'
import { StandOperatorError } from './operator-error.ts'
import {
  sampleEndpoint,
  sampleReply,
  type SampleRequest,
  sampleRequest,
  sendSampleRequest,
} from './sample-course-ipc.ts'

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

async function requestSampleCommand(
  command: SampleRequest,
  disposable: boolean,
  options: readonly string[],
  stand: StandCommand,
) {
  if (!disposable) throw new StandOperatorError(`${command} is only for the disposable stand`)
  if (options.length > 0) throw new StandOperatorError(`${command} takes no arguments`)
  const run = ownedSampleRun(stand)
  return stand.send(run).catch(() => undefined)
}

const unconfirmed = () =>
  new StandOperatorError('No confirmed sample response. Verify the course before another request.')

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
  const result = await requestSampleCommand(sampleRequest.change, disposable, options, stand)
  if (result === sampleReply.changed) return 'Sample course changed.'
  if (result === sampleReply.alreadyChanged)
    return 'Sample course was already changed; no write dispatched.'
  if (result === sampleReply.alreadyRequested)
    throw new StandOperatorError('A sample change was already requested on this start.')
  if (result === sampleReply.refused)
    throw new StandOperatorError('The sample fixture refused the change.')
  throw unconfirmed()
}

/**
 * @param command The selected reread writer, with its own positive acknowledgement.
 * @param disposable Whether this is the disposable stand.
 * @param options Arguments after the command; a target override is not accepted.
 * @param stand Ownership checks and private handoff to the already-running fixture.
 * @returns A fixed operator message for a confirmed result.
 */
export async function rereadSampleCourse(
  command: Exclude<SampleRequest, typeof sampleRequest.change>,
  disposable: boolean,
  options: readonly string[],
  stand: StandCommand,
): Promise<string> {
  const result = await requestSampleCommand(command, disposable, options, stand)
  if (command === sampleRequest.retireSource && result === sampleReply.sourceRetired)
    return 'Reread source retired.'
  if (command === sampleRequest.publishEdition && result === sampleReply.editionPublished)
    return 'Reread edition published.'
  if (result === sampleReply.refused)
    throw new StandOperatorError('The sample fixture refused the reread command.')
  throw unconfirmed()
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
 * @param expectedPort Optional exact port required by a bound browser check.
 * @returns The recorded runner and optional sample activation.
 */
export function readSampleState(
  directory: string,
  path: string,
  expectedPort?: number,
): ReturnType<StandCommand['find']> {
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
  return parseSampleState(state, expectedPort)
}

function parseSampleState(state: unknown, expectedPort?: number): ReturnType<StandCommand['find']> {
  if (!state || typeof state !== 'object' || !('pid' in state) || typeof state.pid !== 'number')
    return
  if (expectedPort !== undefined) assertSampleStateBinding(state, state.pid, expectedPort)
  return {
    pid: state.pid,
    ...('sampleRun' in state && isSampleRun(state.sampleRun) ? { sampleRun: state.sampleRun } : {}),
  }
}

function assertSampleStateBinding(state: object, pid: number, expectedPort: number): void {
  if (!('port' in state) || state.port !== expectedPort)
    throw new StandOperatorError('The disposable sample state is not on the selected port.')
  if (!Number.isSafeInteger(pid) || pid <= 1)
    throw new StandOperatorError('The disposable sample state does not identify a runner.')
}

interface SampleProcessOwnership {
  pid: number
  runner: string
  root: string
  sampleRun?: string
  webArguments?: readonly string[]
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
  const { pid, runner, root, sampleRun, webArguments } = ownership
  if (sampleRun === undefined && webArguments === undefined) return false
  const args = commandLine(pid)?.split('\0')
  if (args === undefined) return false
  const expected = [runner, root, ...sampleRunArguments(sampleRun), '--']
  if (!expected.every((value, index) => args[index + 1] === value)) return false
  if (webArguments === undefined) return true
  // The trusted launcher forwards this exact tail to its child; no later flag may override it.
  const command = args[expected.length + 1]
  const actual = args.slice(expected.length + 2)
  return Boolean(command) && actual.join('\0') === [...webArguments, ''].join('\0')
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
 * @param request The fixed request frame for this command.
 * @returns The reply from one connection to the recorded fixture.
 */
export async function deliverSampleRequest(
  directory: string,
  run: string,
  request: SampleRequest = sampleRequest.change,
): Promise<string> {
  const path = sampleEndpoint(directory, run)
  const info = lstatSync(path)
  if (!info.isSocket() || info.uid !== process.getuid?.())
    throw new Error('Sample socket not owned')
  return sendSampleRequest(path, request)
}
