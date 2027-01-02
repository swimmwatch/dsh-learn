import { spawnSync } from 'node:child_process'
import { closeSync, constants, fstatSync, openSync, readFileSync, readlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { readLinuxStat } from './serve.ts'

const EXTERNAL_CONTROLS = new Set([
  'PW_TEST_CONNECT_WS_ENDPOINT',
  'PW_TEST_CONNECT_HEADERS',
  'PW_TEST_CONNECT_EXPOSE_NETWORK',
  'PW_TEST_REPORTER',
  'PW_TEST_SOURCE_TRANSFORM',
  'PW_TEST_SOURCE_TRANSFORM_SCOPE',
  'PW_TEST_REUSE_CONTEXT',
])

/**
 * Reject ambient Playwright controls before a caller can navigate the local signed URL.
 * @param env - Environment inherited by the browser runner.
 */
export function assertLocalBrowserEnvironment(env: NodeJS.ProcessEnv): void {
  for (const key of Object.keys(env)) {
    if (EXTERNAL_CONTROLS.has(key.toUpperCase())) {
      throw new Error('External Playwright controls are not allowed for disposable stand checks')
    }
  }
}

export const RUSSIAN_DESIGN_BATCH = 'russian-design-batch'
export const RUSSIAN_READING_PORT = 43182
const RUSSIAN_DESIGN_OVERRIDE_PORTS = [43180, 43186, 43188] as const
export type RussianDesignOverridePort = (typeof RUSSIAN_DESIGN_OVERRIDE_PORTS)[number]

/**
 * The batch may use its reserved disposable port; the other Russian read paths remain fixed.
 * @param env - Browser scenario and its optional batch-only port override.
 * @returns The single loopback port expected for this run.
 */
export function russianReadingPort(env: NodeJS.ProcessEnv) {
  if (env.DSH_LEARN_STEP6_CONTINUE_READING !== RUSSIAN_DESIGN_BATCH) return RUSSIAN_READING_PORT
  const override = env.DSH_LEARN_RUSSIAN_DESIGN_PORT
  if (override === undefined) return RUSSIAN_READING_PORT
  const port = RUSSIAN_DESIGN_OVERRIDE_PORTS.find((allowed) => String(allowed) === override)
  if (port === undefined)
    throw new Error(
      `The Russian design batch port override must be exactly ${RUSSIAN_DESIGN_OVERRIDE_PORTS.join(' or ')}`,
    )
  return port
}

/**
 * Count socket rows as well as identified PIDs so an unreported owner cannot hide another listener.
 * @param snapshot - Headerless TCP listener rows for the reserved design port.
 * @param port - Reserved port selected by the batch guard.
 * @returns The single identified loopback listener PID.
 */
export function russianDesignListenerPid(
  snapshot: string,
  port: ReturnType<typeof russianReadingPort>,
): number {
  const rows = snapshot.trim().split('\n')
  const [row] = rows
  const refused = () => new Error('Expected exactly one identified loopback design listener')
  if (rows.length !== 1 || !row) throw refused()
  const [state, , , endpoint] = row.split(/\s+/u)
  if (state !== 'LISTEN' || endpoint !== `127.0.0.1:${String(port)}`) throw refused()
  const owners = [...row.matchAll(/\bpid=(\d+)\b/gu)]
  const pid = Number(owners[0]?.[1])
  if (owners.length !== 1 || !Number.isSafeInteger(pid) || pid <= 1) throw refused()
  return pid
}

/**
 * Keep bounded diagnostic detail, without signed URLs, headers or opaque values.
 * @param text - Browser diagnostic text.
 * @param privateValues - Values parsed privately from the signed navigation.
 * @returns Redacted diagnostic text suitable for evidence.
 */
export function redactBrowserDetail(text: string, privateValues: readonly string[]): string {
  return redactStandEvidence(text, privateValues).slice(0, 1000)
}

/**
 * @param text - Complete owned command output, before writing any artifact.
 * @param privateValues - Known private values from the same run.
 * @returns Untruncated evidence with sensitive values removed.
 */
export function redactStandEvidence(text: string, privateValues: readonly string[]): string {
  let detail = text
  for (const value of privateValues) {
    for (const form of new Set([value, encodeURIComponent(value)])) {
      if (form) detail = detail.replaceAll(form, '[private]')
    }
  }
  return detail
    .replace(/\b(?:https?|wss?|file):\/\/[^\s"'<>]+/giu, '[url]')
    .replace(
      /\b(?:set-cookie|cookie|authorization|api[-_ ]?key|token|password)["']?\s*[:=][^\r\n]*/giu,
      '[credential]',
    )
    .replace(/\bbearer\s+\S+/giu, '[credential]')
    .replace(/[\w+-]{32,}/gu, '[opaque]')
}

/**
 * Retain the error summary and stack frames, not Playwright's raw call log or causes.
 * @param error - Error received from the browser or test runner.
 * @param privateValues - Values parsed privately from the signed navigation.
 * @returns Redacted diagnostic summary and stack frames.
 */
export function browserErrorDetail(error: unknown, privateValues: readonly string[]): string {
  if (!(error instanceof Error)) return 'Non-Error browser failure'
  const firstLine = error.message.split('\n')[0] ?? ''
  const frames = (error.stack ?? '')
    .split('\n')
    .filter((line) => line.trimStart().startsWith('at '))
  return redactBrowserDetail(
    [`${error.name}: ${firstLine}`, ...frames.slice(0, 5)].join('\n'),
    privateValues,
  )
}

const OBSERVATION_HOST = '127.0.0.1'
const OBSERVATION_PORT = 43184
const observationEndpoint = `${OBSERVATION_HOST}:${String(OBSERVATION_PORT)}`

interface ObservationEvidence {
  uid: number | undefined
  readState(run: string): string
  readProcess(pid: number): { stat: string; status: string; cwd: string }
  readLauncherArgs(pid: number): string
  readListener(): string
  readSocket(pid: number, fd: number): string
}

function bindingRefusal(): Error {
  return new Error('Cannot prove the owned DSL-83 observation listener')
}

function privateObservationState(run: string): string {
  const uid = process.getuid?.()
  const dir = openSync(run, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)
  try {
    const info = fstatSync(dir)
    const pinned = join('/proc/self/fd', String(dir))
    if (info.uid !== uid || (info.mode & 0o077) !== 0 || readlinkSync(pinned) !== run)
      throw bindingRefusal()
    const flags = constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK
    const fd = openSync(join(pinned, 'state.json'), flags)
    try {
      const state = fstatSync(fd)
      if (!state.isFile() || state.nlink !== 1 || state.uid !== uid || (state.mode & 0o077) !== 0)
        throw bindingRefusal()
      return readFileSync(fd, 'utf8')
    } finally {
      closeSync(fd)
    }
  } finally {
    closeSync(dir)
  }
}

function listenerSnapshot(): string {
  const result = spawnSync('ss', ['-HOltnpe', `sport = :${String(OBSERVATION_PORT)}`], {
    encoding: 'utf8',
    timeout: 5000,
  })
  if (result.status !== 0) throw bindingRefusal()
  return result.stdout
}

const procPath = (pid: number) => join('/proc', String(pid))

const linuxObservation: ObservationEvidence = {
  uid: process.platform === 'linux' ? process.getuid?.() : undefined,
  readState: privateObservationState,
  readProcess(pid) {
    const dir = procPath(pid)
    return {
      stat: readFileSync(join(dir, 'stat'), 'utf8'),
      status: readFileSync(join(dir, 'status'), 'utf8'),
      cwd: readlinkSync(join(dir, 'cwd')),
    }
  },
  readLauncherArgs: (pid) => readFileSync(join(procPath(pid), 'cmdline'), 'utf8'),
  readListener: listenerSnapshot,
  readSocket: (pid, fd) => readlinkSync(join(procPath(pid), 'fd', String(fd))),
}

function observationPid(raw: string): number {
  const state: unknown = JSON.parse(raw)
  if (typeof state !== 'object' || state === null || !('pid' in state) || !('port' in state))
    throw bindingRefusal()
  if (typeof state.pid !== 'number' || !Number.isSafeInteger(state.pid) || state.pid <= 1)
    throw bindingRefusal()
  if (state.port !== OBSERVATION_PORT) throw bindingRefusal()
  return state.pid
}

function observationListener(raw: string) {
  const lines = raw.trim().split('\n')
  const line = lines[0]
  if (lines.length !== 1 || !line) throw bindingRefusal()
  const [state, , , endpoint] = line.split(/\s+/u)
  if (state !== 'LISTEN' || endpoint !== observationEndpoint) throw bindingRefusal()
  return identifiedSocket(line)
}

function identifiedSocket(line: string) {
  const owners = [...line.matchAll(/\bpid=(\d+),fd=(\d+)\b/gu)]
  const [owner] = owners
  const inodes = [...line.matchAll(/\bino:(\d+)\b/gu)]
  const inode = inodes[0]?.[1]
  const pid = Number(owner?.[1])
  const fd = Number(owner?.[2])
  if (owners.length !== 1 || inodes.length !== 1 || inode === undefined) throw bindingRefusal()
  if (!Number.isSafeInteger(pid) || pid <= 1 || !Number.isSafeInteger(fd)) throw bindingRefusal()
  return { pid, fd, inode }
}

function observationProcess(io: ObservationEvidence, pid: number, workspace: string) {
  const snapshot = io.readProcess(pid)
  const ids = /^Uid:[\t ]+(\d+)[\t ]+(\d+)[\t ]+(\d+)[\t ]+(\d+)[\t ]*$/mu.exec(snapshot.status)
  const parent = Number(/^PPid:[\t ]+(\d+)[\t ]*$/mu.exec(snapshot.status)?.[1])
  const identity = readLinuxStat(pid, snapshot.stat)
  if (!identity || !Number.isSafeInteger(parent) || snapshot.cwd !== workspace)
    throw bindingRefusal()
  const unexpectedUid = ids?.slice(1).some((uid) => uid !== String(io.uid))
  if (!ids || unexpectedUid) throw bindingRefusal()
  return { ...identity, parent }
}

function verifyLauncherArgs(raw: string, stand: string) {
  if (!raw.endsWith('\0')) throw bindingRefusal()
  const [, runner, root, separator, command, ...args] = raw.slice(0, -1).split('\0')
  const expectedRunner = resolve(stand, '..', '..', 'scripts', 'stand', 'serve.ts')
  if (runner !== expectedRunner || root !== stand || separator !== '--' || !command)
    throw bindingRefusal()
  const endpointArgs = ['--host', OBSERVATION_HOST, '--port', String(OBSERVATION_PORT)]
  if (args.slice(-4).join('\0') !== endpointArgs.join('\0')) throw bindingRefusal()
  if (args.slice(0, -4).some((arg) => /^--(?:host|port)(?:=|$)/u.test(arg))) throw bindingRefusal()
}

function observationBinding(stand: string, io: ObservationEvidence) {
  const workspace = join(stand, 'workspace')
  const pid = observationPid(io.readState(join(stand, 'run')))
  const launcher = observationProcess(io, pid, workspace)
  if (launcher.group !== pid || launcher.session !== pid) throw bindingRefusal()
  const listener = observationListener(io.readListener())
  const child = observationProcess(io, listener.pid, workspace)
  if (child.parent !== pid || child.group !== pid || child.session !== pid) throw bindingRefusal()
  verifyLauncherArgs(io.readLauncherArgs(pid), stand)
  if (io.readSocket(listener.pid, listener.fd) !== `socket:[${listener.inode}]`)
    throw bindingRefusal()
  return JSON.stringify({ launcher, child, listener })
}

/**
 * Prove the existing disposable listener before the caller reads the private URL, not permission to stop it.
 * @param stand The ordinary runner's canonical checkout-local stand root.
 * @param io Read-only evidence sources, substituted by offline tests.
 * @returns A check for the private URL's exact origin and the same binding just before navigation.
 */
export function prepareDsl83Observation(stand: string, io = linuxObservation): (url: URL) => void {
  const binding = readStableBinding()
  return (url) => {
    if (url.origin !== `http://${observationEndpoint}` || url.username || url.password)
      throw new Error('Launch file origin is not allowed for DSL-83 observation')
    if (readStableBinding() !== binding) throw bindingRefusal()
  }

  function readStableBinding(): string {
    try {
      if (io.uid === undefined) throw bindingRefusal()
      const first = observationBinding(stand, io)
      if (observationBinding(stand, io) === first) return first
    } catch {
      // Do not surface system output, arguments, or paths on refusal.
    }
    throw bindingRefusal()
  }
}
