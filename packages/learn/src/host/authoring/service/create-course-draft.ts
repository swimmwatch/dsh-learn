import { createHash, randomUUID } from 'node:crypto'

import { exceedsCharacterLimit, MAX_COURSE_TITLE_CHARACTERS } from '../../../shared/input-limits.ts'
import type { ValidationIssue } from '../../types.ts'
import type { CourseScope } from './course-publication-port.ts'

type TrustedDraftTurn = { sessionId: string; openingMessageId: string }
type ConfirmedDraft = { kind: 'confirmed'; courseId: string; needsOwnConversation: boolean }
type DeletingCourse = { kind: 'course-deleting'; courseId: string; lastFailure: string | null }
type Refused =
  | { kind: 'invalid-input'; issues: readonly ValidationIssue[] }
  | { kind: 'ABORTED' }
  | { kind: 'storage-unavailable'; reason: 'read-failed' }
type Outcome = ConfirmedDraft | DeletingCourse | Refused

type DraftIntent = {
  courseId: string
  creationKey: string
  title: string
  sessionId: string
  mainSessionId: string | null
  createdAt: string
}
type CreationFacts =
  | { kind: 'deleting'; courseId: string; lastFailure: string | null }
  | {
      kind: 'verified'
      existing: { courseId: string; mainSessionId: string | null } | undefined
      mainTaken(courseId: string): boolean
    }
export interface CourseDraftRepository extends CourseScope {
  inspect(creationKey: string, sessionId: string): CreationFacts
  publish(intent: DraftIntent, signal: AbortSignal): Promise<boolean>
}

const aborted = { kind: 'ABORTED' } as const

async function settleDraft(
  repository: CourseDraftRepository,
  intent: Omit<DraftIntent, 'mainSessionId' | 'createdAt'>,
  now: () => string,
  signal: AbortSignal,
): Promise<Outcome> {
  const { courseId, creationKey, sessionId } = intent
  const facts = repository.inspect(creationKey, sessionId)
  if (facts.kind === 'deleting') {
    return { kind: 'course-deleting', courseId: facts.courseId, lastFailure: facts.lastFailure }
  }
  const { existing } = facts
  if (existing) {
    const needsOwnConversation =
      existing.mainSessionId === null && facts.mainTaken(existing.courseId)
    return { kind: 'confirmed', courseId: existing.courseId, needsOwnConversation }
  }
  const needsOwnConversation = facts.mainTaken(courseId)
  const mainSessionId = needsOwnConversation ? null : sessionId
  const saved = await repository.publish({ ...intent, mainSessionId, createdAt: now() }, signal)
  return saved ? { kind: 'confirmed', courseId, needsOwnConversation } : aborted
}

/**
 * @param repository The guarded publication scope for the open profile.
 * @param now Timestamp for the new records, not for repeats.
 * @param nextId Allocates a fresh course address for each publication attempt.
 * @returns The draft identity for the existing agent projection, only after confirmation.
 */
export function createCourseDraft(
  repository: CourseDraftRepository,
  now = () => new Date().toISOString(),
  nextId: () => string = randomUUID,
) {
  return async (
    { title }: { title: string },
    turn: TrustedDraftTurn | undefined,
    signal?: AbortSignal,
  ): Promise<Outcome> => {
    if (!title.trim())
      return { kind: 'invalid-input', issues: [{ path: 'title', reason: 'required', limit: null }] }
    if (exceedsCharacterLimit(title, MAX_COURSE_TITLE_CHARACTERS))
      return {
        kind: 'invalid-input',
        issues: [{ path: 'title', reason: 'too-long', limit: MAX_COURSE_TITLE_CHARACTERS }],
      }
    if (!turn?.sessionId.trim() || !turn.openingMessageId.trim())
      return { kind: 'storage-unavailable', reason: 'read-failed' }
    const { sessionId, openingMessageId } = turn
    const identity = JSON.stringify([sessionId, openingMessageId, title])
    const digest = createHash('sha256').update(identity).digest('hex')
    const creationKey = `learn-draft:${digest}`
    const courseId = nextId()
    const result = await repository.within(
      courseId,
      (active) => settleDraft(repository, { courseId, creationKey, title, sessionId }, now, active),
      signal,
    )
    return result ?? aborted
  }
}
