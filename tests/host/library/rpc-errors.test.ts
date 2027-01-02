import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

import { expect, test, vi } from 'vitest'

import * as composition from '../../../packages/learn/src/host/index.ts'
import { InvalidChangeCursor } from '../../../packages/learn/src/host/library/events/index.ts'
import {
  bindCourseSnapshots,
  createLibraryService,
  type parseCourseRecord,
  type ReadCourseListSnapshot,
  type ReadCourseSnapshot,
} from '../../../packages/learn/src/host/library/index.ts'
import type { bindProgramSnapshot } from '../../../packages/learn/src/host/reading/index.ts'
import { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'
import { courseFileError } from '../../../packages/learn/src/host/storage/course-file-errors.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'
import * as privateStore from '../../../packages/learn/src/host/storage/private-store.ts'
import { STORE_OPEN } from '../../../packages/learn/src/host/storage/profile-store-lock.ts'
import { storageUnavailable } from '../../../packages/learn/src/host/storage/store-error.ts'
import {
  STORE_READINESS,
  type StoreReadiness,
} from '../../../packages/learn/src/host/storage/store-readiness.ts'
import * as bytes from '../../../packages/learn/src/host/storage/stream-course-file.ts'
import type {
  ChangeEvent,
  CourseListPage,
  CourseView,
} from '../../../packages/learn/src/host/types.ts'
import { publication } from '../../fixtures/storage/course-crash-profile.ts'

type Context = ConstructorParameters<typeof DshLearnService>[0]
type Ports = ConstructorParameters<typeof DshLearnService>[1]
type ListCourses = Ports['library']['listCourses']
type GetCourse = Ports['library']['getCourse']
type WatchChanges = Ports['changes']['watch']
const peer = createRequire(import.meta.resolve('@deepseek-ai/dsh-typert-protocol'))
const { Context } = (await import(pathToFileURL(peer.resolve('@deepseek-ai/cordis')).href)) as {
  Context: new () => Context
}

/**
 * Exercise the mounted adapter with no native store; each read substitute controls its own
 * failure independently. Dispose the mount even when invoking the adapter fails.
 * @param listCourses - List outcome supplied to the adapter.
 * @param watch - Stream outcome independent of the unary reads.
 * @param use - Assertions through the mounted service entry.
 * @param getCourse - Optional substitute for the About read.
 * @param getProgram - Optional substitute for the published outline.
 * @param reading - Optional substitutes for material and source results.
 */
async function withAdapter(
  listCourses: ListCourses,
  watch: WatchChanges,
  use: (rpc: DshLearnService) => void | Promise<void>,
  getCourse: GetCourse = vi.fn<GetCourse>(),
  getProgram: Ports['program']['getProgram'] = vi.fn(),
  reading: Omit<
    Ports['reading'],
    'getResumeTarget' | 'markStudied' | 'saveLastPlace' | 'saveDraft' | 'resetDraft'
  > &
    Partial<Pick<Ports['reading'], 'getResumeTarget' | 'markStudied' | 'saveDraft'>> = {
    getStep: vi.fn(),
    getSource: vi.fn(),
  },
) {
  const host = new Context()
  const mount = host.plugin(DshLearnService, {
    useStore: () => Promise.resolve(undefined),
    readSidebarAvailability: () => Promise.resolve({ kind: 'unknown' }),
    library: { listCourses, getCourse },
    program: { getProgram },
    practice: { submitAnswer: vi.fn(), resolveSubmission: vi.fn() },
    reading: {
      getResumeTarget: vi.fn(),
      markStudied: vi.fn(),
      saveLastPlace: vi.fn(),
      saveDraft: vi.fn(),
      resetDraft: vi.fn(),
      ...reading,
    },
    changes: { watch },
  })
  try {
    await mount
    await use(host.get('dshLearn') as DshLearnService)
  } finally {
    await mount.dispose()
  }
}

// Failure changes host/rpc.ts: translate a typed failure without revalidating the request.
test('the list adapter maps typed validation issues to a diagnostic error', async () => {
  const listCourses = vi.fn<ListCourses>().mockResolvedValue({
    kind: 'invalid-input',
    issues: [{ path: 'limit', reason: 'too-small', limit: 1 }],
  })
  await withAdapter(listCourses, vi.fn(), async (rpc) => {
    await expect(rpc.listCourses({ limit: 0 })).rejects.toMatchObject({
      code: 'dsh-learn/invalid-input',
      message: 'Correct the library request.',
      details: { issues: [{ path: 'limit', reason: 'too-small', limit: 1 }] },
    })
  })
})

const courseId = '51673b19-052a-4b6a-9c25-000000000001'

const stepId = '51673b19-052a-4b6a-9c25-000000000005'

// Failure changes host/rpc.ts: operation validation precedes the narrow ready reader binding.
test('resume refuses a bad course address before consulting readiness', async () => {
  const getResumeTarget = vi.fn<Ports['reading']['getResumeTarget']>().mockResolvedValue({
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
  getResumeTarget.mockResolvedValueOnce({ kind: 'module-not-prepared', courseId, moduleId: stepId })
  await withAdapter(
    vi.fn(),
    vi.fn(),
    async (rpc) => {
      await expect(rpc.getResumeTarget({ courseId: 'invalid' })).rejects.toMatchObject({
        code: 'dsh-learn/invalid-input',
        details: { issues: [{ path: 'courseId', reason: 'format', limit: null }] },
      })
      expect(getResumeTarget).not.toHaveBeenCalled()
      await expect(rpc.getResumeTarget({ courseId }, AbortSignal.abort())).rejects.toHaveProperty(
        'name',
        'AbortError',
      )
      expect(getResumeTarget).not.toHaveBeenCalled()
      await expect(rpc.getResumeTarget({ courseId })).rejects.toMatchObject({
        code: 'dsh-learn/module-not-prepared',
        details: { courseId, moduleId: stepId },
      })
      await expect(rpc.getResumeTarget({ courseId })).rejects.toMatchObject({
        code: 'dsh-learn/storage-unavailable',
        details: { reason: 'not-open' },
      })
      expect(getResumeTarget).toHaveBeenCalledTimes(2)
    },
    undefined,
    undefined,
    { getStep: vi.fn(), getSource: vi.fn(), getResumeTarget },
  )
})

// Failure changes host/rpc.ts: typed mark results and refusals cross the source adapter.
test('mark-studied maps its typed refusals and unwraps a confirmed result', async () => {
  const result = {
    studied: { stepVersion: 1, studiedAt: '2026-01-02T03:04:05.000Z' },
    lesson: {
      lessonId: 'lesson',
      number: '1.1',
      title: 'Angles',
      completedSteps: 1,
      totalSteps: 1,
      score: 0,
      maxPoints: 0,
      completed: true,
      steps: [],
    },
    metrics: {
      progressPercent: 100,
      score: 0,
      maxScore: 1,
      preparedMaxScore: 1,
      passThreshold: 1,
      passed: false,
      thresholdReachable: true,
    },
  }
  const markStudied = vi
    .fn<Ports['reading']['markStudied']>()
    .mockResolvedValueOnce({ kind: 'wrong-step-kind', stepId, stepKind: 'exercise' })
    .mockResolvedValueOnce({ kind: 'write-failed', reason: 'disk-full' })
    .mockResolvedValueOnce({
      kind: 'step-version-outdated',
      stepId,
      requestedVersion: 1,
      currentVersion: 2,
    })
    .mockResolvedValueOnce({ kind: 'diagnostic-required', courseId })
    .mockResolvedValueOnce({ kind: 'storage-unavailable', reason: 'read-failed' })
    .mockResolvedValueOnce({ kind: 'studied', value: result })
  await withAdapter(
    vi.fn(),
    vi.fn(),
    async (rpc) => {
      const request = { courseId, stepId, stepVersion: 1 }
      await expect(rpc.markStudied(request)).rejects.toMatchObject({
        code: 'dsh-learn/wrong-step-kind',
        details: { stepId, kind: 'exercise' },
      })
      await expect(rpc.markStudied(request)).rejects.toMatchObject({
        code: 'dsh-learn/write-failed',
        details: { reason: 'disk-full' },
      })
      await expect(rpc.markStudied(request)).rejects.toMatchObject({
        code: 'dsh-learn/step-version-outdated',
        details: { stepId, requestedVersion: 1, currentVersion: 2 },
      })
      await expect(rpc.markStudied(request)).rejects.toMatchObject({
        code: 'dsh-learn/diagnostic-required',
        details: { courseId },
      })
      await expect(rpc.markStudied(request)).rejects.toMatchObject({
        code: 'dsh-learn/storage-unavailable',
        details: { reason: 'read-failed' },
      })
      await expect(rpc.markStudied(request)).resolves.toStrictEqual(result)
    },
    vi.fn(),
    vi.fn(),
    { getStep: vi.fn(), getSource: vi.fn(), markStudied },
  )
})

const sourceRequest = {
  courseId,
  stepId,
  ref: {
    materialId: '51673b19-052a-4b6a-9c25-000000000003',
    materialVersion: 1,
    resultNumber: null,
    locator: { kind: 'whole', label: 'Whole', start: null, end: null },
    fragmentKind: 'verbatim',
  },
} as const

const readRefusals = [
  [
    { kind: 'invalid-input', issues: [{ path: 'stepVersion', reason: 'required', limit: null }] },
    'dsh-learn/invalid-input',
    { issues: [{ path: 'stepVersion', reason: 'required', limit: null }] },
  ],
  [{ kind: 'course-not-found', courseId }, 'dsh-learn/course-not-found', { courseId }],
  [
    { kind: 'course-deleting', courseId, cleanupFailed: true },
    'dsh-learn/course-deleting',
    { courseId, lastFailure: 'При очистке курса произошёл сбой.' },
  ],
  [{ kind: 'diagnostic-required', courseId }, 'dsh-learn/diagnostic-required', { courseId }],
  [
    { kind: 'module-not-prepared', courseId, moduleId: 'fixture-module' },
    'dsh-learn/module-not-prepared',
    { courseId, moduleId: 'fixture-module' },
  ],
  [
    { kind: 'entity-not-found', entity: 'step-version', id: 'step/1' },
    'dsh-learn/entity-not-found',
    { entity: 'step-version', id: 'step/1' },
  ],
  [
    { kind: 'content-unavailable', entity: 'step-version', id: 'step/1', reason: 'record-newer' },
    'dsh-learn/content-unavailable',
    { entity: 'step-version', id: 'step/1', reason: 'record-newer' },
  ],
  [
    { kind: 'storage-unavailable', reason: 'not-open' },
    'dsh-learn/storage-unavailable',
    { reason: 'not-open' },
  ],
] satisfies [Awaited<ReturnType<Ports['reading']['getStep']>>, string, object][]

// Failure changes the public reading error translation in host/rpc.ts.
test.each(readRefusals)('maps step read refusal %o to %s', async (outcome, code, details) => {
  const getStep = vi.fn<Ports['reading']['getStep']>().mockResolvedValue(outcome)
  await withAdapter(
    vi.fn(),
    vi.fn(),
    async (rpc) => {
      await expect(
        rpc.getStep({ courseId, stepId, presentationRevision: 0 }),
      ).rejects.toMatchObject({ code, details })
    },
    vi.fn(),
    vi.fn(),
    { getStep, getSource: vi.fn() },
  )
})

test('maps source validation and missing published proof from the feature', async () => {
  const getSource = vi.fn<Ports['reading']['getSource']>().mockResolvedValue({
    kind: 'entity-not-found',
    entity: 'material',
    id: sourceRequest.ref.materialId,
  })
  const source = {
    title: 'Source notes',
    ref: sourceRequest.ref,
    olderVersion: false,
    availability: 'unavailable',
    files: [],
    excerpt: null,
    originalUrl: null,
    readAt: '2026-01-02T03:04:05.000Z',
    noCopyReason: 'Fixture erased',
  } as const
  await withAdapter(
    vi.fn(),
    vi.fn(),
    async (rpc) => {
      getSource.mockResolvedValueOnce({
        kind: 'invalid-input',
        issues: [{ path: 'stepId', reason: 'format', limit: null }],
      })
      await expect(rpc.getSource({ ...sourceRequest, stepId: 'invalid' })).rejects.toMatchObject({
        code: 'dsh-learn/invalid-input',
        message: 'Проверьте параметры чтения.',
        details: { issues: [{ path: 'stepId', reason: 'format', limit: null }] },
      })
      await expect(rpc.getSource(sourceRequest)).rejects.toMatchObject({
        code: 'dsh-learn/entity-not-found',
        details: { entity: 'material', id: sourceRequest.ref.materialId },
      })
      getSource.mockResolvedValueOnce({ kind: 'source', source: { ...source, files: [] } })
      await expect(rpc.getSource(sourceRequest)).resolves.toStrictEqual(source)
    },
    vi.fn(),
    vi.fn(),
    { getStep: vi.fn(), getSource },
  )
})

// Failure changes rpc.ts: the resolved view is passed through untouched with the caller's signal.
test('the addressed adapter returns the workflow view without repacking it', async () => {
  const view: CourseView = {
    courseId,
    title: 'Geometry',
    shortDescription: null,
    description: null,
    icon: null,
    section: 'in-progress',
    changeNumber: 8,
    awaitingDiagnostic: false,
    canContinue: true,
    counts: { modules: 1, preparedModules: 0, preparedLessons: 0, preparedSteps: 0 },
    metrics: {
      score: 0,
      maxScore: 10,
      preparedMaxScore: 0,
      passThreshold: 6,
      progressPercent: 0,
      passed: false,
      thresholdReachable: false,
    },
    rules: { passThreshold: 6, attemptLimit: null, countingRule: 'best' },
    topics: [
      {
        moduleId: '4f249567-524d-465c-811e-86a12ee512be',
        title: 'Angles',
        readiness: 'not-prepared',
        caption: 'not-prepared',
      },
    ],
  }
  const getCourse = vi.fn<GetCourse>().mockResolvedValue({ kind: 'view', view })
  const request = { courseId }
  const { signal } = new AbortController()
  await withAdapter(
    vi.fn(),
    vi.fn(),
    async (rpc) => {
      await expect(rpc.getCourse(request, signal)).resolves.toBe(view)
    },
    getCourse,
  )
  expect(getCourse).toHaveBeenCalledExactlyOnceWith(request, signal)
})

// Failure changes library/service.ts (semantic validation) or rpc.ts (wire details).
test('rejects invalid course UUIDs before either repository read', async () => {
  const list = vi.fn<ReadCourseListSnapshot>()
  const addressed = vi.fn<ReadCourseSnapshot>()
  const library = createLibraryService(list, addressed)
  await withAdapter(
    library.listCourses.bind(library),
    vi.fn(),
    async (rpc) => {
      for (const invalidId of ['', 'not-a-uuid', courseId.toUpperCase()]) {
        await expect(rpc.getCourse({ courseId: invalidId })).rejects.toMatchObject({
          code: 'dsh-learn/invalid-input',
          details: { issues: [{ path: 'courseId', reason: 'format', limit: null }] },
        })
      }
    },
    library.getCourse.bind(library),
  )
  expect(list).not.toHaveBeenCalled()
  expect(addressed).not.toHaveBeenCalled()
})

// Failure changes rpc.ts; the typed repository is not a Gateway or decoder test.
test.each([
  [{ kind: 'missing' }, 'dsh-learn/course-not-found', { courseId }, 'Course not found.'],
  [{ kind: 'draft' }, 'dsh-learn/course-not-found', { courseId }, 'Course not found.'],
  [
    { kind: 'unreadable', problem: 'damaged' },
    'dsh-learn/content-unavailable',
    { entity: 'course', id: courseId, reason: 'record-damaged' },
    'Course content is unavailable.',
  ],
  [
    { kind: 'unreadable', problem: 'newer-version' },
    'dsh-learn/content-unavailable',
    { entity: 'course', id: courseId, reason: 'record-newer' },
    'Course content is unavailable.',
  ],
  [
    { kind: 'storage-unavailable', reason: 'read-failed' },
    'dsh-learn/storage-unavailable',
    { reason: 'read-failed' },
    'Course storage is unavailable.',
  ],
] as const)(
  'maps the addressed outcome %j to exact details',
  async (outcome, code, details, message) => {
    const read = vi.fn<ReadCourseSnapshot>().mockResolvedValue(outcome)
    const list = vi.fn<ReadCourseListSnapshot>()
    const library = createLibraryService(list, read)
    const { signal } = new AbortController()
    await withAdapter(
      library.listCourses.bind(library),
      vi.fn(),
      async (rpc) => {
        try {
          await rpc.getCourse({ courseId }, signal)
          throw new Error('Expected the addressed read to fail')
        } catch (error) {
          expect(error).toHaveProperty('code', code)
          expect(error).toHaveProperty('details', details)
          expect(error).toHaveProperty('message', message)
        }
      },
      library.getCourse.bind(library),
    )
    expect(read).toHaveBeenCalledExactlyOnceWith(courseId, signal)
    expect(list).not.toHaveBeenCalled()
  },
)

// Failure changes course-list.ts or rpc.ts: stored cleanup diagnostics must not reach the caller.
test.each([
  [
    'failed cleanup',
    'Could not remove /example/private-course/draft.md',
    'При очистке курса произошёл сбой.',
  ],
  ['no cleanup failure', null, null],
] as const)(
  'getCourse exposes only a bounded deletion diagnostic for %s',
  async (_case, failure, summary) => {
    const { createdAt, plan, preferences } = publication('Fixture', 'Unused text', 0)
    const data = {
      courseId,
      title: 'Geometry',
      shortDescription: null,
      description: null,
      iconFileId: null,
      origin: { kind: 'created' },
      state: 'deleting',
      currentPlanVersion: 1,
      currentCompositions: [],
      preferences,
      mainSessionId: null,
      lastPackageVersion: 0,
      rules: plan.rules,
      changeNumber: 1,
      createdAt,
      creationKey: 'fixture-course',
      deletion: { confirmedAt: createdAt, sessionIds: [], lastFailure: failure },
    } satisfies NonNullable<ReturnType<typeof parseCourseRecord>>
    const { readCourseListSnapshot, readCourseSnapshot } = bindCourseSnapshots(
      { table: () => ({ get: () => ({ v: 1, owner: courseId, data }), entries: () => [] }) },
      vi.fn(),
      { plan: vi.fn(), composition: vi.fn() },
    )
    const list = vi.fn(readCourseListSnapshot)
    const read = vi.fn(readCourseSnapshot)
    const library = createLibraryService(list, read)
    const { signal } = new AbortController()
    await withAdapter(
      library.listCourses.bind(library),
      vi.fn(),
      async (rpc) => {
        const result = rpc.getCourse({ courseId }, signal)
        await expect(result).rejects.toMatchObject({
          code: 'dsh-learn/course-deleting',
          message: 'Course is being removed.',
        })
        await expect(result).rejects.toHaveProperty('details', {
          courseId,
          lastFailure: summary,
        })
      },
      library.getCourse.bind(library),
    )
    expect(read).toHaveBeenCalledExactlyOnceWith(courseId, signal)
    expect(list).not.toHaveBeenCalled()
  },
)

// Failure changes host/rpc.ts: map our cursor error, not arbitrary errors from the stream.
test('the watch adapter maps semantic cursor issues but leaves unknown failures to Gateway', async () => {
  const unexpected = new Error('test failure')
  const watch = vi
    .fn<WatchChanges>()
    .mockImplementationOnce(() => {
      throw new InvalidChangeCursor([{ path: 'after.epoch', reason: 'empty', limit: null }])
    })
    .mockImplementationOnce(() => {
      throw unexpected
    })
  await withAdapter(vi.fn(), watch, (rpc) => {
    expect(() => rpc.watchChanges({ after: { epoch: '', sequence: 0 } })).toThrow(
      expect.objectContaining({
        code: 'dsh-learn/invalid-input',
        message: 'Correct the library request.',
        details: { issues: [{ path: 'after.epoch', reason: 'empty', limit: null }] },
      }),
    )
    expect(() => rpc.watchChanges({ after: null })).toThrow(unexpected)
  })
})

// Failure changes host/rpc.ts: use the common serialized byte limit before either operation.
test('both adapters reject oversized input before the workflow or stream', async () => {
  const listCourses = vi.fn<ListCourses>()
  const watch = vi.fn<WatchChanges>()
  const oversized = 'é'.repeat(2_097_152)
  const error = {
    code: 'dsh-learn/invalid-input',
    details: { issues: [{ path: 'request', reason: 'too-large', limit: 4_194_304 }] },
  }
  await withAdapter(listCourses, watch, async (rpc) => {
    await expect(rpc.listCourses({ search: oversized })).rejects.toMatchObject(error)
    expect(() => rpc.watchChanges({ after: { epoch: oversized, sequence: 0 } })).toThrow(
      expect.objectContaining(error),
    )
  })
  expect(listCourses).not.toHaveBeenCalled()
  expect(watch).not.toHaveBeenCalled()
})

// Failure changes host/rpc.ts: a missing store isn't an empty page or a stream gate.
test.each(['not-open', 'read-failed', 'route-missing'] as const)(
  'reports unavailable list storage (%s) and still opens watch',
  async (reason) => {
    const events: AsyncIterableIterator<ChangeEvent, undefined> = {
      [Symbol.asyncIterator]() {
        return this
      },
      next: () =>
        Promise.resolve({
          done: false,
          value: { topic: 'opened', cursor: { epoch: 'fixture', sequence: 0 }, resumed: false },
        }),
    }
    const watch = vi.fn(() => events)
    await withAdapter(
      () => Promise.resolve({ kind: 'storage-unavailable', reason }),
      watch,
      async (rpc) => {
        await expect(rpc.listCourses({})).rejects.toMatchObject({
          code: 'dsh-learn/storage-unavailable',
          message: 'Course storage is unavailable.',
          details: { reason },
        })
        const { signal } = new AbortController()
        expect(rpc.watchChanges({ after: null }, signal)).toBe(events)
        expect(watch).toHaveBeenCalledExactlyOnceWith(null, signal)
      },
    )
  },
)

// Failure changes host/rpc.ts: an ordinary result is the page itself, with the native signal forwarded.
test('the list adapter returns the canonical page without a second envelope', async () => {
  const page: CourseListPage = {
    items: [],
    total: 0,
    offset: 0,
    limit: 1,
    hasMore: false,
    unreadable: [],
  }
  const listCourses = vi.fn<ListCourses>().mockResolvedValue({ kind: 'page', page })
  const request = { offset: 10, limit: 1 }
  const { signal } = new AbortController()
  await withAdapter(listCourses, vi.fn(), async (rpc) => {
    await expect(rpc.listCourses(request, signal)).resolves.toStrictEqual(page)
  })
  expect(listCourses).toHaveBeenCalledExactlyOnceWith(request, signal)
})

const programCourseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
type GetProgram = Ports['program']['getProgram']
type ProgramOutcome = Awaited<ReturnType<GetProgram>>

// Failure changes host/rpc.ts: translate typed program outcomes without a second transport.
test.each([
  [
    { kind: 'invalid-input', issues: [{ path: 'courseId', reason: 'format', limit: null }] },
    'dsh-learn/invalid-input',
    { issues: [{ path: 'courseId', reason: 'format', limit: null }] },
    'Укажите идентификатор курса.',
  ],
  [
    { kind: 'course-not-found', courseId: programCourseId },
    'dsh-learn/course-not-found',
    { courseId: programCourseId },
  ],
  [
    { kind: 'course-deleting', courseId: programCourseId, cleanupFailed: false },
    'dsh-learn/course-deleting',
    { courseId: programCourseId, lastFailure: null },
  ],
  [
    { kind: 'course-deleting', courseId: programCourseId, cleanupFailed: true },
    'dsh-learn/course-deleting',
    { courseId: programCourseId, lastFailure: 'При очистке курса произошёл сбой.' },
  ],
  [
    { kind: 'content-unavailable', courseId: programCourseId, reason: 'record-damaged' },
    'dsh-learn/content-unavailable',
    { entity: 'course', id: programCourseId, reason: 'record-damaged' },
  ],
  [
    { kind: 'content-unavailable', courseId: programCourseId, reason: 'record-newer' },
    'dsh-learn/content-unavailable',
    { entity: 'course', id: programCourseId, reason: 'record-newer' },
  ],
  [
    { kind: 'storage-unavailable', reason: 'route-missing' },
    'dsh-learn/storage-unavailable',
    { reason: 'route-missing' },
  ],
  [
    { kind: 'storage-unavailable', reason: 'not-open' },
    'dsh-learn/storage-unavailable',
    { reason: 'not-open' },
  ],
  [
    { kind: 'storage-unavailable', reason: 'read-failed' },
    'dsh-learn/storage-unavailable',
    { reason: 'read-failed' },
  ],
] satisfies [ProgramOutcome, string, object, string?][])(
  'maps the program outcome %j to %s',
  async (outcome, code, details, message?: string) => {
    const getProgram = vi.fn<GetProgram>().mockResolvedValue(outcome)
    const request = { courseId: programCourseId }
    const { signal } = new AbortController()
    const error = message === undefined ? { code, details } : { code, details, message }
    await withAdapter(
      vi.fn(),
      vi.fn(),
      async (rpc) => {
        await expect(rpc.getProgram(request, signal)).rejects.toMatchObject(error)
      },
      undefined,
      getProgram,
    )
    expect(getProgram).toHaveBeenCalledExactlyOnceWith(request, signal)
  },
)

// Failure changes the order of feature validation and readiness in host/index.ts.
test('validates step and source input before admitting the current opening', async () => {
  const host = new Context()
  const mount = host.plugin(composition)
  try {
    await mount
    const readiness = host.get(STORE_READINESS) as StoreReadiness
    readiness.report('route-missing')
    const rpc = host.get('dshLearn') as DshLearnService
    await expect(rpc.getStep({ courseId, stepId, presentationRevision: 0 })).rejects.toMatchObject({
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'stepVersion', reason: 'required', limit: null }] },
    })
    await expect(rpc.getSource({ ...sourceRequest, stepId: 'invalid' })).rejects.toMatchObject({
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'stepId', reason: 'format', limit: null }] },
    })
    await expect(rpc.getStep({ courseId, stepId })).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
    })
  } finally {
    await mount.dispose()
  }
})

// Failure changes host/index.ts or host/rpc.ts: validate edits before readiness and project refusals.
test('panel preferences refuse an empty edit even without a ready opening', async () => {
  const host = new Context()
  const mount = host.plugin(composition)
  try {
    await mount
    const readiness = host.get(STORE_READINESS) as StoreReadiness
    readiness.report('route-missing')
    const rpc = host.get('dshLearn') as DshLearnService
    await expect(rpc.savePanelPreferences({})).rejects.toMatchObject({
      code: 'dsh-learn/invalid-input',
      details: {
        issues: [
          { path: 'lastCourseId', reason: 'required', limit: null },
          { path: 'outlineVisible', reason: 'required', limit: null },
        ],
      },
    })
    const unavailable = {
      code: 'dsh-learn/storage-unavailable',
      details: { reason: 'route-missing' },
    }
    await expect(rpc.getPanelPreferences()).rejects.toMatchObject(unavailable)
    await expect(rpc.savePanelPreferences({ outlineVisible: false })).rejects.toMatchObject(
      unavailable,
    )
  } finally {
    await mount.dispose()
  }
})

// Failure changes host/rpc.ts: a mount without the optional port must not claim a read or a write.
test('panel preference routes without a provider report an unavailable opening', async () => {
  await withAdapter(vi.fn(), vi.fn(), async (rpc) => {
    const unavailable = { code: 'dsh-learn/storage-unavailable', details: { reason: 'not-open' } }
    await expect(rpc.getPanelPreferences()).rejects.toMatchObject(unavailable)
    await expect(rpc.savePanelPreferences({ outlineVisible: false })).rejects.toMatchObject(
      unavailable,
    )
  })
})

// Failure changes host/index.ts: semantic validation and caller lifetime precede store admission.
test('mark readiness does not admit malformed input, a cancelled call, or a closing opening', async () => {
  const host = new Context()
  const mount = host.plugin(composition)
  try {
    await mount
    const rpc = host.get('dshLearn') as DshLearnService
    const readiness = host.get(STORE_READINESS) as StoreReadiness
    readiness.report('route-missing')
    const request = { courseId, stepId, stepVersion: 1 }
    const observed = vi
      .fn<Ports['reading']['markStudied']>()
      .mockResolvedValue({ kind: 'course-not-found', courseId })
    host.provide(STORE_OPEN, { markStudied: observed })
    await expect(rpc.markStudied({ ...request, stepVersion: 0 })).rejects.toMatchObject({
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'stepVersion', reason: 'too-small', limit: 1 }] },
    })
    await expect(rpc.markStudied(request, AbortSignal.abort())).rejects.toMatchObject({
      name: 'AbortError',
    })
    await expect(rpc.markStudied(request)).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
    })
    expect(observed).not.toHaveBeenCalled()
    readiness.gateActive = () => true
    readiness.opened()
    await expect(rpc.markStudied(request)).rejects.toMatchObject({
      code: 'dsh-learn/course-not-found',
      details: { courseId },
    })
    expect(observed).toHaveBeenCalledExactlyOnceWith(request, undefined)
  } finally {
    await mount.dispose()
  }
})

// Failure changes host/index.ts or host/rpc.ts: validate before readiness; expose only confirmed place.
test('save-last-place validates without a ready store and forwards only an admitted opening', async () => {
  const host = new Context()
  const mount = host.plugin(composition)
  try {
    await mount
    const rpc = host.get('dshLearn') as DshLearnService
    const readiness = host.get(STORE_READINESS) as StoreReadiness
    const request = { courseId, stepId }
    const value = { courseId, stepId, openedAt: '2026-01-02T03:04:05.000Z' }
    const saveLastPlace = vi.fn<Ports['reading']['saveLastPlace']>()
    host.provide(STORE_OPEN, { saveLastPlace })
    readiness.report('route-missing')
    await expect(rpc.saveLastPlace({ ...request, courseId: 'invalid' })).rejects.toMatchObject({
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'courseId', reason: 'format', limit: null }] },
    })
    await expect(rpc.saveLastPlace(request)).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
      details: { reason: 'route-missing' },
    })
    expect(saveLastPlace).not.toHaveBeenCalled()

    readiness.gateActive = () => true
    readiness.opened()
    const { signal } = new AbortController()
    saveLastPlace.mockResolvedValueOnce({ kind: 'saved', value })
    await expect(rpc.saveLastPlace(request, signal)).resolves.toStrictEqual(value)
    expect(saveLastPlace).toHaveBeenCalledExactlyOnceWith(request, signal)
  } finally {
    await mount.dispose()
  }
})

// Failure changes host/index.ts, host/rpc.ts or the owned draft error details.
test('admits only valid draft input and translates the confirmed value and typed refusals', async () => {
  const host = new Context()
  const mount = host.plugin(composition)
  try {
    await mount
    const rpc = host.get('dshLearn') as DshLearnService
    const readiness = host.get(STORE_READINESS) as StoreReadiness
    const answer = { kind: 'text', value: 'draft only' } as const
    const request = { courseId, stepId, stepVersion: 1, revision: 0, variantId: null, answer }
    const value = {
      stepVersion: 1,
      revision: 1,
      variantId: null,
      answer,
      updatedAt: '2026-01-02T03:04:05.000Z',
    }
    const saveDraft = vi.fn<Ports['reading']['saveDraft']>()
    host.provide(STORE_OPEN, { saveDraft })
    readiness.report('route-missing')
    await expect(rpc.saveDraft({ ...request, variantId: 'foreign' })).rejects.toMatchObject({
      code: 'dsh-learn/invalid-input',
      details: { issues: [{ path: 'variantId', reason: 'unknown-value', limit: null }] },
    })
    await expect(rpc.saveDraft(request, AbortSignal.abort(new Error('Cancelled')))).rejects.toThrow(
      'Cancelled',
    )
    await expect(rpc.saveDraft(request)).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
      details: { reason: 'route-missing' },
    })
    expect(saveDraft).not.toHaveBeenCalled()
    readiness.gateActive = () => true
    readiness.opened()
    saveDraft.mockResolvedValueOnce({ kind: 'saved', value })
    const signal = new AbortController().signal
    await expect(rpc.saveDraft(request, signal)).resolves.toStrictEqual(value)
    expect(saveDraft).toHaveBeenCalledExactlyOnceWith(request, signal)
    for (const [outcome, code, details] of [
      [{ kind: 'draft-conflict', current: value }, 'dsh-learn/draft-conflict', { current: value }],
      [
        { kind: 'step-version-outdated', stepId, requestedVersion: 1, currentVersion: 2 },
        'dsh-learn/step-version-outdated',
        { stepId, requestedVersion: 1, currentVersion: 2 },
      ],
      [
        { kind: 'wrong-step-kind', stepId, stepKind: 'text' },
        'dsh-learn/wrong-step-kind',
        { stepId, kind: 'text' },
      ],
      [
        { kind: 'write-failed', reason: 'backend-error' },
        'dsh-learn/write-failed',
        { reason: 'backend-error' },
      ],
    ] as const) {
      saveDraft.mockResolvedValueOnce(outcome)
      await expect(rpc.saveDraft(request)).rejects.toMatchObject({ code, details })
    }
  } finally {
    await mount.dispose()
  }
})

// Failure changes host/index.ts or host/rpc.ts: reuse readiness and return the view only when ready.
test('program readiness preserves refusal, cancellation and the ready view', async () => {
  const host = new Context()
  const mount = host.plugin(composition)
  try {
    await mount
    const rpc = host.get('dshLearn') as DshLearnService
    const readiness = host.get(STORE_READINESS) as StoreReadiness
    const request = { courseId: programCourseId }
    const readProgramSnapshot = vi.fn<ReturnType<typeof bindProgramSnapshot>>().mockResolvedValue({
      kind: 'snapshot',
      course: {
        ...request,
        title: 'Geometry',
        changeNumber: 8,
        awaitingDiagnostic: false,
        passThreshold: 1,
        modules: [
          {
            moduleId: 'module-z',
            title: 'Shapes',
            weightPercent: 100,
            maxPoints: 1,
            lessons: null,
          },
        ],
      },
    })
    host.provide(STORE_OPEN, { readProgramSnapshot })
    readiness.report('route-missing')
    await expect(rpc.getProgram(request)).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
      details: { reason: 'route-missing' },
    })
    expect(readProgramSnapshot).not.toHaveBeenCalled()

    readiness.gateActive = () => true
    readiness.report('opening')
    const abort = new AbortController()
    const abandoned = rpc.getProgram(request, abort.signal)
    const reason = new Error('test cancellation')
    abort.abort(reason)
    readiness.opened()
    await expect(abandoned).rejects.toBe(reason)
    expect(readProgramSnapshot).not.toHaveBeenCalled()
    await expect(rpc.getProgram(request)).resolves.toMatchObject({
      courseId: programCourseId,
      title: 'Geometry',
      changeNumber: 8,
      modules: [{ number: '1', readiness: 'not-prepared', lessons: [] }],
    })
    expect(readProgramSnapshot).toHaveBeenCalledExactlyOnceWith(programCourseId)
  } finally {
    await mount.dispose()
  }
})

// Failure changes host/index.ts: consume the same readiness result and recheck cancellation before reading.
test('the composed list sees late private readiness and does not read after an abort', async () => {
  const host = new Context()
  const mount = host.plugin(composition)
  try {
    await mount
    const rpc = host.get('dshLearn') as DshLearnService
    const readiness = host.get(STORE_READINESS) as StoreReadiness
    readiness.report('route-missing')
    const snapshot = vi.fn<Parameters<typeof createLibraryService>[0]>().mockResolvedValue({
      kind: 'snapshot',
      courses: [],
      unreadable: [],
    })
    host.provide(STORE_OPEN, { readCourseListSnapshot: snapshot })
    await expect(rpc.listCourses({})).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
      details: { reason: 'route-missing' },
    })
    expect(snapshot).not.toHaveBeenCalled()
    await expect(rpc.getCourse({ courseId })).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
      details: { reason: 'route-missing' },
    })

    const abort = new AbortController()
    readiness.gateActive = () => true
    readiness.report('opening')
    const abandoned = rpc.listCourses({}, abort.signal)
    const reason = new Error('test cancellation')
    abort.abort(reason)
    readiness.opened()
    await expect(abandoned).rejects.toBe(reason)
    expect(snapshot).not.toHaveBeenCalled()
    await expect(rpc.listCourses({})).resolves.toMatchObject({ total: 0 })
    expect(snapshot).toHaveBeenCalledTimes(1)
  } finally {
    await mount.dispose()
  }
})

type FileResource = (
  request: Request,
  peer: {
    principal: { kind: 'owner' }
    signal: AbortSignal
  },
) => Promise<Response>

/**
 * Drive the real opening handoff with substituted records so tests can cross readiness without a profile backend.
 * @param use - Exercises the mounted RPC or file resource while the simulated store is ready.
 */
async function withSimulatedOpening(
  use: (
    host: Context,
    queue: CourseWriteQueue,
    courses: Map<string, unknown>,
    logger: ReturnType<Context['logger']>,
    files: Map<string, unknown>,
    resource: FileResource,
  ) => Promise<void>,
) {
  using activate = vi.spyOn(privateStore, 'activatePrivateStore').mockImplementation(() => {})
  const host = new Context()
  let resource: FileResource | undefined
  host.provide('webServer', {
    register(route: { resource: FileResource }) {
      resource = route.resource
      return () => {}
    },
  })
  const logger = host.logger('dsh-learn')
  const mount = host.plugin(composition)
  const queue = new CourseWriteQueue()
  try {
    await mount
    const call = activate.mock.calls[0]
    if (!call) throw new Error('Expected the store assembly')
    const [, readiness, assemble] = call
    const courses = new Map<string, unknown>()
    const files = new Map<string, unknown>()
    const empty = new Map<string, unknown>()
    const unexpected = () => {
      throw new Error('The list must only read tables')
    }
    type Store = Parameters<typeof assemble>[0]
    type Table = Store['table']
    const table = (name: Parameters<Table>[0]): ReturnType<Table> => {
      const byTable = { courses, course_files: files }
      const rows = name === 'courses' || name === 'course_files' ? byTable[name] : empty
      return {
        get: rows.get.bind(rows),
        entries: rows.entries.bind(rows),
        keys: rows.keys.bind(rows),
        size: rows.size,
        put: unexpected,
        delete: unexpected,
        deleteMany: unexpected,
        update: unexpected,
      }
    }
    const store: Store = {
      name: 'dsh_learn',
      get global() {
        return unexpected()
      },
      // The Learn domain uses the same string-keyed raw row shape in every table.
      table: table as Table,
      close: unexpected,
    }
    const plan = assemble(store, { kind: 'current' }, logger, {
      directory: { path: 'unused', verify: () => {} },
      queue,
    })
    host.provide(STORE_OPEN, plan.service({ canChangeCourse: () => false }))
    readiness.gateActive = () => true
    readiness.opened()
    if (!resource) throw new Error('Expected the mounted file resource')
    await use(host, queue, courses, logger, files, resource)
  } finally {
    await mount.dispose()
    await queue.dispose()
  }
}

// Failure changes host/index.ts: log table and problem, never a stored key.
test('the composed list warning omits the malformed row key', async () => {
  await withSimulatedOpening(async (host, _queue, courses, logger) => {
    using warn = vi.spyOn(logger, 'warn').mockImplementation(() => {})
    const malformedKey = 'private row marker'
    courses.set(malformedKey, {})
    const rpc = host.get('dshLearn') as DshLearnService
    await expect(rpc.listCourses({})).resolves.toMatchObject({ total: 0 })
    expect(warn).toHaveBeenCalledExactlyOnceWith('Private store %o', {
      table: 'courses',
      problem: 'damaged',
    })
    expect(JSON.stringify(warn.mock.calls)).not.toContain(malformedKey)
  })
})

// Failure changes the protection of a previously selected profile scope in host/index.ts.
test('keeps typed reading refusals through an in-flight store error and a drained opening', async () => {
  await withSimulatedOpening(async (host, queue) => {
    const rpc = host.get('dshLearn') as DshLearnService
    const request = { courseId, stepId }
    using scope = vi
      .spyOn(queue, 'within')
      .mockRejectedValueOnce(storageUnavailable('read-failed', 'Fixture read failed'))
    await expect(rpc.getStep(request)).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
      details: { reason: 'read-failed' },
    })
    scope.mockRestore()
    await expect(rpc.getResumeTarget({ courseId })).rejects.toMatchObject({
      code: 'dsh-learn/course-not-found',
      details: { courseId },
    })
    await queue.dispose()
    await expect(rpc.getSource(sourceRequest)).rejects.toMatchObject({
      code: 'dsh-learn/storage-unavailable',
      details: { reason: 'not-open' },
    })
    const { courseFiles } = host.get(STORE_OPEN) as {
      courseFiles: { readCourse(courseId: string): unknown }
    }
    expect(() => courseFiles.readCourse(courseId)).toThrow('Course opening closed')
  })
})

// Failure changes the ready Host binding or the resume snapshot's diagnostic admission.
test('a bound resume lookup returns Program for a course still awaiting diagnosis', async () => {
  const { plan, createdAt, preferences } = publication('Fixture', 'Unused text', 0)
  await withSimulatedOpening(async (host, _queue, courses) => {
    courses.set(courseId, {
      v: 1,
      owner: courseId,
      data: {
        courseId,
        title: 'Geometry',
        shortDescription: null,
        description: null,
        iconFileId: null,
        origin: {
          kind: 'package',
          packageTitle: 'Original',
          package: {
            packageId: stepId,
            sourceCourseId: stepId,
            packageVersion: 1,
            checksum: `sha256:${'ab'.repeat(32)}`,
          },
        },
        state: 'active',
        currentPlanVersion: 1,
        currentCompositions: [],
        preferences,
        mainSessionId: null,
        lastPackageVersion: 0,
        rules: plan.rules,
        changeNumber: 1,
        createdAt,
        creationKey: 'fixture-course',
        deletion: null,
      },
    })
    const rpc = host.get('dshLearn') as DshLearnService
    await expect(rpc.getResumeTarget({ courseId })).resolves.toStrictEqual({
      kind: 'program',
      reason: 'awaiting-diagnostic',
    })
  })
})

// Failure changes the mounted HTTP error boundary, not the native carrier.
test.each(['open', 'prefix'] as const)(
  'reports a closed opening when shutdown interrupts %s',
  async (during) => {
    const fileId = '51673b19-052a-4b6a-9c25-000000000003'
    const { plan, createdAt, preferences } = publication('Fixture', 'Text', 0)
    const statusServiceUnavailable = 503
    await withSimulatedOpening(async (_host, queue, courses, _logger, files, resource) => {
      courses.set(courseId, {
        v: 1,
        owner: courseId,
        data: {
          courseId,
          title: 'Geometry',
          shortDescription: null,
          description: null,
          iconFileId: fileId,
          origin: { kind: 'created' },
          state: 'active',
          currentPlanVersion: 1,
          currentCompositions: [],
          preferences,
          mainSessionId: null,
          lastPackageVersion: 0,
          rules: plan.rules,
          changeNumber: 1,
          createdAt,
          creationKey: 'fixture-course',
          deletion: null,
        },
      })
      files.set(`${courseId}/${fileId}`, {
        v: 1,
        owner: courseId,
        data: {
          courseId,
          fileId,
          relativePath: `${fileId}.blob`,
          fileName: 'lesson.txt',
          mediaType: 'text/plain',
          byteSize: 1,
          role: 'icon',
          audience: 'browser',
          checksum: `sha256:${'a'.repeat(64)}`,
          createdAt,
        },
      })
      const entered = Promise.withResolvers<undefined>()
      const finish = Promise.withResolvers<never>()
      const closed = Promise.withResolvers<undefined>()
      const dispose = vi.fn(() => {
        closed.resolve(undefined)
        return closed.promise
      })
      const stream = vi.fn<Awaited<ReturnType<typeof bytes.openCourseFile>>['stream']>()
      const wait = () => {
        entered.resolve(undefined)
        return finish.promise
      }
      using open = vi.spyOn(bytes, 'openCourseFile').mockImplementation(() =>
        during === 'open'
          ? wait()
          : Promise.resolve({
              byteSize: 1,
              closed: closed.promise,
              dispose,
              stream,
              readPrefix: wait,
            }),
      )
      const request = new Request(`http://fixture.test/dsh-learn/files/${courseId}/${fileId}`)
      const response = resource(request, { principal: { kind: 'owner' }, signal: request.signal })
      await Promise.race([
        entered.promise,
        response.then(() => {
          throw new Error('Expected an in-flight file read')
        }),
      ])
      const drained = queue.dispose()
      // Both an abort and a concurrent byte failure must remain a storage shutdown.
      finish.reject(during === 'open' ? queue.signal.reason : courseFileError(fileId, 'unreadable'))
      const reply = await response
      expect(reply.status).toBe(statusServiceUnavailable)
      await expect(reply.json()).resolves.toMatchObject({
        error: {
          code: 'dsh-learn/storage-unavailable',
          details: { reason: 'not-open' },
        },
      })
      expect(open).toHaveBeenCalledOnce()
      expect(stream).not.toHaveBeenCalled()
      if (during === 'prefix') expect(dispose).toHaveBeenCalledOnce()
      await drained
    })
  },
)
