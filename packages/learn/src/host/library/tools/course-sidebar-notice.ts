import {
  type SidebarAvailability,
  VERIFIED_BETTER_SIDEBAR_VERSION,
} from '../../sidebar-availability.ts'

type KnownAvailability = Exclude<SidebarAvailability, { kind: 'unknown' }>
type ReadAvailability = () => Promise<SidebarAvailability>

const KEPT = 'Courses, chat and exercises are kept. Tell the learner once in this conversation.'
const MAX_VERSION_LABEL = 256
const PLAIN_VERSION = /^\d+\.\d+\.\d+$/u

function noticeFor(sign: Exclude<KnownAvailability, { kind: 'supported' }>): string {
  if (sign.kind === 'unavailable') {
    return `Notice: Better Sidebar is missing, so there is no learning panel. Version ${VERIFIED_BETTER_SIDEBAR_VERSION} is required. ${KEPT}`
  }
  // Keep the entire trusted line bounded even if inventory supplies an oversized numeric label.
  const { version } = sign
  const label =
    version && version.length <= MAX_VERSION_LABEL && PLAIN_VERSION.test(version)
      ? version
      : 'another version'
  return `Notice: Better Sidebar ${label} is installed, the learning panel was checked only with ${VERIFIED_BETTER_SIDEBAR_VERSION} and may not work. ${KEPT}`
}

/**
 * @param read Profile sign to observe without blocking list answers.
 * @param lifetime The tool mount that owns all per-chat observations.
 * @returns The nonblocking probe and successful-list context owner for this mount.
 */
export function createCourseSidebarNotices(read: ReadAvailability, lifetime: AbortSignal) {
  const chats = new Map<string, 'pending' | 'consumed' | KnownAvailability>()
  return {
    probe(conversation: string) {
      if (chats.has(conversation)) return
      chats.set(conversation, 'pending')
      // Start alongside the list. A late observation is available for the next successful list.
      void (async () => {
        try {
          const sign = await read()
          if (!lifetime.aborted && sign.kind !== 'unknown') {
            chats.set(conversation, sign)
            return
          }
        } catch {
          // An unconfirmed lookup cannot turn the list into a failure.
        }
        chats.delete(conversation)
      })()
    },
    listContext(conversation: string) {
      const sign = chats.get(conversation)
      if (!sign || sign === 'pending' || sign === 'consumed') return undefined
      // The first course request may follow an earlier list. Keep the positive bundle sign
      // available to the skill without issuing a warning or claiming to see the Client tab.
      if (sign.kind === 'supported')
        return `Panel: Better Sidebar ${VERIFIED_BETTER_SIDEBAR_VERSION} is supported; tab visibility is unknown.`
      chats.set(conversation, 'consumed')
      return noticeFor(sign)
    },
  }
}
