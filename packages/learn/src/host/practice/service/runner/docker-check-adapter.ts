import { spawn } from 'node:child_process'
import type { Readable } from 'node:stream'
import { finished } from 'node:stream/promises'

import { inspectExposure, inspectExposureFormat } from './docker-check-inspect-evidence.ts'
import type { DockerCheckDriver } from './docker-engine.ts'
import { dockerCall, localDockerArgs } from './local-docker.ts'
import { matchesOwnership, OWNERSHIP_LABELS } from './owned-objects.ts'
type CheckContainer = Parameters<DockerCheckDriver['start']>[0]
const inspectFormat =
  `{"id":{{json .Id}},"installationId":{{json (index .Config.Labels "${OWNERSHIP_LABELS.installation}")}},` +
  `"runId":{{json (index .Config.Labels "${OWNERSHIP_LABELS.run}")}},"status":{{json .State.Status}},` +
  '"running":{{json .State.Running}},"oomKilled":{{json .State.OOMKilled}},"exitCode":{{json .State.ExitCode}}'
const lifecycleFormat =
  ',"ipcMode":{{json .HostConfig.IpcMode}},' +
  '"stopEvidence":[{{json .Path}},{{json .Args}},{{json .State.FinishedAt}}]'
export const runDockerCheckCommand = (args: string[]) => dockerCall('docker', args)
export const launchDocker = (args: string[], signal: AbortSignal) =>
  spawn('docker', localDockerArgs(args), { windowsHide: true, signal, killSignal: 'SIGKILL' })
export const collectPipe = (
  pipe: Readable,
  collect: (bytes: Uint8Array) => void,
  signal: AbortSignal,
) => finished(pipe.on('data', collect), { signal })
const ownsCheck = (expected: CheckContainer, data: Record<string, unknown>) =>
  typeof data.id === 'string' &&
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
const checkState = (data: Record<string, unknown>) => {
  const { status, running, oomKilled, exitCode } = data
  if (
    !isCheckStatus(status) ||
    running !== (status === 'running') ||
    typeof oomKilled !== 'boolean' ||
    typeof exitCode !== 'number' ||
    !Number.isSafeInteger(exitCode)
  )
    throw new Error('Invalid Docker check state')
  return { status, running, oomKilled, exitCode }
}
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

export const observeDockerCheck = async (
  expected: CheckContainer,
  command = runDockerCheckCommand,
  proof = false,
) => {
  if (!/^[a-f0-9]{64}$/u.test(expected.id) || !expected.installationId || !expected.runId) return
  // Engine can fall back to name lookup for a missing ID. Do not project an alias's state.
  const fields = proof ? inspectExposureFormat : lifecycleFormat
  const exact = `{{if eq .Id "${expected.id}"}}${inspectFormat}${fields}}}{{end}}`
  const raw = await command(['container', 'inspect', '--format', exact, expected.id])
  if (!raw.trim()) return
  const data: unknown = JSON.parse(raw)
  if (!isRecord(data) || !ownsCheck(expected, data)) return
  const state = checkState(data)
  const { ipcMode, stopEvidence } = data
  return { ...state, ipcMode, stopEvidence, ...inspectExposure(proof, state, data) }
}
