import { isDeepStrictEqual } from 'node:util'

import { RECORD_READ_REASON } from '../../../shared/course-read-errors.ts'
import type { UndatedContextFact } from '../../../shared/learner-facts.ts'
import {
  type CourseFactEdit,
  isIndependentDraftBlock,
  type LearnerProfile,
  mergeCourseAnswers,
  mergeFactPreferences,
} from '../model/course-learner-profile.ts'
import { CourseOperationFailure } from '../model/course-operation-failure.ts'
import {
  addressedConflicts,
  applicableConflicts,
  type LearnerBaseline,
  type LearnerConflict,
} from '../model/learner-fact-conflicts.ts'
import {
  applicableContext,
  inheritedPreferences,
  resolveDraftPreferences,
} from '../model/learner-preferences.ts'
import type { CourseScope } from './course-publication-port.ts'
import type { createLearnerContext, SharedFactAction } from './learner-context.ts'
import { type CourseUpdateRepository, publishPreparedMetadata } from './update-course.ts'

type Context = ReturnType<typeof createLearnerContext>
type SharedView = Extract<ReturnType<Context['read']>, { kind: 'view' }>['view']
type SharedUnreadable = Extract<ReturnType<Context['read']>, { kind: 'unreadable' }>
type ReadyUpdate = Extract<ReturnType<CourseUpdateRepository['inspect']>, { kind: 'ready' }>
type Preferences = NonNullable<ReadyUpdate['course']['preferences']>
type Course =
  | { state: 'draft'; preferences: null }
  | { state: 'active'; preferences: Preferences; changeNumber: number }
type Acknowledged = { courseId: string; changeNumber: number }
type Save = {
  sessionId: string
  checkAdmission: () => void
  acknowledge(change: Acknowledged): void
}
type LearnerWriteControl = Omit<Save, 'acknowledge'> & {
  edit?: CourseFactEdit | undefined
  baseline?: readonly LearnerBaseline[] | undefined
}
type Addressed = {
  kind: 'ready'
  course: Course
  profile: LearnerProfile
  prepare: ReadyUpdate['prepare']
}
type CoursePlan = {
  current: Addressed
  profile: LearnerProfile | undefined
  numbered: NumberedEdit | undefined
  conflicts: LearnerConflict[]
}
type CourseFailure =
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; lastFailure: string | null }
export interface CourseLearnerRecords {
  read(courseId: string): Addressed | CourseFailure
  excludedFacts(courseId: string): LearnerProfile['excludedFacts']
  admit(courseId: string): void
  write(profile: LearnerProfile, signal: AbortSignal): Promise<boolean>
}

const aborted = { kind: 'ABORTED' } as const

function addressedView(
  course: Course,
  saved: LearnerProfile,
  shared: SharedView,
  courseConflicts: LearnerConflict[] = [],
) {
  const { ownPreferences, ...profile } = saved
  const draft = course.state === 'draft' ? resolveDraftPreferences(saved, shared.context) : null
  const evidence = applicableConflicts([...(shared.conflicts ?? []), ...courseConflicts], saved)
  return {
    kind: 'view',
    view: {
      profile,
      context: draft ? draft.context : applicableContext(saved, shared.context),
      preferences: draft ? draft.preferences : course.preferences,
      ownPreferences: draft ? ownPreferences : null,
      erasedStillUsedIn: shared.erasedStillUsedIn,
      ...(evidence.length ? { conflicts: evidence } : {}),
    },
  } as const
}

/**
 * Preflight the numbered edit against the same shared snapshot that supplies a clear. Both queues
 * still protect that snapshot, and the later publication must not sample a new shared default.
 * @param admit The numbered write admission also used by the metadata update operation.
 * @param edit Addressed edits validated by the tool decoder.
 * @param course Confirmed active preferences and current revision.
 * @param nextProfile Candidate exclusions, including include/exclude in this request.
 * @param context Proposed shared data after applying this request's shared actions.
 * @returns A changed and admitted revision or undefined when the saved preferences are equal.
 */
function preparePreferenceEdit(
  admit: CourseUpdateRepository['admit'],
  edit: CourseFactEdit,
  course: Extract<Course, { state: 'active' }>,
  nextProfile: LearnerProfile,
  context: readonly UndatedContextFact[],
) {
  const fallback = inheritedPreferences(nextProfile, context)
  const previous = course.preferences
  const merged = mergeFactPreferences(edit, previous, fallback)
  if (merged.issues.length)
    throw new CourseOperationFailure({ kind: 'invalid-input', issues: merged.issues })
  const preferences = {
    ...merged.preferences,
    language: previous.language,
    readingLanguages: merged.preferences.readingLanguages ?? [],
  }
  if (isDeepStrictEqual(previous, preferences)) return
  const { courseId } = edit
  const changeNumber = course.changeNumber + 1
  admit(courseId, changeNumber)
  return { preferences, changeNumber }
}

type NumberedEdit = NonNullable<ReturnType<typeof preparePreferenceEdit>>

/**
 * Precompute evidence under the same course scope as the deciding puts; no readback can
 * reconstruct a value that the admitted change has overwritten.
 * @param current Confirmed course authority and its addressed profile.
 * @param next The prospective learner profile, including exclusions and draft overrides.
 * @param numbered The admitted active preference change, if any.
 * @param baseline The calling chat's observations.
 * @returns Addressed candidates, still private until the complete reply can be confirmed.
 */
function plannedConflicts(
  current: Addressed,
  next: LearnerProfile,
  numbered: NumberedEdit | undefined,
  baseline: readonly LearnerBaseline[],
) {
  const currentPreferences = current.course.preferences
  return addressedConflicts(
    baseline,
    { profile: current.profile, preferences: currentPreferences ?? current.profile.ownPreferences },
    {
      profile: next,
      preferences: numbered?.preferences ?? currentPreferences ?? next.ownPreferences,
    },
  )
}

/**
 * Own addressed facts without borrowing the profile queue for course effects. Acquire the course
 * queue first, preflight in profile order, then retain each ACK independently without rollback.
 * @param records Confirmed course-specific records in this native opening.
 * @param queue Existing per-course order shared with updates and deletion.
 * @param context Profile-wide facts and their existing acknowledgement/admission path.
 * @param publication Numbered writes and post-confirmation invalidation for this opening.
 * @param publication.admit Existing numbered update admission.
 * @param publication.confirmed Notification after the course scope has released.
 * @param now Clock consulted only when an addressed record changes.
 * @returns Addressed and profile-only reads and writes for the existing tool adapter.
 */
export function createCourseLearnerProfile(
  records: CourseLearnerRecords,
  queue: CourseScope,
  context: Context,
  publication: { admit: CourseUpdateRepository['admit']; confirmed(change: Acknowledged): void },
  now = () => new Date().toISOString(),
) {
  /**
   * Use the ordinary history/authority publisher without a second queue or compensation.
   * @param courseId The course still owned by the invocation.
   * @param numbered Preflighted preference snapshot and its reserved revision.
   * @param prepare Existing metadata preparation for the confirmed authority.
   * @param caller Original direct-request basis and acknowledgement receiver.
   * @param signal The active course signal, checked only before dispatching effects.
   * @returns Whether the deciding course put confirmed.
   */
  async function publishPreferences(
    courseId: string,
    numbered: NumberedEdit,
    prepare: ReadyUpdate['prepare'],
    caller: Save,
    signal: AbortSignal,
  ) {
    if (signal.aborted) return false
    caller.checkAdmission()
    const { preferences, changeNumber } = numbered
    const confirmed = await publishPreparedMetadata(
      prepare,
      {
        fields: { preferences },
        icon: undefined,
        changeNumber,
        sessionId: caller.sessionId,
        createdAt: now(),
      },
      signal,
      caller.checkAdmission,
    )
    if (!confirmed) return false
    caller.acknowledge({ courseId, changeNumber })
    return true
  }

  /**
   * Confirm the course profile before the numbered change. Readback may use newer shared facts
   * for display, but neither the saved preferences nor the erase report is recalculated.
   * @param plan Current authority and just the admitted course writes.
   * @param plan.current Addressed authority and profile read inside the course scope.
   * @param plan.profile Replacement profile, absent if its fields and date must remain untouched.
   * @param plan.numbered Preflighted active preference revision, if any.
   * @param plan.conflicts Evidence candidates based on the addressed authority before the put.
   * @param shared Confirmed shared view, carrying this erase's report.
   * @param caller Live Agent admission and original session identity.
   * @param signal Active course scope, not the invalidation lifetime.
   * @returns Addressed readback or a refusal leaving any confirmed prefix intact.
   */
  async function commitAddressed(
    plan: CoursePlan,
    shared: SharedView,
    caller: Save,
    signal: AbortSignal,
  ) {
    const { current, profile, numbered } = plan
    if (!profile && !numbered) return addressedView(current.course, current.profile, shared)
    const saved = profile ? { ...profile, updatedAt: now() } : current.profile
    if (profile && !(await records.write(saved, signal))) return aborted
    if (
      numbered &&
      !(await publishPreferences(saved.courseId, numbered, current.prepare, caller, signal))
    )
      return aborted
    const latest = context.read()
    if (latest.kind !== 'view') return latest
    const decided = numbered ? { state: 'active' as const, ...numbered } : current.course
    return addressedView(
      decided,
      saved,
      { ...shared, context: latest.view.context },
      plan.conflicts,
    )
  }

  /**
   * Known damage blocks shared readback, not a fully independent course put. Recheck authority
   * after the profile queue releases; a deciding or uncertain opening must still refuse writes.
   * @param plan The already admitted course plan.
   * @param edit The validated block, still available for the independence check.
   * @param shared The classified refusal from the ordered shared preflight.
   * @param caller Live ownership check and acknowledgement receiver.
   * @param signal The active course scope.
   * @returns The exact refusal, or a separately acknowledged course block without a shared view.
   */
  async function commitIndependentDraft(
    plan: CoursePlan,
    edit: CourseFactEdit,
    shared: SharedUnreadable,
    caller: Save,
    signal: AbortSignal,
  ) {
    const { current, profile } = plan
    if (shared.reason !== RECORD_READ_REASON.damaged) return shared
    if (!profile || current.course.state !== 'draft' || !isIndependentDraftBlock(edit))
      return shared
    if (signal.aborted) return aborted
    caller.checkAdmission()
    const latest = context.read()
    if (latest.kind === 'view') return commitAddressed(plan, latest.view, caller, signal)
    if (latest.reason !== RECORD_READ_REASON.damaged) return latest

    const saved = await records.write({ ...profile, updatedAt: now() }, signal)
    if (!saved) return aborted
    return { kind: 'course-block-acknowledged', reason: latest.reason } as const
  }

  /**
   * Preflight all affected records before the shared write; use projections only after their ACKs.
   * @param edit Addressed fields after complete transport validation.
   * @param actions Independently validated shared actions of the same request.
   * @param signal Combined course and request lifetime.
   * @param caller Live Agent admission, session identity and notification receipt.
   * @param baseline The calling chat's previous values for the submitted fields.
   * @returns Confirmed readback or a refusal leaving any acknowledged writes in force.
   */
  async function save(
    edit: CourseFactEdit,
    actions: readonly SharedFactAction[],
    signal: AbortSignal,
    caller: Save,
    baseline: readonly LearnerBaseline[],
  ) {
    const { checkAdmission } = caller
    checkAdmission()
    const current = records.read(edit.courseId)
    if (current.kind !== 'ready') return current
    const { course, profile } = current
    const merged = mergeCourseAnswers(profile, edit, course.state)
    if (merged.kind === 'invalid') return { kind: 'invalid-input', issues: merged.issues } as const
    const { next } = merged
    const changed = !isDeepStrictEqual(profile, next)
    if (changed) records.admit(edit.courseId)
    let numbered: NumberedEdit | undefined
    const shared = await context.write(actions, signal, {
      checkAdmission,
      baseline,
      preflight: (proposed) => {
        if (course.state === 'draft')
          return changed ? { courseId: edit.courseId, preferences: next.ownPreferences } : undefined
        const admit = (id: string, number: number | undefined) => {
          publication.admit(id, number)
        }
        numbered = preparePreferenceEdit(admit, edit, course, next, proposed)
        return numbered ? { courseId: edit.courseId, preferences: numbered.preferences } : undefined
      },
    })
    const conflicts = plannedConflicts(current, next, numbered, baseline)
    const plan = { current, profile: changed ? next : undefined, numbered, conflicts }
    if (shared.kind === 'unreadable' && actions.length === 0)
      return commitIndependentDraft(plan, edit, shared, caller, signal)
    if (shared.kind !== 'view') return shared
    if (signal.aborted) return aborted
    checkAdmission()
    return commitAddressed(plan, shared.view, caller, signal)
  }

  return {
    readSharedDetail: (courseId: string) => {
      const excludedFacts = records.excludedFacts(courseId)
      if (excludedFacts.includes('explanation-detail')) return null
      const shared = context.read()
      if (shared.kind !== 'view')
        throw new CourseOperationFailure({
          kind: 'content-unavailable',
          entity: 'learner-context',
          id: '',
          reason: shared.reason,
        })
      const fallback = inheritedPreferences({ excludedFacts }, shared.view.context)
      return fallback.detail ?? null
    },
    read(courseId?: string) {
      if (courseId === undefined) return context.read()
      const current = records.read(courseId)
      if (current.kind !== 'ready') return current
      const shared = context.read()
      if (shared.kind !== 'view') return shared
      return addressedView(current.course, current.profile, shared.view)
    },
    /**
     * Keep the deciding ACK independent of readback and turn cancellation. Even an exception
     * after the put releases the course queue before the existing invalidation is attempted.
     * @param actions Shared edits or an empty patch for course-only changes.
     * @param signal Caller lifetime before ordered admission.
     * @param control Invocation identity and observations for the admitted edit.
     * @param control.checkAdmission Recheck live Agent ownership after each queue wait.
     * @param control.sessionId Native calling conversation for the numbered change basis.
     * @param control.edit Addressed data, absent on a profile-only request.
     * @param control.baseline The calling chat's previous values for the submitted fields.
     * @returns The write's readback or refusal, not its event delivery status.
     */
    async write(
      actions: readonly SharedFactAction[],
      signal: AbortSignal,
      control: LearnerWriteControl,
    ) {
      const { checkAdmission, sessionId, edit, baseline = [] } = control
      if (edit === undefined) return context.write(actions, signal, { checkAdmission, baseline })
      let acknowledgement: Acknowledged | undefined
      const acknowledge = (change: Acknowledged) => {
        acknowledgement = change
      }
      try {
        const result = await queue.within(
          edit.courseId,
          (active) =>
            save(edit, actions, active, { sessionId, checkAdmission, acknowledge }, baseline),
          signal,
        )
        return result ?? aborted
      } finally {
        if (acknowledgement) {
          try {
            publication.confirmed(acknowledgement)
          } catch {
            // Invalidation cannot reverse the deciding acknowledgement or replace the readback.
          }
        }
      }
    },
  }
}
