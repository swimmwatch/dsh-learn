export const STATUS = { path: '/v1/status', apiVersion: 1, deadlineMs: 2_000, ok: 200 } as const

export interface RunnerStatus {
  apiVersion: number
  serverVersion: string
  docker: { available: boolean; engineVersion: string | null; reason: string | null }
  isolation: { limit: (typeof ISOLATION_LIMITS)[number]; passed: boolean; detail: string | null }[]
  isolationVerifiedAt: string | null
  profiles: RunnerProfile[]
  activeRuns: number
  changeId: string | null
}

export const ISOLATION_LIMITS = [
  'network',
  'user',
  'privileges',
  'filesystem',
  'docker-access',
  'time',
  'memory',
  'cpu',
  'processes',
  'disk',
  'files',
  'output',
  'report',
] as const
export const PROFILE_STATES = ['ready', 'error', 'removing'] as const

export interface RunnerProfile {
  languageProfileId: string
  state: (typeof PROFILE_STATES)[number]
  reason: string | null
  imageDigest: string
  architecture: string
  emulated: boolean
  limits: RunnerLimits
  verifiedAt: string | null
}

interface RunnerLimits {
  timeMs: number
  memoryBytes: number
  cpus: number
  processes: number
  files: number
  diskBytes: number
  outputBytes: number
  reportBytes: number
}

export const RUNNER_ERRORS = {
  'invalid-request': 400,
  unauthorized: 401,
  'too-large': 413,
  internal: 500,
} as const
export const runnerError = <Code extends string>(code: Code) => ({
  error: { code, message: 'Runner request rejected' },
})
