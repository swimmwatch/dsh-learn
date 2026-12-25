import { CHANGE, type RunnerChange, safeChangeFailureReason } from './change-contract.ts'
import { decodeChangeReply } from './change-reply.ts'
import type { IsolationProof } from './engine-status.ts'
import { ISOLATION_LIMITS, type RunnerProfile } from './status-contract.ts'

export const STATE_VERSION = 1
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null
const fields = (value: unknown, keys: string): value is Record<string, unknown> => {
  const names = keys.split(' ')
  if (!object(value) || Object.keys(value).length !== names.length) return false
  return names.every((key) => Object.hasOwn(value, key))
}
const text = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''
const time = (value: unknown) => text(value) && Number.isFinite(Date.parse(value))
const reason = (value: unknown) => text(value) && safeChangeFailureReason(value) === value
const list = <T>(value: unknown, check: (item: unknown) => item is T, key: keyof T): value is T[] =>
  Array.isArray(value) &&
  value.every(check) &&
  new Set(value.map((item) => item[key])).size === value.length
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/iu
const change = (value: unknown): value is RunnerChange => {
  if (!object(value) || typeof value.changeId !== 'string' || !uuid.test(value.changeId))
    return false
  const reply = decodeChangeReply({ status: CHANGE.ok, body: value }, value.changeId, false)
  return reply?.status === CHANGE.ok && reply.body.reason === value.reason
}
const limits = (value: unknown) =>
  fields(value, 'cpus diskBytes files memoryBytes outputBytes processes reportBytes timeMs') &&
  Object.values(value).every((n) => typeof n === 'number' && Number.isFinite(n) && n > 0)
const profileFields =
  'architecture emulated imageDigest languageProfileId limits reason state verifiedAt'
const digest = (value: unknown) => typeof value === 'string' && /^sha256:[a-f\d]{64}$/u.test(value)
const profile = (value: unknown): value is RunnerProfile => {
  if (!fields(value, profileFields)) return false
  if (![value.languageProfileId, value.architecture].every(text)) return false
  if (!digest(value.imageDigest) || !limits(value.limits)) return false
  const { state, emulated, verifiedAt } = value
  if (typeof emulated !== 'boolean') return false
  return state === 'ready'
    ? value.reason === null && time(verifiedAt)
    : state === 'error' && reason(value.reason) && verifiedAt === null
}
const checkLimit = (check: unknown) =>
  fields(check, 'limit passed') && check.passed === true && check.limit
const proof = (value: unknown): value is IsolationProof => {
  if (!fields(value, 'checks engineVersion serverVersion verifiedAt')) return false
  const { engineVersion, serverVersion, verifiedAt, checks } = value
  if (![text(engineVersion), text(serverVersion), time(verifiedAt)].every(Boolean)) return false
  if (!Array.isArray(checks) || checks.length !== ISOLATION_LIMITS.length) return false
  const result = new Set(checks.map(checkLimit))
  return ISOLATION_LIMITS.every((limit) => result.has(limit))
}
export const decodeChangeState = (value: unknown, owner: string) => {
  const invalid = { status: 'invalid' } as const
  if (!fields(value, 'changes installationId profiles proof version')) return invalid
  if (![text(value.installationId), Number.isSafeInteger(value.version)].every(Boolean))
    return invalid
  if (value.version !== STATE_VERSION) return { status: 'unsupported' } as const
  if (value.installationId !== owner) return { status: 'mismatched' } as const
  const { changes, profiles, proof: storedProof } = value
  if (!list(changes, change, 'changeId') || !list(profiles, profile, 'languageProfileId'))
    return invalid
  if (changes.filter((item) => item.state === 'running').length > 1) return invalid
  if (storedProof !== null && !proof(storedProof)) return invalid
  return { status: 'loaded', state: { changes, profiles, proof: storedProof } } as const
}
type Loaded = { status: 'loaded' }
export type ChangeState = Extract<ReturnType<typeof decodeChangeState>, Loaded>['state']
