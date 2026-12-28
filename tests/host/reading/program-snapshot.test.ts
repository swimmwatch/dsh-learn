import { expect, test, vi } from 'vitest'

import type { parseCourseRecord } from '../../../packages/learn/src/host/library/index.ts'
import { bindProgramSnapshot } from '../../../packages/learn/src/host/reading/storage/program-snapshot.ts'
import { publication } from '../../fixtures/storage/course-crash-profile.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const prepared = '54cfe53b-2f4d-40ec-823b-655be1ee38bf'
const planned = '1c2aefe4-a427-4bfc-b158-10d8295b4dea'
const { plan, createdAt, preferences } = publication('Fixture', 'Unused text', 0)
type CourseData = NonNullable<ReturnType<typeof parseCourseRecord>>
const active = {
  courseId,
  title: 'Geometry',
  shortDescription: null,
  description: null,
  iconFileId: null,
  origin: { kind: 'created' },
  state: 'active',
  currentPlanVersion: 3,
  currentCompositions: [{ moduleId: prepared, compositionNumber: 2 }],
  preferences,
  mainSessionId: null,
  lastPackageVersion: 0,
  rules: plan.rules,
  changeNumber: 9,
  createdAt,
  creationKey: 'fixture-course',
  deletion: null,
} satisfies CourseData

/**
 * Use a composition from an earlier plan to keep navigation tied to published pointers, not the latest plan number.
 * @param data - Override the addressed course authority without changing the dependent fixture rows.
 * @param checkVersion - Optional executable check pinned to the composed step.
 * @returns Program read seam and spies that reveal which facts it requested or tried to change.
 */
function fixture(data: CourseData = active, checkVersion: number | null = null) {
  const [baseModule] = plan.modules
  if (!baseModule) throw new Error('Expected the fixture plan module')
  const get = vi.fn((id: string) => (id === courseId ? { v: 1, owner: courseId, data } : undefined))
  const diagnostics = vi.fn<() => Iterable<[string, unknown]>>(() => [])
  const entries = vi.fn<() => Iterable<[string, unknown]>>()
  const write = vi.fn(() => {
    throw new Error('Program must not write')
  })
  const table = vi.fn<Parameters<typeof bindProgramSnapshot>[0]['table']>((name) => ({
    get,
    entries: name === 'diagnostics' ? diagnostics : entries,
    put: write,
    delete: write,
    update: write,
  }))
  const readers = {
    plan: vi.fn<Parameters<typeof bindProgramSnapshot>[2]['plan']>().mockReturnValue({
      table: 'plan_versions',
      key: `${courseId}/3`,
      record: {
        kind: 'readable',
        owner: courseId,
        data: {
          ...plan,
          courseId,
          planVersion: 3,
          createdAt,
          modules: [
            { ...baseModule, moduleId: planned, title: 'Algebra', weightPercent: 40 },
            { ...baseModule, moduleId: prepared, title: 'Angles', weightPercent: 60 },
          ],
        },
      },
    }),
    composition: vi.fn<Parameters<typeof bindProgramSnapshot>[2]['composition']>().mockReturnValue({
      table: 'compositions',
      key: `${courseId}/${prepared}/2`,
      record: {
        kind: 'readable',
        owner: courseId,
        data: {
          courseId,
          moduleId: prepared,
          compositionNumber: 2,
          planVersion: 2,
          createdAt,
          reason: 'proposed-change',
          operationId: null,
          lessons: [
            {
              lessonId: 'published-lesson',
              title: 'Right angles',
              steps: [
                {
                  stepId: 'moved-first',
                  stepVersion: 2,
                  presentationRevision: 0,
                  checkVersion: null,
                  learnerActions: [],
                },
                {
                  stepId: 'was-first',
                  stepVersion: 1,
                  presentationRevision: 0,
                  checkVersion,
                  learnerActions: [],
                },
              ],
            },
          ],
        },
      },
    }),
  }
  const report = vi.fn<Parameters<typeof bindProgramSnapshot>[1]>()
  return {
    read: bindProgramSnapshot({ table }, report, readers),
    readers,
    table,
    write,
    get,
    report,
    diagnostics,
  }
}

// Failure changes reading/storage/program-snapshot.ts or the reused read of published authority.
test('reads only exact publication pointers without looking up bodies or writing', async () => {
  const { read, readers, table, write } = fixture()
  await expect(read(courseId)).resolves.toMatchObject({
    kind: 'snapshot',
    course: {
      changeNumber: 9,
      passThreshold: 1,
      modules: [
        { moduleId: planned, title: 'Algebra', weightPercent: 40, lessons: null },
        {
          moduleId: prepared,
          title: 'Angles',
          weightPercent: 60,
          lessons: [
            {
              lessonId: 'published-lesson',
              title: 'Right angles',
              steps: [
                {
                  stepId: 'moved-first',
                  kind: 'text',
                  exerciseType: null,
                  completed: false,
                  score: 0,
                  maxPoints: 0,
                },
                {
                  stepId: 'was-first',
                  kind: 'text',
                  exerciseType: null,
                  completed: false,
                  score: 0,
                  maxPoints: 0,
                },
              ],
            },
          ],
        },
      ],
    },
  })
  expect(readers.plan.mock.calls).toEqual([[expect.any(Function), courseId, 3]])
  expect(readers.composition.mock.calls).toEqual([
    [expect.any(Function), courseId, { moduleId: prepared, compositionNumber: 2 }],
  ])
  expect(table.mock.calls).toEqual([['courses']])
  expect(write).not.toHaveBeenCalled()
})

// Failure changes reading/storage/program-snapshot.ts: only native I/O gives a retryable failure.
test('preserves unexpected authority reader and diagnostic failures', async () => {
  const { read, readers, get, report } = fixture()
  const classifierFault = new Error('test classifier defect')
  readers.plan.mockImplementationOnce(() => {
    throw classifierFault
  })
  await expect(read(courseId)).rejects.toBe(classifierFault)

  const reportFault = new Error('test diagnostic defect')
  get.mockReturnValueOnce({ v: 2, owner: courseId, data: active })
  report.mockImplementationOnce(() => {
    throw reportFault
  })
  await expect(read(courseId)).rejects.toBe(reportFault)
})

// Failure changes reading/storage/program-snapshot.ts: incompatible authority is not a text marker.
test('refuses a published exercise without reading its content or returning a partial program', async () => {
  const { read, table, write } = fixture(active, 1)
  await expect(read(courseId)).resolves.toStrictEqual({
    kind: 'content-unavailable',
    courseId,
    reason: 'record-damaged',
  })
  expect(table.mock.calls).toEqual([['courses']])
  expect(write).not.toHaveBeenCalled()
})

// Failures below change reading/storage/program-snapshot.ts: refusal before reading structure.
test('refuses missing, draft and deleting courses without reading their plans', async () => {
  const missing = fixture()
  const draft = fixture({
    ...active,
    state: 'draft',
    currentPlanVersion: null,
    currentCompositions: [],
    preferences: null,
    rules: null,
  })
  const deleting = fixture({
    ...active,
    state: 'deleting',
    deletion: { confirmedAt: createdAt, sessionIds: [], lastFailure: null },
  })
  const cleanupFailed = fixture({
    ...active,
    state: 'deleting',
    deletion: {
      confirmedAt: createdAt,
      sessionIds: [],
      lastFailure: 'Could not remove /example/private-course/learner-draft.md',
    },
  })
  for (const [source, id, expected] of [
    [missing, planned, { kind: 'course-not-found', courseId: planned }],
    [draft, courseId, { kind: 'course-not-found', courseId }],
    [cleanupFailed, courseId, { kind: 'course-deleting', courseId, cleanupFailed: true }],
    [deleting, courseId, { kind: 'course-deleting', courseId, cleanupFailed: false }],
  ] as const) {
    await expect(source.read(id)).resolves.toStrictEqual(expected)
    expect(source.readers.plan).not.toHaveBeenCalled()
    expect(source.write).not.toHaveBeenCalled()
  }
})

test.each(['plan', 'composition'] as const)(
  'reports a damaged or newer published %s without fallback',
  async (part) => {
    const { read, readers, write } = fixture()
    const damaged = { kind: 'unreadable', problem: 'damaged', owner: courseId } as const
    const newer = {
      kind: 'unreadable',
      problem: 'newer-version',
      owner: courseId,
      version: 2,
    } as const
    if (part === 'plan') {
      const address = { table: 'plan_versions', key: `${courseId}/3` } as const
      readers.plan
        .mockReturnValueOnce({ ...address, record: damaged })
        .mockReturnValueOnce({ ...address, record: newer })
    } else {
      const address = { table: 'compositions', key: `${courseId}/${prepared}/2` } as const
      readers.composition
        .mockReturnValueOnce({ ...address, record: damaged })
        .mockReturnValueOnce({ ...address, record: newer })
    }
    await expect(read(courseId)).resolves.toStrictEqual({
      kind: 'content-unavailable',
      courseId,
      reason: 'record-damaged',
    })
    await expect(read(courseId)).resolves.toStrictEqual({
      kind: 'content-unavailable',
      courseId,
      reason: 'record-newer',
    })
    expect(readers[part]).toHaveBeenCalledTimes(2)
    expect(write).not.toHaveBeenCalled()
  },
)

test('keeps installed course names while waiting and makes an unreadable diagnostic explicit', async () => {
  const { read, diagnostics, write } = fixture({
    ...active,
    origin: {
      kind: 'package',
      packageTitle: 'Geometry',
      package: {
        checksum: `sha256:${'a'.repeat(64)}`,
        sourceCourseId: courseId,
        packageId: planned,
        packageVersion: 1,
      },
    },
  })
  await expect(read(courseId)).resolves.toMatchObject({
    kind: 'snapshot',
    course: {
      title: 'Geometry',
      awaitingDiagnostic: true,
      modules: [{ title: 'Algebra' }, { title: 'Angles', lessons: [{ title: 'Right angles' }] }],
    },
  })
  diagnostics.mockReturnValueOnce([[planned, { v: 2, owner: courseId, data: {} }]])
  await expect(read(courseId)).resolves.toStrictEqual({
    kind: 'content-unavailable',
    courseId,
    reason: 'record-newer',
  })
  diagnostics.mockImplementationOnce(function* () {
    yield [planned, { v: 2, owner: courseId, data: {} }]
    throw new Error('test failure reading remaining diagnostic rows')
  })
  await expect(read(courseId)).resolves.toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  expect(write).not.toHaveBeenCalled()
})

test('distinguishes a backend failure from a newer course record', async () => {
  const { read, get, report, write } = fixture()
  get.mockImplementationOnce(() => {
    throw new Error('test read failure')
  })
  get.mockReturnValueOnce({ v: 2, owner: courseId, data: active })
  await expect(read(courseId)).resolves.toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  await expect(read(courseId)).resolves.toStrictEqual({
    kind: 'content-unavailable',
    courseId,
    reason: 'record-newer',
  })
  expect(report).toHaveBeenCalledExactlyOnceWith({
    table: 'courses',
    key: courseId,
    problem: 'newer-version',
  })
  expect(write).not.toHaveBeenCalled()
})
