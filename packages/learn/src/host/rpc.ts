import type { apply as applySqlite } from '@deepseek-ai/dsh-storage-sqlite'
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'

import type { AuthoredCoursePort } from './authoring/index.ts'

type Context = Parameters<typeof applySqlite>[0]
type UseStore = <T>(use: (store: AuthoredCoursePort) => Promise<T>) => Promise<T | undefined>
const unavailable = Object.freeze({ kind: 'unavailable' } as const)

// Host injection only: neither method is registered as Remote.
export class DshLearnService extends TypertRemoteService {
  readonly publishCourseContent
  readonly readAuthoredCourse

  constructor(ctx: Context, { namespace, useStore }: { namespace: string; useStore: UseStore }) {
    super(ctx, 'dshLearn', { namespace })
    this.publishCourseContent = async (
      ...args: Parameters<AuthoredCoursePort['publishCourseContent']>
    ) => (await useStore((store) => store.publishCourseContent(...args))) ?? unavailable
    this.readAuthoredCourse = async (courseId: string) =>
      (await useStore((store) => store.readAuthoredCourse(courseId))) ?? unavailable
  }
}
