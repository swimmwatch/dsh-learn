import type { apply as applySqlite } from '@deepseek-ai/dsh-storage-sqlite'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

import type { AuthoredCoursePort } from './authoring/index.ts'
import { checkInputLimits } from './input-limits.ts'
import {
  type createLibraryService,
  InvalidChangeCursor,
  type LibraryChanges,
} from './library/index.ts'
import type { readSidebarAvailability as readAvailability } from './sidebar-availability.ts'
import type {
  ChangeEvent,
  CourseListPage,
  CourseView,
  GetCourseRequest,
  ListCoursesRequest,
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
  return new RemoteError('dsh-learn/storage-unavailable', 'Course storage is unavailable.', {
    reason,
  })
}

export class DshLearnService extends TypertRemoteService {
  // Host injection only: these three methods are not registered as Remote.
  readonly publishCourseContent
  readonly readAuthoredCourse
  readonly readSidebarAvailability
  private readonly library: ReturnType<typeof createLibraryService>
  private readonly changes: Pick<LibraryChanges, 'watch'>

  constructor(
    ctx: Context,
    {
      useStore,
      readSidebarAvailability,
      library,
      changes,
    }: {
      useStore: UseStore
      readSidebarAvailability: () => ReturnType<typeof readAvailability>
      library: ReturnType<typeof createLibraryService>
      changes: Pick<LibraryChanges, 'watch'>
    },
  ) {
    super(ctx, 'dshLearn', { namespace: 'dsh-learn' })
    this.library = library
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
        throw new RemoteError('dsh-learn/course-not-found', 'Course not found.', { courseId })
      case 'course-deleting':
        throw new RemoteError('dsh-learn/course-deleting', 'Course is being removed.', {
          courseId,
          lastFailure: outcome.lastFailure,
        })
      case 'unreadable':
        throw new RemoteError('dsh-learn/content-unavailable', 'Course content is unavailable.', {
          entity: 'course',
          id: courseId,
          reason: outcome.problem === 'damaged' ? 'record-damaged' : 'record-newer',
        })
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
