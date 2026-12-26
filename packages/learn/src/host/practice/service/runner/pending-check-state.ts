import { type RunnerChange, safeChangeFailureReason } from './change-contract.ts'
import { type ProfileId, shippedProfileIds } from './check-profile-scope.ts'

const failed = { state: 'failed', step: null, reason: safeChangeFailureReason(undefined) } as const
export const interrupted = (c: RunnerChange) => (c.state === 'running' ? { ...c, ...failed } : c)

export const validPendingCheck = (changes: RunnerChange[], runId?: string) => {
  const active = changes.filter(({ state }) => state === 'running')
  return (
    active.length <= 1 &&
    (!runId ||
      active.some((c) => c.request.kind === 'install-profile' && c.step === 'control-runs'))
  )
}

export const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null
export const fields = (value: unknown, keys: string): value is Record<string, unknown> => {
  const names = keys.split(' ')
  if (!object(value)) return false
  const ownKeys = Object.keys(value)
  if (ownKeys.length !== names.length) return false
  return names.every((key) => Object.hasOwn(value, key))
}
const text = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''
export const timestamp = (value: unknown) => {
  if (!text(value)) return false
  const time = Date.parse(value)
  return Number.isFinite(time)
}
export const uuid = (value: unknown): value is string =>
  typeof value === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/iu.test(value)
type Link = [runId: string, profileId: ProfileId]
const profileIds = Object.values(shippedProfileIds)
const link = (value: unknown): value is Link =>
  Array.isArray(value) &&
  value.length === 2 &&
  uuid(value[0]) &&
  profileIds.some((id) => id === value[1])
const links = (value: unknown): value is Link[] => {
  if (!Array.isArray(value) || !value.every(link)) return false
  const uniqueRunIds = new Set(value.map(([id]) => id))
  return uniqueRunIds.size === value.length
}
type StoredChecks = { pendingRunId?: string; checkProfiles?: Link[] }
export const envelope = (value: unknown): value is Record<string, unknown> & StoredChecks => {
  if (!object(value)) return false
  const { pendingRunId, checkProfiles, ...data } = value
  if (!fields(data, 'changes installationId profiles version')) return false
  return (
    text(data.installationId) &&
    Number.isSafeInteger(data.version) &&
    (pendingRunId === undefined || uuid(pendingRunId)) &&
    (checkProfiles === undefined || links(checkProfiles))
  )
}
