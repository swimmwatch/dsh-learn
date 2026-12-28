import { randomUUID } from 'node:crypto'
import { dirname, isAbsolute } from 'node:path'

import { privateDirectories, processEnvironment } from './processing-process-environment.ts'

export const PROCESS_LOOPBACK = '127.0.0.1'
export type ProcessEndpoint = Readonly<{ host: typeof PROCESS_LOOPBACK; port: number }>
export type ProcessBind = Readonly<{ host: typeof PROCESS_LOOPBACK | '0.0.0.0'; port: number }>

export type ProcessRoute =
  | Readonly<{ kind: 'native'; executable: string }>
  | Readonly<{
      kind: 'container'
      approved: boolean
      executable: string
      image: string
      network: string
      user: `${number}:${number}`
      memoryBytes: number
      cpus: number
      processes: number
      mounts: readonly string[]
    }>

export type ProcessLaunch = Readonly<{
  executable: string
  args: readonly string[]
  options: Readonly<{
    cwd: string
    env: Readonly<Record<string, string>>
    stdio: 'ignore'
    windowsHide: true
  }>
  endpoint: ProcessEndpoint
}> &
  (Readonly<{ kind: 'native' }> | Readonly<{ kind: 'container'; name: string; image: string }>)

const positive = (value: number) => Number.isFinite(value) && value > 0
const PINNED_IMAGE = /^[\w./:-]+@sha256:[a-f\d]{64}$/u
const ENGINE_OBJECT = /^\w[\w.-]*$/u
const NONROOT_USER = /^[1-9]\d*:[1-9]\d*$/u
const BUILTIN_NETWORKS = new Set(['bridge', 'default', 'host', 'none'])

/** Desktop facts are supplied by the qualified engine, not inferred from its installation. */
export type ContainerQualification = Readonly<{
  localEngine: boolean
  closedImageAndMounts: boolean
  isolatedNetwork: boolean
  desktopLoopback: boolean
}>

/**
 * No route is substituted when the exact launch cannot be represented safely.
 * @param route Previously resolved pinned route.
 * @param platform Observed host OS.
 * @param systemRoot Qualified Windows system directory.
 * @param container Exact local engine, settings and network evidence for this route.
 * @returns Whether this exact route can be launched.
 */
export function canLaunch(
  route: ProcessRoute,
  platform: NodeJS.Platform,
  systemRoot: string | undefined,
  container: ContainerQualification | undefined,
): boolean {
  if (!isAbsolute(route.executable)) return false
  if (platform === 'win32' && !systemRoot) return false
  if (route.kind === 'native') return true
  if (!route.approved || !container) return false
  if (!qualifiedEngine(container, platform)) return false
  return validContainer(route)
}

const qualifiedEngine = (container: ContainerQualification, platform: NodeJS.Platform) =>
  container.localEngine &&
  container.closedImageAndMounts &&
  container.isolatedNetwork &&
  (platform === 'linux' || container.desktopLoopback)

function validContainer(route: Extract<ProcessRoute, { kind: 'container' }>) {
  return (
    !route.image.startsWith('-') &&
    PINNED_IMAGE.test(route.image) &&
    ENGINE_OBJECT.test(route.network) &&
    !BUILTIN_NETWORKS.has(route.network) &&
    NONROOT_USER.test(route.user) &&
    [route.memoryBytes, route.cpus, route.processes].every(positive) &&
    Number.isSafeInteger(route.processes) &&
    Number.isSafeInteger(route.memoryBytes)
  )
}

/**
 * Build exact shell-free arguments; host loopback is not the container's bind address.
 * @param route Admitted staged binary or pinned local image on a qualified engine.
 * @param endpoint The selected host loopback address.
 * @param vendorArgs Exact arguments prepared for this run by the part owner.
 * @param dirs Already verified private directories.
 * @param systemRoot Qualified system directory on Windows only.
 * @param disableQdrantTelemetry Inject the closed telemetry setting for Qdrant.
 * @returns The command, never a shell or executable lookup in the parent's environment.
 */
export function processLaunch(
  route: ProcessRoute,
  endpoint: ProcessEndpoint,
  vendorArgs: readonly string[],
  dirs: ReturnType<typeof privateDirectories>,
  systemRoot?: string,
  disableQdrantTelemetry?: true,
): ProcessLaunch {
  const executable = route.executable
  const options = {
    cwd: dirs.cwd,
    env: processEnvironment(
      dirname(executable),
      dirs,
      systemRoot,
      route.kind === 'native' ? disableQdrantTelemetry : undefined,
    ),
    stdio: 'ignore',
    windowsHide: true,
  } as const
  if (route.kind === 'native')
    return { kind: 'native', executable, endpoint, args: vendorArgs, options }
  const name = `dsh-learn-processing-${randomUUID()}`
  const args = containerArgs(route, name, endpoint, vendorArgs, disableQdrantTelemetry)
  return { kind: 'container', executable, endpoint, args, options, name, image: route.image }
}

/**
 * The vetted image and mounts are the only vendor inputs to Docker options.
 * @param route Admitted image and engine configuration.
 * @param name Fresh name for this run, not the proof used to stop it.
 * @param endpoint Host loopback publishing address.
 * @param vendorArgs Arguments passed after the pinned image reference.
 * @param disableQdrantTelemetry Inject the closed telemetry setting for Qdrant.
 * @returns Arguments for the already installed exact engine executable.
 */
function containerArgs(
  route: Extract<ProcessRoute, { kind: 'container' }>,
  name: string,
  endpoint: ProcessEndpoint,
  vendorArgs: readonly string[],
  disableQdrantTelemetry?: true,
): readonly string[] {
  const containerDirs = { cwd: '/tmp', home: '/tmp', temporary: '/tmp' }
  const env = processEnvironment(
    '/usr/local/bin:/usr/bin:/bin',
    containerDirs,
    undefined,
    disableQdrantTelemetry,
  )
  const envArgs = Object.entries(env).map(([key, value]) => `--env=${key}=${value}`)
  const mounts = route.mounts.map((mount) => `--mount=${mount}`)
  const port = String(endpoint.port)
  return [
    'run',
    '--rm',
    '--pull=never',
    `--name=${name}`,
    `--network=${route.network}`,
    `--publish=${PROCESS_LOOPBACK}:${port}:${port}/tcp`,
    '--read-only',
    '--cap-drop=ALL',
    '--security-opt=no-new-privileges',
    '--log-driver=none',
    '--no-healthcheck',
    '--workdir=/tmp',
    '--tmpfs=/tmp:rw,noexec,nosuid,nodev',
    `--user=${route.user}`,
    `--memory=${String(route.memoryBytes)}`,
    `--memory-swap=${String(route.memoryBytes)}`,
    `--cpus=${String(route.cpus)}`,
    `--pids-limit=${String(route.processes)}`,
    ...envArgs,
    ...mounts,
    route.image,
    ...vendorArgs,
  ]
}
