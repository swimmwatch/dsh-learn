import type { prove } from './profile-proof.ts'
import type { PROFILES } from './runner-profiles.ts'

type Reason = Extract<Awaited<ReturnType<typeof prove>>, string>
type Selection = { pin: (typeof PROFILES)[number]; version: string }

/**
 * A named failure permits retry on the same pin, not a second language download.
 * @returns A gate scoped to the current runner process.
 */
export const firstProofGate = () => {
  let blocked: (Selection & { reason: Reason }) | undefined
  return {
    blocked({ pin, version }: Selection, renew: boolean) {
      if (blocked && blocked.version !== version) blocked = undefined
      if (!renew && blocked && blocked.pin !== pin) return blocked.reason
    },
    async reject(
      selected: Selection,
      renew: boolean,
      reason: Reason,
      confirm: () => Promise<void>,
    ) {
      if (!renew) {
        await confirm()
        blocked = { ...selected, reason }
      }
      return reason
    },
    clear: () => {
      blocked = undefined
    },
  }
}
