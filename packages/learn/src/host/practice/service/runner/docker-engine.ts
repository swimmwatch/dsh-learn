import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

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
  create(args: readonly string[]): Promise<string>
  // Start only this exact container; notify once at confirmed start and resolve after exit.
  start(
    container: OwnedObject & Readonly<{ kind: 'container'; runId: string }>,
    limits: { outputBytes: number; reportBytes: number },
    onStarted: () => void,
  ): Promise<void>
  // Success confirms the exact container is absent or stopped and cannot start late.
  stop: ObjectInventory['stop']
}

const call: DockerCall = async (file, args) => (await exec(file, args, INFO_OPTIONS)).stdout
export const readDockerEngine = async (run = call) => {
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
