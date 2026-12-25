export type RunnerChangeRequest =
  | { kind: 'install-profile' | 'remove-profile'; languageProfileId: string }
  | { kind: 'verify' | 'remove-all' }
export const CHANGE = { ok: 200, accepted: 202, path: '/v1/changes', deadlineMs: 32_000 } as const
export const CHANGE_ERRORS = {
  'profile-not-found': 404,
  'change-not-found': 404,
  'change-in-progress': 409,
  'docker-unavailable': 503,
  'no-space': 507,
} as const
export type ChangeErrorCode = keyof typeof CHANGE_ERRORS
export type AdmissionError = Exclude<ChangeErrorCode, 'change-not-found' | 'change-in-progress'>
export interface RunnerChange {
  changeId: string
  request: RunnerChangeRequest
  state: 'running' | 'finished' | 'failed' | 'stopped'
  step:
    'downloading' | 'verifying-isolation' | 'control-runs' | 'waiting-for-runs' | 'removing' | null
  controlRuns: RunnerControlRun[]
  reason: string | null
}
interface RunnerControlRun {
  languageProfileId: string
  solution:
    | 'correct'
    | 'wrong'
    | 'compile-error'
    | 'runtime-error'
    | 'time-limit'
    | 'memory-limit'
    | 'trial-run'
  passed: boolean
}

export const admitsRequest = (
  request: { kind: string; languageProfileId?: string },
  profiles: readonly string[],
): request is RunnerChangeRequest =>
  ['verify', 'remove-all'].includes(request.kind) ||
  profiles.includes(String(request.languageProfileId))
