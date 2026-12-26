import {
  CHANGE_STATES,
  CHANGE_STEPS,
  CONTROL_SOLUTIONS,
  type RunnerChange,
  safeChangeFailureReason,
} from './change-contract.ts'

export const hasFields = (
  value: unknown,
  ...fields: string[]
): value is Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const keys = Object.keys(value)
  return keys.length === fields.length && fields.every((field) => Object.hasOwn(value, field))
}
const member = (choices: readonly unknown[], value: unknown) => choices.includes(value)
export const nonempty = (value: unknown) => {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return trimmed.length > 0
}

function isRequest(value: unknown) {
  if (hasFields(value, 'kind')) return value.kind === 'remove-all'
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
type Candidate = Omit<RunnerChange, 'reason'> & { reason: string | null }
function isChange(value: unknown, id: string): value is Candidate {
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

export const decodeChangeRecord = (value: unknown, id: string): RunnerChange | undefined => {
  if (!isChange(value, id)) return
  const reason = value.state === 'failed' ? safeChangeFailureReason(value.reason) : null
  return { ...value, reason }
}
