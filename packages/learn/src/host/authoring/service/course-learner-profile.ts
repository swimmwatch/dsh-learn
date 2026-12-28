import { isDeepStrictEqual } from 'node:util'

import {
  type CourseFactEdit,
  type LearnerProfile,
  mergeCourseAnswers,
} from '../model/course-learner-profile.ts'
import {
  applicableContext,
  resolveDraftPreferences,
  type SavedCoursePreferences,
} from '../model/learner-preferences.ts'
import type { CourseScope } from './course-publication-port.ts'
import type { createLearnerContext, SharedFactAction } from './learner-context.ts'

type Context = ReturnType<typeof createLearnerContext>
type SharedView = Extract<ReturnType<Context['read']>, { kind: 'view' }>['view']
type Course =
  { state: 'draft'; preferences: null } | { state: 'active'; preferences: SavedCoursePreferences }
type Addressed = { kind: 'ready'; course: Course; profile: LearnerProfile }
type CourseFailure =
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }
export interface CourseLearnerRecords {
  read(courseId: string): Addressed | CourseFailure
  admit(courseId: string): void
  write(profile: LearnerProfile, signal: AbortSignal): Promise<boolean>
}

const aborted = { kind: 'ABORTED' } as const

function addressedView(course: Course, saved: LearnerProfile, shared: SharedView) {
  const { ownPreferences, ...profile } = saved
  const draft = course.state === 'draft' ? resolveDraftPreferences(saved, shared.context) : null
  return {
    kind: 'view',
    view: {
      profile,
      context: draft ? draft.context : applicableContext(saved, shared.context),
      preferences: draft ? draft.preferences : course.preferences,
      ownPreferences: draft ? ownPreferences : null,
      erasedStillUsedIn: shared.erasedStillUsedIn,
    },
  } as const
}

const draftAfterAck = (course: Course, next: LearnerProfile | undefined) =>
  course.state === 'draft' && next
    ? { courseId: next.courseId, preferences: next.ownPreferences }
    : undefined

/**
 * Own the addressed part of a facts request; the profile-wide context service stays the only
 * writer of shared facts. Take the course queue first: nothing in the shared queue waits for a
 * course, including the erase report. This keeps validation against current course state and the
 * later merge under the same course authority, even while the independently acknowledged shared
 * write waits. An interrupted or uncertain write stops here; there is no compensating put.
 * @param records Confirmed course-specific records in this native opening.
 * @param queue Existing per-course order shared with updates and deletion.
 * @param context Profile-wide facts and their existing acknowledgement/admission path.
 * @param now Clock consulted only when a course profile actually changes.
 * @returns Addressed and profile-only reads and writes for the existing tool adapter.
 */
export function createCourseLearnerProfile(
  records: CourseLearnerRecords,
  queue: CourseScope,
  context: Context,
  now = () => new Date().toISOString(),
) {
  /**
   * Validate state-dependent rules and admit the course put before confirming a shared prefix.
   * @param edit Addressed edits with their complete transport-level validation already finished.
   * @param actions The independently validated shared actions of the same request.
   * @param signal The admitted invocation's combined course and request lifetime.
   * @param checkAdmission Recheck the live Agent after either queue waits.
   * @returns Confirmed readback or a refusal leaving any acknowledged shared changes intact.
   */
  async function save(
    edit: CourseFactEdit,
    actions: readonly SharedFactAction[],
    signal: AbortSignal,
    checkAdmission: () => void,
  ) {
    checkAdmission()
    const current = records.read(edit.courseId)
    if (current.kind !== 'ready') return current
    const { course, profile } = current
    const merged = mergeCourseAnswers(profile, edit, course.state)
    if (merged.kind === 'invalid') return { kind: 'invalid-input', issues: merged.issues } as const
    const { next } = merged
    const changed = !isDeepStrictEqual(profile, next)
    if (changed) records.admit(edit.courseId)
    // An empty shared patch does not write. Wait for any in-flight shared put so an independent
    // course answer is not rejected merely because another authorized chat is editing the context.
    // The erase report can project the target after this write, but that report cannot escape
    // until the target ACK. Other courses remain the confirmed pre-erase snapshot.
    const addressed = draftAfterAck(course, changed ? next : undefined)
    const shared = await context.write(actions, signal, checkAdmission, addressed)
    if (shared.kind !== 'view') return shared
    if (signal.aborted) return aborted
    checkAdmission()
    if (!changed) return addressedView(course, profile, shared.view)
    const saved = { ...next, updatedAt: now() }
    if (!(await records.write(saved, signal))) return aborted
    // Another chat can commit shared facts during the course put. Read through the existing
    // authority guard; unavailable readback cannot undo the ACK. The original erase report still
    // describes that erase, not the current preferences of other courses.
    const latest = context.read()
    if (latest.kind !== 'view') return latest
    return addressedView(course, saved, {
      ...latest.view,
      erasedStillUsedIn: shared.view.erasedStillUsedIn,
    })
  }

  return {
    read(courseId?: string) {
      if (courseId === undefined) return context.read()
      const current = records.read(courseId)
      if (current.kind !== 'ready') return current
      const shared = context.read()
      if (shared.kind !== 'view') return shared
      return addressedView(current.course, current.profile, shared.view)
    },
    async write(
      actions: readonly SharedFactAction[],
      signal: AbortSignal,
      checkAdmission: () => void,
      edit?: CourseFactEdit,
    ) {
      if (edit === undefined) return context.write(actions, signal, checkAdmission)
      const result = await queue.within(
        edit.courseId,
        (active) => save(edit, actions, active, checkAdmission),
        signal,
      )
      return result ?? aborted
    },
  }
}
