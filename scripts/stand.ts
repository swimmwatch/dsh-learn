/**
 * Isolated DSH stands, two instances of one implementation (README "Test stand"):
 * `node scripts/stand.ts start [--port N] [--with-model] [--with-sample-course[=russian-reading|=source-reread]] |
 * stop | reset [--discard-credentials] | status | change-sample | retire-reread-source |
 * publish-reread-edition` for the disposable stand, and
 * `node scripts/stand.ts --lasting start | stop | status | update [archive.tgz]` for the
 * owner's lasting stand under ~/.local/share/dsh-learn-preview. The owner's Harness home is
 * never used, except that `--with-model` reads the Gateway plugin archive and its one key record
 * from it (scripts/stand/model.ts).
 */
import { spawn, spawnSync, type SpawnSyncReturns } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import {
  closeSync,
  cpSync,
  existsSync,
  fstatSync,
  fsyncSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createConnection, createServer } from 'node:net'
import { homedir } from 'node:os'
import { delimiter, join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

import { packageProblems, readArchive } from './package-check/archive.ts'
import {
  detachedNamespacePid,
  isNamespaceInit,
  namespaceArgs,
  namespaceExecutable,
  requireNamespace,
} from './stand/disposable-namespace.ts'
import {
  archiveFileName,
  assertIsolated,
  BETTER_SIDEBAR_SPEC,
  DSH_VERSION,
  DSL85_READING_SAMPLE,
  findForbiddenReferences,
  forbiddenRoots,
  installedMismatches,
  lastingUnit,
  nativeReadingWitness,
  parseLaunchUrl,
  RUSSIAN_READING_SAMPLE,
  SAMPLE_VARIANT_ENV,
  STAND_PROFILE,
  standEnv,
  standInstances,
  standLayout,
  startupProblems,
} from './stand/layout.ts'
import {
  copyGatewayKey,
  denyBuilds,
  GATEWAY_BUILDS,
  GATEWAY_PACKAGE,
  gatewayArchive,
} from './stand/model.ts'
import { StandOperatorError } from './stand/operator-error.ts'
import {
  type SampleCourseArguments,
  sampleCourseArguments,
  standProfileArguments,
  standWebArguments,
} from './stand/sample-course.ts'
import {
  assertPrivateSampleRun,
  changeSampleCourse,
  deliverSampleRequest,
  isSampleRun,
  ownsSampleProcess,
  readSampleState,
  removeSampleSocket,
  rereadSampleCourse,
  sampleRunArguments,
} from './stand/sample-course-command.ts'
import { type SampleRequest, sampleRequest } from './stand/sample-course-ipc.ts'
import {
  isStopRun,
  readLinuxStat,
  readStopFrame,
  STOP_RUN_ENV,
  stopEndpoint,
} from './stand/serve.ts'

const repo = fileURLToPath(new URL('../', import.meta.url))
const isMain = resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)
const cli = process.argv.slice(2)
const lasting = cli[0] === '--lasting'
const [command, flag] = lasting ? cli.slice(1) : cli
const instances = standInstances(repo, homedir())
const instance = lasting ? instances.lasting : instances.disposable
const layout = standLayout(instance.root)
const env = standEnv(layout, process.env)
const statePath = join(layout.run, 'state.json')
const launchUrlPath = join(layout.run, 'launch-url')
const namespacePath = join(layout.run, 'pid-namespace.json')
// V1 neither proves the privilege policy nor retains the last bound port.
const namespaceVersion = 2
// The archive the running build was installed from; it survives stop for rollback and restart.
const currentArchivePath = join(layout.run, 'current-archive')
const dsh = process.env.DSH_LEARN_DSH ?? 'dsh'
const isWindows = process.platform === 'win32'
const isLinuxDisposable = !lasting && process.platform === 'linux'

interface State {
  pid: number
  port: number
  log: string
  sampleRun?: string
  stopRun?: string
  namespaceBirth?: string
}

interface Archive {
  path: string
  name: string
  files: Map<string, Buffer>
}

const real = (path: string): string => (existsSync(path) ? realpathSync(path) : path)
// The owner's default home and whatever home the launching Harness exported.
const ownerHomes = [join(homedir(), '.dsh'), process.env.DSH_HOME].filter(
  (path): path is string => path !== undefined && path !== '',
)
let forbidden: string[] = []

function commandExitFailure(operation: string, status: number | null): StandOperatorError {
  const outcome = status === null ? 'did not exit normally' : `exit ${String(status)}`
  return new StandOperatorError(`${operation} failed (${outcome})`)
}

/**
 * A spawn exception may carry raw arguments. Expose only the safe operation label and exit
 * outcome on failure; stdout belongs to the caller only after a successful exit.
 * @param command - Executable selected by the stand command owner.
 * @param args - Exact argument list; not suitable for diagnostics.
 * @param options - Working directory, environment choice and safe diagnostic label.
 * @param options.cwd - Working directory for the invoked command.
 * @param options.stand - Whether to use the isolated stand environment.
 * @param options.operation - Safe operator-facing label for failures.
 * @returns Stdout from the successful child.
 */
function run(
  command: string,
  args: string[],
  options: { cwd: string; stand: boolean; operation: string },
): string {
  let result: SpawnSyncReturns<string> | undefined
  try {
    result = spawnSync(command, args, {
      cwd: options.cwd,
      env: options.stand ? env : process.env,
      encoding: 'utf8',
      // eslint-disable-next-line no-restricted-syntax -- Windows starts the pnpm and dsh .cmd shims only through a shell; the arguments are fixed.
      shell: isWindows,
    })
  } catch {
    // Leave result unset; the sanitized could-not-run branch handles both spawn failures.
  }
  if (result === undefined || result.error !== undefined) {
    throw new StandOperatorError(`${options.operation} failed (could not run the command)`)
  }
  if (result.status !== 0) throw commandExitFailure(options.operation, result.status)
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

function assertStandIsolation(): void {
  try {
    assertIsolated(layout, env, forbidden)
  } catch {
    throw new StandOperatorError('the stand layout does not meet isolation requirements')
  }
}

function preflight(standCommand = run): void {
  assertStandIsolation()
  const version = standCommand(dsh, ['--version'], {
    cwd: layout.workspace,
    stand: true,
    operation: 'checking the DSH version',
  }).trim()
  if (!version.includes(DSH_VERSION)) throw new StandOperatorError(`dsh ${DSH_VERSION} is required`)
}

function readCandidate(path: string): { archive: Archive; bytes: Buffer } {
  try {
    const bytes = readFileSync(path)
    const files = readArchive(bytes)
    if (packageProblems(files).length === 0) {
      const { name } = JSON.parse(files.get('package.json')?.toString('utf8') ?? '{}') as {
        name: string
      }
      return { archive: { path, name, files }, bytes }
    }
  } catch {
    // Archive parsing and reads can include external paths or untrusted manifest text.
  }
  throw new StandOperatorError('the archive is not installable')
}

/**
 * Build and pack the checkout, or keep a supplied archive under a content name.
 * @param given - The supplied archive, if any.
 * @returns The checked stand-local copy for installation.
 */
export function packCandidate(given?: string): Archive {
  const incoming = join(layout.packages, 'incoming')
  rmSync(incoming, { recursive: true, force: true })
  mkdirSync(incoming, { recursive: true, mode: 0o700 })
  let source = given
  if (source === undefined) {
    run('pnpm', ['run', 'build'], { cwd: repo, stand: false, operation: 'building DSH Learn' })
    run('pnpm', ['pack', '--pack-destination', incoming], {
      cwd: join(repo, 'packages', 'learn'),
      stand: false,
      operation: 'packing the DSH Learn archive',
    })
    const packed = readdirSync(incoming).find((file) => file.endsWith('.tgz'))
    if (packed === undefined) throw new StandOperatorError('pnpm pack produced no archive')
    source = join(incoming, packed)
  }
  const { archive, bytes } = readCandidate(source)
  const path = join(
    layout.packages,
    archiveFileName(archive.name, createHash('sha256').update(bytes).digest('hex')),
  )
  writeFileSync(path, bytes, { mode: 0o600 })
  rmSync(incoming, { recursive: true, force: true })
  return readCandidate(path).archive
}

/**
 * @param dump - The composed stand configuration.
 * @param roots - Roots the stand must not reach.
 */
export function assertComposedConfig(dump: string, roots: readonly string[]): void {
  const hits = findForbiddenReferences(dump, roots)
  if (hits.length > 0)
    throw new StandOperatorError('composed configuration reaches a forbidden root')
}

/**
 * Advance the rollback pointer only after verifying the installed bytes and composed isolation.
 * @param archive - The checked candidate whose packed bytes define a complete install.
 * @param gateway - Optional Gateway spec used only for the opted-in model setup.
 * @param sample - Fixture arguments that must match the eventual launch.
 * @param standCommand - The command boundary selected by this stand's lifecycle.
 */
function installArchive(
  archive: Archive,
  gateway?: string,
  sample?: SampleCourseArguments,
  standCommand = run,
): void {
  standCommand(
    dsh,
    [
      'plugin',
      '--profile',
      STAND_PROFILE,
      'add',
      BETTER_SIDEBAR_SPEC,
      archive.path,
      ...(sample?.install ?? []),
    ],
    { cwd: layout.workspace, stand: true, operation: 'installing the DSH Learn archive' },
  )
  const installedRoot = join(layout.home, 'profiles', STAND_PROFILE, 'node_modules', archive.name)
  const installed = new Map(
    [...archive.files.keys()]
      .filter((path) => existsSync(join(installedRoot, path)))
      .map((path) => [path, readFileSync(join(installedRoot, path))]),
  )
  const stale = installedMismatches(archive.files, installed)
  if (stale.length > 0)
    throw new StandOperatorError('the profile did not install the complete archive')
  if (gateway !== undefined) installGateway(gateway, standCommand)
  const dump = standCommand(dsh, [...standProfileArguments(sample), '--dump-config'], {
    cwd: layout.workspace,
    stand: true,
    operation: 'reading the composed stand configuration',
  })
  writeFileSync(join(layout.run, 'dump-config.yml'), dump, { mode: 0o600 })
  assertComposedConfig(dump, forbidden)
  writeFileSync(currentArchivePath, `${archive.path}\n`, { mode: 0o600 })
}

const servePath = fileURLToPath(new URL('stand/serve.ts', import.meta.url))
const unitName = 'dsh-learn-preview.service'
const unitPath = join(homedir(), '.config', 'systemd', 'user', unitName)
const currentLogPath = join(layout.run, 'current-log')

// A DSH Session or a service lacks XDG_RUNTIME_DIR, which systemctl --user needs.
const systemdEnv = {
  ...process.env,
  XDG_RUNTIME_DIR: process.env.XDG_RUNTIME_DIR ?? `/run/user/${String(process.getuid?.())}`,
}

function systemctl(...args: string[]): { status: number | null; stdout: string } {
  const result = spawnSync('systemctl', ['--user', ...args], { encoding: 'utf8', env: systemdEnv })
  return { status: result.status, stdout: result.stdout.trim() }
}

/**
 * @param operation - The stand's fixed operation label.
 * @param args - The lasting service command arguments.
 */
export function systemctlOrThrow(operation: string, ...args: string[]): void {
  const result = systemctl(...args)
  if (result.status !== 0) throw commandExitFailure(operation, result.status)
}

// The unit runs copies of serve.ts and layout.ts kept in the stand root, outside any checkout.
function installService(port: number): void {
  const bin = join(layout.root, 'bin')
  rmSync(`${bin}.previous`, { recursive: true, force: true })
  if (existsSync(bin)) cpSync(bin, `${bin}.previous`, { recursive: true })
  mkdirSync(bin, { recursive: true, mode: 0o700 })
  for (const file of ['serve.ts', 'layout.ts']) {
    cpSync(fileURLToPath(new URL(`stand/${file}`, import.meta.url)), join(bin, file))
  }
  // Without the checkout's own node_modules/.bin, which disappears with a worktree.
  const path = (process.env.PATH ?? '').split(delimiter).filter((entry) => {
    if (entry === '') return false
    return !resolve(entry).startsWith(resolve(repo))
  })
  writeFileSync(join(layout.run, 'unit.env'), `PATH=${path.join(delimiter)}\n`, { mode: 0o600 })
  mkdirSync(join(homedir(), '.config', 'systemd', 'user'), { recursive: true })
  writeFileSync(unitPath, lastingUnit(layout.root, port, dsh))
  systemctlOrThrow('reloading the lasting stand service', 'daemon-reload')
  systemctlOrThrow('enabling the lasting stand service', 'enable', unitName)
}

function restoreServeCopy(): void {
  const bin = join(layout.root, 'bin')
  if (!existsSync(`${bin}.previous`)) return
  rmSync(bin, { recursive: true, force: true })
  cpSync(`${bin}.previous`, bin, { recursive: true })
}

function running(): boolean {
  if (lasting) return systemctl('is-active', '--quiet', unitName).status === 0
  const state = readState()
  return state !== undefined && alive(state.pid)
}

function runningPid(): number | undefined {
  if (lasting) {
    const pid = Number(systemctl('show', '-p', 'MainPID', '--value', unitName).stdout)
    return pid || undefined
  }
  const state = readState()
  return state !== undefined && alive(state.pid) ? state.pid : undefined
}

/**
 * Retain the Linux lifecycle slot if a detached launcher may be live without a stop record.
 * @param port - The selected disposable port; the lasting unit uses its installed configuration.
 * @param sample - Optional fixture arguments forwarded to the disposable child.
 * @param sampleRun - Identity shared with the fixture change endpoint for this launch.
 * @returns Completion of launcher publication, whether it is detached or unit-owned.
 */
async function startProcess(port: number, sample?: SampleCourseArguments, sampleRun?: string) {
  // serve.ts publishes the new log pointer; readiness must not pick up a previous start's log.
  rmSync(currentLogPath, { force: true })
  if (lasting) {
    systemctlOrThrow('starting the lasting stand', 'start', unitName)
    return
  }
  const args = [
    servePath,
    layout.root,
    ...sampleRunArguments(sampleRun),
    '--',
    dsh,
    ...standWebArguments(port, sample),
  ]
  const variant = sample?.variant
  const childEnv = standEnv(layout, process.env, variant)
  const launchEnv = {
    ...childEnv,
    ...(variant === undefined ? {} : { [SAMPLE_VARIANT_ENV]: variant }),
  }
  if (process.platform === 'linux') return startNamespace({ port, sampleRun }, args, launchEnv)
  const child = spawn(process.execPath, args, {
    cwd: layout.workspace,
    env: launchEnv,
    detached: true,
    stdio: 'ignore',
  })
  child.unref()
  if (child.pid === undefined) {
    child.once('error', () => {
      // The refusal below owns this failed launch diagnostic, not Node's raw spawn event.
    })
    throw new StandOperatorError('the stand did not start')
  }
  writeFileSync(statePath, JSON.stringify({ pid: child.pid, port, log: '', sampleRun }), {
    mode: 0o600,
  })
}

/**
 * Record intent before dispatch; only the positively identified host PID may be published.
 * @param selection The exact port and optional sample activation for this start.
 * @param selection.port Reserved loopback port of the child process.
 * @param selection.sampleRun Optional sample activation nonce recorded with the launcher.
 * @param args Launcher argv, before entering the PID namespace.
 * @param launchEnv Allowlisted launcher environment.
 * @returns Exact owner and the retained evidence required to declare readiness.
 */
async function startNamespace(
  selection: { port: number; sampleRun: string | undefined },
  args: string[],
  launchEnv: NodeJS.ProcessEnv,
) {
  const { port, sampleRun } = selection
  const stopRun = randomUUID()
  if (readNamespacePhase()?.phase !== 'retired') throw refusal()
  writeNamespacePhase({ phase: 'launching', run: stopRun, port })
  try {
    const child = spawn(
      namespaceExecutable,
      namespaceArgs(process.execPath, args, layout.workspace, 'detached'),
      {
        cwd: layout.workspace,
        env: { ...launchEnv, [STOP_RUN_ENV]: stopRun },
        detached: true,
        stdio: ['ignore', 'ignore', 'ignore', 'pipe'],
      },
    )
    child.unref()
    const pid = await detachedNamespacePid(child)
    const init = await waitNamespaceLauncher(pid, stopRun, args.slice(2))
    if (hasPrivateStopFile(statePath)) throw refusal()
    const published: StopRecord = {
      pid,
      port,
      log: '',
      ...(sampleRun === undefined ? {} : { sampleRun }),
      stopRun,
      namespaceBirth: init.birth,
    }
    writeRunRecord(statePath, published)
    return {
      pid,
      verify: () => {
        verifyPublishedNamespace(published, init, {
          read: readDisposableStopState,
          phase: readNamespacePhase,
          inspect: inspectDisposable,
        })
        return true
      },
    }
  } catch {
    throw new UnknownLaunchPublication()
  }
}

async function waitNamespaceLauncher(pid: number, stopRun: string, args: string[]) {
  // The tool can report the namespace PID before exec has installed our exact launcher.
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const target = inspectDisposable(pid)
    if (target?.namespaceInit && target.stopRun === stopRun && target.home === layout.home) {
      if (target.launchArgs.join('\0') === args.join('\0')) return target
    }
    if (!linuxProcess(pid)) break
    await sleep(100)
  }
  throw refusal()
}

/**
 * @param stand - Readiness polling operations.
 * @param stand.running - Whether the stand is still running.
 * @param stand.pause - The pause before another readiness check.
 */
export async function waitReady(
  stand: { running(): boolean; pause(ms: number): Promise<void> } = { running, pause: sleep },
): Promise<void> {
  for (let waited = 0; waited < 180; waited += 1) {
    const log = existsSync(currentLogPath) ? readFileSync(currentLogPath, 'utf8').trim() : ''
    const text = log === '' ? '' : readFileSync(log, 'utf8')
    if (parseLaunchUrl(text) !== undefined) {
      const problems = startupProblems(text)
      if (problems.length > 0)
        throw new StandOperatorError('unhealthy start: a DSH entry did not activate')
      return
    }
    if (!stand.running()) throw new StandOperatorError('dsh exited during startup')
    await stand.pause(1000)
  }
  throw new StandOperatorError('dsh did not report readiness')
}

/**
 * Declare readiness only after activation, the settling pause and the loopback response.
 * @param port Reserved listener port.
 * @param sample Optional sample activation passed unchanged to the launcher.
 * @param sampleRun Optional nonce for the sample endpoint.
 */
async function launch(
  port: number,
  sample?: SampleCourseArguments,
  sampleRun?: string,
): Promise<void> {
  if (!(await portFree(port))) throw new StandOperatorError(`port ${String(port)} is in use`)
  const owner = await startProcess(port, sample, sampleRun)
  const verify = owner?.verify
  verify?.()
  await waitReady({ running: verify ?? running, pause: sleep })
  await sleep(3000)
  if (!owner && !running()) throw new StandOperatorError('dsh exited after startup')
  const response = await confirmReadyListener(port, verify)
  const pid = owner?.pid ?? runningPid()
  console.log(
    `stand ready: http://127.0.0.1:${String(port)}/ (pid ${String(pid)}, HTTP ${String(response.status)})`,
  )
  console.log(`launch URL with token: ${launchUrlPath}`)
  if (!lasting) warnAboutOwner()
}

/**
 * Confirm a response only while the same disposable launch owns the readiness handoff.
 * @param port Reserved listener port.
 * @param verify Exact namespace binding, unavailable for the lasting stand.
 * @param request Loopback HTTP adapter.
 * @returns The response if both ownership checks accepted it.
 */
export async function confirmReadyListener(port: number, verify?: () => void, request = fetch) {
  verify?.()
  const response = await request(`http://127.0.0.1:${String(port)}/`, {
    signal: AbortSignal.timeout(10_000),
  })
  verify?.()
  return response
}

// A stand started inside a system service's cgroup stops when that service restarts.
function warnAboutOwner(): void {
  if (process.platform !== 'linux') return
  const unit = /\/([^/]+\.service)$/m.exec(readFileSync('/proc/self/cgroup', 'utf8'))?.[1]
  if (unit !== undefined)
    console.log(`note: the stand belongs to ${unit} and stops when it restarts`)
}

function prepare(standCommand = run): void {
  for (const dir of Object.values(layout)) mkdirSync(dir, { recursive: true, mode: 0o700 })
  preflight(standCommand)
}

function verifyStartAdmission(
  port: number,
  withModel: boolean,
  sample?: SampleCourseArguments,
): void {
  if (running())
    throw new StandOperatorError(`stand already running on port ${String(instance.port)}`)
  if (!lasting && process.platform === 'linux') requireRetiredDisposableRun()
  if (sample?.variant === DSL85_READING_SAMPLE) assertDsl85FreshProfile(layout.home)
  if (sample?.variant === RUSSIAN_READING_SAMPLE) verifyNativeReadingStart(port, withModel)
}

function verifyNativeReadingStart(port: number, withModel: boolean): void {
  if (!nativeReadingWitness(process.env)) return
  if (port !== 43180 || withModel || !isLinuxDisposable)
    throw new StandOperatorError(
      'The native reading witness requires the owned 43180 sample without a model',
    )
  // Unlike ordinary restart, initial fixture creation may not adopt even a retired profile.
  if (hasDisposableData())
    throw new StandOperatorError('The native reading witness requires a fresh disposable profile')
}

const ownerProfile = join(homedir(), '.dsh', 'profiles', 'web')
const installedVersion = (profile: string): string =>
  (
    JSON.parse(
      readFileSync(join(profile, 'node_modules', GATEWAY_PACKAGE, 'package.json'), 'utf8'),
    ) as { version: string }
  ).version

/**
 * Prepare only the Gateway plugin and its key for the disposable stand.
 * @returns The selected archive path for the installer, not for operator diagnostics.
 */
export function prepareModel(): string {
  let manifest: string
  try {
    manifest = readFileSync(join(ownerProfile, 'package.json'), 'utf8')
  } catch {
    throw new StandOperatorError('could not read the owner web profile manifest')
  }
  const archive = gatewayArchive(manifest)
  if (!existsSync(archive)) {
    throw new StandOperatorError(
      'the Gateway plugin archive is missing; check the owner web profile installation',
    )
  }
  copyGatewayKey(
    join(homedir(), '.dsh', '.credentials.yaml'),
    join(layout.home, '.credentials.yaml'),
  )
  return archive
}

/**
 * Install the selected Gateway archive without exposing installer diagnostics.
 * @param archive - The archive selected by the model setup.
 * @param standCommand - The command boundary selected by this stand's lifecycle.
 */
export function installGateway(archive: string, standCommand = run): void {
  const standProfile = join(layout.home, 'profiles', STAND_PROFILE)
  const workspace = join(standProfile, 'pnpm-workspace.yaml')
  try {
    writeFileSync(workspace, denyBuilds(readFileSync(workspace, 'utf8'), GATEWAY_BUILDS))
  } catch {
    throw new StandOperatorError(
      'could not prepare Gateway dependency settings in the stand profile',
    )
  }
  standCommand(dsh, ['plugin', '--profile', STAND_PROFILE, 'add', archive], {
    cwd: layout.workspace,
    stand: true,
    operation: 'installing the Gateway plugin',
  })
  let versionsMatch: boolean
  try {
    versionsMatch = installedVersion(standProfile) === installedVersion(ownerProfile)
  } catch {
    throw new StandOperatorError('could not verify the installed Gateway plugin versions')
  }
  if (!versionsMatch) {
    throw new StandOperatorError(
      `${GATEWAY_PACKAGE} on the stand differs from the owner's web profile`,
    )
  }
}

/**
 * Preclude previously configured model access before packing or installing the combined fixture.
 * @param home - The canonical disposable home; this check reads no file contents.
 * @param present - Presence of the exact paths, including symlinks; replaceable in offline checks.
 */
export function assertDsl85FreshProfile(
  home: string,
  present = (path: string) => ownPathInfo(path) !== undefined,
): void {
  const credentials = join(home, '.credentials.yaml')
  const gateway = join(home, 'profiles', STAND_PROFILE, 'node_modules', GATEWAY_PACKAGE)
  if (present(credentials) || present(gateway))
    throw new StandOperatorError('The DSL-85 sample requires a fresh disposable profile')
}

/**
 * The disposable stand installs the build just made; the lasting one restarts what it has.
 * @param port Reserved listener port.
 * @param withModel Whether the disposable start may copy the Gateway key.
 * @param sample Optional fixture activation for this disposable launch.
 */
export async function start(
  port: number,
  withModel: boolean,
  sample?: SampleCourseArguments,
): Promise<void> {
  if (withModel && !instance.resettable) {
    throw new StandOperatorError(
      '--with-model is for the disposable stand only; the key never goes elsewhere',
    )
  }
  verifyStartAdmission(port, withModel, sample)
  const standCommand = isLinuxDisposable ? await prepareDisposableNamespace(port) : run
  prepare(standCommand)
  if (instance.resettable) {
    installArchive(packCandidate(), withModel ? prepareModel() : undefined, sample, standCommand)
  } else if (!existsSync(currentArchivePath))
    throw new StandOperatorError('nothing installed yet; run update')
  const sampleRun = sample && process.platform === 'linux' ? randomUUID() : undefined
  if (sampleRun) assertPrivateSampleRun(layout.run)
  await launch(port, sample, sampleRun)
}

function previousArchive(): Archive | undefined {
  if (!existsSync(currentArchivePath)) return undefined
  const path = readFileSync(currentArchivePath, 'utf8').trim()
  return readCandidate(path).archive
}

/**
 * @param error - A failure from a stand operation.
 * @returns Operator text that does not expose native or child diagnostics.
 */
export function standFailureMessage(error: unknown): string {
  return error instanceof StandOperatorError
    ? error.message
    : 'the stand operation failed unexpectedly'
}

/**
 * Validate before downtime; on failed update restore the previous launcher and archive if available.
 * @param port - Port retained by the lasting service across both attempts.
 * @param given - An optional candidate archive; otherwise build a replacement from the checkout.
 */
async function update(port: number, given?: string): Promise<void> {
  if (instance.resettable)
    throw new StandOperatorError('update is for the lasting stand; use start')
  prepare()
  const candidate = packCandidate(given)
  const previous = previousArchive()
  await stop()
  try {
    installService(port)
    installArchive(candidate)
    await launch(port)
    console.log(`updated to ${candidate.path}`)
  } catch (error) {
    console.error(`stand: update failed: ${standFailureMessage(error)}`)
    await stop()
    if (previous === undefined)
      throw new StandOperatorError('no previous build to restore; the stand is stopped', {
        cause: error,
      })
    restoreServeCopy()
    installArchive(previous)
    await launch(port)
    throw new StandOperatorError('restored the previous build', { cause: error })
  }
}

async function waitGone(pids: () => number[], seconds: number): Promise<boolean> {
  for (let waited = 0; waited < seconds * 4; waited += 1) {
    if (pids().length === 0) return true
    await sleep(250)
  }
  return pids().length === 0
}

type LinuxProcess = NonNullable<ReturnType<typeof readLinuxStat>>
type StopRecord = State & { stopRun: string }

interface Launcher extends LinuxProcess {
  runner: string | undefined
  root: string | undefined
  home: string | undefined
  stopRun: string | undefined
  launchArgs: string[]
  namespaceInit?: boolean
}

type NamespacePhase =
  | { phase: 'preparing' | 'retired'; port: number | null }
  | { phase: 'launching'; run: string; port: number }

interface StopScope {
  runner: string
  root: string
  home: string
  defaultPort: number
}

export interface StopEffects {
  inspect(pid: number): Launcher | undefined
  sessionMembers(session: number): LinuxProcess[]
  homeProcesses(): DisposableHomeProcesses
  requestStop(run: string): Promise<boolean>
  waitGone(pids: () => number[], seconds: number): Promise<boolean>
  hasLaunchUrl(): boolean
  portFree: (port: number) => Promise<boolean>
  namespace?: {
    record: NamespacePhase | undefined
    process(pid: number): LinuxProcess | undefined
    retire(port: number): void
  }
  cleanup: {
    verify(state: StopRecord): void
    removeSample(sampleRun: string | undefined): void
    removeLaunchUrl(): void
    removeState(): void
  }
  reportStopped(): void
}

function refusal(): StandOperatorError {
  return new StandOperatorError('stand process ownership could not be verified; refusing to stop')
}

function errorCode(error: unknown): unknown {
  return typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined
}

function ownPathInfo(path: string) {
  try {
    return lstatSync(path)
  } catch (error) {
    if (errorCode(error) === 'ENOENT') return
    throw refusal()
  }
}

function hasRetainedDisposableRun(paths = [statePath, launchUrlPath]): boolean {
  return paths.some((path) => ownPathInfo(path) !== undefined)
}

/**
 * A retained run fences both install and reset, even after the recorded PID exits.
 * @param paths Run artifacts whose absence is required to reuse this home.
 */
export function requireRetiredDisposableRun(paths?: string[]): void {
  if (hasRetainedDisposableRun(paths))
    throw new StandOperatorError('stand run state is still present; refusing to reuse this home')
}

function verifyRunDirectory(): boolean {
  const run = ownPathInfo(layout.run)
  if (!run) return false
  if (!run.isDirectory() || realpathSync(layout.run) !== layout.run) throw refusal()
  if (process.platform === 'linux') verifyPrivateState(run.uid, run.mode)
  return true
}

function hasPrivateStopFile(path: string): boolean {
  const info = ownPathInfo(path)
  if (!info) return false
  if (!info.isFile() || info.nlink !== 1) throw refusal()
  if (process.platform === 'linux') verifyPrivateState(info.uid, info.mode)
  return true
}

function readDisposableStopState(): unknown {
  if (!verifyRunDirectory() || !hasPrivateStopFile(statePath)) return
  return JSON.parse(readFileSync(statePath, 'utf8'))
}

function verifyPrivateState(uid: number, mode: number): void {
  if (uid !== process.getuid?.() || (mode & 0o077) !== 0) throw refusal()
}

function namespaceHomeIdentity(): string {
  const info = lstatSync(layout.home, { bigint: true })
  if (!info.isDirectory() || realpathSync(layout.home) !== layout.home) throw refusal()
  verifyPrivateState(Number(info.uid), Number(info.mode))
  return `${String(info.dev)}:${String(info.ino)}:${String(info.birthtimeNs)}`
}

function readNamespacePhase(): NamespacePhase | undefined {
  if (!verifyRunDirectory() || !hasPrivateStopFile(namespacePath)) return
  const data: unknown = JSON.parse(readFileSync(namespacePath, 'utf8'))
  if (!hasNamespaceHome(data)) throw refusal()
  const keys = Object.keys(data).length
  if (data.phase === 'retired' || data.phase === 'preparing') {
    if (keys !== 4) throw refusal()
    return { phase: data.phase, port: data.port === null ? null : readStopPort(data.port) }
  }
  return readNamespaceLaunch(data, keys)
}

function readNamespaceLaunch(data: Record<string, unknown>, keys: number): NamespacePhase {
  if (data.phase !== 'launching' || keys !== 5) throw refusal()
  if (!isStopRun(data.run)) throw refusal()
  return { phase: 'launching', run: data.run, port: readStopPort(data.port) }
}

function hasNamespaceHome(data: unknown): data is Record<string, unknown> {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return false
  if (!('version' in data) || data.version !== namespaceVersion || !('home' in data)) return false
  return data.home === namespaceHomeIdentity()
}

/**
 * Commit each phase before dispatch or dropping another recovery fence.
 * @param path Private record target within the shared run directory.
 * @param data Validated namespace phase or proved launcher record.
 */
function writeRunRecord(path: string, data: object): void {
  if (!verifyRunDirectory()) throw refusal()
  hasPrivateStopFile(path)
  const temporary = join(layout.run, `lifecycle-${randomUUID()}.tmp`)
  writeFileSync(temporary, JSON.stringify(data), { flag: 'wx', mode: 0o600, flush: true })
  renameSync(temporary, path)
  const dir = openSync(layout.run, 'r')
  try {
    fsyncSync(dir)
  } finally {
    closeSync(dir)
  }
}

function writeNamespacePhase(phase: NamespacePhase): void {
  writeRunRecord(namespacePath, {
    version: namespaceVersion,
    home: namespaceHomeIdentity(),
    ...phase,
  })
}

async function prepareDisposableNamespace(port: number): Promise<typeof run> {
  assertStandIsolation()
  requireNamespace()
  await requirePortFree(port)
  const known = readNamespacePhase()
  verifyNamespaceDirectories()
  if (known?.phase === 'retired') return runInDisposableNamespace
  if (known || hasDisposableData()) {
    throw new StandOperatorError(
      'stand home is not a fresh or verified retired PID namespace; refusing to reuse it',
    )
  }
  mkdirSync(layout.home, { mode: 0o700 })
  mkdirSync(layout.run, { recursive: true, mode: 0o700 })
  writeNamespacePhase({ phase: 'retired', port: null })
  return runInDisposableNamespace
}

function hasDisposableData(): boolean {
  return [layout.home, layout.osHome, layout.agentsHome, layout.workspace].some(ownPathInfo)
}

function verifyNamespaceDirectories(): void {
  for (const dir of Object.values(layout)) {
    const info = ownPathInfo(dir)
    if (info && (!info.isDirectory() || info.uid !== process.getuid?.())) throw refusal()
    if (info && realpathSync(dir) !== dir) throw refusal()
  }
}

const runInDisposableNamespace: typeof run = (command, args, options) => {
  // DSH version, config and install can all touch DSH_HOME. A failed attached invocation
  // leaves evidence rather than assuming that a child was never started.
  const previous = readNamespacePhase()
  if (previous?.phase !== 'retired') throw refusal()
  writeNamespacePhase({ phase: 'preparing', port: previous.port })
  const output = run(
    namespaceExecutable,
    namespaceArgs(command, args, options.cwd, 'attached'),
    options,
  )
  const prepared = readNamespacePhase()
  if (prepared?.phase !== 'preparing' || prepared.port !== previous.port) throw refusal()
  writeNamespacePhase(previous)
  return output
}

function sameProcess(current: LinuxProcess | undefined, recorded: LinuxProcess): boolean {
  return (
    current?.pid === recorded.pid &&
    current.birth === recorded.birth &&
    current.session === recorded.session &&
    current.group === recorded.group
  )
}

function linuxProcess(pid: number): LinuxProcess | undefined {
  try {
    const stat = readFileSync(`/proc/${String(pid)}/stat`, 'utf8')
    return readLinuxStat(pid, stat)
  } catch (error) {
    const code = errorCode(error)
    if (code === 'ENOENT' || code === 'ESRCH') return
    throw refusal()
  }
}

function readLauncher(dir: string, processInfo: LinuxProcess): Launcher | undefined {
  const fd = openSync(dir, 'r')
  try {
    const uid = process.getuid?.()
    if (fstatSync(fd).uid !== uid) return
    return readOwnedLauncher(`/proc/self/fd/${String(fd)}`, processInfo, uid)
  } finally {
    closeSync(fd)
  }
}

/**
 * Read the nonce only after matching the executable's launcher arguments on the pinned proc entry.
 * @param dir Path bound to the exact proc entry, not a recycled numeric PID.
 * @param processInfo Initial live process identity.
 * @param uid UID of the stand operator.
 * @returns The verified launcher facts, when the live identity is unchanged.
 */
function readOwnedLauncher(
  dir: string,
  processInfo: LinuxProcess,
  uid: number | undefined,
): Launcher | undefined {
  const commandLine = readFileSync(join(dir, 'cmdline'), 'utf8')
  if (!commandLine.endsWith('\0')) return
  const [, runner, root, ...launchArgs] = commandLine.slice(0, -1).split('\0')
  if (runner !== servePath || root !== layout.root) return
  const namespaceInit = isNamespaceInit(
    readFileSync(join(dir, 'status'), 'utf8'),
    processInfo.pid,
    uid,
  )
  const environment = readFileSync(join(dir, 'environ'), 'utf8').split('\0')
  const readValue = (key: string) => {
    const prefix = `${key}=`
    const entries = environment.filter((entry) => entry.startsWith(prefix))
    return entries.length === 1 ? entries[0]?.slice(prefix.length) : undefined
  }
  if (!sameProcess(linuxProcess(processInfo.pid), processInfo)) return
  return {
    ...processInfo,
    namespaceInit,
    runner,
    root,
    home: readValue('DSH_HOME'),
    stopRun: readValue(STOP_RUN_ENV),
    launchArgs,
  }
}

function inspectDisposable(pid: number): Launcher | undefined {
  if (process.platform !== 'linux') return
  const processInfo = linuxProcess(pid)
  if (processInfo?.group !== pid || processInfo.session !== pid) return
  try {
    return readLauncher(join('/proc', String(pid)), processInfo)
  } catch {
    return
  }
}

function linuxSession(session: number): LinuxProcess[] {
  try {
    return readdirSync('/proc')
      .filter((entry) => /^\d+$/.test(entry))
      .map((entry) => linuxProcess(Number(entry)))
      .filter((entry): entry is LinuxProcess => entry?.session === session)
  } catch {
    throw refusal()
  }
}

export type DisposableProcField = 'stat' | 'status' | 'environ'

interface DisposableProcEntry extends Disposable {
  read(field: DisposableProcField): string
}

export interface DisposableProcReader {
  pids: () => number[]
  open: (pid: number) => DisposableProcEntry | undefined
}

const disposableProc: DisposableProcReader = {
  pids: () =>
    readdirSync('/proc')
      .filter((entry) => /^\d+$/u.test(entry))
      .map(Number),
  open: openDisposableProcEntry,
}

function disappeared(error: unknown): boolean {
  const code = errorCode(error)
  return code === 'ENOENT' || code === 'ESRCH'
}

function openDisposableProcEntry(pid: number): DisposableProcEntry | undefined {
  try {
    const fd = openSync(`/proc/${String(pid)}`, 'r')
    // Keep stat, UID and environment on one proc entry even if the numeric PID is reused.
    const directory = `/proc/self/fd/${String(fd)}`
    return {
      read: (field) => readFileSync(join(directory, field), 'utf8'),
      [Symbol.dispose]: () => {
        closeSync(fd)
      },
    }
  } catch (error) {
    if (!disappeared(error)) throw error
  }
}

function isLiveDisposableCandidate(pid: number, entry: DisposableProcEntry): boolean {
  try {
    return readLinuxStat(pid, entry.read('stat')) !== undefined
  } catch (error) {
    if (disappeared(error)) return false
    throw error
  }
}

function readHomeMarker(entry: DisposableProcEntry, marker: string): boolean | 'unreadable' {
  try {
    return `\0${entry.read('environ')}\0`.includes(marker)
  } catch (error) {
    const code = errorCode(error)
    if (code === 'EACCES' || code === 'EPERM') return 'unreadable'
    throw error
  }
}

function carriesHome(
  pid: number,
  entry: DisposableProcEntry,
  uid: string,
  marker: string,
): boolean | 'unreadable' {
  if (!isLiveDisposableCandidate(pid, entry)) return false
  try {
    const ids = /^Uid:[\t ]+(\d+)[\t ]+(\d+)[\t ]+(\d+)[\t ]+(\d+)[\t ]*$/mu.exec(
      entry.read('status'),
    )
    if (!ids) throw refusal()
    // proc directory ownership can differ from process UID for non-dumpable processes.
    if (!ids.slice(1).includes(uid)) return false
    const match = readHomeMarker(entry, marker)
    if (match === 'unreadable' && !isLiveDisposableCandidate(pid, entry)) return false
    return match
  } catch {
    if (!isLiveDisposableCandidate(pid, entry)) return false
    throw refusal()
  }
}

interface DisposableHomeProcesses {
  pids: number[]
  unreadable: boolean
}

/**
 * @param home Canonical disposable home recorded by the launcher.
 * @param uid UID of the disposable stand's owner.
 * @param proc The visible Linux process entries and their bound readers.
 * @returns Exact home matches and whether a live candidate's environment was denied.
 */
export function observeDisposableHome(
  home: string,
  uid: number | undefined,
  proc = disposableProc,
): DisposableHomeProcesses {
  try {
    if (uid === undefined) throw refusal()
    const owner = String(uid)
    const marker = `\0DSH_HOME=${home}\0`
    const observed: DisposableHomeProcesses = { pids: [], unreadable: false }
    for (const pid of proc.pids()) {
      using entry = proc.open(pid)
      if (!entry) continue
      const match = carriesHome(pid, entry, owner, marker)
      if (match === 'unreadable') observed.unreadable = true
      else if (match) observed.pids.push(pid)
    }
    return observed
  } catch {
    throw refusal()
  }
}

function confirmLauncher(launcher: Launcher, current: Launcher | undefined): void {
  if (!current) throw refusal()
  if (!sameProcess(current, launcher)) throw refusal()
  if (current.stopRun !== launcher.stopRun || current.home !== launcher.home) throw refusal()
  if (current.runner !== launcher.runner || current.root !== launcher.root) throw refusal()
  if (current.launchArgs.join('\0') !== launcher.launchArgs.join('\0')) throw refusal()
  if (current.namespaceInit !== launcher.namespaceInit) throw refusal()
}

/**
 * Bind stop delivery to the same launcher, then separate its exit from proof of home retirement.
 * @param run Run identity required by the launcher's private stop endpoint.
 * @param launcher Exact detached launcher selected from the private state.
 * @param effects Local observations and the bound request.
 */
async function terminateDisposable(
  run: string,
  launcher: Launcher,
  effects: StopEffects,
): Promise<void> {
  const { pid, group, session } = launcher
  const members = effects.sessionMembers(session)
  if (members.some((member) => member.group !== group)) throw refusal()
  const home = effects.homeProcesses()
  if (home.pids.some((candidate) => !members.some((member) => member.pid === candidate)))
    throw refusal()
  // The exact launcher stops only its own group. Unknown home users outside it get no request.
  confirmLauncher(launcher, effects.inspect(pid))
  if (!(await effects.requestStop(run))) throw refusal()
  const remaining = () => {
    // Scan the home last so a session member cannot leave an unobserved, detached child between scans.
    const sessionPids = effects.sessionMembers(session).map((member) => member.pid)
    return [...sessionPids, ...effects.homeProcesses().pids]
  }
  if (!(await effects.waitGone(remaining, 20))) throw refusal()
}

async function stopLastingRecorded(state: State): Promise<void> {
  if (!alive(state.pid)) return
  if (process.platform === 'linux') {
    if (!standPids().includes(state.pid)) {
      throw new StandOperatorError(
        'the recorded process is not a stand process; refusing to signal it',
      )
    }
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
  throw new StandOperatorError('stand processes remain; refusing to clear the stand state')
}

function readStopRecord(read: () => unknown): StopRecord | undefined {
  try {
    const state = read()
    if (state === undefined) return
    return validateStopRecord(state)
  } catch {
    throw refusal()
  }
}

function hasOwnStopFields(state: unknown): state is Record<string, unknown> {
  if (state === null || typeof state !== 'object' || Array.isArray(state)) return false
  const keys = ['pid', 'port', 'log', 'stopRun', 'sampleRun', 'namespaceBirth']
  return Object.keys(state).every((key) => keys.includes(key))
}

function validateStopRecord(state: unknown): StopRecord {
  if (!hasOwnStopFields(state)) throw refusal()
  const { pid, port, log, stopRun } = state
  if (!isProcessId(pid) || typeof port !== 'number') throw refusal()
  verifyStopPort(port)
  if (typeof log !== 'string' || !isStopRun(stopRun)) throw refusal()
  const result: StopRecord = { pid, port, log, stopRun }
  if (Object.hasOwn(state, 'sampleRun')) {
    if (!isSampleRun(state.sampleRun)) throw refusal()
    result.sampleRun = state.sampleRun
  }
  if (Object.hasOwn(state, 'namespaceBirth'))
    result.namespaceBirth = readBirth(state.namespaceBirth)
  return result
}

function isProcessId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function readBirth(value: unknown): string {
  if (typeof value !== 'string' || !/^\d+$/u.test(value)) throw refusal()
  return value
}

function verifyStopPort(port: number): void {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw refusal()
}

function readStopPort(value: unknown): number {
  if (typeof value !== 'number') throw refusal()
  verifyStopPort(value)
  return value
}

function matchesLaunchArguments(args: string[], state: State): boolean {
  const prefix = [...sampleRunArguments(state.sampleRun), '--']
  if (!prefix.every((arg, index) => args[index] === arg)) return false
  const [command, ...webArgs] = args.slice(prefix.length)
  if (!command) return false
  const portIndex = webArgs.indexOf('--port')
  if (portIndex < 0 || portIndex !== webArgs.lastIndexOf('--port')) return false
  if (webArgs.some((arg) => arg.startsWith('--port='))) return false
  return webArgs[portIndex + 1] === String(state.port)
}

function selectLauncher(state: State, scope: StopScope, target: Launcher | undefined): Launcher {
  if (target?.pid !== state.pid || target.group !== state.pid || target.session !== state.pid)
    throw refusal()
  if (target.stopRun !== state.stopRun || target.runner !== scope.runner) throw refusal()
  if (target.root !== scope.root || target.home !== scope.home) throw refusal()
  if (!matchesLaunchArguments(target.launchArgs, state)) throw refusal()
  return target
}

function sameStopState(current: StopRecord | undefined, expected: StopRecord): boolean {
  return (
    current?.pid === expected.pid &&
    current.port === expected.port &&
    current.stopRun === expected.stopRun &&
    current.sampleRun === expected.sampleRun &&
    current.namespaceBirth === expected.namespaceBirth &&
    current.log === expected.log
  )
}

function requireNamespaceBinding(
  state: StopRecord,
  target: Launcher,
  phase: NamespacePhase | undefined,
): void {
  if (phase?.phase !== 'launching' || phase.run !== state.stopRun || phase.port !== state.port)
    throw refusal()
  if (!target.namespaceInit || target.birth !== state.namespaceBirth) throw refusal()
}

/**
 * Revalidate the live, positively identified launch against both private records.
 * @param expected Record published by this start command.
 * @param init Original namespace init facts, including the exact arguments and birth.
 * @param effects Observations of the private files and live process.
 * @param effects.read Current stop record contents.
 * @param effects.phase Current namespace phase for this exact home.
 * @param effects.inspect Current launcher process facts.
 */
export function verifyPublishedNamespace(
  expected: StopRecord,
  init: Launcher,
  effects: {
    read(): unknown
    phase(): NamespacePhase | undefined
    inspect(pid: number): Launcher | undefined
  },
): void {
  try {
    const current = readStopRecord(() => effects.read())
    if (!sameStopState(current, expected)) throw refusal()
    requireNamespaceBinding(expected, init, effects.phase())
    confirmLauncher(init, effects.inspect(expected.pid))
  } catch {
    throw new StandOperatorError(
      'disposable launch ownership could not be verified; state preserved',
    )
  }
}

async function terminateNamespace(run: string, init: Launcher, effects: StopEffects) {
  const namespace = effects.namespace
  if (!namespace) throw refusal()
  confirmLauncher(init, effects.inspect(init.pid))
  if (!(await effects.requestStop(run))) throw refusal()
  // Linux drains the PID namespace before its init becomes a zombie or disappears.
  const remaining = () => (namespace.process(init.pid)?.birth === init.birth ? [init.pid] : [])
  if (!(await effects.waitGone(remaining, 20))) throw refusal()
}

async function stopSelected(state: StopRecord, target: Launcher, effects: StopEffects) {
  const record = effects.namespace?.record
  if (state.namespaceBirth === undefined && record === undefined) {
    await terminateDisposable(state.stopRun, target, effects)
    // A snapshot cannot prove retirement of legacy descendants outside the launcher scope.
    return false
  }
  requireNamespaceBinding(state, target, record)
  await terminateNamespace(state.stopRun, target, effects)
  return true
}

/**
 * @param read The selected disposable stand's own state reader.
 * @param scope Exact launcher and disposable layout for this checkout.
 * @param effects Local process facts and stop effects, unavailable off Linux.
 */
export async function stopRecordedStand(
  read: () => unknown,
  scope: StopScope,
  effects: StopEffects,
): Promise<void> {
  const state = readStopRecord(read)
  if (state === undefined) {
    const record = effects.namespace?.record
    if (record !== undefined && record.phase !== 'retired') throw refusal()
    if (effects.hasLaunchUrl()) throw refusal()
    await requirePortFree(record?.port ?? scope.defaultPort, effects.portFree)
    return
  }
  const target = selectLauncher(state, scope, effects.inspect(state.pid))
  const homeVerified = await stopSelected(state, target, effects)
  await requirePortFree(state.port, effects.portFree)
  if (!homeVerified)
    throw new StandOperatorError(
      'stand launcher stopped; home ownership could not be verified; state preserved',
    )
  clearRecordedStand(state, effects)
  effects.reportStopped()
}

function clearRecordedStand(state: StopRecord, effects: StopEffects): void {
  try {
    effects.cleanup.verify(state)
    effects.cleanup.removeSample(state.sampleRun)
    effects.cleanup.removeLaunchUrl()
    effects.namespace?.retire(state.port)
    effects.cleanup.removeState()
  } catch {
    throw refusal()
  }
}

async function requirePortFree(port: number, probe = portFree): Promise<void> {
  if (await probe(port)) return
  const label = Number.isSafeInteger(port) ? `port ${String(port)}` : 'the stand port'
  throw new StandOperatorError(`${label} still in use`)
}

function clearStopped(sampleRun?: string): void {
  removeSampleSocket(instance.resettable, layout.run, sampleRun)
  rmSync(statePath, { force: true })
  rmSync(launchUrlPath, { force: true })
}

function reportStopped(): void {
  console.log('stand stopped; no stand processes remain')
}

async function requestLauncherStop(run: string): Promise<boolean> {
  const path = stopEndpoint(layout.run, run)
  const info = ownPathInfo(path)
  if (!info?.isSocket() || info.uid !== process.getuid?.()) return false
  try {
    const socket = createConnection(path)
    try {
      socket.once('connect', () => socket.end(run))
      return (await readStopFrame(socket, run.length)) === run
    } finally {
      socket.destroy()
    }
  } catch {
    return false
  }
}

/** Delegate live disposable shutdown to the proved launcher rather than stopping it as a lasting unit. */
async function stop(): Promise<void> {
  if (!lasting) {
    const scope = {
      runner: servePath,
      root: layout.root,
      home: layout.home,
      defaultPort: instance.port,
    }
    const record = readNamespacePhase()
    await stopRecordedStand(readDisposableStopState, scope, {
      inspect: inspectDisposable,
      sessionMembers: linuxSession,
      homeProcesses: () => observeDisposableHome(scope.home, process.getuid?.()),
      requestStop: requestLauncherStop,
      waitGone,
      hasLaunchUrl: () => ownPathInfo(launchUrlPath) !== undefined,
      portFree,
      namespace: {
        record,
        process: linuxProcess,
        retire(port) {
          const current = readNamespacePhase()
          if (current?.phase !== 'launching' || record?.phase !== 'launching') throw refusal()
          if (current.run !== record.run || current.port !== port || record.port !== port)
            throw refusal()
          writeNamespacePhase({ phase: 'retired', port })
        },
      },
      cleanup: {
        verify(state) {
          const latest = readStopRecord(readDisposableStopState)
          if (!sameStopState(latest, state)) throw refusal()
          // The lifecycle slot excludes other CLI writers; child close ended launcher publication.
          hasPrivateStopFile(launchUrlPath)
        },
        removeSample: (sampleRun) => {
          removeSampleSocket(true, layout.run, sampleRun)
        },
        removeLaunchUrl: () => {
          rmSync(launchUrlPath, { force: true })
        },
        removeState: () => {
          rmSync(statePath, { force: true })
        },
      },
      reportStopped,
    })
    return
  }
  // A unit that is not installed yet has nothing to stop.
  systemctl('stop', unitName)
  const state = readState()
  if (state) await stopLastingRecorded(state)
  await stopLeftovers()
  await requirePortFree(state?.port ?? instance.port)
  clearStopped(state?.sampleRun)
  reportStopped()
}

class UnknownLaunchPublication extends StandOperatorError {
  constructor() {
    super('Disposable launch could not be recorded; retaining its lifecycle slot')
  }
}

/**
 * @param root Private stand root.
 * @param operation The disposable lifecycle command.
 * @returns Completion of the command holding the lifecycle slot.
 */
export async function withDisposableLifecycle(root: string, operation: () => Promise<void>) {
  const slot = join(root, 'lifecycle.lock')
  try {
    mkdirSync(root, { recursive: true, mode: 0o700 })
    const info = lstatSync(root)
    if (!info.isDirectory() || realpathSync(root) !== root) throw refusal()
    verifyPrivateState(info.uid, info.mode)
  } catch {
    throw new StandOperatorError(
      'stand state directory .local/stand must be a real directory owned by this user with mode 0700; refusing to continue; if only the mode differs, run: chmod 700 .local/stand',
    )
  }
  try {
    mkdirSync(slot, { mode: 0o700 })
  } catch (error) {
    if (errorCode(error) !== 'EEXIST') throw refusal()
    throw new StandOperatorError(
      'stand lifecycle lock .local/stand/lifecycle.lock is held by another stand command or left over from an interrupted one; refusing to continue',
    )
  }
  let release = true
  try {
    await operation()
  } catch (error) {
    release = !(error instanceof UnknownLaunchPublication)
    throw error
  } finally {
    if (release) releaseLifecycleSlot(slot)
  }
}

function releaseLifecycleSlot(slot: string): void {
  try {
    rmdirSync(slot)
  } catch {
    throw refusal()
  }
}

async function disposableLifecycle(operation: () => Promise<void>): Promise<void> {
  if (lasting || process.platform !== 'linux') return operation()
  await withDisposableLifecycle(layout.root, async () => {
    try {
      if (verifyRunDirectory()) {
        hasPrivateStopFile(statePath)
        hasPrivateStopFile(currentLogPath)
        hasPrivateStopFile(launchUrlPath)
      }
    } catch {
      throw refusal()
    }
    await operation()
  })
}

/**
 * Refuse a lasting or still-running stand before deleting anything. Never read the credentials
 * file to distinguish a generated signing secret from a saved provider key; require consent.
 * @param discardCredentials - Explicit permission to discard an existing credentials file.
 */
async function reset(discardCredentials: boolean): Promise<void> {
  if (!instance.resettable)
    throw new StandOperatorError("the lasting stand holds the owner's data; it is never reset")
  if (running()) throw new StandOperatorError('stop the stand first')
  if (process.platform === 'linux') {
    requireRetiredDisposableRun()
    await verifyDisposableReset(readNamespacePhase())
  }
  const credentialsPath = join(layout.home, '.credentials.yaml')
  if (existsSync(credentialsPath) && !discardCredentials) {
    throw new StandOperatorError(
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

/**
 * Admit reset only from absent data or positive retirement under the lifecycle slot.
 * @param known Validated private namespace phase for the exact home, if present.
 * @param effects Observations performed before deletion or credential handling.
 * @param effects.verifyDirectories Require canonical owned data directories.
 * @param effects.hasData Whether any of the four disposable data directories exists.
 * @param effects.probe Whether the exact previously reserved port is still free.
 */
export async function verifyDisposableReset(
  known: NamespacePhase | undefined,
  effects = {
    verifyDirectories: verifyNamespaceDirectories,
    hasData: hasDisposableData,
    probe: portFree,
  },
): Promise<void> {
  if (known?.phase === 'retired') {
    effects.verifyDirectories()
    if (known.port !== null) await requirePortFree(known.port, effects.probe)
    return
  }
  if (known)
    throw new StandOperatorError('stand run state is still present; refusing to reuse this home')
  if (effects.hasData())
    throw new StandOperatorError('stand home ownership could not be verified; refusing to reset')
}

function unverifiedDisposableCleanup(
  pid: number | undefined,
  phase: NamespacePhase | undefined,
): boolean {
  if (!isLinuxDisposable) return false
  if (!hasRetainedDisposableRun()) return phase !== undefined && phase.phase !== 'retired'
  if (pid === undefined) return true
  const launcher = inspectDisposable(pid)
  if (launcher === undefined) return true
  const state = readStopRecord(readDisposableStopState)
  if (!state || launcher.stopRun !== state.stopRun) return true
  return unverifiedNamespaceLauncher(phase, launcher, state)
}

function unverifiedNamespaceLauncher(
  phase: NamespacePhase | undefined,
  launcher: Launcher,
  state: StopRecord,
): boolean {
  if (!phase) return state.namespaceBirth !== undefined
  if (phase.phase !== 'launching' || phase.run !== state.stopRun || phase.port !== state.port)
    return true
  return !launcher.namespaceInit || launcher.birth !== state.namespaceBirth
}

/** A missing launcher is not a clean stop while the run artifacts remain. */
function status(): void {
  const pid = runningPid()
  const phase = isLinuxDisposable ? readNamespacePhase() : undefined
  if (unverifiedDisposableCleanup(pid, phase)) {
    console.log('stand launcher not verified; cleanup not verified; state preserved')
    return
  }
  console.log(
    pid === undefined ? 'stopped' : `running on port ${String(instance.port)} (pid ${String(pid)})`,
  )
  if (lasting) {
    const logUnit = console.log.bind(console)
    const enabled = systemctl('is-enabled', unitName)
    logUnit(`unit ${unitName}: ${enabled.stdout || 'not installed'}`)
  }
  reportProcesses(pid, phase)
  if (existsSync(currentArchivePath)) {
    console.log(`installed archive: ${readFileSync(currentArchivePath, 'utf8').trim()}`)
  }
  if (pid !== undefined && process.platform === 'linux') {
    console.log(`cgroup: ${readFileSync(`/proc/${String(pid)}/cgroup`, 'utf8').trim()}`)
  }
}

function reportProcesses(pid: number | undefined, phase: NamespacePhase | undefined): void {
  if (phase) {
    console.log(`stand namespace init: ${String(pid ?? 'none')}`)
    return
  }
  const processes = standPids().join(', ')
  console.log(`stand processes: ${processes || 'none'}`)
}

function runSampleCommand(command: SampleRequest, options: readonly string[]): Promise<string> {
  const stand = {
    find: () => readSampleState(layout.run, statePath),
    alive,
    owns: (pid: number, sampleRun: string) =>
      ownsSampleProcess({ pid, runner: servePath, root: layout.root, sampleRun }),
    send: (run: string) => deliverSampleRequest(layout.run, run, command),
  }
  return command === sampleRequest.change
    ? changeSampleCourse(instance.resettable, options, stand)
    : rereadSampleCourse(command, instance.resettable, options, stand)
}

if (isMain) {
  const options = lasting ? cli.slice(2) : cli.slice(1)
  const portIndex = options.indexOf('--port')
  // The lasting stand keeps its documented port; only the disposable one may move.
  const port = !lasting && portIndex >= 0 ? Number(options[portIndex + 1]) : instance.port
  try {
    forbidden = [
      ...new Set(
        forbiddenRoots(instance, instances, ownerHomes, repo).flatMap((path) => [path, real(path)]),
      ),
    ]
    if (!Number.isInteger(port) || port <= 0)
      throw new StandOperatorError('--port needs a port number')
    const sample = sampleCourseArguments(repo, command, options, instance.resettable)
    if (sample?.variant !== undefined && process.platform !== 'linux')
      throw new StandOperatorError(
        'The selected sample variant requires the Linux disposable stand',
      )
    if (command === 'start') {
      const withModel = options.includes('--with-model')
      await disposableLifecycle(() => start(port, withModel, sample))
    } else if (command === 'update') await update(port, flag)
    else if (command === 'stop') await disposableLifecycle(stop)
    else if (command === 'reset')
      await disposableLifecycle(() => reset(flag === '--discard-credentials'))
    else if (command === 'status') status()
    else if (
      command === sampleRequest.change ||
      command === sampleRequest.retireSource ||
      command === sampleRequest.publishEdition
    ) {
      console.log(await runSampleCommand(command, options))
    } else
      throw new StandOperatorError(
        'usage: node scripts/stand.ts start [--port N] [--with-model] [--with-sample-course[=russian-reading|=source-reread|=russian-reading-with-reread]] | stop | reset [--discard-credentials] | status | change-sample | retire-reread-source | publish-reread-edition\n' +
          '       node scripts/stand.ts --lasting start | stop | status | update [archive.tgz]',
      )
  } catch (error) {
    console.error(`stand: ${standFailureMessage(error)}`)
    process.exitCode = 1
  }
}
