import type { apply as applySqlite } from '@deepseek-ai/dsh-storage-sqlite'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

import { COURSE_READ_ERROR, recordReadReason } from '../shared/course-read-errors.ts'
import { LEARN_INVALID_INPUT_CODE } from '../shared/input-limits.ts'
import type { AuthoredCoursePort } from './authoring/index.ts'
import { checkInputLimits } from './input-limits.ts'
import {
  type createLibraryService,
  InvalidChangeCursor,
  isCourseId,
  type LibraryChanges,
} from './library/index.ts'
import type { createProgramService, createReading } from './reading/index.ts'
import type { readSidebarAvailability as readAvailability } from './sidebar-availability.ts'
import type {
  ChangeEvent,
  CourseListPage,
  CourseView,
  EntityKind,
  ExerciseView,
  GetCourseRequest,
  GetProgramRequest,
  GetResumeTargetRequest,
  GetSourceRequest,
  GetStepRequest,
  LastPlaceView,
  ListCoursesRequest,
  MarkStudiedRequest,
  NativeDraftView,
  NativeSaveDraftRequest,
  NativeStepView,
  PanelPreferencesView,
  ProgramView,
  ResetDraftRequest,
  ResolveSubmissionRequest,
  ResumeTarget,
  SaveLastPlaceRequest,
  SavePanelPreferencesRequest,
  SourceView,
  StorageUnavailableReason,
  StudiedResult,
  SubmissionView,
  SubmitAnswerRequest,
  ValidationIssue,
  WatchChangesRequest,
} from './types.ts'

type Context = Parameters<typeof applySqlite>[0]
type UseStore = <T>(use: (store: AuthoredCoursePort) => Promise<T>) => Promise<T | undefined>
const unavailable = Object.freeze({ kind: 'unavailable' } as const)

function invalidInput(issues: ValidationIssue[]) {
  return new RemoteError(LEARN_INVALID_INPUT_CODE, 'Correct the library request.', { issues })
}

function storageUnavailable(reason: StorageUnavailableReason) {
  return new RemoteError(COURSE_READ_ERROR.storageUnavailable, 'Course storage is unavailable.', {
    reason,
  })
}

function courseDeleting(courseId: string, cleanupFailed: boolean, message: string) {
  return new RemoteError(COURSE_READ_ERROR.deleting, message, {
    courseId,
    lastFailure: cleanupFailed ? 'При очистке курса произошёл сбой.' : null,
  })
}

type ReadingFailure =
  | { kind: 'invalid-input'; issues: ValidationIssue[] }
  | { kind: 'storage-unavailable'; reason: StorageUnavailableReason }
  | { kind: 'write-failed'; reason: 'disk-full' | 'backend-error' }
  | { kind: 'course-not-found' | 'diagnostic-required'; courseId: string }
  | { kind: 'course-deleting'; courseId: string; cleanupFailed: boolean }
  | { kind: 'module-not-prepared'; courseId: string; moduleId: string }
  | { kind: 'entity-not-found'; entity: EntityKind; id: string }
  | {
      kind: 'content-unavailable'
      entity: EntityKind
      id: string
      reason: 'missing' | 'altered' | 'unreadable' | 'record-damaged' | 'record-newer'
    }

type Reading = {
  getResumeTarget(
    request: GetResumeTargetRequest,
    signal?: AbortSignal,
  ): Promise<ResumeTarget | ReadingFailure>
  getStep(
    request: GetStepRequest,
    signal?: AbortSignal,
  ): Promise<{ kind: 'step'; step: NativeStepView } | ReadingFailure>
  getSource(
    request: GetSourceRequest,
    signal?: AbortSignal,
  ): Promise<{ kind: 'source'; source: SourceView } | ReadingFailure>
  markStudied: ReturnType<ReturnType<typeof createReading>['bindMarkStudied']>
  saveLastPlace: ReturnType<ReturnType<typeof createReading>['bindSaveLastPlace']>
} & ReturnType<ReturnType<typeof createReading>['bindDraftCommands']>

type Preferences = {
  get(signal?: AbortSignal): Promise<PanelPreferencesView | ReadingFailure>
  save(
    request: SavePanelPreferencesRequest,
    signal?: AbortSignal,
  ): Promise<PanelPreferencesView | ReadingFailure>
}

type SubmissionFailure =
  | ReadingFailure
  | { kind: 'wrong-step-kind'; stepId: string; stepKind: import('./types.ts').StepKind }
type Practice = {
  submitAnswer(
    request: SubmitAnswerRequest,
    signal?: AbortSignal,
  ): Promise<SubmissionView | SubmissionFailure>
  resolveSubmission(
    request: ResolveSubmissionRequest,
    signal?: AbortSignal,
  ): Promise<SubmissionView | ReadingFailure>
}

function unavailableMessage(failure: Extract<ReadingFailure, { kind: 'content-unavailable' }>) {
  return failure.reason === 'record-newer' && failure.entity === 'course'
    ? 'Обновите плагин.'
    : 'Содержимое недоступно.'
}

/**
 * Step and source reads share one error projection so callers can recover by code and details,
 * without interpreting localized prose.
 * @param failure Classified read outcome, with no raw storage exception.
 * @returns The remote error preserving the failed entity or input fields when available.
 */
function readingError(failure: ReadingFailure) {
  switch (failure.kind) {
    case 'invalid-input':
      return new RemoteError(LEARN_INVALID_INPUT_CODE, 'Проверьте параметры чтения.', {
        issues: failure.issues,
      })
    case 'storage-unavailable':
      return storageUnavailable(failure.reason)
    case 'write-failed':
      return new RemoteError('dsh-learn/write-failed', 'Запись не сохранена.', {
        reason: failure.reason,
      })
    case 'course-not-found':
      return new RemoteError(COURSE_READ_ERROR.missing, 'Курс не найден или уже удалён.', {
        courseId: failure.courseId,
      })
    case 'course-deleting':
      return courseDeleting(failure.courseId, failure.cleanupFailed, 'Курс удаляется.')
    case 'diagnostic-required':
      return new RemoteError(
        COURSE_READ_ERROR.diagnosticRequired,
        'Сначала пройдите диагностику.',
        {
          courseId: failure.courseId,
        },
      )
    case 'module-not-prepared':
      return new RemoteError('dsh-learn/module-not-prepared', 'Модуль не подготовлен.', {
        courseId: failure.courseId,
        moduleId: failure.moduleId,
      })
    case 'content-unavailable':
      return new RemoteError(COURSE_READ_ERROR.unreadable, unavailableMessage(failure), {
        entity: failure.entity,
        id: failure.id,
        reason: failure.reason,
      })
    case 'entity-not-found':
      return new RemoteError(COURSE_READ_ERROR.entityNotFound, 'Материал не найден.', {
        entity: failure.entity,
        id: failure.id,
      })
  }
}

type DraftFailure =
  | ReadingFailure
  | { kind: 'draft-conflict'; current: NativeDraftView }
  | { kind: 'wrong-step-kind'; stepId: string; stepKind: import('./types.ts').StepKind }
  | {
      kind: 'step-version-outdated'
      stepId: string
      requestedVersion: number
      currentVersion: number
    }
  | { kind: 'already-checking'; activeSubmissionId: string }

/**
 * Save and reset share revision, scope and conflict refusals at the native edge.
 * @param outcome Classified draft refusal without a raw native exception.
 * @returns Wire error preserving the current revision when one is known.
 */
function draftError(outcome: DraftFailure) {
  switch (outcome.kind) {
    case 'draft-conflict':
      return new RemoteError('dsh-learn/draft-conflict', 'Черновик уже изменён.', {
        current: outcome.current,
      })
    case 'wrong-step-kind':
      return new RemoteError('dsh-learn/wrong-step-kind', 'Черновик доступен только для задания.', {
        stepId: outcome.stepId,
        kind: outcome.stepKind,
      })
    case 'step-version-outdated':
      return new RemoteError('dsh-learn/step-version-outdated', 'Версия шага изменилась.', {
        stepId: outcome.stepId,
        requestedVersion: outcome.requestedVersion,
        currentVersion: outcome.currentVersion,
      })
    case 'already-checking':
      return new RemoteError('dsh-learn/action-not-allowed', 'Ответ уже проверяется.', {
        reason: 'already-checking',
        activeSubmissionId: outcome.activeSubmissionId,
      })
    default:
      return readingError(outcome)
  }
}

export class DshLearnService extends TypertRemoteService {
  // Host injection only: these three methods are not registered as Remote.
  readonly publishCourseContent
  readonly readAuthoredCourse
  readonly readSidebarAvailability
  private readonly library: ReturnType<typeof createLibraryService>
  private readonly program: ReturnType<typeof createProgramService>
  private readonly reading: Reading
  private readonly practice: Practice
  private readonly preferences: Preferences | undefined
  private readonly changes: Pick<LibraryChanges, 'watch'>

  /**
   * Bind Host-only authoring to the current store per call, rather than retaining a stale opening.
   * @param ctx Context owning the service lifetime.
   * @param services The read flows and late-bound Host adapters.
   * @param services.useStore Reserves the active opening only for the duration of a call.
   * @param services.readSidebarAvailability Native panel availability for internal consumers.
   * @param services.library Browsing flows over confirmed library snapshots.
   * @param services.program Current program projection.
   * @param services.reading Published step and source reads.
   * @param services.practice Native submission and exact status scope in the current opening.
   * @param services.preferences Profile saves and reads bound to the ready opening.
   * @param services.changes Confirmed invalidations for the current mount.
   */
  constructor(
    ctx: Context,
    {
      useStore,
      readSidebarAvailability,
      library,
      program,
      reading,
      practice,
      preferences,
      changes,
    }: {
      useStore: UseStore
      readSidebarAvailability: () => ReturnType<typeof readAvailability>
      library: ReturnType<typeof createLibraryService>
      program: ReturnType<typeof createProgramService>
      reading: Reading
      practice: Practice
      preferences?: Preferences
      changes: Pick<LibraryChanges, 'watch'>
    },
  ) {
    super(ctx, 'dshLearn', { namespace: 'dsh-learn' })
    this.library = library
    this.program = program
    this.reading = reading
    this.practice = practice
    this.preferences = preferences
    this.changes = changes
    this.readSidebarAvailability = readSidebarAvailability
    this.publishCourseContent = async (
      ...args: Parameters<AuthoredCoursePort['publishCourseContent']>
    ) => (await useStore((store) => store.publishCourseContent(...args))) ?? unavailable
    this.readAuthoredCourse = async (courseId: string) =>
      (await useStore((store) => store.readAuthoredCourse(courseId))) ?? unavailable
  }

  @Remote
  async listCourses(request: ListCoursesRequest, signal?: AbortSignal): Promise<CourseListPage> {
    checkInputLimits(request)
    const outcome = await this.library.listCourses(request, signal)
    if (outcome.kind === 'page') return outcome.page
    if (outcome.kind === 'invalid-input') throw invalidInput(outcome.issues)
    throw storageUnavailable(outcome.reason)
  }

  @Remote
  async getCourse(request: GetCourseRequest, signal?: AbortSignal): Promise<CourseView> {
    checkInputLimits(request)
    const outcome = await this.library.getCourse(request, signal)
    const { courseId } = request
    switch (outcome.kind) {
      case 'view':
        return outcome.view
      case 'invalid-input':
        throw invalidInput(outcome.issues)
      case 'storage-unavailable':
        throw storageUnavailable(outcome.reason)
      case 'course-not-found':
        throw new RemoteError(COURSE_READ_ERROR.missing, 'Course not found.', { courseId })
      case 'course-deleting':
        throw courseDeleting(courseId, outcome.cleanupFailed, 'Course is being removed.')
      case 'unreadable':
        throw new RemoteError(COURSE_READ_ERROR.unreadable, 'Course content is unavailable.', {
          entity: 'course',
          id: courseId,
          reason: recordReadReason(outcome.problem),
        })
    }
  }

  @Remote
  async getResumeTarget(
    request: GetResumeTargetRequest,
    signal?: AbortSignal,
  ): Promise<ResumeTarget> {
    checkInputLimits(request)
    signal?.throwIfAborted()
    if (!isCourseId(request.courseId)) {
      throw readingError({
        kind: 'invalid-input',
        issues: [{ path: 'courseId', reason: 'format', limit: null }],
      })
    }
    const outcome = await this.reading.getResumeTarget(request, signal)
    if (outcome.kind === 'step' || outcome.kind === 'program') return outcome
    throw readingError(outcome)
  }

  @Remote
  async getStep(request: GetStepRequest, signal?: AbortSignal): Promise<NativeStepView> {
    checkInputLimits(request)
    const outcome = await this.reading.getStep(request, signal)
    if (outcome.kind === 'step') return outcome.step
    throw readingError(outcome)
  }

  @Remote
  async getSource(request: GetSourceRequest, signal?: AbortSignal): Promise<SourceView> {
    checkInputLimits(request)
    const outcome = await this.reading.getSource(request, signal)
    if (outcome.kind === 'source') return outcome.source
    throw readingError(outcome)
  }

  /**
   * @param request The stable address supplied after current material is shown.
   * @param signal The owner call's lifetime before native dispatch.
   * @returns The confirmed place and server opening time, without an invalidation.
   */
  @Remote
  async saveLastPlace(request: SaveLastPlaceRequest, signal?: AbortSignal): Promise<LastPlaceView> {
    checkInputLimits(request)
    const outcome = await this.reading.saveLastPlace(request, signal)
    if (outcome.kind === 'saved') return outcome.value
    throw readingError(outcome)
  }

  @Remote
  async getPanelPreferences(signal?: AbortSignal): Promise<PanelPreferencesView> {
    const outcome = await this.preferences?.get(signal)
    if (!outcome) throw storageUnavailable('not-open')
    if ('outlineVisible' in outcome) return outcome
    throw readingError(outcome)
  }

  /**
   * @param request The whole input for a current fixture and its known draft revision.
   * @param signal Owner invocation lifetime until native dispatch.
   * @returns The last actually acknowledged value, never a transport-only success.
   */
  @Remote
  async saveDraft(request: NativeSaveDraftRequest, signal?: AbortSignal): Promise<NativeDraftView> {
    checkInputLimits(request)
    const outcome = await this.reading.saveDraft(request, signal)
    if (outcome.kind === 'saved') return outcome.value
    throw draftError(outcome)
  }

  @Remote
  async resetDraft(request: ResetDraftRequest, signal?: AbortSignal): Promise<ExerciseView> {
    checkInputLimits(request)
    const outcome = await this.reading.resetDraft(request, signal)
    if (outcome.kind === 'reset') return outcome.value
    throw draftError(outcome)
  }

  /**
   * @param request Exact presentation, variant and submitted answer.
   * @param signal Native request lifetime until the deciding write starts.
   * @returns The acknowledged first outcome or replay, including typed choice refusals.
   */
  @Remote
  async submitAnswer(request: SubmitAnswerRequest, signal?: AbortSignal): Promise<SubmissionView> {
    checkInputLimits(request)
    const outcome = await this.practice.submitAnswer(request, signal)
    if ('status' in outcome) return outcome
    if (outcome.kind === 'wrong-step-kind')
      throw new RemoteError('dsh-learn/wrong-step-kind', 'Ответ доступен только для задания.', {
        stepId: outcome.stepId,
        kind: outcome.stepKind,
      })
    throw readingError(outcome)
  }

  /**
   * @param request The exact known or unknown submission identity.
   * @param signal Native request lifetime until the optional closing write starts.
   * @returns The reached outcome or a durably closed refusal, never a speculative result.
   */
  @Remote
  async resolveSubmission(
    request: ResolveSubmissionRequest,
    signal?: AbortSignal,
  ): Promise<SubmissionView> {
    checkInputLimits(request)
    const outcome = await this.practice.resolveSubmission(request, signal)
    if ('status' in outcome) return outcome
    throw readingError(outcome)
  }

  @Remote
  async savePanelPreferences(
    request: SavePanelPreferencesRequest,
    signal?: AbortSignal,
  ): Promise<PanelPreferencesView> {
    checkInputLimits(request)
    signal?.throwIfAborted()
    const outcome = await this.preferences?.save(request, signal)
    if (!outcome) throw storageUnavailable('not-open')
    if ('outlineVisible' in outcome) return outcome
    if (outcome.kind === 'invalid-input') throw invalidInput(outcome.issues)
    throw readingError(outcome)
  }

  /**
   * @param request The exact stable step and displayed content version approved by the owner.
   * @param signal The owner call's lifetime before native dispatch.
   * @returns The first confirmed mark and current lesson and course metrics.
   */
  @Remote
  async markStudied(request: MarkStudiedRequest, signal?: AbortSignal): Promise<StudiedResult> {
    checkInputLimits(request)
    const outcome = await this.reading.markStudied(request, signal)
    switch (outcome.kind) {
      case 'studied':
        return outcome.value
      case 'wrong-step-kind':
        throw new RemoteError('dsh-learn/wrong-step-kind', 'Отметка доступна только для теории.', {
          stepId: outcome.stepId,
          kind: outcome.stepKind,
        })
      case 'step-version-outdated':
        throw new RemoteError('dsh-learn/step-version-outdated', 'Версия шага изменилась.', {
          stepId: outcome.stepId,
          requestedVersion: outcome.requestedVersion,
          currentVersion: outcome.currentVersion,
        })
      default:
        throw readingError(outcome)
    }
  }

  /**
   * Report a broken dependent program record at the addressed course, not as a missing course.
   * @param request The course address submitted at the remote boundary.
   * @param signal The caller's lifetime for the read.
   * @returns The confirmed program with `awaitingDiagnostic`; the diagnostic gate for step bodies
   * does not withhold the program.
   */
  @Remote
  async getProgram(request: GetProgramRequest, signal?: AbortSignal): Promise<ProgramView> {
    checkInputLimits(request)
    const outcome = await this.program.getProgram(request, signal)
    switch (outcome.kind) {
      case 'program':
        return outcome.program
      case 'invalid-input':
        throw new RemoteError(LEARN_INVALID_INPUT_CODE, 'Укажите идентификатор курса.', {
          issues: outcome.issues,
        })
      case 'course-not-found':
        throw new RemoteError(COURSE_READ_ERROR.missing, 'Курс не найден или уже удалён.', {
          courseId: outcome.courseId,
        })
      case 'course-deleting':
        throw courseDeleting(outcome.courseId, outcome.cleanupFailed, 'Курс удаляется.')
      case 'content-unavailable':
        throw new RemoteError(COURSE_READ_ERROR.unreadable, 'Программа курса недоступна.', {
          entity: 'course',
          id: outcome.courseId,
          reason: outcome.reason,
        })
      case 'storage-unavailable':
        throw new RemoteError(
          COURSE_READ_ERROR.storageUnavailable,
          'Хранилище курсов недоступно.',
          {
            reason: outcome.reason,
          },
        )
    }
  }

  @Remote({ mode: 'stream' })
  watchChanges(request: WatchChangesRequest, signal?: AbortSignal): AsyncIterable<ChangeEvent> {
    checkInputLimits(request)
    try {
      return this.changes.watch(request.after, signal)
    } catch (error) {
      if (error instanceof InvalidChangeCursor) throw invalidInput(error.issues)
      throw error
    }
  }
}
