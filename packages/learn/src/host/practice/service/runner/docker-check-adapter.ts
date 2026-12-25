import { spawn } from 'node:child_process'
import type { Readable } from 'node:stream'
import { finished } from 'node:stream/promises'

import { dockerCall, type DockerCheckDriver } from './docker-engine.ts'
import { matchesOwnership } from './owned-objects.ts'
type CheckContainer = Parameters<DockerCheckDriver['start']>[0]
const inspectFormat =
  '{"id":{{json .Id}},"installationId":{{json (index .Config.Labels "dsh-learn.installation")}},' +
  '"runId":{{json (index .Config.Labels "dsh-learn.run")}},"status":{{json .State.Status}},' +
  '"running":{{json .State.Running}},"oomKilled":{{json .State.OOMKilled}},"exitCode":{{json .State.ExitCode}},' +
  '"ipcMode":{{json .HostConfig.IpcMode}}}'
export const runDockerCheckCommand = (args: string[]) => dockerCall('docker', args)
export const launchDocker = (args: string[], signal: AbortSignal) =>
  spawn('docker', args, { windowsHide: true, signal, killSignal: 'SIGKILL' })
export const collectPipe = (
  pipe: Readable,
  collect: (bytes: Uint8Array) => void,
  signal: AbortSignal,
) => finished(pipe.on('data', collect), { signal })
const ownsCheck = (expected: CheckContainer, data: object) =>
  'id' in data &&
  typeof data.id === 'string' &&
  'installationId' in data &&
  'runId' in data &&
  typeof data.runId === 'string' &&
  matchesOwnership(expected, {
    kind: 'container',
    id: data.id,
    runId: data.runId,
    installationId: typeof data.installationId === 'string' ? data.installationId : undefined,
  })
const isCheckStatus = (status: unknown) =>
  status === 'created' || status === 'running' || status === 'exited'
// Engine inspect reports State separately from HostConfig, which is not runtime proof.
const checkState = (data: object) => {
  if (
    !('status' in data) ||
    !isCheckStatus(data.status) ||
    !('running' in data) ||
    data.running !== (data.status === 'running') ||
    !('oomKilled' in data) ||
    typeof data.oomKilled !== 'boolean' ||
    !('exitCode' in data) ||
    typeof data.exitCode !== 'number' ||
    !Number.isSafeInteger(data.exitCode)
  )
    throw new Error('Invalid Docker check state')
  return {
    status: data.status,
    running: data.running,
    oomKilled: data.oomKilled,
    exitCode: data.exitCode,
  }
}

export const observeDockerCheck = async (
  expected: CheckContainer,
  command = runDockerCheckCommand,
) => {
  if (!/^[a-f0-9]{64}$/u.test(expected.id) || !expected.installationId || !expected.runId) return
  // Engine can fall back to name lookup for a missing ID. Do not project an alias's state.
  const exact = `{{if eq .Id "${expected.id}"}}${inspectFormat}{{end}}`
  const raw = await command(['container', 'inspect', '--format', exact, expected.id])
  if (!raw.trim()) return
  const data: unknown = JSON.parse(raw)
  if (typeof data !== 'object' || data === null || !ownsCheck(expected, data)) return
  return { ...checkState(data), ipcMode: 'ipcMode' in data ? data.ipcMode : undefined }
}
