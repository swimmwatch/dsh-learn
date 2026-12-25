import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import { STATUS } from './status-contract.ts'

const exec = promisify(execFile)
const options = { timeout: STATUS.deadlineMs - 250, maxBuffer: 16_384, windowsHide: true }
const endpointFormat = '{{json (index .Endpoints "docker").Host}}'
const unixSocket = /^unix:\/\/\/(?!\/)[^\s\p{Cc}?#]+$/u
let endpoint: string | undefined
let selection: Promise<void> | undefined

const readLocalDocker = async (file: string) => {
  const inspect = ['context', 'inspect', '--format', endpointFormat]
  const { stdout } = await exec(file, inspect, { ...options, timeout: 200 })
  const host: unknown = JSON.parse(stdout)
  if (typeof host !== 'string' || !unixSocket.test(host))
    throw new Error('Local Docker socket is unavailable')
  endpoint = host
}

export const localDockerArgs = (args: string[]) => {
  if (!endpoint) throw new Error('Local Docker socket is unavailable')
  // Pin the validated socket, not a mutable context name. --host wins in Docker CLI v29.1.3.
  return ['--host', endpoint, ...args]
}

export const dockerCall = async (file: string, args: string[]) => {
  if (!endpoint) {
    selection ??= readLocalDocker(file).finally(() => {
      selection = undefined
    })
    await selection
  }
  return (await exec(file, localDockerArgs(args), options)).stdout
}
