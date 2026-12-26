import type { ContainerArgs } from './container-settings.ts'
import { CHECK_COMMAND } from './deadline-target.ts'
import { dockerCall } from './local-docker.ts'
import type { ObjectInventory, OwnedObject } from './owned-objects.ts'
const INFO_FORMAT =
  '{"OSType":{{json .OSType}},"Architecture":{{json .Architecture}},"ServerVersion":{{json .ServerVersion}}}'
const VERSION = /^\d[\w.+-]{0,63}$/u
export const isDockerEngineVersion = (value: unknown): value is string =>
  typeof value === 'string' && VERSION.test(value)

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

export { REPORT_FRAME } from './deadline-target.ts'
export const shellContainerArgs = (args: ContainerArgs, program: readonly string[]) =>
  args.slice(0, -2).concat('--interactive', '--entrypoint=/bin/sh', args.slice(-1), '-c', program)
export const reportContainerArgs = (args: ContainerArgs, runner: readonly string[]) =>
  shellContainerArgs(args, [CHECK_COMMAND, ...runner])

export const readDockerEngine = async (run = dockerCall) => {
  try {
    const info: unknown = JSON.parse(await run('docker', ['info', '--format', INFO_FORMAT]))
    if (typeof info !== 'object' || info === null || !('OSType' in info)) return null
    const version = 'ServerVersion' in info ? info.ServerVersion : null
    return {
      os: info.OSType,
      architecture: 'Architecture' in info ? info.Architecture : null,
      version: isDockerEngineVersion(version) ? version : null,
    }
  } catch {
    return null
  }
}
