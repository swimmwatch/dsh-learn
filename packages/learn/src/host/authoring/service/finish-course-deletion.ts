import {
  COURSE_CLEANUP_FAILURE,
  type CourseCleanupFailure,
} from '../../../shared/course-read-errors.ts'
import type { CourseScope } from './course-publication-port.ts'
import {
  type LiveDeletionAcknowledgement,
  takeDeletionAcknowledgement,
} from './decide-course-deletion.ts'

type ArchiveFailure = {
  kind: 'failed'
  title: string | null
  reason: 'conversation-active' | 'conversation-unavailable' | 'archive-outcome-unknown'
}
export type ArchiveCourseConversation = (
  sessionId: string,
  signal: AbortSignal,
) => Promise<{ kind: 'archived' } | ArchiveFailure>

export interface ApprovedIndexTarget {
  readonly courseId: string
  readonly baseNumber: number
  readonly checksum: string
  readonly confirmationId: string
}

export type IndexRetirementAttempt = {
  confirmationId: string
  key: string
  checksum: string
  pointId: string
  pointChecksum: string
  phase: 'attempted'
}
export type IndexRetirementEvidence = Omit<IndexRetirementAttempt, 'phase'> & {
  phase: 'attempted' | 'absent'
}
export type IndexRetirementChange = 'begin' | 'settle' | 'no-launch'
export type WriteIndexRetirement = (
  courseId: string,
  attempt: IndexRetirementAttempt,
  change: IndexRetirementChange,
  signal?: AbortSignal,
  current?: () => boolean,
) => Promise<boolean>

type SettlementFailure = (typeof COURSE_CLEANUP_FAILURE)['scope' | 'storage' | 'record']
type Settlement = SettlementFailure | 'interrupted' | undefined
interface VerifiedCleanup {
  kind: 'verified'
  confirmationId: string
  callingSessionId: string
  archiveSessionIds: readonly string[]
  stillVerified(): boolean
  hasVerifiedArchiveLink(sessionId: string): boolean
  removeFiles: () => Promise<Settlement>
  removeRecords: () => Promise<Settlement>
  removeAuthority: () => Promise<Settlement>
  reportFailure(
    reason: CourseCleanupFailure,
  ): Promise<typeof COURSE_CLEANUP_FAILURE.storage | undefined>
}

export interface DeletionCleanupRepository extends CourseScope {
  readonly signal: AbortSignal
  pendingCourseIds(): Iterable<string>
  prove(courseId: string, signal: AbortSignal): VerifiedCleanup | { kind: 'unverified' } | undefined
}

export interface PreMaterialDeletionRepository extends DeletionCleanupRepository {
  requireEligible(): void
  requireRetired(): void
}

interface Effects {
  /** Must stop and fence late results for this course only. */
  stopCourseWork(courseId: string, signal: AbortSignal): Promise<void>
  /** Compare and clear the stored panel selection without touching another course's selection. */
  clearLastSelectionIf(courseId: string, signal: AbortSignal): Promise<void>
  archiveConversation: ArchiveCourseConversation
}
type ActiveReply = NonNullable<ReturnType<typeof takeDeletionAcknowledgement>>
type FailedSession = {
  sessionId: string
  title: string
  reason: ArchiveFailure['reason'] | 'archive-not-attempted'
}
type Pending = { kind: 'pending'; lastFailure: CourseCleanupFailure | null }
type NotPending = { kind: 'not-pending' }
type CleanupOutcome = { kind: 'finished' } | NotPending | Pending
type LiveOutcome = { failedSessions: readonly FailedSession[] } & (
  | { kind: 'ready'; cleanup(): Promise<CleanupOutcome> }
  | { kind: 'invalid-acknowledgement' }
  | NotPending
  | Pending
)

const pending = (lastFailure: CourseCleanupFailure | null): Pending => ({
  kind: 'pending',
  lastFailure,
})
const notPending = { kind: 'not-pending' } as const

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

type Stage = () => Promise<void> | Promise<Settlement>
async function runStage(stage: Stage, failure: CourseCleanupFailure) {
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
): Promise<CleanupOutcome> {
  const steps: readonly (readonly [Stage, CourseCleanupFailure])[] = [
    [() => effects.clearLastSelectionIf(courseId, signal), COURSE_CLEANUP_FAILURE.selection],
    [proof.removeFiles, COURSE_CLEANUP_FAILURE.file],
    [proof.removeRecords, COURSE_CLEANUP_FAILURE.record],
    [proof.removeAuthority, COURSE_CLEANUP_FAILURE.authority],
  ]
  for (const [step, reason] of steps) {
    if (signal.aborted) return pending(null)
    const failure = await runStage(step, reason)
    if (failure === 'interrupted') return pending(null)
    if (failure) return recordFailure(proof, failure)
  }
  return { kind: 'finished' }
}

async function recordFailure(proof: VerifiedCleanup, failure: CourseCleanupFailure) {
  const diagnostic = await proof.reportFailure(failure)
  return pending(diagnostic ?? failure)
}

function replyMatches(approval: ActiveReply, proof: VerifiedCleanup) {
  const approvedIds = approval.archiveSessionIds
  return (
    approval.confirmationId === proof.confirmationId &&
    approval.callingSessionId === proof.callingSessionId &&
    approvedIds.length === proof.archiveSessionIds.length &&
    approvedIds.every((id, index) => id === proof.archiveSessionIds[index])
  )
}

/**
 * @param repository Proof of an acknowledged decision and the existing course write queue.
 * @param effects The available course-scoped effects, independent of Host composition.
 * @returns The original reply's archive stage and Task 60's startup step 1.
 */
export function finishCourseDeletion(repository: DeletionCleanupRepository, effects: Effects) {
  function prove(courseId: string, signal: AbortSignal, approval?: ActiveReply) {
    const proof = repository.prove(courseId, signal)
    if (!proof) return notPending
    if (proof.kind === 'unverified') return pending(COURSE_CLEANUP_FAILURE.scope)
    if (approval && !replyMatches(approval, proof)) return pending(COURSE_CLEANUP_FAILURE.scope)
    return proof
  }

  async function stopAndProve(courseId: string, signal: AbortSignal, approval?: ActiveReply) {
    const proof = prove(courseId, signal, approval)
    if (proof.kind !== 'verified') return proof
    try {
      await effects.stopCourseWork(courseId, signal)
    } catch {
      return recordFailure(proof, COURSE_CLEANUP_FAILURE.stop)
    }
    if (signal.aborted) return pending(null)
    return proof.stillVerified() ? proof : recordFailure(proof, COURSE_CLEANUP_FAILURE.scope)
  }

  function cleanupAfterReply(approval: ActiveReply) {
    const { courseId } = approval
    let result: Promise<CleanupOutcome> | undefined
    async function clean(): Promise<CleanupOutcome> {
      const completed = await repository.within(courseId, (signal): Promise<CleanupOutcome> => {
        const proof = prove(courseId, signal, approval)
        if (proof.kind !== 'verified') return Promise.resolve(proof)
        return removeOwnedData(effects, proof, courseId, signal)
      })
      return completed ?? pending(null)
    }
    return () => (result ??= clean())
  }

  async function recoverCourse(courseId: string, signal: AbortSignal) {
    await repository.within(
      courseId,
      async (active) => {
        const proof = await stopAndProve(courseId, active)
        if (proof.kind === 'verified') await removeOwnedData(effects, proof, courseId, active)
      },
      signal,
    )
  }

  return {
    /**
     * @param acknowledgement The original invocation's acknowledgement from this open store.
     * @returns Archive outcomes before any selection or data cleanup. The caller dispatches
     * the returned continuation after replying; it re-proves under the store lifetime.
     */
    async live(acknowledgement: LiveDeletionAcknowledgement): Promise<LiveOutcome> {
      const approval = takeDeletionAcknowledgement(acknowledgement, repository.signal)
      if (!approval) return { kind: 'invalid-acknowledgement', failedSessions: [] }
      const { courseId, archiveSessionIds, invocation } = approval
      const skipped = () => archiveSessionIds.map(notAttempted)
      const result = await repository.within(courseId, async (lifetime): Promise<LiveOutcome> => {
        const proof = await stopAndProve(courseId, lifetime, approval)
        if (proof.kind !== 'verified') return { ...proof, failedSessions: skipped() }
        const signal = AbortSignal.any([lifetime, invocation])
        const failedSessions = await attemptArchives(effects.archiveConversation, proof, signal)
        return { kind: 'ready', failedSessions, cleanup: cleanupAfterReply(approval) }
      })
      return result ?? { ...pending(null), failedSessions: skipped() }
    },
    recover: async (signal: AbortSignal, courseId?: string) => {
      if (courseId !== undefined) return recoverCourse(courseId, signal)
      for (const courseId of repository.pendingCourseIds()) {
        if (signal.aborted) break
        await recoverCourse(courseId, signal)
      }
    },
  }
}

/**
 * @param legacy The locked old inventory and promotion guards.
 * @param effects The existing startup effects for acknowledged deletes.
 */
export async function finishPreMaterialDeletions(
  legacy: PreMaterialDeletionRepository,
  effects: Effects,
) {
  const { signal } = legacy
  signal.throwIfAborted()
  legacy.requireEligible()
  await finishCourseDeletion(legacy, effects).recover(signal)
  signal.throwIfAborted()
  legacy.requireRetired()
}
