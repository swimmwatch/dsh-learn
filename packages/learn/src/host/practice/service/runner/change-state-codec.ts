import type { RunnerChange } from './change-contract.ts'
import { decodeChangeRecord } from './change-record.ts'
import { envelope, object, uuid, validPendingCheck } from './pending-check-state.ts'
import { isSavedQualification } from './qualification-codec.ts'
export const STATE_VERSION = 1
const list = <T>(
  value: unknown,
  check: (item: unknown) => item is T,
  key: keyof T,
): value is T[] => {
  if (!Array.isArray(value) || !value.every(check)) return false
  const uniqueKeys = new Set(value.map((item) => item[key]))
  return uniqueKeys.size === value.length
}
const change = (value: unknown): value is RunnerChange => {
  if (!object(value) || !uuid(value.changeId)) return false
  const record = decodeChangeRecord(value, value.changeId)
  return record !== undefined && record.reason === value.reason
}
export const decodeChangeState = (value: unknown, owner: string) => {
  const invalid = { status: 'invalid' } as const
  if (!envelope(value)) return invalid
  const { version, installationId, changes, profiles, ...metadata } = value
  if (version !== STATE_VERSION) return { status: 'unsupported' } as const
  if (installationId !== owner) return { status: 'mismatched' } as const
  if (
    !list(changes, change, 'changeId') ||
    !list(profiles, isSavedQualification, 'languageProfileId')
  )
    return invalid
  if (!validPendingCheck(changes, metadata.pendingRunId)) return invalid
  const state = { ...metadata, changes, profiles }
  return { status: 'loaded', state } as const
}
export type ChangeState = (ReturnType<typeof decodeChangeState> & { status: 'loaded' })['state']
