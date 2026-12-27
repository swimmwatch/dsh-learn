import type { apply as applySqlite } from '@deepseek-ai/dsh-storage-sqlite'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

import { COURSE_READ_ERROR, RECORD_READ_REASON } from '../shared/course-read-errors.ts'
import type { AuthoredCoursePort } from './authoring/index.ts'
import { checkInputLimits } from './input-limits.ts'
import {
  type createLibraryService,
  InvalidChangeCursor,
  isCourseId,
  type LibraryChanges,
} from './library/index.ts'
import type { createProgramService } from './reading/index.ts'
import type { readSidebarAvailability as readAvailability } from './sidebar-availability.ts'
import type {
  ChangeEvent,
  CourseListPage,
  CourseView,
  EntityKind,
  GetCourseRequest,
  GetProgramRequest,
  GetSourceRequest,
  GetStepRequest,
  ListCoursesRequest,
  ProgramView,
  SourceView,
  StepView,
  StorageUnavailableReason,
  ValidationIssue,
  WatchChangesRequest,
} from './types.ts'

type Context = Parameters<typeof applySqlite>[0]
type UseStore = <T>(use: (store: AuthoredCoursePort) => Promise<T>) => Promise<T | undefined>
const unavailable = Object.freeze({ kind: 'unavailable' } as const)

function invalidInput(issues: ValidationIssue[]) {
  return new RemoteError('dsh-learn/invalid-input', 'Correct the library request.', { issues })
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
  getStep(
    request: GetStepRequest,
    signal?: AbortSignal,
  ): Promise<{ kind: 'step'; step: StepView } | ReadingFailure>
  getSource(
    request: GetSourceRequest,
    signal?: AbortSignal,
  ): Promise<{ kind: 'source'; source: SourceView } | ReadingFailure>
}

function readingError(failure: ReadingFailure) {
  switch (failure.kind) {
    case 'invalid-input':
      return new RemoteError('dsh-learn/invalid-input', 'Проверьте параметры чтения.', {
        issues: failure.issues,
      })
    case 'storage-unavailable':
      return storageUnavailable(failure.reason)
    case 'course-not-found':
      return new RemoteError(COURSE_READ_ERROR.missing, 'Курс не найден или уже удалён.', {
        courseId: failure.courseId,
      })
    case 'course-deleting':
      return courseDeleting(failure.courseId, failure.cleanupFailed, 'Курс удаляется.')
    case 'diagnostic-required':
      return new RemoteError('dsh-learn/diagnostic-required', 'Сначала пройдите диагностику.', {
        courseId: failure.courseId,
      })
    case 'module-not-prepared':
      return new RemoteError('dsh-learn/module-not-prepared', 'Модуль не подготовлен.', {
        courseId: failure.courseId,
        moduleId: failure.moduleId,
      })
    case 'content-unavailable':
      return new RemoteError(COURSE_READ_ERROR.unreadable, 'Содержимое недоступно.', {
        entity: failure.entity,
        id: failure.id,
        reason: failure.reason,
      })
    case 'entity-not-found':
      return new RemoteError('dsh-learn/entity-not-found', 'Материал не найден.', {
        entity: failure.entity,
        id: failure.id,
      })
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
  private readonly changes: Pick<LibraryChanges, 'watch'>

  constructor(
    ctx: Context,
    {
      useStore,
      readSidebarAvailability,
      library,
      program,
      reading,
      changes,
    }: {
      useStore: UseStore
      readSidebarAvailability: () => ReturnType<typeof readAvailability>
      library: ReturnType<typeof createLibraryService>
      program: ReturnType<typeof createProgramService>
      reading: Reading
      changes: Pick<LibraryChanges, 'watch'>
    },
  ) {
    super(ctx, 'dshLearn', { namespace: 'dsh-learn' })
    this.library = library
    this.program = program
    this.reading = reading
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
          reason:
            outcome.problem === 'damaged' ? RECORD_READ_REASON.damaged : RECORD_READ_REASON.newer,
        })
    }
  }

  @Remote
  async getStep(request: GetStepRequest, signal?: AbortSignal): Promise<StepView> {
    checkInputLimits(request)
    const outcome = await this.reading.getStep(request, signal)
    if (outcome.kind === 'step') return outcome.step
    throw readingError(outcome)
  }

  @Remote
  async getSource(request: GetSourceRequest, signal?: AbortSignal): Promise<SourceView> {
    checkInputLimits(request)
    const paths = ['courseId', 'stepId'] as const
    const issues = paths
      .filter((path) => !isCourseId(request[path]))
      .map<ValidationIssue>((path) => ({ path, reason: 'format', limit: null }))
    if (issues.length) throw readingError({ kind: 'invalid-input', issues })
    const outcome = await this.reading.getSource(request, signal)
    if (outcome.kind === 'source') return outcome.source
    throw readingError(outcome)
  }

  @Remote
  async getProgram(request: GetProgramRequest, signal?: AbortSignal): Promise<ProgramView> {
    checkInputLimits(request)
    const outcome = await this.program.getProgram(request, signal)
    switch (outcome.kind) {
      case 'program':
        return outcome.program
      case 'invalid-input':
        throw new RemoteError('dsh-learn/invalid-input', 'Укажите идентификатор курса.', {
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
