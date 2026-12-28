import { expect, test, vi } from 'vitest'

import { createCourseLearnerProfile } from '../../packages/learn/src/host/authoring/service/course-learner-profile.ts'
import { createLearnerContext } from '../../packages/learn/src/host/authoring/service/learner-context.ts'
import { emptyLearnerProfile } from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'

const courseId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const at = '2026-12-28T04:00:00.000Z'
const draft = { state: 'draft', preferences: null } as const
type ProfileRepository = Parameters<typeof createCourseLearnerProfile>[0]
type ContextRepository = Parameters<typeof createLearnerContext>[0]

/**
 * Expose the facts service against a confirmed draft without requiring a storage adapter.
 * @param queue The existing course order for the invocation.
 * @param context Profile service with independently controlled shared authority.
 * @param write Course put outcome under test.
 * @param profile Starting profile with or without a saved override.
 * @returns Addressed facts operations at the existing service boundary.
 */
function addressedService(
  queue: CourseWriteQueue,
  context: ReturnType<typeof createLearnerContext>,
  write: ProfileRepository['write'],
  profile = { ...emptyLearnerProfile(courseId), updatedAt: at },
) {
  return createCourseLearnerProfile(
    {
      read: () => ({
        kind: 'ready',
        course: draft,
        profile,
        prepare: () => Promise.resolve(undefined),
      }),
      excludedFacts: () => profile.excludedFacts,
      admit: () => {},
      write,
    },
    queue,
    context,
    { admit: () => {}, confirmed: () => {} },
    () => at,
  )
}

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
    const writeShared = vi.fn<ContextRepository['write']>(() => {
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
    const service = addressedService(queue, context, writeCourse)
    await expect(
      service.write([{ action: 'set', value: { key: 'age', text: '30' } }], controller.signal, {
        checkAdmission: () => {},
        sessionId: 'course-onboarding-agent',
        edit: { courseId, profile: { goal: 'Practice' }, exclusions: [] },
      }),
    ).resolves.toEqual({ kind: 'ABORTED' })
    expect(writeShared).toHaveBeenCalledTimes(sharedPuts)
    expect(writeCourse).toHaveBeenCalledTimes(coursePuts)
  },
)

const damaged = { kind: 'unreadable', reason: 'record-damaged' } as const
const newer = { kind: 'unreadable', reason: 'record-newer' } as const
const repaired = {
  kind: 'readable',
  data: { facts: [{ key: 'explanation-language', language: 'fr', updatedAt: at }], updatedAt: at },
} satisfies ReturnType<ContextRepository['read']>

// Failure changes the degraded course workflow, not the queue: only current shared authority
// can support readback, and an independent put receipt is never inferred before acknowledgement.
test.each([
  ['request cancelled after classification', damaged, false, 0, { kind: 'ABORTED' }],
  [
    'shared context repaired before the course put',
    repaired,
    true,
    1,
    {
      kind: 'view',
      view: {
        context: [{ key: 'explanation-language', language: 'fr', updatedAt: at }],
        profile: { goal: 'Prove similarity', updatedAt: at },
        preferences: { language: 'fr' },
      },
    },
  ],
  ['newer shared context before the course put', newer, true, 0, newer],
  ['course put cancelled before acknowledgement', damaged, false, 1, { kind: 'ABORTED' }],
] as const)(
  'rechecks an independent draft block with initial shared damage: %s',
  async (stage, latest, confirmed, coursePuts, expected) => {
    const queue = new CourseWriteQueue()
    const controller = new AbortController()
    const readShared = vi.fn<ContextRepository['read']>(() => latest).mockReturnValueOnce(damaged)
    const writeShared = vi.fn<ContextRepository['write']>()
    const context = createLearnerContext(
      { read: readShared, write: writeShared },
      async (work, signal) => {
        const classified = await queue.withinProfile(work, signal)
        if (stage === 'request cancelled after classification') controller.abort()
        return classified
      },
      () => [],
    )
    const writeCourse = vi.fn<ProfileRepository['write']>(() => Promise.resolve(confirmed))
    const service = addressedService(queue, context, writeCourse)

    await expect(
      service.write([], controller.signal, {
        checkAdmission: () => {},
        sessionId: 'course-onboarding-agent',
        edit: { courseId, profile: { goal: 'Prove similarity' }, exclusions: [] },
      }),
    ).resolves.toMatchObject(expected)
    expect(writeShared).not.toHaveBeenCalled()
    expect(writeCourse).toHaveBeenCalledTimes(coursePuts)
    if (coursePuts)
      expect(writeCourse.mock.calls[0]?.[0]).toMatchObject({
        goal: 'Prove similarity',
        updatedAt: at,
      })
  },
)

// An explicit clear by itself is not a set of course answers; it would restore a shared default.
test('refuses a standalone draft override clear when shared context is damaged', async () => {
  const queue = new CourseWriteQueue()
  const blank = emptyLearnerProfile(courseId)
  const profile = {
    ...blank,
    ownPreferences: { ...blank.ownPreferences, readingLanguages: ['de'] },
    updatedAt: at,
  }
  const writeShared = vi.fn<ContextRepository['write']>()
  const context = createLearnerContext(
    { read: () => damaged, write: writeShared },
    queue.withinProfile,
    () => [],
  )
  const writeCourse = vi.fn<ProfileRepository['write']>()
  const service = addressedService(queue, context, writeCourse, profile)

  await expect(
    service.write([], queue.signal, {
      checkAdmission: () => {},
      sessionId: 'course-onboarding-agent',
      edit: { courseId, clearProfile: ['readingLanguages'], exclusions: [] },
    }),
  ).resolves.toEqual({ kind: 'unreadable', reason: 'record-damaged' })
  expect(writeShared).not.toHaveBeenCalled()
  expect(writeCourse).not.toHaveBeenCalled()
})
