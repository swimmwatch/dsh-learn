import type { ArchiveCourseConversation } from '../service/finish-course-deletion.ts'
import type { CourseConversationFacts } from '../service/link-course-conversation.ts'

function nativeFailure(error: unknown) {
  const name = error instanceof Error ? error.name : undefined
  if (name === 'WorkspaceActiveSessionError') return 'conversation-active'
  if (name === 'WorkspaceUnknownSessionError') return 'conversation-unavailable'
  return 'archive-outcome-unknown'
}

/**
 * @param registry The same-profile native WorkspaceRegistry.
 * @param registry.archiveSession The ordinary one-argument archive command.
 * @param facts Profile-local conversation metadata without reading message history.
 * @returns A single archive attempt that preserves native activity refusal.
 */
export function bindArchiveCourseConversation(
  registry: { archiveSession(sessionId: string): Promise<void> },
  facts: CourseConversationFacts,
): ArchiveCourseConversation {
  return async (sessionId, signal) => {
    const observed = await facts([sessionId], signal).catch(() => undefined)
    const known = observed?.get(sessionId)
    const title = known?.title ?? null
    if (!known?.available || signal.aborted)
      return { kind: 'failed', title, reason: 'conversation-unavailable' }
    try {
      await registry.archiveSession(sessionId)
      return { kind: 'archived' }
    } catch (error) {
      // These names are set by the installed public classes; native prose can include private data.
      return { kind: 'failed', title, reason: nativeFailure(error) }
    }
  }
}
