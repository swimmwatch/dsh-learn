import type { CourseScope } from './course-publication-port.ts'

type ArchiveFailure = {
  kind: 'failed'
  title: string | null
  reason: 'conversation-active' | 'conversation-unavailable' | 'archive-outcome-unknown'
}
export type ArchiveCourseConversation = (
  sessionId: string,
  signal: AbortSignal,
) => Promise<{ kind: 'archived' } | ArchiveFailure>

type SettlementFailure = 'scope-unverified' | 'storage-outcome-unknown'
type CleanupFailure =
  | SettlementFailure
  | 'activity-stop-failed'
  | 'selection-clear-failed'
  | 'file-cleanup-failed'
  | 'record-cleanup-failed'
  | 'authority-cleanup-failed'

interface VerifiedCleanup {
  kind: 'verified'
  confirmationId: string
  callingSessionId: string
  archiveSessionIds: readonly string[]
  stillVerified(): boolean
  hasVerifiedArchiveLink(sessionId: string): boolean
  removeFiles: () => Promise<SettlementFailure | undefined>
  removeRecords: () => Promise<SettlementFailure | undefined>
  removeAuthority: () => Promise<SettlementFailure | undefined>
  reportFailure(reason: CleanupFailure): Promise<void>
}

export interface DeletionCleanupRepository extends CourseScope {
  pendingCourseIds(): Iterable<string>
  prove(courseId: string, signal: AbortSignal): VerifiedCleanup | { kind: 'unverified' } | undefined
}

interface Effects {
  /** Must stop and fence late results for this course only. */
  stopCourseWork(courseId: string, signal: AbortSignal): Promise<void>
  /** Compare and clear the stored panel selection without touching another course's selection. */
  clearLastSelectionIf(courseId: string, signal: AbortSignal): Promise<void>
  archiveConversation: ArchiveCourseConversation
}
type ActiveReply = Pick<
  VerifiedCleanup,
  'confirmationId' | 'callingSessionId' | 'archiveSessionIds'
>
type FailedSession = {
  sessionId: string
  title: string
  reason: ArchiveFailure['reason'] | 'archive-not-attempted'
}
type CleanupOutcome = {
  failedSessions: readonly FailedSession[]
} & ({ kind: 'finished' | 'not-pending' } | { kind: 'pending'; lastFailure: CleanupFailure | null })

const pending = (lastFailure: CleanupFailure | null, failedSessions: FailedSession[] = []) =>
  ({ kind: 'pending', lastFailure, failedSessions }) as const

const notAttempted = (sessionId: string): FailedSession => ({
  sessionId,
  title: 'Без названия',
  reason: 'archive-not-attempted',
})

async function archiveOne(archive: ArchiveCourseConversation, id: string, signal: AbortSignal) {
  try {
    return await archive(id, signal)
  } catch {
    return { kind: 'failed', title: null, reason: 'archive-outcome-unknown' } as const
  }
}

async function attemptArchives(
  archive: ArchiveCourseConversation,
  proof: VerifiedCleanup,
  signal: AbortSignal,
) {
  const failed: FailedSession[] = []
  for (const id of proof.archiveSessionIds) {
    if (signal.aborted || id === proof.callingSessionId || !proof.hasVerifiedArchiveLink(id)) {
      failed.push(notAttempted(id))
      continue
    }
    const outcome = await archiveOne(archive, id, signal)
    if (outcome.kind === 'failed')
      failed.push({ sessionId: id, title: outcome.title ?? 'Без названия', reason: outcome.reason })
  }
  return failed
}

type Stage = () => Promise<void> | Promise<SettlementFailure | undefined>
async function runStage(stage: Stage, failure: CleanupFailure) {
  try {
    return await stage()
  } catch {
    return failure
  }
}

async function removeOwnedData(
  effects: Effects,
  proof: VerifiedCleanup,
  courseId: string,
  signal: AbortSignal,
  failedSessions: FailedSession[],
): Promise<CleanupOutcome> {
  const steps: readonly (readonly [Stage, CleanupFailure])[] = [
    [() => effects.clearLastSelectionIf(courseId, signal), 'selection-clear-failed'],
    [proof.removeFiles, 'file-cleanup-failed'],
    [proof.removeRecords, 'record-cleanup-failed'],
    [proof.removeAuthority, 'authority-cleanup-failed'],
  ]
  for (const [step, reason] of steps) {
    if (signal.aborted) return pending(null, failedSessions)
    const failure = await runStage(step, reason)
    if (failure) {
      await proof.reportFailure(failure)
      return pending(failure, failedSessions)
    }
  }
  return { kind: 'finished', failedSessions }
}

function replyMatches(approval: ActiveReply | undefined, proof: VerifiedCleanup) {
  return (
    !approval ||
    (approval.confirmationId === proof.confirmationId &&
      approval.callingSessionId === proof.callingSessionId)
  )
}

/**
 * @param repository Proof of an acknowledged decision and the existing course write queue.
 * @param effects The available course-scoped effects, independent of Host composition.
 * @returns The original reply's finish action and Task 60's startup step 1.
 */
export function finishCourseDeletion(repository: DeletionCleanupRepository, effects: Effects) {
  async function finish(
    courseId: string,
    signal: AbortSignal,
    live?: ActiveReply,
  ): Promise<CleanupOutcome> {
    const proof = repository.prove(courseId, signal)
    const skipped = () => live?.archiveSessionIds.map(notAttempted) ?? []
    if (!proof) return { kind: 'not-pending', failedSessions: skipped() }
    if (proof.kind === 'unverified' || !replyMatches(live, proof))
      return pending('scope-unverified', skipped())
    const stop = () => effects.stopCourseWork(courseId, signal)
    const failure = await runStage(stop, 'activity-stop-failed')
    if (failure) {
      await proof.reportFailure(failure)
      return pending(failure, skipped())
    }
    if (!proof.stillVerified()) {
      await proof.reportFailure('scope-unverified')
      return pending('scope-unverified', skipped())
    }
    // At startup a prior archive may already have reached DSH. Only the original reply attempts it.
    const failed = live ? await attemptArchives(effects.archiveConversation, proof, signal) : []
    if (!proof.stillVerified()) {
      await proof.reportFailure('scope-unverified')
      return pending('scope-unverified', failed)
    }
    return removeOwnedData(effects, proof, courseId, signal, failed)
  }

  return {
    /**
     * @param courseId The course of the original invocation.
     * @param approval The fresh `decided` acknowledgement bound to the calling conversation.
     * @returns Cleanup and archive outcomes; do not call again for the same acknowledgement.
     */
    async live(courseId: string, approval: ActiveReply) {
      return (
        (await repository.within(courseId, (active) => finish(courseId, active, approval))) ??
        pending(null, approval.archiveSessionIds.map(notAttempted))
      )
    },
    recover: async (signal: AbortSignal) => {
      for (const courseId of repository.pendingCourseIds()) {
        if (signal.aborted) break
        await repository.within(courseId, (active) => finish(courseId, active), signal)
      }
    },
  }
}
