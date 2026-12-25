import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import { STATUS } from './status-contract.ts'

const exec = promisify(execFile)
const options = { timeout: STATUS.deadlineMs - 250, maxBuffer: 16_384, windowsHide: true }
const endpointFormat = '{{json (index .Endpoints "docker").Host}}'
const unixSocket = /^unix:\/\/\/(?!\/)[^\s\p{Cc}?#]+$/u
let endpoint: string | undefined
let selection: Promise<void> | undefined

const prepareLocalDocker = (read: (args: string[]) => Promise<string>) => {
  if (endpoint) return Promise.resolve()
  selection ??= read(['context', 'inspect', '--format', endpointFormat])
    .then((raw) => {
      const host: unknown = JSON.parse(raw)
      if (typeof host !== 'string' || !unixSocket.test(host))
        throw new Error('Local Docker socket is unavailable')
      endpoint = host
    })
    .finally(() => {
      selection = undefined
    })
  return selection
}

export const localDockerArgs = (args: string[]) => {
  if (!endpoint) throw new Error('Local Docker socket is unavailable')
  // Pin the validated socket, not a mutable context name. --host wins in Docker CLI v29.1.3.
  return ['--host', endpoint, ...args]
}

export const dockerCall = async (file: string, args: string[]) => {
  await prepareLocalDocker(
    async (inspect) => (await exec(file, inspect, { ...options, timeout: 200 })).stdout,
  )
  return (await exec(file, localDockerArgs(args), options)).stdout
}
