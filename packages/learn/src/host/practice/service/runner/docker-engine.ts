import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import { STATUS } from './status-contract.ts'

const exec = promisify(execFile)
const INFO_FORMAT =
  '{"OSType":{{json .OSType}},"Architecture":{{json .Architecture}},"ServerVersion":{{json .ServerVersion}}}'
const INFO_OPTIONS = { timeout: STATUS.deadlineMs - 250, maxBuffer: 16_384, windowsHide: true }
const VERSION = /^\d[\w.+-]{0,63}$/u

type DockerCall = (file: string, args: string[]) => Promise<string>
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
