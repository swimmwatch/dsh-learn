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
const REPLY_ERRORS = {
  ...CHANGE_ERRORS,
  'invalid-request': 400,
  unauthorized: 401,
  'too-large': 413,
  internal: 500,
} as const
type ReplyErrorCode = keyof typeof REPLY_ERRORS
type ReplyError = { error: { code: ReplyErrorCode; message: string } }
export type RunnerChangeReply =
  | { status: typeof CHANGE.ok | typeof CHANGE.accepted; body: RunnerChange }
  | { status: (typeof REPLY_ERRORS)[ReplyErrorCode]; body: ReplyError }
const isReplyErrorCode = (code: unknown): code is ReplyErrorCode =>
  typeof code === 'string' && Object.hasOwn(REPLY_ERRORS, code)
export const matchChangeError = (code: unknown, status: number | undefined, put: boolean) => {
  if (!isReplyErrorCode(code)) return
  const allowed = code === 'change-not-found' ? !put : put || !(code in CHANGE_ERRORS)
  const expected = REPLY_ERRORS[code]
  if (allowed && status === expected) return { code, status: expected }
}

export const CHANGE_STATES = ['running', 'finished', 'failed', 'stopped'] as const
export const CHANGE_STEPS = [
  'downloading',
  'verifying-isolation',
  'control-runs',
  'waiting-for-runs',
  'removing',
] as const
export const CONTROL_SOLUTIONS = [
  'correct',
  'wrong',
  'compile-error',
  'runtime-error',
  'time-limit',
  'memory-limit',
  'trial-run',
] as const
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
  reason: string | null
}
export const admitsRequest = (
  request: { kind: string; languageProfileId?: string },
  profiles: readonly string[],
): request is RunnerChangeRequest =>
  ['verify', 'remove-all'].includes(request.kind) ||
  profiles.includes(String(request.languageProfileId))
