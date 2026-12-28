import { expect, test, vi } from 'vitest'

import { createCourseLearnerProfile } from '../../packages/learn/src/host/authoring/service/course-learner-profile.ts'
import { createLearnerContext } from '../../packages/learn/src/host/authoring/service/learner-context.ts'
import { emptyLearnerProfile } from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'

const courseId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const at = '2026-12-28T04:00:00.000Z'
const draft = { state: 'draft', preferences: null } as const

// Failure changes the workflow's outcome, not the queue: it must not claim either a queued or
// refused course write was acknowledged, and it cannot compensate for a positive shared ACK.
test.each([
  ['before-course-admission', 0, 0],
  ['after-shared-ack', 1, 0],
  ['before-course-put', 1, 1],
] as const)(
  'reports cancellation at %s without undoing a confirmed part',
  async (stage, sharedPuts, coursePuts) => {
    const queue = new CourseWriteQueue()
    const controller = new AbortController()
    if (stage === 'before-course-admission') controller.abort()
    const writeShared = vi.fn<Parameters<typeof createLearnerContext>[0]['write']>(() => {
      if (stage === 'after-shared-ack') controller.abort()
      return Promise.resolve({ kind: 'confirmed' })
    })
    const context = createLearnerContext(
      { read: () => ({ kind: 'missing' }), write: writeShared },
      queue.withinProfile,
      () => [],
      () => at,
    )
    const writeCourse = vi.fn(() => Promise.resolve(false))
    const service = createCourseLearnerProfile(
      {
        read: () => ({
          kind: 'ready',
          course: draft,
          profile: { ...emptyLearnerProfile(courseId), updatedAt: at },
          prepare: () => Promise.resolve(undefined),
        }),
        excludedFacts: () => [],
        admit: () => {},
        write: writeCourse,
      },
      queue,
      context,
      {
        admit: () => {},
        confirmed: () => {},
      },
      () => at,
    )
    await expect(
      service.write(
        [{ action: 'set', value: { key: 'age', text: '30' } }],
        controller.signal,
        () => {},
        'course-onboarding-agent',
        { courseId, profile: { goal: 'Practice' }, exclusions: [] },
      ),
    ).resolves.toEqual({ kind: 'ABORTED' })
    expect(writeShared).toHaveBeenCalledTimes(sharedPuts)
    expect(writeCourse).toHaveBeenCalledTimes(coursePuts)
  },
)
