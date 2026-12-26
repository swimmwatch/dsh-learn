import { ISOLATION_LIMITS, RUNNER_ERRORS } from './status-contract.ts'
export type RunnerChangeRequest =
  | { kind: 'install-profile' | 'remove-profile'; languageProfileId: string }
  | { kind: 'verify' | 'remove-all' }
export const CHANGE = { ok: 200, accepted: 202, path: '/v1/changes', deadlineMs: 10_000 } as const
const MAX_CHANGE_WAIT_MS = 30_000
export const isChangeWait = (ms: number) =>
  Number.isInteger(ms) && ms >= 0 && ms <= MAX_CHANGE_WAIT_MS
export const changeDeadlineMs = (waitMs: number) =>
  CHANGE.deadlineMs + (isChangeWait(waitMs) ? waitMs : 0)
export const CHANGE_ERRORS = {
  'profile-not-found': 404,
  'change-not-found': 404,
  'change-in-progress': 409,
  'docker-unavailable': 503,
  'no-space': 507,
} as const
export type ChangeErrorCode = keyof typeof CHANGE_ERRORS
export type AdmissionError = Exclude<ChangeErrorCode, 'change-not-found' | 'change-in-progress'>
const REPLY_ERRORS = { ...RUNNER_ERRORS, ...CHANGE_ERRORS } as const
type ReplyErrorCode = keyof typeof REPLY_ERRORS
type ReplyError = { error: { code: ReplyErrorCode; message: string } }
export type RunnerChangeReply =
  | { status: typeof CHANGE.ok | typeof CHANGE.accepted; body: RunnerChange }
  | { status: (typeof REPLY_ERRORS)[ReplyErrorCode]; body: ReplyError }
const isReplyErrorCode = (code: unknown): code is ReplyErrorCode =>
  typeof code === 'string' && Object.hasOwn(REPLY_ERRORS, code)
export const matchChangeError = (code: unknown, status: number | undefined, put: boolean) => {
  if (!isReplyErrorCode(code) || status !== REPLY_ERRORS[code]) return
  if (code === 'change-not-found' ? !put : put || !(code in CHANGE_ERRORS)) return { code, status }
}
export const CHANGE_STATES = ['running', 'finished', 'failed', 'stopped'] as const
export const CHANGE_STEPS = [
  'downloading',
  'verifying-isolation',
  'control-runs',
  'waiting-for-runs',
  'removing',
] as const
const READINESS_CONTROLS = [
  'correct',
  'wrong',
  'compile-error',
  'runtime-error',
  'time-limit',
  'memory-limit',
] as const
export const CONTROL_SOLUTIONS = [...READINESS_CONTROLS, 'trial-run'] as const
const DOWNLOAD_FAILURES = ['docker-unavailable', 'pinned-digest-not-found', 'no-space'] as const
export type DownloadFailureReason = (typeof DOWNLOAD_FAILURES)[number]
const NAMED_FAILURE_REASONS = [
  ...DOWNLOAD_FAILURES,
  ...ISOLATION_LIMITS.map((limit) => `isolation:${limit}` as const),
  ...READINESS_CONTROLS.map((control) => `control:${control}` as const),
]
export const safeChangeFailureReason = (reason: unknown) =>
  NAMED_FAILURE_REASONS.find((allowed) => allowed === reason) ?? 'Runner operation failed'
export interface RunnerChange {
  changeId: string
  request: RunnerChangeRequest
  state: (typeof CHANGE_STATES)[number]
  step: (typeof CHANGE_STEPS)[number] | null
  controlRuns: Array<{
    languageProfileId: string
    solution: (typeof CONTROL_SOLUTIONS)[number]
    passed: boolean
  }>
  reason: ReturnType<typeof safeChangeFailureReason> | null
}
