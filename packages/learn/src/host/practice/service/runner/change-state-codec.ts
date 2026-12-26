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
const uuid = (value: unknown): value is string =>
  typeof value === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/iu.test(value)
const change = (value: unknown): value is RunnerChange => {
  if (!object(value) || !uuid(value.changeId)) return false
  const reply = decodeChangeReply({ status: CHANGE.ok, body: value }, value.changeId, false)
  return reply?.status === CHANGE.ok && reply.body.reason === value.reason
}
const limits = (value: unknown) =>
  fields(value, 'cpus diskBytes files memoryBytes outputBytes processes reportBytes timeMs') &&
  Object.values(value).every((n) => typeof n === 'number' && Number.isFinite(n) && n > 0)
const PROFILE = 'architecture emulated imageDigest languageProfileId limits reason state verifiedAt'
const digest = (value: unknown) => typeof value === 'string' && /^sha256:[a-f\d]{64}$/u.test(value)
const profile = (value: unknown): value is RunnerProfile => {
  if (!fields(value, PROFILE) || ![value.languageProfileId, value.architecture].every(text))
    return false
  if (!digest(value.imageDigest) || !limits(value.limits) || typeof value.emulated !== 'boolean')
    return false
  const { state, verifiedAt } = value
  if (state === 'ready') return value.reason === null && time(verifiedAt)
  return state === 'error' && reason(value.reason) && verifiedAt === null
}
const check = (c: unknown) => fields(c, 'limit passed') && c.passed === true && c.limit
const proof = (value: unknown): value is IsolationProof | null => {
  if (!fields(value, 'checks engineVersion serverVersion verifiedAt')) return value === null
  const { engineVersion, serverVersion, verifiedAt, checks } = value
  if (!text(engineVersion) || !text(serverVersion) || !time(verifiedAt)) return false
  if (!Array.isArray(checks) || checks.length !== ISOLATION_LIMITS.length) return false
  const result = new Set(checks.map(check))
  return ISOLATION_LIMITS.every((limit) => result.has(limit))
}
const envelope = (v: unknown): v is Record<string, unknown> & { pendingRunId?: string } => {
  const keys = 'changes installationId profiles proof version'
  return fields(v, keys) || (fields(v, `${keys} pendingRunId`) && uuid(v.pendingRunId))
}
const phase = /^(?:install-profile:control-runs|(?:install-profile|verify):verifying-isolation)$/u
export const decodeChangeState = (v: unknown, owner: string) => {
  const invalid = { status: 'invalid' } as const
  if (!envelope(v) || !text(v.installationId) || !Number.isSafeInteger(v.version)) return invalid
  if (v.version !== STATE_VERSION) return { status: 'unsupported' } as const
  if (v.installationId !== owner) return { status: 'mismatched' } as const
  const { changes, profiles, proof: storedProof, pendingRunId } = v
  if (!list(changes, change, 'changeId') || !list(profiles, profile, 'languageProfileId'))
    return invalid
  const [active, extra] = changes.filter((item) => item.state === 'running')
  if (extra || !proof(storedProof)) return invalid
  if (pendingRunId && !phase.test(`${active?.request.kind}:${active?.step}`)) return invalid
  const state = { changes, profiles, proof: storedProof, ...(pendingRunId && { pendingRunId }) }
  return { status: 'loaded', state } as const
}
export type ChangeState = (ReturnType<typeof decodeChangeState> & { status: 'loaded' })['state']
