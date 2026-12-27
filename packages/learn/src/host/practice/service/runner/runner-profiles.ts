import { GO_REPORT } from '../../model/go-report.ts'
import { PYTHON_REPORT } from '../../model/python-report.ts'
import { TYPESCRIPT_REPORT } from '../../model/typescript-report.ts'
import type { RunnerStatus } from './status-contract.ts'

const MIB = 1024 ** 2
const KIB = 1024
const ARCHITECTURE = 'amd64'
const SOLUTION = Object.freeze({ bytes: 16 * MIB, inodes: 1_000 })
const TEMP = Object.freeze({ path: '/tmp', bytes: 512 * MIB, inodes: 20_000 })

/**
 * Use the same image identity for launching a runner and interpreting its report.
 * @param language Selects the checked-in launch conventions for the report producer.
 * @param imageDigest Exact pin supplied by the corresponding report reader.
 * @param timeMs Shipped wall limit before any caller ceiling.
 * @param memoryMiB Shipped memory limit, normalized to bytes for launch and status.
 * @param outputMiB Writable output volume capacity, not the retained stderr allowance.
 * @param reportBytes Separate budget for the structured report payload.
 * @param extraEnv Overrides required by the pinned runner image.
 * @returns A common source of launch arguments and the advertised resource limits.
 */
function profile(
  language: 'python' | 'go' | 'typescript',
  imageDigest: string,
  timeMs: number,
  memoryMiB: number,
  outputMiB: number,
  reportBytes: number,
  extraEnv?: Readonly<Record<string, string>>,
) {
  const output = Object.freeze({ bytes: outputMiB * MIB, inodes: 20_000 })
  return {
    language,
    imageDigest,
    image: `exercism/${language}-test-runner@${imageDigest}`,
    architecture: ARCHITECTURE,
    emulated: false,
    user: language === 'go' ? '1000:1000' : '65534:65534',
    command: [language === 'typescript' ? 'bash' : 'sh', '/opt/test-runner/bin/run.sh'],
    env: { HOME: TEMP.path, ...extraEnv },
    workspace: Object.freeze({ solution: SOLUTION, temp: TEMP, output }),
    limits: {
      timeMs,
      memoryBytes: memoryMiB * MIB,
      cpus: 1,
      processes: 256,
      files: SOLUTION.inodes + TEMP.inodes + output.inodes,
      diskBytes: SOLUTION.bytes + TEMP.bytes + output.bytes,
      outputBytes: 32 * KIB,
      reportBytes,
    } satisfies RunnerStatus['profiles'][number]['limits'],
  } as const
}

export const PROFILES = [
  profile('python', PYTHON_REPORT.imageDigest, 15_000, 512, 64, 2 * KIB),
  profile('go', GO_REPORT.imageDigest, 20_000, 1024, 64, MIB, {
    GOCACHE: '/home/appuser/.cache/go-build',
    GODEBUG: 'goindex=0',
  }),
  profile('typescript', TYPESCRIPT_REPORT.imageDigest, 40_000, 1024, 384, 8 * KIB, {
    NODE_OPTIONS: '--max-old-space-size=4096',
  }),
] as const

export type RunnerLanguage = (typeof PROFILES)[number]['language']
export const runnerProfile = (language: RunnerLanguage) =>
  PROFILES.find((p) => p.language === language)

export const shippedRunnerProfiles = (
  os: unknown,
  architecture: unknown,
  host: Pick<NodeJS.Process, 'platform' | 'arch'> = process,
) => {
  const native = host.platform === 'linux' && host.arch === 'x64'
  return native && os === 'linux' && (architecture === 'x86_64' || architecture === ARCHITECTURE)
    ? PROFILES
    : []
}
