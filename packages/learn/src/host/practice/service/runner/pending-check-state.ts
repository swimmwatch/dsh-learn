import { type RunnerChange, safeChangeFailureReason } from './change-contract.ts'
import { type ProfileId, shippedProfileIds } from './check-profile-scope.ts'

const failed = { state: 'failed', step: null, reason: safeChangeFailureReason(undefined) } as const
export const interrupted = (c: RunnerChange) => (c.state === 'running' ? { ...c, ...failed } : c)

const phase = /^(?:install-profile:control-runs|(?:install-profile|verify):verifying-isolation)$/u
export const validPendingCheck = (changes: RunnerChange[], runId?: string) => {
  const active = changes.filter(({ state }) => state === 'running')
  return (
    active.length <= 1 &&
    (!runId || active.some((c) => phase.test([c.request.kind, c.step].join(':'))))
  )
}

export const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null
export const fields = (value: unknown, keys: string): value is Record<string, unknown> => {
  const names = keys.split(' ')
  if (!object(value) || Object.keys(value).length !== names.length) return false
  return names.every((key) => Object.hasOwn(value, key))
}
export const text = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== ''
export const timestamp = (value: unknown) => text(value) && Number.isFinite(Date.parse(value))
export const uuid = (value: unknown): value is string =>
  typeof value === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/iu.test(value)
type Link = [runId: string, profileId: ProfileId]
const profileIds = Object.values(shippedProfileIds)
const link = (value: unknown): value is Link =>
  Array.isArray(value) &&
  value.length === 2 &&
  uuid(value[0]) &&
  profileIds.some((id) => id === value[1])
const links = (value: unknown): value is Link[] =>
  Array.isArray(value) &&
  value.every(link) &&
  new Set(value.map(([id]) => id)).size === value.length
type StoredChecks = { pendingRunId?: string; checkProfiles?: Link[] }
export const envelope = (value: unknown): value is Record<string, unknown> & StoredChecks => {
  if (!object(value)) return false
  const { pendingRunId, checkProfiles, ...data } = value
  delete data.firstProofFailure
  if (!fields(data, 'changes installationId profiles proof version')) return false
  return (
    text(data.installationId) &&
    Number.isSafeInteger(data.version) &&
    (pendingRunId === undefined || uuid(pendingRunId)) &&
    (checkProfiles === undefined || links(checkProfiles))
  )
}
