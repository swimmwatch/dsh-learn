/** Pure stand layout, environment and isolation rules. No I/O. */
import { join, relative, resolve } from 'node:path'

export const DSH_VERSION = '0.3.0-rc.4'
export const BETTER_SIDEBAR_SPEC = 'dsh-better-sidebar@0.36.0'
export const STAND_PROFILE = 'web'
export const DEFAULT_PORT = 43180

export type StandLayout = Record<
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
 * @returns the environment for every stand process.
 */
export function standEnv(
  layout: StandLayout,
  inherited: Record<string, string | undefined>,
): Record<string, string> {
  const env: Record<string, string> = {}
  for (const [key, value] of Object.entries(inherited)) {
    if (value !== undefined && INHERITED.has(key.toUpperCase())) env[key] = value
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
