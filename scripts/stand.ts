/**
 * Isolated DSH test stand: `node scripts/stand.ts start|stop|reset|status [--port N]`.
 * Everything lives under .local/stand; the owner's Harness home is never used.
 */
import { spawn, spawnSync } from 'node:child_process'
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createServer } from 'node:net'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

import {
  assertIsolated,
  BETTER_SIDEBAR_SPEC,
  DEFAULT_PORT,
  DSH_VERSION,
  findForbiddenReferences,
  parseLaunchUrl,
  STAND_PROFILE,
  standEnv,
  standLayout,
} from './stand/layout.ts'

const repo = fileURLToPath(new URL('../', import.meta.url))
const layout = standLayout(join(repo, '.local', 'stand'))
const env = standEnv(layout, process.env)
const statePath = join(layout.run, 'state.json')
const launchUrlPath = join(layout.run, 'launch-url')
const dsh = process.env.DSH_LEARN_DSH ?? 'dsh'
const isWindows = process.platform === 'win32'

interface State {
  pid: number
  port: number
  log: string
}

const real = (path: string): string => (existsSync(path) ? realpathSync(path) : path)
// The owner's default home and whatever home the launching Harness exported.
const forbidden = [
  ...new Set(
    [join(homedir(), '.dsh'), process.env.DSH_HOME]
      .filter((path): path is string => path !== undefined && path !== '')
      .flatMap((path) => [path, real(path)]),
  ),
]

function run(command: string, args: string[], options: { cwd: string; stand: boolean }): string {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    env: options.stand ? env : process.env,
    encoding: 'utf8',
    // eslint-disable-next-line no-restricted-syntax -- Windows starts the pnpm and dsh .cmd shims only through a shell; the arguments are fixed.
    shell: isWindows,
  })
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed:\n${result.stderr || result.stdout}`)
  }
  return result.stdout
}

function readState(): State | undefined {
  return existsSync(statePath) ? (JSON.parse(readFileSync(statePath, 'utf8')) as State) : undefined
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

// shortcut: process ownership is proven through /proc on Linux only; other systems trust
// the state file. Upgrade when the stand runs outside Linux.
function standPids(): number[] {
  if (process.platform !== 'linux') return []
  const marker = `\0DSH_HOME=${layout.home}\0`
  return readdirSync('/proc')
    .filter((entry) => /^\d+$/.test(entry))
    .filter((pid) => {
      try {
        return `\0${readFileSync(`/proc/${pid}/environ`, 'latin1')}`.includes(marker)
      } catch {
        return false
      }
    })
    .map(Number)
}

async function portFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createServer()
    server.once('error', () => {
      resolve(false)
    })
    server.listen(port, '127.0.0.1', () => {
      server.close(() => {
        resolve(true)
      })
    })
  })
}

function preflight(): void {
  assertIsolated(layout, env, forbidden)
  const version = run(dsh, ['--version'], { cwd: layout.workspace, stand: true }).trim()
  if (!version.includes(DSH_VERSION)) throw new Error(`dsh ${DSH_VERSION} required, got ${version}`)
}

function install(): void {
  run('pnpm', ['run', 'build'], { cwd: repo, stand: false })
  rmSync(layout.packages, { recursive: true, force: true })
  mkdirSync(layout.packages, { recursive: true })
  run('pnpm', ['pack', '--pack-destination', layout.packages], { cwd: repo, stand: false })
  const archive = readdirSync(layout.packages).find((file) => file.endsWith('.tgz'))
  if (archive === undefined) throw new Error('pnpm pack produced no archive')
  const archivePath = join(layout.packages, archive)
  run(dsh, ['plugin', '--profile', STAND_PROFILE, 'add', BETTER_SIDEBAR_SPEC, archivePath], {
    cwd: layout.workspace,
    stand: true,
  })
  const dump = run(dsh, ['--profile', STAND_PROFILE, '--dump-config'], {
    cwd: layout.workspace,
    stand: true,
  })
  writeFileSync(join(layout.run, 'dump-config.yml'), dump, { mode: 0o600 })
  const hits = findForbiddenReferences(dump, forbidden)
  if (hits.length > 0)
    throw new Error(`composed configuration reaches a forbidden root:\n${hits.join('\n')}`)
}

async function start(port: number): Promise<void> {
  const state = readState()
  if (state && alive(state.pid))
    throw new Error(`stand already running on port ${String(state.port)}`)
  for (const dir of Object.values(layout)) mkdirSync(dir, { recursive: true, mode: 0o700 })
  preflight()
  if (!(await portFree(port))) throw new Error(`port ${String(port)} is in use`)
  install()
  const log = join(layout.logs, `stand-${new Date().toISOString().replaceAll(':', '-')}.log`)
  // 'wx' refuses an existing file, including a planted symlink.
  const fd = openSync(log, 'wx', 0o600)
  const child = spawn(dsh, ['--profile', STAND_PROFILE, '--no-open', '--port', String(port)], {
    cwd: layout.workspace,
    env,
    detached: true,
    stdio: ['ignore', fd, fd],
    // eslint-disable-next-line no-restricted-syntax -- Windows starts the pnpm and dsh .cmd shims only through a shell; the arguments are fixed.
    shell: isWindows,
  })
  closeSync(fd)
  child.unref()
  if (child.pid === undefined) throw new Error('dsh did not start')
  writeFileSync(statePath, JSON.stringify({ pid: child.pid, port, log }), { mode: 0o600 })
  for (let waited = 0; waited < 180; waited += 1) {
    const url = parseLaunchUrl(readFileSync(log, 'utf8'))
    if (url) {
      writeFileSync(launchUrlPath, `${url.href}\n`, { mode: 0o600 })
      console.log(`stand ready: http://127.0.0.1:${String(port)}/ (pid ${String(child.pid)})`)
      console.log(`launch URL with token: ${launchUrlPath}`)
      return
    }
    if (!alive(child.pid)) throw new Error(`dsh exited during startup; see ${log}`)
    await sleep(1000)
  }
  throw new Error(`dsh did not report readiness; see ${log}`)
}

async function waitGone(pids: () => number[], seconds: number): Promise<boolean> {
  for (let waited = 0; waited < seconds * 4; waited += 1) {
    if (pids().length === 0) return true
    await sleep(250)
  }
  return pids().length === 0
}

async function stopRecorded(state: State): Promise<void> {
  if (!alive(state.pid)) return
  if (process.platform === 'linux' && !standPids().includes(state.pid)) {
    throw new Error(`pid ${String(state.pid)} is not a stand process; refusing to signal it`)
  }
  if (isWindows) spawnSync('taskkill', ['/pid', String(state.pid), '/T', '/F'])
  else process.kill(-state.pid, 'SIGTERM')
  await waitGone(() => (alive(state.pid) ? [state.pid] : []), 20)
}

// Children that left the process group still carry the stand home in their environment.
async function stopLeftovers(): Promise<void> {
  for (const signal of ['SIGTERM', 'SIGKILL'] as const) {
    for (const pid of standPids()) process.kill(pid, signal)
    if (await waitGone(standPids, 10)) return
  }
  throw new Error(`stand processes remain: ${standPids().join(', ')}`)
}

async function stop(): Promise<void> {
  const state = readState()
  if (state) await stopRecorded(state)
  await stopLeftovers()
  if (state && !(await portFree(state.port)))
    throw new Error(`port ${String(state.port)} still in use`)
  rmSync(statePath, { force: true })
  rmSync(launchUrlPath, { force: true })
  console.log('stand stopped; no stand processes remain')
}

function reset(discardCredentials: boolean): void {
  const state = readState()
  if ((state && alive(state.pid)) || standPids().length > 0) throw new Error('stop the stand first')
  // The first boot writes a browser-session signing secret here; a person may also have saved
  // a provider key. The file is never read, so only an explicit flag may discard it.
  if (existsSync(join(layout.home, '.credentials.yaml')) && !discardCredentials) {
    throw new Error(
      'the stand holds a credentials file; if no provider key was saved in it, rerun with --discard-credentials',
    )
  }
  for (const dir of [layout.home, layout.agentsHome, layout.osHome, layout.workspace]) {
    rmSync(dir, { recursive: true, force: true })
  }
  for (const dir of [layout.packages, layout.run, layout.browser]) {
    rmSync(dir, { recursive: true, force: true })
  }
  console.log('stand reset; logs and evidence kept')
}

function status(): void {
  const state = readState()
  const running = state !== undefined && alive(state.pid)
  console.log(running ? `running on port ${String(state.port)}` : 'stopped')
  console.log(`stand processes: ${standPids().join(', ') || 'none'}`)
}

const [command, flag, value] = process.argv.slice(2)
const port = flag === '--port' && value !== undefined ? Number(value) : DEFAULT_PORT
try {
  if (command === 'start') await start(port)
  else if (command === 'stop') await stop()
  else if (command === 'reset') reset(flag === '--discard-credentials')
  else if (command === 'status') status()
  else
    throw new Error(
      'usage: node scripts/stand.ts start [--port N] | stop | reset [--discard-credentials] | status',
    )
} catch (error) {
  console.error(`stand: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
}
