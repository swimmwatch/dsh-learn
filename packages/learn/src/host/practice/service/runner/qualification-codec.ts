import { safeChangeFailureReason } from './change-contract.ts'
import { shippedProfileIds } from './check-profile-scope.ts'
import { fields, timestamp } from './pending-check-state.ts'
import { PROFILES } from './runner-profiles.ts'
import type { RunnerProfile } from './status-contract.ts'

const PROFILE = 'architecture emulated imageDigest languageProfileId limits reason state verifiedAt'
export const profileQualification = (
  { language, imageDigest, architecture, emulated, limits }: (typeof PROFILES)[number],
  reason: RunnerProfile['reason'] | undefined,
): RunnerProfile => {
  const identity = {
    languageProfileId: shippedProfileIds[language],
    imageDigest,
    architecture,
    emulated,
    limits,
  }
  return reason
    ? { ...identity, state: 'error', reason, verifiedAt: null }
    : { ...identity, state: 'ready', reason: null, verifiedAt: new Date().toISOString() }
}

const matchesPin = (value: Record<string, unknown>) => {
  const pin = PROFILES.find(
    ({ language }) => shippedProfileIds[language] === value.languageProfileId,
  )
  if (!pin) return false
  const { architecture, imageDigest, emulated, limits } = value
  if (
    architecture !== pin.architecture ||
    imageDigest !== pin.imageDigest ||
    emulated !== pin.emulated
  )
    return false
  const limitKeys = Object.keys(pin.limits).join(' ')
  if (!fields(limits, limitKeys)) return false
  const expectedLimits = Object.entries(pin.limits)
  return expectedLimits.every(([key, expected]) => limits[key] === expected)
}

export const isSavedQualification = (value: unknown): value is RunnerProfile => {
  if (!fields(value, PROFILE) || !matchesPin(value)) return false
  const { reason, state, verifiedAt } = value
  if (state === 'ready') return reason === null && timestamp(verifiedAt)
  return (
    state === 'error' &&
    typeof reason === 'string' &&
    reason.startsWith('control:') &&
    safeChangeFailureReason(reason) === reason &&
    verifiedAt === null
  )
}
