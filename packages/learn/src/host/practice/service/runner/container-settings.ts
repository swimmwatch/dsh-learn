import { OWNERSHIP_LABELS } from './owned-objects.ts'
import { type RunnerLanguage, runnerProfile } from './runner-profiles.ts'

export const CHECK_PATHS = { solution: '/solution', output: '/output' } as const
export type CheckCeilings = Readonly<{ timeMs?: number; memoryBytes?: number }>
export type ContainerArgs = readonly [
  ...options: string[],
  entrypoint: '--entrypoint=/bin/true',
  image: `exercism/${RunnerLanguage}-test-runner@${string}`,
]
const validCeiling = (value: number | undefined) =>
  value === undefined || (Number.isSafeInteger(value) && value > 0)
const tmpfs = (path: string, { bytes, inodes }: { bytes: number; inodes: number }) =>
  `--tmpfs=${path}:rw,size=${String(bytes)},nr_inodes=${String(inodes)},mode=1777`

/**
 * Derive a launch from the shipped profile: per-check ceilings may tighten, never widen, its limits.
 * @param language Selects the pinned runner profile rather than accepting a caller image.
 * @param installationId Owner mark required for later reconciliation.
 * @param runId Mark distinguishing this container from other runs in the same installation.
 * @param ceilings Optional tighter wall and memory bounds.
 * @returns A bounded launch or no settings if the request cannot be safely represented.
 */
export const containerSettings = (
  language: RunnerLanguage,
  installationId: string,
  runId: string,
  ceilings: CheckCeilings,
) => {
  const profile = runnerProfile(language)
  const valid = [ceilings.timeMs, ceilings.memoryBytes].every(validCeiling)
  if (!profile || !installationId || !runId || !valid) return
  const { limits, workspace } = profile
  const memory = Math.min(limits.memoryBytes, ceilings.memoryBytes ?? limits.memoryBytes)
  return {
    timeMs: Math.min(limits.timeMs, ceilings.timeMs ?? limits.timeMs),
    streams: { outputBytes: limits.outputBytes, reportBytes: limits.reportBytes },
    args: [
      'create',
      '--pull=never',
      `--platform=linux/${profile.architecture}`,
      `--user=${profile.user}`,
      '--network=none',
      '--ipc=none',
      '--ulimit=msgqueue=0:0',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges',
      '--read-only',
      '--log-driver=none',
      '--no-healthcheck',
      '--stop-timeout=0',
      `--memory=${String(memory)}`,
      `--memory-swap=${String(memory)}`,
      `--cpus=${String(limits.cpus)}`,
      `--pids-limit=${String(limits.processes)}`,
      tmpfs(CHECK_PATHS.solution, workspace.solution),
      tmpfs(CHECK_PATHS.output, workspace.output),
      tmpfs(workspace.temp.path, workspace.temp) + (language === 'go' ? ',exec' : ''),
      ...Object.entries(profile.env).map(([key, value]) => `--env=${key}=${value}`),
      `--label=${OWNERSHIP_LABELS.installation}=${installationId}`,
      `--label=${OWNERSHIP_LABELS.run}=${runId}`,
      '--entrypoint=/bin/true',
      profile.image,
    ] as const satisfies ContainerArgs,
  }
}
