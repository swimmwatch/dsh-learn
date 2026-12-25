export const STATUS = { path: '/v1/status', deadlineMs: 2_000, ok: 200 } as const

export interface RunnerStatus {
  apiVersion: number
  serverVersion: string
  docker: { available: boolean; engineVersion: string | null; reason: string | null }
  isolation: { limit: RunnerIsolationLimit; passed: boolean; detail: string | null }[]
  isolationVerifiedAt: string | null
  profiles: RunnerProfile[]
  activeRuns: number
  changeId: string | null
}

export type RunnerIsolationLimit =
  | 'network'
  | 'user'
  | 'privileges'
  | 'filesystem'
  | 'docker-access'
  | 'time'
  | 'memory'
  | 'cpu'
  | 'processes'
  | 'disk'
  | 'files'
  | 'output'
  | 'report'

export interface RunnerProfile {
  languageProfileId: string
  state: 'ready' | 'error' | 'removing'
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

export interface RunnerError {
  error: { code: 'unauthorized' | 'invalid-request' | 'too-large' | 'internal'; message: string }
}
