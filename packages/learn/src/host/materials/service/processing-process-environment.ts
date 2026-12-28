import { join } from 'node:path'

type PrivateDirectories = Readonly<{ cwd: string; home: string; temporary: string }>

/**
 * Runtime settings must not be discovered beside staged artifacts or in the profile's real home.
 * @param cwd Private runtime working directory.
 * @returns The only home and scratch directories admitted to the child environment.
 */
export const privateDirectories = (cwd: string): PrivateDirectories => ({
  cwd,
  home: join(cwd, 'home'),
  temporary: join(cwd, 'tmp'),
})

/**
 * Start from an allowlist; even Windows only receives the qualified system directory.
 * @param path Explicit executable search path.
 * @param directories Private home and scratch locations.
 * @param systemRoot Qualified Windows system directory, omitted on other hosts.
 * @param disableQdrantTelemetry Inject the fixed Qdrant setting for that part only.
 * @returns Child environment without ambient variables.
 */
export function processEnvironment(
  path: string,
  directories: PrivateDirectories,
  systemRoot?: string,
  disableQdrantTelemetry?: true,
): Readonly<Record<string, string>> {
  const { home, temporary } = directories
  return {
    PATH: path,
    HOME: home,
    TMPDIR: temporary,
    LANG: 'C.UTF-8',
    ...(systemRoot
      ? { SystemRoot: systemRoot, USERPROFILE: home, TEMP: temporary, TMP: temporary }
      : {}),
    ...(disableQdrantTelemetry ? { QDRANT__TELEMETRY_DISABLED: 'true' } : {}),
  }
}
