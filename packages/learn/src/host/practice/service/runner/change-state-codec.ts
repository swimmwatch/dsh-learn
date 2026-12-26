import type { RunnerChange } from './change-contract.ts'
import { decodeChangeRecord } from './change-record.ts'
import type { IsolationProof } from './engine-status.ts'
import { type FirstProofFailure, isFirstProofFailure } from './first-proof-gate.ts'
import {
  envelope,
  fields,
  object,
  text,
  timestamp,
  uuid,
  validPendingCheck,
} from './pending-check-state.ts'
import { isSavedQualification } from './qualification-codec.ts'
import { ISOLATION_LIMITS } from './status-contract.ts'
export const STATE_VERSION = 1
const list = <T>(value: unknown, check: (item: unknown) => item is T, key: keyof T): value is T[] =>
  Array.isArray(value) &&
  value.every(check) &&
  new Set(value.map((item) => item[key])).size === value.length
const change = (value: unknown): value is RunnerChange => {
  if (!object(value) || !uuid(value.changeId)) return false
  const record = decodeChangeRecord(value, value.changeId)
  return record !== undefined && record.reason === value.reason
}
const check = (c: unknown) => fields(c, 'limit passed') && c.passed === true && c.limit
const proof = (value: unknown): value is IsolationProof | null => {
  if (!fields(value, 'checks engineVersion serverVersion verifiedAt')) return value === null
  const { engineVersion, serverVersion, verifiedAt, checks } = value
  if (!text(engineVersion) || !text(serverVersion) || !timestamp(verifiedAt)) return false
  if (!Array.isArray(checks) || checks.length !== ISOLATION_LIMITS.length) return false
  const result = new Set(checks.map(check))
  return ISOLATION_LIMITS.every((limit) => result.has(limit))
}
const decodeGate = (
  value: unknown,
): { firstProofFailure?: FirstProofFailure | undefined } | undefined => {
  if (value === undefined) return {}
  if (isFirstProofFailure(value)) return { firstProofFailure: value }
}
export const decodeChangeState = (value: unknown, owner: string) => {
  const invalid = { status: 'invalid' } as const
  if (!envelope(value)) return invalid
  const {
    version,
    installationId,
    changes,
    profiles,
    proof: storedProof,
    firstProofFailure,
    ...metadata
  } = value
  if (version !== STATE_VERSION) return { status: 'unsupported' } as const
  if (installationId !== owner) return { status: 'mismatched' } as const
  if (
    !list(changes, change, 'changeId') ||
    !list(profiles, isSavedQualification, 'languageProfileId')
  )
    return invalid
  if (!validPendingCheck(changes, metadata.pendingRunId) || !proof(storedProof)) return invalid
  const gate = decodeGate(firstProofFailure)
  if (!gate) return invalid
  const state = { ...metadata, ...gate, changes, profiles, proof: storedProof }
  return { status: 'loaded', state } as const
}
export type ChangeState = (ReturnType<typeof decodeChangeState> & { status: 'loaded' })['state']
