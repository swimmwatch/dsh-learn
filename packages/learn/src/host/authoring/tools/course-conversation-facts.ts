import type { CourseConversationFacts } from '../service/link-course-conversation.ts'

interface Header {
  readonly id: string
  readonly origin?: 'subagent' | 'side' | 'rewind'
}
interface ProfileMetadata<H extends Header> {
  sessionQuery: {
    listSessions(signal?: AbortSignal): Promise<readonly { header: H }[]>
  }
  workspaceRegistry: { readonly archivedSessionIds: readonly string[] }
  sessionProjections?: {
    getProjectionsFromCache(
      header: H,
      keys: readonly 'title'[],
    ): { values: { title?: unknown } } | undefined
  }
}

/**
 * @param profile Metadata services of the active DSH profile, never a remote or global lookup.
 * @returns Exact non-delegated matches only; missing facts do not authorize a link.
 */
export function bindCourseConversationFacts<H extends Header>(
  profile: ProfileMetadata<H>,
): CourseConversationFacts {
  return async (sessionIds, signal) => {
    const wanted = new Set(sessionIds)
    const facts = new Map<string, { title: string | null; available: boolean }>()
    if (wanted.size === 0) return facts
    // The logical corpus lists headers only; readTitle and session summaries can fold history.
    const records = await profile.sessionQuery.listSessions(signal)
    signal?.throwIfAborted()
    const archived = new Set(profile.workspaceRegistry.archivedSessionIds)
    for (const { header } of records) {
      if (!wanted.has(header.id) || header.origin === 'subagent') continue
      const cached = profile.sessionProjections?.getProjectionsFromCache(header, ['title'])
      const title = cached?.values.title
      facts.set(header.id, {
        title: typeof title === 'string' ? title : null,
        available: !archived.has(header.id),
      })
    }
    return facts
  }
}
