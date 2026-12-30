import { RECORD_READ_REASON, type RecordReadReason } from '../../shared/course-read-errors.ts'
import { recordId } from '../../shared/record-id.ts'
import type {
  PanelPreferencesView,
  SavePanelPreferencesRequest,
  StorageUnavailableReason,
  ValidationIssue,
} from '../types.ts'
import type { CourseWriteQueue } from './course-write-queue.ts'
import { bindProfileRecord, type ProfileRecordStore } from './profile-record-write.ts'
import { panelPreferencesTable } from './record-formats.ts'
import { storageUnavailable, StoreError } from './store-error.ts'

type CourseProof =
  | { kind: 'active' }
  | { kind: 'course-not-found'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; cleanupFailed: boolean }
  | { kind: 'content-unavailable'; entity: 'course'; id: string; reason: RecordReadReason }
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
type ReadCourse = (id: string) => Promise<CourseProof>
const defaults: PanelPreferencesView = { lastCourseId: null, outlineVisible: true }
const notOpen = { kind: 'storage-unavailable', reason: 'not-open' } as const
const unreadable = () => storageUnavailable('read-failed', 'Настройки панели не читаются.')

/**
 * @param request Supplied update fields after transport decoding, or directly from a typed caller.
 * @returns Any operation refusal that must precede readiness, storage and queue admission.
 */
export function panelPreferenceUpdateIssues(
  request: SavePanelPreferencesRequest,
): ValidationIssue[] {
  const { lastCourseId, outlineVisible } = request
  if (lastCourseId === undefined && outlineVisible === undefined) {
    return [
      { path: 'lastCourseId', reason: 'required', limit: null },
      { path: 'outlineVisible', reason: 'required', limit: null },
    ]
  }
  if (lastCourseId !== undefined) {
    const course = recordId.safeParse(lastCourseId)
    if (!course.success) return [{ path: 'lastCourseId', reason: 'format', limit: null }]
  }
  return []
}

/**
 * @param store The one native domain for this profile opening.
 * @param fence Its generation and table compatibility guard.
 * @param queue The existing course and profile ordering.
 * @param report Metadata-only diagnostics for the preference slot.
 * @param changed Publish a value-free invalidation after releasing the deciding scope.
 * @returns Profile preference reads, partial edits and the exact-match deletion effect.
 */
export function bindPanelPreferences(
  store: ProfileRecordStore,
  fence: Parameters<typeof bindProfileRecord>[1],
  queue: Pick<CourseWriteQueue, 'signal' | 'within' | 'withinProfile'>,
  report: Parameters<typeof bindProfileRecord>[3],
  changed: () => void,
) {
  const record = bindProfileRecord(store, fence, panelPreferencesTable, report)
  function view(
    state: Exclude<ReturnType<typeof record.read>, { kind: 'unreadable' }>,
  ): PanelPreferencesView {
    const { lastCourseId, outlineVisible } = state.kind === 'readable' ? state.data : defaults
    return { lastCourseId, outlineVisible }
  }

  async function write(next: PanelPreferencesView, signal: AbortSignal, preserve = false) {
    const updatedAt = new Date().toISOString()
    const options = preserve ? { signal, replaceDamagedAt: updatedAt } : { signal }
    const outcome = await record.write({ ...next, updatedAt }, options)
    if (outcome.kind === 'refused') throw unreadable()
    return outcome.kind === 'confirmed'
  }

  async function replaceDamaged(
    request: SavePanelPreferencesRequest,
    reason: string,
    signal: AbortSignal,
  ) {
    const { lastCourseId, outlineVisible } = request
    // A partial edit cannot replace an unreadable value using fabricated defaults.
    if (
      reason !== RECORD_READ_REASON.damaged ||
      lastCourseId === undefined ||
      outlineVisible === undefined
    )
      throw unreadable()
    const value = { lastCourseId, outlineVisible }
    if (await write(value, signal, true)) return { value, changed: true }
  }

  /**
   * @param request Only the supplied values, never a default-filled transport request.
   * @param readCourse The ready opening's addressed course proof.
   * @param signal The active course/profile scope's lifetime.
   * @returns The confirmed merged view or the precise refusal before any partial mutation.
   */
  async function edit(
    request: SavePanelPreferencesRequest,
    readCourse: ReadCourse,
    signal: AbortSignal,
  ) {
    if (request.lastCourseId !== undefined) {
      const course = await readCourse(request.lastCourseId)
      if (course.kind !== 'active') return course
    }
    if (signal.aborted) return
    fence.requireProfileMutation()
    const state = record.read()
    if (state.kind === 'unreadable') return replaceDamaged(request, state.reason, signal)
    const before = view(state)
    const next = {
      lastCourseId: request.lastCourseId ?? before.lastCourseId,
      outlineVisible: request.outlineVisible ?? before.outlineVisible,
    }
    if (next.lastCourseId === before.lastCourseId && next.outlineVisible === before.outlineVisible)
      return { value: before, changed: false }
    return (await write(next, signal)) ? { value: next, changed: true } : undefined
  }

  /**
   * Deletion holds the course scope first, then clears the profile slot. A selection uses that
   * same order so no late preference put can resurrect a deleted course's selection.
   * @param request The validated update and its optional course address.
   * @param readCourse The ready opening's proof of the addressed course.
   * @param signal The owner request's cancellation signal.
   * @returns The edit after releasing its ordered scopes.
   */
  function queueEdit(
    request: SavePanelPreferencesRequest,
    readCourse: ReadCourse,
    signal?: AbortSignal,
  ) {
    const inProfile = (active: AbortSignal) =>
      queue.withinProfile((profile) => edit(request, readCourse, profile), active)
    return request.lastCourseId === undefined
      ? inProfile(signal ?? queue.signal)
      : queue.within(request.lastCourseId, inProfile, signal)
  }

  return {
    async get(readCourse: ReadCourse, signal?: AbortSignal) {
      try {
        const state = record.read()
        if (state.kind === 'unreadable') throw unreadable()
        const value = view(state)
        const { lastCourseId } = value
        const course = lastCourseId === null ? undefined : await readCourse(lastCourseId)
        signal?.throwIfAborted()
        if (queue.signal.aborted) return notOpen
        return { ...value, lastCourseId: course?.kind === 'active' ? lastCourseId : null }
      } catch (error) {
        if (error instanceof StoreError) return error.outcome
        throw error
      }
    },
    /**
     * @param request Supplied preference fields; refuse invalid edits before entering either queue.
     * @param readCourse The ready opening's proof of the addressed course.
     * @param signal The owner request's cancellation signal.
     * @returns The acknowledged choice or its typed refusal.
     */
    async save(request: SavePanelPreferencesRequest, readCourse: ReadCourse, signal?: AbortSignal) {
      signal?.throwIfAborted()
      const issues = panelPreferenceUpdateIssues(request)
      if (issues.length) return { kind: 'invalid-input', issues } as const
      try {
        const result = await queueEdit(request, readCourse, signal)
        if (!result) {
          signal?.throwIfAborted()
          return notOpen
        }
        if (!('value' in result)) return result
        if (result.changed) changed()
        return result.value
      } catch (error) {
        if (error instanceof StoreError) return error.outcome
        throw error
      }
    },
    clearLastSelectionIf: async (courseId: string, signal: AbortSignal) => {
      const cleared = await queue.withinProfile(async (active) => {
        const state = record.read()
        if (state.kind !== 'readable' || state.data.lastCourseId !== courseId) return false
        return write({ lastCourseId: null, outlineVisible: state.data.outlineVisible }, active)
      }, signal)
      if (cleared) changed()
    },
  }
}
