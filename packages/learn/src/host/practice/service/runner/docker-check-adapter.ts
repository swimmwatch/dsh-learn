import { spawn } from 'node:child_process'
import type { EventEmitter } from 'node:events'
import type { Readable } from 'node:stream'
import { finished } from 'node:stream/promises'

import type { DockerCheckDriver } from './docker-engine.ts'
import { dockerCall, localDockerArgs } from './local-docker.ts'
import { matchesOwnership, OWNERSHIP_LABELS } from './owned-objects.ts'
import { pinnedDownloadError } from './pinned-download-error.ts'
import type { Pull } from './profile-state.ts'
type CheckContainer = Parameters<DockerCheckDriver['start']>[0]
const inspectFormat =
  `{"id":{{json .Id}},"installationId":{{json (index .Config.Labels "${OWNERSHIP_LABELS.installation}")}},` +
  `"runId":{{json (index .Config.Labels "${OWNERSHIP_LABELS.run}")}},"status":{{json .State.Status}},` +
  '"running":{{json .State.Running}},"oomKilled":{{json .State.OOMKilled}},"exitCode":{{json .State.ExitCode}}'
const lifecycleFormat = ',"stopEvidence":[{{json .Path}},{{json .Args}},{{json .State.FinishedAt}}]'
export const runDockerCheckCommand = (args: string[]) => dockerCall('docker', args)
export const launchDocker = (args: string[], signal: AbortSignal) =>
  spawn('docker', localDockerArgs(args), { windowsHide: true, signal, killSignal: 'SIGKILL' })

type PullLaunch = (
  args: string[],
  signal: AbortSignal,
) => EventEmitter & { stdout: Readable; stderr: Readable }
const PULL_DIAGNOSTIC_LIMIT = 1024
const PULL_FAILURE_EXIT_CODE = 1
const disconnected =
  /^failed to connect to the docker API at [^;\r\n]+; check if the path is correct and if the daemon is running: [^\r\n]+$/u
const storageFull =
  /^failed to copy: write \/[^:\r\n]+\/ingest\/[a-f0-9]{64}\/data: no space left on device$/u
/**
 * Classify only complete diagnostics from a confirmed close. A truncated prefix or a process
 * error provides no reliable reason for the failed pull.
 * @param launch Starts the local pull with the selected pin and cancellation signal.
 * @returns A pull operation reporting only known sanitized failure reasons.
 */
export const pullPinnedImage =
  (launch: PullLaunch): Pull =>
  async ({ architecture, image }, signal) => {
    signal.throwIfAborted()
    const child = launch(['image', 'pull', `--platform=linux/${architecture}`, image], signal)
    const diagnostic: { stderr: string | null } = { stderr: '' }
    // A process error invalidates the outcome, but the operation still waits for close.
    child.on('error', () => (diagnostic.stderr = null))
    const closed = new Promise<unknown>((resolve) => child.once('close', resolve))
    child.stdout.resume()
    child.stderr.on('data', (chunk: Buffer) => {
      if (diagnostic.stderr === null) return
      // Latin-1 keeps the string length equal to the byte count without decoding split UTF-8.
      const remaining = PULL_DIAGNOSTIC_LIMIT - diagnostic.stderr.length
      diagnostic.stderr += chunk.subarray(0, remaining).toString('latin1')
    })
    const code = await closed
    const { stderr } = diagnostic
    diagnostic.stderr = null
    const confirmedClose = !signal.aborted && stderr !== null
    if (confirmedClose && code === 0) return
    const line =
      confirmedClose && code === PULL_FAILURE_EXIT_CODE && stderr.length < PULL_DIAGNOSTIC_LIMIT
        ? stderr.trimEnd()
        : ''
    if (disconnected.test(line)) throw pinnedDownloadError('docker-unavailable')
    const daemon = line.replace(/^Error response from daemon: /u, '')
    const ref = `docker.io/${image}`
    if (daemon === `failed to resolve reference "${ref}": ${ref}: not found`)
      throw pinnedDownloadError('pinned-digest-not-found')
    if (storageFull.test(daemon)) throw pinnedDownloadError('no-space')
    throw new Error('Pinned image pull failed')
  }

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
) => {
  if (!/^[a-f0-9]{64}$/u.test(expected.id) || !expected.installationId || !expected.runId) return
  // Engine can fall back to name lookup for a missing ID. Do not project an alias's state.
  const exact = `{{if eq .Id "${expected.id}"}}${inspectFormat}${lifecycleFormat}}{{end}}`
  const raw = await command(['container', 'inspect', '--format', exact, expected.id])
  if (!raw.trim()) return
  const data: unknown = JSON.parse(raw)
  if (!isRecord(data) || !ownsCheck(expected, data)) return
  const state = checkState(data)
  return { ...state, stopEvidence: data.stopEvidence }
}
