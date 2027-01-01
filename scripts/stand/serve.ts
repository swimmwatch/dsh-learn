/**
 * Run dsh for a stand: `node serve.ts <stand root> -- <dsh> <args...>`. It gives dsh the stand
 * environment, writes its output to a new log with the login token blanked, keeps the login
 * URL only in run/launch-url and exits with the exit code of dsh. It imports only layout.ts,
 * so the lasting stand runs a copy of both from its own root.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, openSync, readFileSync, writeFileSync, writeSync } from 'node:fs'
import { createServer, type Socket } from 'node:net'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  parseLaunchUrl,
  redactLaunchToken,
  SAMPLE_RUN_ENV,
  SAMPLE_RUN_FLAG,
  SAMPLE_VARIANT_ENV,
  standEnv,
  standLayout,
} from './layout.ts'

export const STOP_RUN_ENV = 'DSH_LEARN_STOP_RUN'
const STOP_TIMEOUT_MS = 20_000
const CHILD_DRAIN_MS = 1000

/**
 * @param value Candidate launcher run identifier.
 * @returns Whether it has the generated UUID shape.
 */
export function isStopRun(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length === 36 &&
    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/u.test(value)
  )
}

/**
 * @param directory Canonical private run directory.
 * @param run Verified launcher run.
 * @returns Local socket path.
 */
export function stopEndpoint(directory: string, run: string): string {
  return relative(process.cwd(), join(directory, `stop-${run}.sock`))
}

/**
 * @param pid Expected process.
 * @param stat Linux process snapshot.
 * @returns The live identity, when present.
 */
export function readLinuxStat(pid: number, stat: string) {
  // comm is parenthesized and may contain spaces and closing parentheses.
  const end = stat.lastIndexOf(')')
  const prefix = `${String(pid)} (`
  if (end < 0 || !stat.startsWith(prefix)) throw new Error('Invalid process snapshot')
  const fields = stat.slice(end + 2).split(' ')
  const [status, , pgrp, sid] = fields
  const birth = fields[19] // starttime is field 22; the suffix starts at field 3.
  if (status === 'Z' || status === 'X') return
  const group = Number(pgrp)
  const session = Number(sid)
  if (birth === undefined || !/^\d+$/u.test(birth)) throw new Error('Invalid process birth')
  if (!Number.isSafeInteger(group) || !Number.isSafeInteger(session))
    throw new Error('Invalid process group or session')
  return { pid, group, session, birth }
}

/**
 * @param socket One local stop connection.
 * @param length The exact run frame size.
 * @returns Its complete frame.
 */
export function readStopFrame(socket: Socket, length: number): Promise<string | undefined> {
  return new Promise((resolve) => {
    let frame = ''
    socket.setEncoding('utf8').on('data', (part: string) => {
      frame += part
      if (frame.length > length) socket.destroy()
    })
    socket.once('end', () => {
      resolve(frame.length === length ? frame : undefined)
    })
    socket.once('error', () => {
      resolve(undefined)
    })
    socket.once('close', () => {
      resolve(undefined)
    })
    socket.setTimeout(STOP_TIMEOUT_MS, () => socket.destroy())
  })
}

interface StopOwner {
  request(run: string | undefined): Promise<string | undefined>
  childClosed(): void
}

/**
 * @param run The run identifier belonging to this live launcher.
 * @param terminateGroup Signal only the launcher's own group from inside it.
 * @returns A stop request and its child-close acknowledgement boundary.
 */
export function launcherStopOwner(run: string, terminateGroup: () => void): StopOwner {
  let live = true
  let stopping = false
  const closed = Promise.withResolvers<undefined>()
  return {
    async request(requestedRun) {
      if (!live || stopping || requestedRun !== run) return
      stopping = true
      terminateGroup()
      await closed.promise
      return run
    },
    childClosed() {
      live = false
      closed.resolve(undefined)
    },
  }
}

/**
 * Bind the stop endpoint only as the detached group leader; acknowledge after the child closes.
 * @param directory - The private run directory shared with the stop command.
 * @param run - The exact launcher identity required in requests to this endpoint.
 * @returns The child-close notification and endpoint cleanup owned by this launcher.
 */
async function listenForStop(directory: string, run: string) {
  if (!isStopRun(run)) throw new Error('Invalid disposable launcher run')
  const self = readLinuxStat(process.pid, readFileSync('/proc/self/stat', 'utf8'))
  if (process.pid !== 1 || self?.group !== 1 || self.session !== 1)
    throw new Error('Disposable launcher is not PID namespace init and session leader')
  const owner = launcherStopOwner(run, () => {
    // Keep the launcher alive for child close and the reply; PID 0 is the caller's own group.
    process.on('SIGTERM', () => {})
    process.kill(0, 'SIGTERM')
  })
  const server = createServer({ allowHalfOpen: true }, (socket) => {
    async function respond() {
      const request = await readStopFrame(socket, run.length)
      if (socket.destroyed) return
      const reply = await owner.request(request)
      socket.end(reply ?? '')
    }
    void respond().catch(() => socket.destroy())
  })
  await new Promise<void>((resolve, reject) => {
    server.on('error', reject)
    server.listen(stopEndpoint(directory, run), resolve)
  })
  return () => {
    owner.childClosed()
    server.close()
  }
}

async function serve(root: string, launch: string[]): Promise<void> {
  const sampleRun = launch[0] === SAMPLE_RUN_FLAG ? launch[1] : undefined
  const [separator, command, ...args] = sampleRun === undefined ? launch : launch.slice(2)
  if (separator !== '--' || command === undefined)
    throw new Error('usage: node serve.ts <stand root> -- <dsh> <args...>')
  const layout = standLayout(root)
  for (const dir of [layout.run, layout.logs, layout.workspace]) {
    mkdirSync(dir, { recursive: true, mode: 0o700 })
  }
  const run = process.env[STOP_RUN_ENV]
  const closeStop = run === undefined ? undefined : await listenForStop(layout.run, run)
  try {
    startChild(layout, { command, args, sampleRun }, closeStop)
  } catch (error) {
    closeStop?.()
    throw error
  }
}

/**
 * Keep the usable launch URL in the private handoff; flush any partial log line before acknowledging stop.
 * @param layout - Stand-local workspace, log and run destinations.
 * @param launch - Requested child process and optional owned fixture identity.
 * @param launch.command - DSH executable selected by the launcher.
 * @param launch.args - Fixed arguments for the selected DSH profile.
 * @param launch.sampleRun - Present only when this child is allowed to serve fixture changes.
 * @param closeStop - Child-close callback owned by the disposable launcher, if listening for stop.
 */
function startChild(
  layout: ReturnType<typeof standLayout>,
  launch: { command: string; args: string[]; sampleRun: string | undefined },
  closeStop: (() => void) | undefined,
): void {
  const { command, args, sampleRun } = launch
  const sampleVariant = sampleRun === undefined ? undefined : process.env[SAMPLE_VARIANT_ENV]
  const ownedLinuxRun = process.platform === 'linux' && closeStop !== undefined
  const boundOrigin = args.slice(-5).join(' ') === '--no-open --host 127.0.0.1 --port 43180'
  const admittedVariant = ownedLinuxRun && boundOrigin ? sampleVariant : undefined
  const log = join(layout.logs, `stand-${new Date().toISOString().replaceAll(':', '-')}.log`)
  // 'wx' refuses an existing file, including a planted symlink.
  const fd = openSync(log, 'wx', 0o600)
  writeFileSync(join(layout.run, 'current-log'), `${log}\n`, { mode: 0o600 })

  const child = spawn(command, args, {
    cwd: layout.workspace,
    env: {
      ...standEnv(layout, process.env, admittedVariant),
      ...(sampleRun ? { [SAMPLE_RUN_ENV]: sampleRun } : {}),
      ...(sampleVariant === undefined ? {} : { [SAMPLE_VARIANT_ENV]: sampleVariant }),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    // eslint-disable-next-line no-restricted-syntax -- Windows starts the dsh .cmd shim only through a shell; the arguments are fixed.
    shell: process.platform === 'win32',
  })

  let pending = ''
  function write(text: string): void {
    pending += text
    const lines = pending.split('\n')
    pending = lines.pop() ?? ''
    for (const line of lines) {
      const url = parseLaunchUrl(line)
      if (url !== undefined)
        writeFileSync(join(layout.run, 'launch-url'), `${url.href}\n`, { mode: 0o600 })
      writeSync(fd, `${redactLaunchToken(line)}\n`)
    }
  }
  child.stdout.setEncoding('utf8').on('data', write)
  child.stderr.setEncoding('utf8').on('data', write)
  let drain: NodeJS.Timeout | undefined
  if (closeStop !== undefined) {
    child.once('exit', () => {
      // An escaped descendant can inherit the pipes. Once the direct child has exited, give
      // buffered output a bounded drain and close the streams so init can retire the namespace.
      drain = setTimeout(() => {
        child.stdout.destroy()
        child.stderr.destroy()
      }, CHILD_DRAIN_MS).unref()
    })
  }
  child.on('close', (code) => {
    clearTimeout(drain)
    if (pending !== '') write('\n')
    process.exitCode = code ?? 1
    closeStop?.()
  })
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [root, ...launch] = process.argv.slice(2)
  if (root === undefined) throw new Error('usage: node serve.ts <stand root> -- <dsh> <args...>')
  await serve(root, launch)
}
