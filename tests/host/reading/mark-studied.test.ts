import { mkdtempDisposable } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { readPlanVersion } from '../../../packages/learn/src/host/authoring/index.ts'
import {
  bindPublicationCourseRecords,
  inspectPublicationInventory,
} from '../../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import { recoverCourseChanges } from '../../../packages/learn/src/host/authoring/storage/recover-course-changes.ts'
import { createReading } from '../../../packages/learn/src/host/reading/index.ts'
import {
  createMarkStudied,
  type MarkStudiedPorts as Ports,
} from '../../../packages/learn/src/host/reading/service/mark-studied.ts'
import { createProgramService } from '../../../packages/learn/src/host/reading/service/program.ts'
import { readModuleComposition } from '../../../packages/learn/src/host/reading/storage/course-inventory.ts'
import { bindProgramSnapshot } from '../../../packages/learn/src/host/reading/storage/program-snapshot.ts'
import { bindStepSnapshot } from '../../../packages/learn/src/host/reading/storage/step-snapshot.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'
import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import { prepareStartupRecovery } from '../../../packages/learn/src/host/storage/startup-recovery.ts'
import { StoreError } from '../../../packages/learn/src/host/storage/store-error.ts'
import type { StepKind, StudiedView } from '../../../packages/learn/src/host/types.ts'
import { publication } from '../../fixtures/storage/course-crash-profile.ts'
import { withNativeStore } from '../../integration/fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const stepId = '0eb337a4-d7da-4576-afc7-e090e6e5c7bf'
const moduleId = '799f85d4-daec-4d51-8487-0c99a72672cb'
const at = '2026-01-02T03:04:05.000Z'
const request = { courseId, stepId, stepVersion: 2 }
type Current = Extract<Awaited<ReturnType<Ports['subject']>>, { kind: 'current' }>

/**
 * @param stepKind Kind supplied by the addressed authority; no native video format is needed.
 * @returns Ordered write and real projection seams with an independently editable publication.
 */
function fixture(stepKind: StepKind = 'text') {
  const queue = new CourseWriteQueue()
  let studied: StudiedView | null = null
  const subject = {
    kind: 'current' as const,
    stepKind,
    stepVersion: 2,
    moduleId,
    lessonId: 'original-lesson',
    diagnostic: vi.fn<Current['diagnostic']>(() => false),
  }
  const program = createProgramService(() =>
    Promise.resolve({
      kind: 'snapshot',
      course: {
        courseId,
        title: 'Geometry',
        changeNumber: 8,
        awaitingDiagnostic: false,
        passThreshold: 4,
        modules: [
          {
            moduleId,
            title: 'Angles',
            weightPercent: 50,
            maxPoints: 6,
            lessons: [
              {
                lessonId: subject.lessonId,
                title: 'Triangles',
                steps: [
                  {
                    stepId,
                    kind: subject.stepKind,
                    exerciseType: null,
                    completed: studied !== null,
                    score: 0,
                    maxPoints: 0,
                  },
                  {
                    stepId: 'exercise',
                    kind: 'exercise',
                    exerciseType: null,
                    completed: true,
                    score: 4,
                    maxPoints: 6,
                  },
                ],
              },
            ],
          },
        ],
      },
    }),
  )
  const ports = {
    subject: vi.fn<Ports['subject']>().mockResolvedValue(subject),
    readMark: vi.fn<Ports['readMark']>(() => studied),
    put: vi.fn<Ports['put']>(({ stepVersion, studiedAt }) => {
      studied = { stepVersion, studiedAt }
      return Promise.resolve(true)
    }),
    program: vi.fn<Ports['program']>((request) => program.getProgram(request)),
    publish: vi.fn<Ports['publish']>(),
    now: vi.fn(() => at),
  } satisfies Ports
  return { mark: createMarkStudied(queue, ports), subject, ports, queue }
}

// Failure changes reading/service/mark-studied.ts: one in-queue decision, current readback, scoped event.
test('racing presses retain one exact mark and each reply reads the confirmed lesson', async () => {
  const { mark, subject, ports, queue } = fixture()
  let observed: Promise<boolean | undefined> | undefined
  ports.publish.mockImplementation(async () => {
    observed = queue.within(courseId, () => Promise.resolve(true))
    await observed
  })
  const first = await Promise.all([mark(request), mark(request)])
  for (const result of first)
    expect(result).toMatchObject({
      kind: 'studied',
      value: {
        studied: { stepVersion: 2, studiedAt: '2026-01-02T03:04:05.000Z' },
        lesson: {
          lessonId: 'original-lesson',
          completedSteps: 2,
          totalSteps: 2,
          score: 4,
          maxPoints: 6,
        },
        metrics: { progressPercent: 50, score: 4, maxScore: 6 },
      },
    })
  await expect(observed).resolves.toBe(true)
  expect(ports.put).toHaveBeenCalledExactlyOnceWith(
    { ...request, studiedAt: at },
    expect.any(AbortSignal),
  )
  expect(ports.publish).toHaveBeenCalledExactlyOnceWith(courseId, stepId)
  subject.stepVersion = 3
  subject.lessonId = 'moved-lesson'
  subject.diagnostic.mockReturnValue(true)
  await expect(mark({ ...request, stepVersion: 1 })).resolves.toMatchObject({
    kind: 'studied',
    value: {
      studied: { stepVersion: 2, studiedAt: '2026-01-02T03:04:05.000Z' },
      lesson: { lessonId: 'moved-lesson' },
    },
  })
  expect(subject.diagnostic).toHaveBeenCalledTimes(1)
  expect(ports.put).toHaveBeenCalledTimes(1)
  expect(ports.publish).toHaveBeenCalledTimes(1)
})

test('a current video can be explicitly marked without changing its kind or points', async () => {
  const { mark, ports } = fixture('video')
  await expect(mark(request)).resolves.toMatchObject({
    kind: 'studied',
    value: {
      lesson: {
        steps: [{ stepId, kind: 'video', completed: true }, { kind: 'exercise' }],
        score: 4,
      },
    },
  })
  expect(ports.put).toHaveBeenCalledTimes(1)
})

test('subject refusal precedes repeat; diagnostic and version precede the exercise refusal', async () => {
  const { mark, ports, subject } = fixture('exercise')
  ports.readMark.mockReturnValueOnce({ stepVersion: 1, studiedAt: at })
  ports.subject.mockResolvedValueOnce({ kind: 'entity-not-found', entity: 'step', id: stepId })
  await expect(mark(request)).resolves.toEqual({
    kind: 'entity-not-found',
    entity: 'step',
    id: stepId,
  })
  expect(ports.readMark).not.toHaveBeenCalled()
  ports.readMark.mockReset().mockReturnValue(null)
  subject.diagnostic.mockReturnValueOnce(true).mockReturnValueOnce('record-damaged')
  await expect(mark({ ...request, stepVersion: 1 })).resolves.toEqual({
    kind: 'diagnostic-required',
    courseId,
  })
  await expect(mark(request)).resolves.toEqual({
    kind: 'content-unavailable',
    entity: 'course',
    id: courseId,
    reason: 'record-damaged',
  })
  await expect(mark({ ...request, stepVersion: 1 })).resolves.toEqual({
    kind: 'step-version-outdated',
    stepId,
    requestedVersion: 1,
    currentVersion: 2,
  })
  await expect(mark(request)).resolves.toEqual({
    kind: 'wrong-step-kind',
    stepId,
    stepKind: 'exercise',
  })
  expect(ports.put).not.toHaveBeenCalled()
  expect(ports.publish).not.toHaveBeenCalled()
})

test('late caller cancellation and broken readback do not suppress acknowledged invalidation', async () => {
  const { mark, ports } = fixture()
  const caller = new AbortController()
  ports.program.mockImplementationOnce(() => {
    caller.abort()
    return Promise.resolve({ kind: 'content-unavailable', courseId, reason: 'record-newer' })
  })
  await expect(mark(request, caller.signal)).resolves.toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  await expect(mark(request)).resolves.toMatchObject({
    kind: 'studied',
    value: { studied: { stepVersion: 2, studiedAt: at } },
  })
  ports.program.mockResolvedValueOnce({
    kind: 'content-unavailable',
    courseId,
    reason: 'record-newer',
  })
  await expect(mark(request)).resolves.toStrictEqual({
    kind: 'content-unavailable',
    entity: 'course',
    id: courseId,
    reason: 'record-newer',
  })
  expect(ports.put).toHaveBeenCalledTimes(1)
  expect(ports.publish).toHaveBeenCalledExactlyOnceWith(courseId, stepId)
})

test('observer failure neither undoes acknowledgement nor causes a repeat to republish', async () => {
  const { mark, ports } = fixture()
  ports.publish.mockRejectedValueOnce(new Error('Observer disconnected'))
  const first = await mark(request)
  expect(first).toMatchObject({
    kind: 'studied',
    value: { studied: { stepVersion: 2, studiedAt: at } },
  })
  await expect(mark(request)).resolves.toEqual(first)
  expect(ports.publish).toHaveBeenCalledTimes(1)
})

test('a cancelled or unconfirmed dispatch cannot project or publish an apparently saved mark', async () => {
  const { mark, ports, queue } = fixture()
  const caller = new AbortController()
  ports.put
    .mockImplementationOnce(() => {
      caller.abort()
      return Promise.resolve(false)
    })
    .mockResolvedValueOnce(false)
  await expect(mark(request, caller.signal)).rejects.toMatchObject({ name: 'AbortError' })
  await expect(mark(request)).resolves.toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  await queue.dispose()
  await expect(mark(request)).resolves.toEqual({ kind: 'storage-unavailable', reason: 'not-open' })
  await expect(mark(request, caller.signal)).rejects.toMatchObject({ name: 'AbortError' })
  expect(ports.program).not.toHaveBeenCalled()
  expect(ports.publish).not.toHaveBeenCalled()
})

test('readback cannot fabricate a lesson when the canonical program lacks its current placement', async () => {
  const { mark, ports } = fixture()
  const projected = await ports.program({ courseId })
  if (projected.kind !== 'program') throw new Error('Expected the fixture program')
  ports.program.mockResolvedValueOnce({
    ...projected,
    program: { ...projected.program, modules: [] },
  })
  await expect(mark(request)).resolves.toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  ports.program.mockResolvedValueOnce({ kind: 'storage-unavailable', reason: 'read-failed' })
  await expect(mark(request)).resolves.toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  expect(ports.publish).toHaveBeenCalledTimes(1)
})

// Failure changes reading/storage/studied-mark-write.ts: keep native errors and quarantine at the service seam.
test.each([
  {
    code: 'ERR_SQLITE_ERROR',
    expected: { kind: 'write-failed', reason: 'backend-error' },
    attempts: 2,
  },
  {
    code: 'unknown-state',
    expected: { kind: 'storage-unavailable', reason: 'read-failed' },
    attempts: 1,
  },
])(
  'does not claim a save for $code, and does not retry unknown acknowledgement',
  ({ code, expected, attempts }) =>
    withMarkStore(async (store) => {
      const { ports, queue } = fixture()
      const put = vi
        .spyOn(store.table('studied_marks'), 'put')
        .mockRejectedValue(Object.assign(new Error('Native fault'), { code }))
      const mark = readingFor(store).bindMarkStudied(queue, { canChangeCourse: () => true }, ports)
      await expect(mark(request)).resolves.toEqual(expected)
      await expect(mark(request)).resolves.toEqual(expected)
      expect(put).toHaveBeenCalledTimes(attempts)
      expect(ports.publish).not.toHaveBeenCalled()
    }),
)

const gap = 'de2cb9bd-939c-4006-8c8a-242cb4434acd'
const removed = '13d3e64b-bf91-4cce-b433-e2c81c2a2661'
const unprepared = 'bb5865e1-dac6-4bdb-8093-f020d186dd74'
const foreignCourse = '12af8f76-73a8-4590-9c02-4ee9bbf0d071'
const lessonId = 'c3010455-421f-4ab1-9501-e6d52dbfb4d8'
const selected = (stepId: string, checkVersion: number | null = null) => ({
  stepId,
  stepVersion: 2,
  presentationRevision: 3,
  checkVersion,
  learnerActions: [],
})

type Store = Parameters<typeof createReading>[0]['store']

async function withMarkStore(exercise: (store: Store) => Promise<void>) {
  await using root = await mkdtempDisposable(join(tmpdir(), 'dsh-learn-mark-'))
  await withNativeStore(join(root.path, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    try {
      await exercise(store)
    } finally {
      await store.close()
    }
  })
}

const readingFor = (store: Store) =>
  createReading({
    store,
    generation: { kind: 'current' },
    logger: { info: vi.fn(), warn: vi.fn() },
    bindCourseInventory: (report) => [...bindPublicationCourseRecords(store, report)],
  })

/**
 * @param store Isolated real store where the test controls the published facts.
 * @param checkVersion The current step's published practice marker, if any.
 * @returns The real addressed snapshot and mark writer bound to controlled persisted facts.
 */
async function boundMark(store: Store, checkVersion: number | null = null) {
  const { plan, preferences, basis, createdAt } = publication('Fixture', 'Text', 0)
  const active = {
    courseId,
    title: 'Geometry',
    shortDescription: null,
    description: null,
    iconFileId: null,
    origin: { kind: 'created' },
    state: 'active',
    currentPlanVersion: 1,
    currentCompositions: [{ moduleId, compositionNumber: 2 }],
    preferences,
    mainSessionId: null,
    lastPackageVersion: 0,
    rules: plan.rules,
    changeNumber: 2,
    createdAt,
    creationKey: 'fixture-course',
    deletion: null,
  }
  const seed = (
    table: keyof typeof nativeDomain.tables,
    key: string,
    data: unknown,
    owner = courseId,
  ) => store.table(table).put(key, { v: 1, owner, data })
  const seedComposition = (
    moduleId: string,
    compositionNumber: number,
    stepId: string,
    reason: string,
    exercise: number | null = null,
    owner = courseId,
  ) =>
    seed(
      'compositions',
      `${owner}/${moduleId}/${String(compositionNumber)}`,
      {
        courseId: owner,
        moduleId,
        compositionNumber,
        planVersion: 1,
        createdAt,
        reason,
        operationId: reason === 'first-preparation' ? lessonId : null,
        lessons: [{ lessonId, title: 'Triangles', steps: [selected(stepId, exercise)] }],
      },
      owner,
    )
  await seed('courses', courseId, active)
  await seed('courses', foreignCourse, { ...active, courseId: foreignCourse }, foreignCourse)
  await seed('plan_versions', `${courseId}/1`, {
    ...plan,
    courseId,
    planVersion: 1,
    createdAt,
    modules: [
      { ...plan.modules[0], moduleId, weightPercent: 70 },
      { ...plan.modules[0], moduleId: gap, weightPercent: 30 },
    ],
  })
  await seedComposition(moduleId, 2, stepId, 'proposed-change', checkVersion)
  await seedComposition(moduleId, 1, removed, 'proposed-change')
  await seedComposition(gap, 1, unprepared, 'first-preparation')
  await seedComposition(gap, 1, foreignCourse, 'first-preparation', null, foreignCourse)
  await seed('course_changes', `${courseId}/1`, {
    courseId,
    changeNumber: 1,
    planVersion: null,
    compositions: [{ moduleId, compositionNumber: 1 }],
    removedModuleIds: [],
    rulesBefore: null,
    rulesAfter: null,
    regradedSubmissionIds: [],
    acceptedMaterials: [],
    infoChanges: [],
    basis,
    createdAt,
  })
  const report = vi.fn()
  const readPending = vi.fn<NonNullable<Parameters<typeof bindStepSnapshot>[4]>>()
  const readers = { plan: readPlanVersion, composition: readModuleComposition }
  const subject = bindStepSnapshot(store, report, readers, vi.fn(), readPending).readStudiedSubject
  const program = createProgramService(bindProgramSnapshot(store, report, readers, readPending))
  const publish = vi.fn<Ports['publish']>()
  const eligibility = { canChangeCourse: vi.fn(() => true) }
  const ports: Omit<Ports, 'readMark' | 'put'> = {
    subject,
    program: (request) => program.getProgram(request),
    publish,
    now: () => at,
  }
  const mark = readingFor(store).bindMarkStudied(new CourseWriteQueue(), eligibility, ports)
  const marks = store.table('studied_marks')
  return { mark, marks, put: vi.spyOn(marks, 'put'), publish, readPending, eligibility, ports }
}

// Failure changes reading/storage/step-snapshot.ts: only effective, owned pointers can actuate the write.
test('foreign, removed and unprepared steps stay ineligible even with competing stored or staged facts', () =>
  withMarkStore(async (store) => {
    const { mark, marks, put, publish } = await boundMark(store)
    const old = { courseId, stepId: removed, stepVersion: 1, studiedAt: at }
    const key = `${courseId}/${removed}`
    const literal = { v: 1, owner: courseId, data: old }
    await marks.put(key, literal)
    put.mockClear()
    for (const id of [foreignCourse, removed]) {
      await expect(mark({ ...request, stepId: id })).resolves.toEqual({
        kind: 'entity-not-found',
        entity: 'step',
        id,
      })
    }
    await expect(mark({ ...request, stepId: unprepared })).resolves.toEqual({
      kind: 'module-not-prepared',
      courseId,
      moduleId: gap,
    })
    expect(put).not.toHaveBeenCalled()
    expect(publish).not.toHaveBeenCalled()
    expect(marks.get(key)).toStrictEqual(literal)
  }))

test('the actual current exercise pointer does not acquire a theory mark', () =>
  withMarkStore(async (store) => {
    const { mark, put, publish } = await boundMark(store, 1)
    await expect(mark(request)).resolves.toEqual({
      kind: 'wrong-step-kind',
      stepId,
      stepKind: 'exercise',
    })
    expect(put).not.toHaveBeenCalled()
    expect(publish).not.toHaveBeenCalled()
  }))

test('deletion or incompatible course authority refuses before resolving the subject', () =>
  withMarkStore(async (store) => {
    const { mark, put, publish, readPending } = await boundMark(store)
    readPending.mockReturnValueOnce({ lastFailure: 'Private cleanup detail' })
    await expect(mark(request)).resolves.toEqual({
      kind: 'course-deleting',
      courseId,
      cleanupFailed: true,
    })
    await store.table('courses').put(courseId, { v: 9, owner: courseId, data: {} })
    put.mockClear()
    await expect(mark(request)).resolves.toEqual({
      kind: 'content-unavailable',
      entity: 'course',
      id: courseId,
      reason: 'record-newer',
    })
    expect(put).not.toHaveBeenCalled()
    expect(publish).not.toHaveBeenCalled()
  }))

test('explicit repair preserves raw bytes before the deciding put at the shown content version', () =>
  withMarkStore(async (store) => {
    const { mark, marks, put, publish } = await boundMark(store)
    const key = `${courseId}/${stepId}`
    const raw = { v: 1, owner: courseId, data: { courseId, stepId, badTime: 'malformed' } }
    await marks.put(key, raw)
    put.mockClear()
    const preserve = vi.spyOn(store.table('set_aside_records'), 'put')
    await expect(mark(request)).resolves.toMatchObject({
      kind: 'studied',
      value: {
        studied: { stepVersion: 2, studiedAt: at },
        lesson: { completedSteps: 1 },
        metrics: { progressPercent: 70 },
      },
    })
    expect(preserve).toHaveBeenCalledTimes(1)
    expect(preserve.mock.calls[0]?.[1]).toMatchObject({ data: { raw } })
    expect(preserve).toHaveBeenCalledBefore(put)
    await expect(mark({ ...request, stepVersion: 1 })).resolves.toMatchObject({
      kind: 'studied',
      value: { studied: { stepVersion: 2, studiedAt: at } },
    })
    expect(put).toHaveBeenCalledTimes(1)
    expect(publish).toHaveBeenCalledExactlyOnceWith(courseId, stepId)
  }))

test('recovery cannot admit a first mark or hide a newer slot that the fence recognizes', () =>
  withMarkStore(async (store) => {
    const { mark, marks, put, publish, eligibility } = await boundMark(store)
    eligibility.canChangeCourse.mockReturnValue(false)
    await expect(mark(request)).resolves.toEqual({
      kind: 'storage-unavailable',
      reason: 'not-open',
    })
    await marks.put(`${courseId}/${stepId}`, { v: 9, owner: courseId, data: {} })
    put.mockClear()
    await expect(mark(request)).resolves.toEqual({
      kind: 'content-unavailable',
      entity: 'course',
      id: courseId,
      reason: 'record-newer',
    })
    expect(put).not.toHaveBeenCalled()
    expect(publish).not.toHaveBeenCalled()
  }))

// Failure changes studied-mark-write.ts: only the mark write adds the startup preservation proof.
test.each([
  { owner: courseId, atStartup: true },
  { owner: foreignCourse, atStartup: true },
  { owner: courseId, atStartup: false },
])(
  'the mark fence scopes a future preservation record to $owner (present at startup: $atStartup)',
  ({ owner, atStartup }) =>
    withMarkStore(async (store) => {
      const { marks, put, publish, ports } = await boundMark(store)
      const preserved = store.table('set_aside_records')
      const key = '2e771293-3313-478e-a4d3-b9e560283420'
      const envelope = { v: 6, owner, data: { future: 'opaque' } }
      if (atStartup) await preserved.put(key, envelope)
      const { eligibility } = await prepareStartupRecovery(
        {
          recoverNumberedPublications: {
            courses: () => inspectPublicationInventory(store).courseIds(),
            recover: (id) => recoverCourseChanges(store, { kind: 'current' }, id),
          },
        },
        'current',
        new AbortController().signal,
      )
      expect(eligibility.canChangeCourse(owner)).toBe(!atStartup)
      if (!atStartup) await preserved.put(key, envelope)
      const mark = readingFor(store).bindMarkStudied(new CourseWriteQueue(), eligibility, ports)
      if (owner === courseId) {
        await expect(mark(request)).resolves.toStrictEqual({
          kind: 'content-unavailable',
          entity: 'course',
          id: courseId,
          reason: 'record-newer',
        })
        expect([...marks.entries()]).toEqual([])
        expect(put).not.toHaveBeenCalled()
        expect(publish).not.toHaveBeenCalled()
      } else {
        expect(eligibility.canChangeCourse(courseId)).toBe(true)
        await expect(mark(request)).resolves.toMatchObject({
          kind: 'studied',
          value: { studied: { stepVersion: 2, studiedAt: '2026-01-02T03:04:05.000Z' } },
        })
        expect(put).toHaveBeenCalledTimes(1)
        expect(publish).toHaveBeenCalledExactlyOnceWith(courseId, stepId)
      }
      expect([...preserved.entries()]).toStrictEqual([[key, envelope]])
    }),
)

// Failure changes reading/storage/studied-mark-write.ts: keep unexpected pre-write failures unknown.
test('an unexpected eligibility failure before the mark is written remains an exception', () =>
  withMarkStore(async (store) => {
    const { ports, queue } = fixture()
    const unexpected = new Error('Eligibility read interrupted')
    const put = vi.spyOn(store.table('studied_marks'), 'put')
    const mark = readingFor(store).bindMarkStudied(
      queue,
      {
        canChangeCourse: () => {
          throw unexpected
        },
      },
      ports,
    )
    await expect(mark(request)).rejects.toBe(unexpected)
    expect(put).not.toHaveBeenCalled()
    expect(ports.program).not.toHaveBeenCalled()
    expect(ports.publish).not.toHaveBeenCalled()
  }))

test('a late readback exception cannot become a determinate refusal of the acknowledged record', () =>
  withMarkStore(async (store) => {
    const { ports, queue } = fixture()
    const broken = new StoreError(
      { kind: 'content-unavailable', entity: 'course', id: courseId, reason: 'record-newer' },
      'Late readback failure',
    )
    ports.program.mockRejectedValueOnce(broken)
    const mark = readingFor(store).bindMarkStudied(queue, { canChangeCourse: () => true }, ports)
    await expect(mark(request)).resolves.toEqual({
      kind: 'storage-unavailable',
      reason: 'read-failed',
    })
    expect(store.table('studied_marks').get(`${courseId}/${stepId}`)).toStrictEqual({
      v: 1,
      owner: courseId,
      data: { courseId, stepId, stepVersion: 2, studiedAt: at },
    })
    expect(ports.publish).toHaveBeenCalledExactlyOnceWith(courseId, stepId)
  }))
