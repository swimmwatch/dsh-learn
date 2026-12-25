import {
  CHANGE,
  CHANGE_STATES,
  CHANGE_STEPS,
  CONTROL_SOLUTIONS,
  matchChangeError,
  type RunnerChange,
  type RunnerChangeReply,
  safeChangeFailureReason,
} from './change-contract.ts'
import { runnerError } from './status-contract.ts'

function hasFields(value: unknown, ...fields: string[]): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length === fields.length &&
    fields.every((field) => Object.hasOwn(value, field))
  )
}
const member = (choices: readonly unknown[], value: unknown) => choices.includes(value)
const nonempty = (value: unknown) => typeof value === 'string' && value.trim().length > 0

function isRequest(value: unknown) {
  if (hasFields(value, 'kind')) return value.kind === 'verify' || value.kind === 'remove-all'
  return (
    hasFields(value, 'kind', 'languageProfileId') &&
    (value.kind === 'install-profile' || value.kind === 'remove-profile') &&
    nonempty(value.languageProfileId)
  )
}

const isControlRun = (value: unknown) =>
  hasFields(value, 'languageProfileId', 'solution', 'passed') &&
  nonempty(value.languageProfileId) &&
  member(CONTROL_SOLUTIONS, value.solution) &&
  typeof value.passed === 'boolean'
type WireChange = Omit<RunnerChange, 'reason'> & { reason: string | null }
function isChange(value: unknown, id: string): value is WireChange {
  if (!hasFields(value, 'changeId', 'request', 'state', 'step', 'controlRuns', 'reason'))
    return false
  const { changeId, request, state, step, controlRuns, reason } = value
  return (
    changeId === id &&
    isRequest(request) &&
    member(CHANGE_STATES, state) &&
    (state === 'running' ? member(CHANGE_STEPS, step) : step === null) &&
    (state === 'failed' ? nonempty(reason) : reason === null) &&
    Array.isArray(controlRuns) &&
    controlRuns.every(isControlRun)
  )
}

export const decodeChangeReply = (
  { status, body }: { status: number | undefined; body: unknown },
  id: string,
  put: boolean,
): RunnerChangeReply | undefined => {
  if (status === CHANGE.ok || (put && status === CHANGE.accepted)) {
    if (!isChange(body, id)) return
    const reason = body.state === 'failed' ? safeChangeFailureReason(body.reason) : null
    return { status, body: { ...body, reason } }
  }
  if (!hasFields(body, 'error') || !hasFields(body.error, 'code', 'message')) return
  const error = matchChangeError(body.error.code, status, put)
  if (error && nonempty(body.error.message))
    return { status: error.status, body: runnerError(error.code) }
}
