import { hasFields } from './change-record.ts'
import { shippedProfileIds } from './check-profile-scope.ts'
import { isDockerEngineVersion } from './docker-engine.ts'
import type { prove } from './profile-proof.ts'
import type { RunnerRecovery } from './restore-runner-state.ts'
import { PROFILES } from './runner-profiles.ts'
import { ISOLATION_LIMITS } from './status-contract.ts'

type Reason = Extract<Awaited<ReturnType<typeof prove>>, string>
type Selection = { pin: (typeof PROFILES)[number]; version: string }
export type FirstProofFailure = {
  languageProfileId: string
  imageDigest: string
  architecture: string
  engineVersion: string
  reason: Reason
}
const matchesPin = (stored: Record<string, unknown>, pin: Selection['pin']) =>
  stored.languageProfileId === shippedProfileIds[pin.language] &&
  stored.imageDigest === pin.imageDigest &&
  stored.architecture === pin.architecture

export const isFirstProofFailure = (value: unknown): value is FirstProofFailure =>
  hasFields(value, 'languageProfileId', 'imageDigest', 'architecture', 'engineVersion', 'reason') &&
  isDockerEngineVersion(value.engineVersion) &&
  ISOLATION_LIMITS.some((limit) => value.reason === `isolation:${limit}`) &&
  PROFILES.some((pin) => matchesPin(value, pin))

/**
 * A named failure permits retry on the same pin, not a second language download.
 * @param recovery - The existing confirmed runner-state write queue, when admitted.
 * @returns The gate for the selected Engine and pinned profile.
 */
export const firstProofGate = (recovery: RunnerRecovery) => {
  let blocked = recovery?.evidence().firstProofFailure
  const retain = (firstProofFailure: FirstProofFailure | undefined) => {
    blocked = firstProofFailure
    recovery?.stage({ firstProofFailure })
  }
  return {
    blocked({ pin, version }: Selection, renew: boolean) {
      if (!renew && blocked?.engineVersion === version && !matchesPin(blocked, pin))
        return blocked.reason
    },
    async reject(
      selected: Selection,
      renew: boolean,
      reason: Reason,
      confirm: () => Promise<void>,
    ) {
      if (!renew) {
        await confirm()
        const { imageDigest, architecture, language } = selected.pin
        retain({
          languageProfileId: shippedProfileIds[language],
          imageDigest,
          architecture,
          engineVersion: selected.version,
          reason,
        })
      }
      return reason
    },
    clear() {
      retain(undefined)
    },
  }
}
