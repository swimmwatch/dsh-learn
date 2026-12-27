import type { CourseScope } from './course-publication-port.ts'

export type CourseConversationFacts = (
  sessionIds: readonly string[],
  signal?: AbortSignal,
) => Promise<ReadonlyMap<string, { title: string | null; available: boolean }>>

type Role = 'main' | 'additional'
interface LinkRequest {
  courseId: string
  sessionId?: string | undefined
  role: Role
}
interface LinkRecord {
  courseId: string
  sessionId: string
  linkedAt: string
}
interface ReadyLink {
  kind: 'ready'
  mainSessionId: string | null
  linkedAt: string | undefined
  otherCourseTitles: string[]
  mainTaken(): boolean
  writeMain(signal: AbortSignal): Promise<boolean>
}
type BlockedCourse =
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }

export interface CourseLinkRepository extends CourseScope {
  inspect(courseId: string, sessionId: string): ReadyLink | BlockedCourse
  writeLink(link: LinkRecord, signal: AbortSignal): Promise<boolean>
}

type WriteRefusal =
  | { kind: 'precondition-failed'; failedChecks: readonly { code: 'main-conversation-taken' }[] }
  | { kind: 'ABORTED' }
type LinkOutcome =
  | BlockedCourse
  | WriteRefusal
  | { kind: 'entity-not-found'; entity: 'conversation'; id: string }
  | {
      kind: 'linked'
      conversation: Omit<LinkRecord, 'courseId'> & {
        role: Role
        title: string | null
        available: boolean
        otherCourseTitles: string[]
      }
    }

const aborted = { kind: 'ABORTED' } as const

async function applyLink(
  repository: CourseLinkRepository,
  record: LinkRecord,
  role: Role,
  current: ReadyLink,
  signal: AbortSignal,
): Promise<Role | WriteRefusal> {
  const wasMain = current.mainSessionId === record.sessionId
  const makeMain = role === 'main' && !wasMain
  if (makeMain && current.mainTaken())
    return { kind: 'precondition-failed', failedChecks: [{ code: 'main-conversation-taken' }] }
  if (current.linkedAt === undefined && !(await repository.writeLink(record, signal)))
    return aborted
  if (makeMain && !(await current.writeMain(signal))) return aborted
  return wasMain ? 'main' : role
}

/**
 * @param repository The guarded link scope of the open profile store.
 * @param facts Metadata of allowed conversations in that same profile.
 * @param now Timestamp for new links, not for updates to their role.
 * @returns The explicit link operation; it never notifies the library or opens history.
 */
export function linkCourseConversation(
  repository: CourseLinkRepository,
  facts: CourseConversationFacts,
  now = () => new Date().toISOString(),
) {
  return async (
    { courseId, sessionId, role }: LinkRequest,
    callingSessionId: string,
    signal?: AbortSignal,
  ): Promise<LinkOutcome> => {
    const target = sessionId ?? callingSessionId
    const result = await repository.within(
      courseId,
      async (active): Promise<LinkOutcome> => {
        const metadata = await facts([target], active).catch((error: unknown) => {
          if (!active.aborted) throw error
        })
        if (!metadata || active.aborted) return aborted
        const fact = metadata.get(target)
        if (!fact) return { kind: 'entity-not-found', entity: 'conversation', id: target }
        const current = repository.inspect(courseId, target)
        if (current.kind !== 'ready') return current
        const linkedAt = current.linkedAt ?? now()
        const effectiveRole = await applyLink(
          repository,
          { courseId, sessionId: target, linkedAt },
          role,
          current,
          active,
        )
        if (typeof effectiveRole !== 'string') return effectiveRole
        return {
          kind: 'linked',
          conversation: {
            sessionId: target,
            title: fact.title,
            available: fact.available,
            role: effectiveRole,
            linkedAt,
            otherCourseTitles: current.otherCourseTitles,
          },
        }
      },
      signal,
    )
    return result ?? aborted
  }
}
