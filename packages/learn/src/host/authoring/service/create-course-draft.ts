import { createHash, randomUUID } from 'node:crypto'

import { exceedsCharacterLimit } from '../../../shared/input-limits.ts'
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
  createdAt: string
}
export interface CourseDraftRepository extends CourseScope {
  find(creationKey: string, sessionId: string): ConfirmedDraft | DeletingCourse | undefined
  publish(intent: DraftIntent, signal: AbortSignal): Promise<ConfirmedDraft | undefined>
}

const MAX_WORKING_TITLE = 200
const aborted = { kind: 'ABORTED' } as const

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
    if (exceedsCharacterLimit(title, MAX_WORKING_TITLE))
      return {
        kind: 'invalid-input',
        issues: [{ path: 'title', reason: 'too-long', limit: MAX_WORKING_TITLE }],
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
      async (active) => {
        const existing = repository.find(creationKey, sessionId)
        if (existing) return existing
        return repository.publish(
          { courseId, creationKey, title, sessionId, createdAt: now() },
          active,
        )
      },
      signal,
    )
    return result ?? aborted
  }
}
