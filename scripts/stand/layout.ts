/** Pure stand layout, environment and isolation rules. No I/O. */
import { join, relative, resolve } from 'node:path'

export const DSH_VERSION = '0.3.0-rc.4'
export const BETTER_SIDEBAR_SPEC = 'dsh-better-sidebar@0.36.0'
export const STAND_PROFILE = 'web'
export const SAMPLE_RUN_ENV = 'DSH_LEARN_SAMPLE_RUN'
export const SAMPLE_RUN_FLAG = '--sample-run'
export const SAMPLE_VARIANT_ENV = 'DSH_LEARN_SAMPLE_VARIANT'
export const RUSSIAN_READING_SAMPLE = 'russian-reading'
export const SOURCE_REREAD_SAMPLE = 'source-reread'
export const DSL85_READING_SAMPLE = 'russian-reading-with-reread'
export const NATIVE_MATERIAL_ONLY = 'native-material-only'

/**
 * @param env Existing board-free Russian witness and its exact DSL-12 port selection.
 * @returns Whether this is the reserved DSL-12 fixture witness rather than a design capture.
 */
export function nativeReadingWitness(env: NodeJS.ProcessEnv): boolean {
  return (
    env.DSH_LEARN_STEP6_CONTINUE_READING === 'russian-design-batch' &&
    env.DSH_LEARN_DESIGN_READING_WITNESS === NATIVE_MATERIAL_ONLY &&
    env.DSH_LEARN_RUSSIAN_DESIGN_PORT === '43180'
  )
}

interface StandInstance {
  name: 'disposable' | 'lasting'
  root: string
  port: number
  /** Only the disposable stand may be reset; the lasting one holds the owner's courses. */
  resettable: boolean
}

/**
 * The two stands: a disposable one for checks inside the checkout, and a lasting one for
 * the owner outside any checkout, so that removing a worktree never touches its data.
 * @param repo - checkout root.
 * @param home - the user's home directory.
 * @returns both stand instances.
 */
export function standInstances(
  repo: string,
  home: string,
): Record<StandInstance['name'], StandInstance> {
  return {
    disposable: {
      name: 'disposable',
      root: join(repo, '.local', 'stand'),
      port: 43180,
      resettable: true,
    },
    lasting: {
      name: 'lasting',
      root: join(home, '.local', 'share', 'dsh-learn-preview'),
      port: 43181,
      resettable: false,
    },
  }
}

/**
 * Roots a stand must never reach: the owner's Harness homes, the other stand and, for the
 * lasting stand, the checkout.
 * @param instance - the stand being operated.
 * @param instances - both stands.
 * @param owner - the owner's Harness homes.
 * @param repo - checkout root.
 * @returns forbidden roots.
 */
export function forbiddenRoots(
  instance: StandInstance,
  instances: Record<StandInstance['name'], StandInstance>,
  owner: readonly string[],
  repo: string,
): string[] {
  const other = instance.name === 'lasting' ? instances.disposable : instances.lasting
  return [...owner, other.root, ...(instance.name === 'lasting' ? [repo] : [])]
}

/**
 * Name a packed archive after its content: pnpm keeps an installed `file:` archive whose
 * path did not change, so an unchanged name would leave the previous build installed.
 * @param name - package name.
 * @param sha256 - hex digest of the archive.
 * @returns archive file name.
 */
export function archiveFileName(name: string, sha256: string): string {
  return `${name}-${sha256.slice(0, 12)}.tgz`
}

/**
 * Compare the installed package with the archive it was installed from.
 * @param archive - archive files by path.
 * @param installed - installed files by the same paths.
 * @returns archive paths whose installed copy is missing or different.
 */
export function installedMismatches(
  archive: ReadonlyMap<string, Buffer>,
  installed: ReadonlyMap<string, Buffer>,
): string[] {
  return [...archive]
    .filter(([path, body]) => installed.get(path)?.equals(body) !== true)
    .map(([path]) => path)
}

const NOT_ACTIVATED = /^dsh: warning: .*did not activate.*$/m

/**
 * Judge a stand start from its log.
 * @param log - stand process output.
 * @returns problems; empty when dsh is ready and every entry activated.
 */
export function startupProblems(log: string): string[] {
  const problems = parseLaunchUrl(log) === undefined ? ['dsh did not report readiness'] : []
  const inactive = NOT_ACTIVATED.exec(log)?.[0]
  return inactive === undefined ? problems : [...problems, inactive]
}

/**
 * Blank the login token of the startup line, keeping the length so that the log can be
 * rewritten in place while dsh keeps appending to it.
 * @param log - stand process output.
 * @returns the log without the token.
 */
export function redactLaunchToken(log: string): string {
  return log.replace(
    /^(dsh web: http\S*?[?&]token=)(\S+)$/m,
    (_, start: string, token: string) => `${start}${'*'.repeat(token.length)}`,
  )
}

type StandLayout = Record<
  | 'root'
  | 'home'
  | 'agentsHome'
  | 'osHome'
  | 'workspace'
  | 'packages'
  | 'run'
  | 'logs'
  | 'browser'
  | 'evidence',
  string
>

/**
 * Derive every stand path from one root.
 * @param root - stand root directory.
 * @returns absolute stand paths.
 */
export function standLayout(root: string): StandLayout {
  const base = resolve(root)
  return {
    root: base,
    home: join(base, 'dsh-home'),
    agentsHome: join(base, 'agents-home'),
    osHome: join(base, 'os-home'),
    workspace: join(base, 'workspace'),
    packages: join(base, 'packages'),
    run: join(base, 'run'),
    logs: join(base, 'logs'),
    browser: join(base, 'browser'),
    evidence: join(base, 'evidence'),
  }
}

// Only these inherited variables reach the stand; everything else, including the
// owner's DSH_* context and provider keys that credentials would fall back to, is dropped.
const INHERITED = new Set([
  'PATH',
  'LANG',
  'LANGUAGE',
  'LC_ALL',
  'LC_CTYPE',
  'TERM',
  'TZ',
  'SHELL',
  'TMPDIR',
  'TEMP',
  'TMP',
  'SYSTEMROOT',
  'COMSPEC',
  'PATHEXT',
  'WINDIR',
])

/**
 * Build the stand process environment.
 * @param layout - stand paths.
 * @param inherited - the launching environment.
 * @param sampleVariant - Named fixture admitted for this specific launch; absent for setup commands and restarts.
 * @returns the environment for every stand process.
 */
export function standEnv(
  layout: StandLayout,
  inherited: Record<string, string | undefined>,
  sampleVariant?: string,
): Record<string, string> {
  const env: Record<string, string> = {}
  for (const [key, value] of Object.entries(inherited)) {
    if (value === undefined) continue
    const name = key.toUpperCase()
    if (INHERITED.has(name)) env[key] = value
  }
  // The already admitted initial launch carries the opt-in, never a later ordinary start.
  if (sampleVariant === RUSSIAN_READING_SAMPLE && nativeReadingWitness(inherited)) {
    env.DSH_LEARN_STEP6_CONTINUE_READING = 'russian-design-batch'
    env.DSH_LEARN_DESIGN_READING_WITNESS = NATIVE_MATERIAL_ONLY
    env.DSH_LEARN_RUSSIAN_DESIGN_PORT = '43180'
  }
  return {
    ...env,
    HOME: layout.osHome,
    USERPROFILE: layout.osHome,
    XDG_CONFIG_HOME: join(layout.osHome, '.config'),
    XDG_DATA_HOME: join(layout.osHome, '.local', 'share'),
    XDG_STATE_HOME: join(layout.osHome, '.local', 'state'),
    XDG_CACHE_HOME: join(layout.osHome, '.cache'),
    DSH_HOME: layout.home,
    DSH_AGENTS_HOME: layout.agentsHome,
  }
}

const isWithin = (parent: string, child: string): boolean => {
  const path = relative(resolve(parent), resolve(child))
  return path === '' || (!path.startsWith('..') && !/^[a-z]:/i.test(path))
}

const PATH_VARIABLES = [
  'HOME',
  'USERPROFILE',
  'XDG_CONFIG_HOME',
  'XDG_DATA_HOME',
  'XDG_STATE_HOME',
  'XDG_CACHE_HOME',
  'DSH_HOME',
  'DSH_AGENTS_HOME',
]

/**
 * Refuse a layout or environment that reaches a forbidden root.
 * @param layout - stand paths.
 * @param env - stand environment.
 * @param forbidden - roots the stand must never use, such as the owner's ~/.dsh.
 * @throws {Error} when a stand path or a path variable resolves into a forbidden root.
 */
export function assertIsolated(
  layout: StandLayout,
  env: Record<string, string>,
  forbidden: readonly string[],
): void {
  const entries: [string, string][] = [
    ...Object.entries(layout),
    ...PATH_VARIABLES.map((key): [string, string] => [key, env[key] ?? '']),
  ]
  for (const [key, path] of entries) {
    if (path === '') throw new Error(`stand ${key} is not set`)
    for (const root of forbidden) {
      if (isWithin(root, path)) throw new Error(`stand ${key} resolves into a forbidden root`)
    }
    if (PATH_VARIABLES.includes(key) && !isWithin(layout.root, path)) {
      throw new Error(`stand ${key} is outside the stand root`)
    }
  }
}

/**
 * Find lines of composed configuration that mention a forbidden root.
 * @param text - output of `dsh --dump-config`.
 * @param forbidden - roots the stand must never use.
 * @returns offending lines.
 */
export function findForbiddenReferences(text: string, forbidden: readonly string[]): string[] {
  return text.split('\n').filter((line) => forbidden.some((root) => line.includes(root)))
}

/**
 * Read the tokenized launch URL from a dsh web startup log.
 * @param log - stand process output.
 * @returns the launch URL, if printed.
 */
export function parseLaunchUrl(log: string): URL | undefined {
  const match = /^dsh web: (http\S+)$/m.exec(log)
  return match?.[1] === undefined ? undefined : new URL(match[1])
}

/**
 * The systemd user unit of the lasting stand. It runs the copy of `serve.ts` kept in the
 * stand root, so removing a checkout leaves the stand working; `default.target` starts it
 * with the user manager, which lingering keeps running after a reboot.
 * @param root - lasting stand root.
 * @param port - listen port.
 * @param dsh - dsh executable, a path or a name looked up in the unit's PATH.
 * @returns unit file text.
 */
export function lastingUnit(root: string, port: number, dsh: string): string {
  const listen = `--profile ${STAND_PROFILE} --no-open --host 127.0.0.1 --port ${String(port)}`
  return [
    '[Unit]',
    `Description=DSH Learn lasting stand on 127.0.0.1:${String(port)}`,
    '',
    '[Service]',
    'Type=simple',
    `EnvironmentFile=${root}/run/unit.env`,
    `ExecStart=/usr/bin/env node "${root}/bin/serve.ts" "${root}" -- "${dsh}" ${listen}`,
    'UMask=0077',
    'Restart=on-failure',
    'RestartSec=10',
    '',
    '[Install]',
    'WantedBy=default.target',
    '',
  ].join('\n')
}
