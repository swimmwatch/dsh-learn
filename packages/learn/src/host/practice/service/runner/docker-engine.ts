import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import { CHECK_PATHS, type ContainerArgs } from './container-settings.ts'
import type { ObjectInventory, OwnedObject } from './owned-objects.ts'
import { STATUS } from './status-contract.ts'

const exec = promisify(execFile)
const INFO_FORMAT =
  '{"OSType":{{json .OSType}},"Architecture":{{json .Architecture}},"ServerVersion":{{json .ServerVersion}}}'
const INFO_OPTIONS = { timeout: STATUS.deadlineMs - 250, maxBuffer: 16_384, windowsHide: true }
const VERSION = /^\d[\w.+-]{0,63}$/u
type DockerCall = (file: string, args: string[]) => Promise<string>

export type DockerCheckDriver = ObjectInventory & {
  // Return the new immutable container ID. Rejection must not leave an unrecorded container.
  create(args: ContainerArgs): Promise<string>
  // Start only this exact container; notify once at confirmed start and resolve after exit.
  start(
    container: OwnedObject & Readonly<{ kind: 'container'; runId: string }>,
    limits: { outputBytes: number; reportBytes: number },
    onStarted: () => void,
    onExited: () => void,
  ): Promise<void>
  // Success confirms the exact container is absent or stopped and cannot start late.
  stop: ObjectInventory['stop']
}
export type DockerReportDriver = Omit<DockerCheckDriver, 'create' | 'start'> & {
  // Return the new immutable container ID. Rejection must not leave an unrecorded container.
  create(args: readonly string[]): Promise<string>
  // Attach before start. Only an exact running observation can confirm private IPC.
  startCheck(
    container: Parameters<DockerCheckDriver['start']>[0],
    onStarted: (runningWithPrivateIpc?: boolean) => void,
    io: {
      stdin: Iterable<Uint8Array>
      deferredStdin?: AsyncIterable<Uint8Array>
      stdout(chunk: Uint8Array): void
      stderr(chunk: Uint8Array): void
      exited(): void
    },
  ): Promise<{ oomKilled: boolean; exitCode: number }>
}

export const REPORT_FRAME = '\n'
const CHECK_COMMAND = `tar -x -f - -C ${CHECK_PATHS.solution} || exit 90
"$@" ${CHECK_PATHS.solution}/ ${CHECK_PATHS.output}/ >&2
report=${CHECK_PATHS.output}/results.json; if [ -f "$report" ]; then printf '%s' '${REPORT_FRAME}'; cat "$report"; fi`
export const shellContainerArgs = (args: ContainerArgs, program: readonly string[]) =>
  args.slice(0, -2).concat('--interactive', '--entrypoint=/bin/sh', args.slice(-1), '-c', program)
export const reportContainerArgs = (args: ContainerArgs, runner: readonly string[]) =>
  shellContainerArgs(args, [CHECK_COMMAND, 'check', ...runner])

export const dockerCall: DockerCall = async (file, args) =>
  (await exec(file, args, INFO_OPTIONS)).stdout
export const readDockerEngine = async (run = dockerCall) => {
  try {
    const info: unknown = JSON.parse(await run('docker', ['info', '--format', INFO_FORMAT]))
    if (typeof info !== 'object' || info === null || !('OSType' in info)) return null
    const version = 'ServerVersion' in info ? info.ServerVersion : null
    return {
      os: info.OSType,
      architecture: 'Architecture' in info ? info.Architecture : null,
      version: typeof version === 'string' && VERSION.test(version) ? version : null,
    }
  } catch {
    return null
  }
}
