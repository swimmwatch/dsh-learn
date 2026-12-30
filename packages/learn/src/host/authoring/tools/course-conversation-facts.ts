import type { decideCourseDeletion } from '../service/decide-course-deletion.ts'
import type { CourseConversationFacts } from '../service/link-course-conversation.ts'
import { bindArchiveCourseConversation } from './archive-course-conversation.ts'
import type { CourseToolInvocation } from './course-deletion-reply.ts'

type Context = CourseToolInvocation['agent']['ctx']
type NativeProfile = ProfileMetadata<CourseToolInvocation['agent']['session']['header']>
type Workspace = NativeProfile['workspaceRegistry'] &
  Parameters<typeof bindArchiveCourseConversation>[0]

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

/**
 * @param ctx Only services of the active Host profile are consulted.
 * @returns Profile-scoped metadata and ordinary native archive ports.
 */
export function bindNativeCourseConversations(ctx: Context) {
  const workspace = () => ctx.get('workspaceRegistry') as Workspace | undefined
  const read: CourseConversationFacts = (ids, signal) => {
    const sessionQuery = ctx.get('sessionQuery') as NativeProfile['sessionQuery'] | undefined
    const workspaceRegistry = workspace()
    if (!sessionQuery || !workspaceRegistry) return Promise.resolve(new Map())
    const sessionProjections = ctx.get('sessionProjections') as NativeProfile['sessionProjections']
    return bindCourseConversationFacts({
      sessionQuery,
      workspaceRegistry,
      ...(sessionProjections && { sessionProjections }),
    })(ids, signal)
  }
  return {
    read,
    archiveSupported: () => typeof workspace()?.archiveSession === 'function',
    archive: (id: string, signal: AbortSignal) => {
      const registry = workspace()
      if (registry) return bindArchiveCourseConversation(registry, read)(id, signal)
      return Promise.resolve({
        kind: 'failed',
        title: null,
        reason: 'conversation-unavailable',
      } as const)
    },
  }
}

type DeletionFacts = Parameters<typeof decideCourseDeletion>[1]
type ProfileConversations = ReturnType<typeof bindNativeCourseConversations>

/**
 * @param native Same-profile native conversation availability and archive support.
 * @param otherCourseTitles Proven links to sibling courses; missing titles are not inferred.
 * @param activeOperations Confirmed course work whose execution the deletion must fence.
 * @returns The currently implemented deletion disclosure facts.
 */
export function describeCourseDeletion(
  native: ProfileConversations,
  otherCourseTitles: (courseId: string, sessionId: string) => readonly string[],
  activeOperations: (courseId: string) => readonly { operationId: string; title: string }[],
): DeletionFacts {
  return async (courseId, ids, signal) => {
    const metadata = await native.read(ids, signal)
    return {
      archiveSupported: native.archiveSupported(),
      conversations: ids.map((sessionId) => {
        const fact = metadata.get(sessionId)
        return {
          sessionId,
          title: fact?.title ?? null,
          canArchive: fact?.available === true,
          otherCourseTitles: otherCourseTitles(courseId, sessionId),
        }
      }),
      operations: activeOperations(courseId),
      sentExternally: false,
      charged: false,
    }
  }
}
