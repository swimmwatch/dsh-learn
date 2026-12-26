import type { apply as applySqlite } from '@deepseek-ai/dsh-storage-sqlite'
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

import type { AuthoredCoursePort } from './authoring/index.ts'
import type { readSidebarAvailability as readAvailability } from './sidebar-availability.ts'

type Context = Parameters<typeof applySqlite>[0]
type UseStore = <T>(use: (store: AuthoredCoursePort) => Promise<T>) => Promise<T | undefined>
const unavailable = Object.freeze({ kind: 'unavailable' } as const)

// Host injection only: these methods are not registered as Remote.
export class DshLearnService extends TypertRemoteService {
  readonly publishCourseContent
  readonly readAuthoredCourse
  readonly readSidebarAvailability

  constructor(
    ctx: Context,
    {
      namespace,
      useStore,
      readSidebarAvailability,
    }: {
      namespace: string
      useStore: UseStore
      readSidebarAvailability: () => ReturnType<typeof readAvailability>
    },
  ) {
    super(ctx, 'dshLearn', { namespace })
    this.readSidebarAvailability = readSidebarAvailability
    this.publishCourseContent = async (
      ...args: Parameters<AuthoredCoursePort['publishCourseContent']>
    ) => (await useStore((store) => store.publishCourseContent(...args))) ?? unavailable
    this.readAuthoredCourse = async (courseId: string) =>
      (await useStore((store) => store.readAuthoredCourse(courseId))) ?? unavailable
  }
}
