import assert from 'node:assert/strict'

import type { ObjectInventory, ObjectRef } from './owned-objects.ts'

export const shippedProfileIds = {
  python: 'python-3.13-r1',
  go: 'go-1.27-r1',
  typescript: 'typescript-r1',
} as const
export type ProfileId = (typeof shippedProfileIds)[keyof typeof shippedProfileIds]
type Dispatch = (runId: string, send: () => Promise<string>) => Promise<string>
type Journal = { create: Dispatch; checkProfiles: Map<string, ProfileId> }

/**
 * Keep the profile link if creation may have dispatched; a lost acknowledgement must not make
 * profile cleanup guess which runner check it owns.
 * @param cleanup Inventory that observes or removes exact owned objects.
 * @param journal Optional persisted link and pre-dispatch writer.
 * @returns A scoped inventory and creation handoff sharing the same run-to-profile evidence.
 */
export const trackCheckProfiles = (cleanup: ObjectInventory, journal?: Journal) => {
  const links = journal?.checkProfiles ?? new Map<string, ProfileId>()
  let selected: ProfileId | undefined
  const forget = ({ runId }: ObjectRef) => links.delete(String(runId))
  const invoke: Dispatch = async (id, create) => {
    assert(selected, 'A check requires a selected shipped profile')
    links.set(id, selected)
    const state = { dispatched: false }
    const send = () => {
      state.dispatched = true
      return create()
    }
    try {
      return await (journal ? journal.create(id, send) : send())
    } finally {
      if (!state.dispatched) links.delete(id)
    }
  }
  const inventory: ObjectInventory = {
    ...cleanup,
    async inspect(target) {
      const observed = await cleanup.inspect(target)
      if (!observed) forget(target)
      return observed
    },
    async remove(target) {
      await cleanup.remove(target)
      forget(target)
    },
  }
  const forProfile = <T extends { runId: string }>(checks: readonly T[], id: string) =>
    checks.filter(({ runId }) => {
      const linked = links.get(runId)
      if (!linked) throw new Error('Unconfirmed Docker check profile association')
      return linked === id
    })
  return { inventory, select: (id: ProfileId) => (selected = id), invoke, forProfile }
}
