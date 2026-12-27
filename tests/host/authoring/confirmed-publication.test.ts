import { expect, test, vi } from 'vitest'

import type {
  CourseAuthority,
  PublicationRequest,
} from '../../../packages/learn/src/host/authoring/service/course-admission.ts'
import { publishCourseContent } from '../../../packages/learn/src/host/authoring/service/publish-course-content.ts'

type Ports = Parameters<typeof publishCourseContent<PublicationRequest, CourseAuthority, string>>
const request = { courseId: 'c', expectedBasis: 0 }

/**
 * Hold the deciding acknowledgement and scope release independently to detect early events.
 * @param state Selects the membership transition whose invalidation is observed.
 * @returns The public operation and independent controls for its two lifetime boundaries.
 */
function publication(state: CourseAuthority['state']) {
  const ack = Promise.withResolvers<boolean>()
  const dispatched = Promise.withResolvers<undefined>()
  const scopedWorkFinished = Promise.withResolvers<undefined>()
  const release = Promise.withResolvers<undefined>()
  const admission: Ports[0] = {
    available: () => true,
    eligible: () => true,
    freeNumber: () => true,
    read: () => ({ state, changeNumber: 0 }),
    draft: (_input, _intent, course) => ({ course }),
    prepare: () => Promise.resolve('prepared'),
  }
  const queue: Ports[1] = {
    async within(_courseId, operation, signal = new AbortController().signal) {
      try {
        return await operation(signal)
      } finally {
        scopedWorkFinished.resolve(undefined)
        await release.promise
      }
    },
  }
  const commit = vi.fn<Ports[2]>(() => {
    dispatched.resolve(undefined)
    return ack.promise
  })
  const announce = vi.fn<Ports[3]>()
  const publish = publishCourseContent(admission, queue, commit, announce)
  return { ack, dispatched, scopedWorkFinished, release, commit, announce, publish }
}

// Failure changes publish-course-content.ts, not the native writer or queue.
test.each([
  { state: 'draft', invalidation: { topic: 'library' } },
  { state: 'active', invalidation: { topic: 'course', courseId: 'c', changeNumber: 1 } },
] as const)(
  'announces $state membership only after the deciding ACK and release',
  async ({ state, invalidation }) => {
    const { ack, dispatched, scopedWorkFinished, release, commit, announce, publish } =
      publication(state)
    const signal = new AbortController()
    const result = publish(request, signal.signal)
    await dispatched.promise
    expect(announce).not.toHaveBeenCalled()
    signal.abort()
    ack.resolve(true)
    await scopedWorkFinished.promise
    expect(announce).not.toHaveBeenCalled()
    release.resolve(undefined)
    await expect(result).resolves.toStrictEqual({ kind: 'confirmed', changeNumber: 1 })
    expect(announce).toHaveBeenCalledExactlyOnceWith('c', 1, invalidation)
    expect(commit).toHaveBeenCalledTimes(1)
  },
)

// Failure changes publish-course-content.ts: an uncertain or refused commit is not an event.
test.each(['refused', 'unknown'] as const)(
  'does not announce or retry a commit with outcome %s',
  async (outcome) => {
    const { ack, dispatched, release, commit, announce, publish } = publication('draft')
    const result = publish(request)
    await dispatched.promise
    release.resolve(undefined)
    if (outcome === 'refused') {
      ack.resolve(false)
      await expect(result).resolves.toStrictEqual({ kind: 'cancelled' })
    } else {
      const unknown = new Error('Deciding write outcome unknown')
      ack.reject(unknown)
      await expect(result).rejects.toBe(unknown)
    }
    expect(announce).not.toHaveBeenCalled()
    expect(commit).toHaveBeenCalledTimes(1)
  },
)

// Failure changes publish-course-content.ts: admission and observer failure never retry a write.
test('rejects a stale basis and preserves success when the observer fails', async () => {
  const { ack, release, commit, announce, publish } = publication('active')
  release.resolve(undefined)
  await expect(publish({ ...request, expectedBasis: 9 })).resolves.toStrictEqual({
    kind: 'course-changed',
  })
  expect(commit).not.toHaveBeenCalled()
  expect(announce).not.toHaveBeenCalled()
  ack.resolve(true)
  announce.mockRejectedValueOnce(new Error('Observer failed'))
  await expect(publish(request)).resolves.toStrictEqual({ kind: 'confirmed', changeNumber: 1 })
  expect(commit).toHaveBeenCalledTimes(1)
  expect(announce).toHaveBeenCalledTimes(1)
})
