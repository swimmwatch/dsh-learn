import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { updateCourse } from '../../../packages/learn/src/host/authoring/service/update-course.ts'
import { learnerProfileContract } from '../../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { bindCourseUpdate } from '../../../packages/learn/src/host/authoring/storage/course-update.ts'
import { courseRecordContract } from '../../../packages/learn/src/host/library/index.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'
import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import { captureDirectory } from '../../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { StoreError } from '../../../packages/learn/src/host/storage/store-error.ts'
import { writeConfirmed } from '../../../packages/learn/src/host/storage/store-write-errors.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const fileId = 'ff8769f7-a26e-4d45-bb25-2b9a2c9f3984'
const sessionId = 'conversation-fixture'
const createdAt = '2026-01-02T03:04:05.000Z'
const draft = {
  courseId,
  title: 'Before',
  shortDescription: null,
  description: null,
  iconFileId: null,
  origin: { kind: 'created' },
  state: 'draft',
  currentPlanVersion: null,
  currentCompositions: [],
  preferences: null,
  mainSessionId: null,
  lastPackageVersion: 0,
  rules: null,
  changeNumber: 0,
  createdAt,
  creationKey: 'fixture',
  deletion: null,
}
const active = {
  ...draft,
  state: 'active',
  currentPlanVersion: 2,
  currentCompositions: [{ moduleId: '4a9fb54a-8d55-4665-84ec-1bea3d4d7a24', compositionNumber: 5 }],
  rules: { passThreshold: 80, attemptLimit: 2, countingRule: 'best' },
  preferences: {
    language: 'en',
    detail: 'Keep',
    exampleContext: null,
    readingLanguages: [],
    formatLimits: null,
  },
}
const profile = {
  courseId,
  goal: 'Keep existing goal',
  scope: null,
  motivation: null,
  subjectExperience: null,
  difficulties: null,
  time: null,
  ownPreferences: {
    language: 'en',
    detail: 'Keep this override',
    readingLanguages: ['fr'],
    exampleContext: null,
    formatLimits: null,
  },
  excludedFacts: ['reading-languages'],
  updatedAt: createdAt,
}
const wrap = (v: number, data: unknown) => ({ v, owner: courseId, data })
const readback = { kind: 'course-not-found', courseId } as const
const png = {
  bytes: Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c631091d3f80f0001fe015a43b50ea20000000049454e44ae426082',
    'hex',
  ),
  format: 'png',
} as const

type Writer = Parameters<typeof bindCourseUpdate>[0]
type Edit = Parameters<ReturnType<typeof updateCourse>>[0]
type ObservedWrite = Pick<Parameters<Writer['write']>[0], 'table' | 'value'>

/**
 * Keep admission separate from writer acknowledgement; rows reflect the default acknowledged
 * write, and a test can replace it without changing what admission sees.
 * @param directory - Optional placement substitute for exercising an icon update.
 * @returns The edit boundary and independent admission, write and readback controls.
 */
function fixture(directory: Parameters<typeof bindCourseUpdate>[1] = { path: '', verify() {} }) {
  const rows = new Map<string, unknown>([['courses', wrap(courseRecordContract.version, draft)]])
  const acknowledge = (intent: ObservedWrite) => {
    rows.set(intent.table, intent.value)
    return Promise.resolve(true)
  }
  const wrote = vi.fn(acknowledge)
  const requireCourseMutation = vi.fn<Writer['requireCourseMutation']>(() => [
    { table: 'course_changes', records: [], unreadableProfileRecords: [] },
  ])
  const writer: Writer = {
    isSettled: () => true,
    writeProfileConfirmation: vi.fn(() => Promise.reject(new Error('Unexpected profile write'))),
    read: (table) => rows.get(table),
    write: ({ table, value }) => wrote({ table, value }),
    requireCourseMutation,
  }
  const pending = vi.fn<Parameters<typeof bindCourseUpdate>[4]>(() => undefined)
  const eligibility = { canChangeCourse: vi.fn(() => true) }
  const port = bindCourseUpdate(writer, directory, eligibility, new CourseWriteQueue(), pending)
  const update = updateCourse(port, port, () => null)
  const edit = (request: Omit<Edit, 'courseId'>) =>
    update(
      { courseId, ...request },
      {
        sessionId,
        readback: () => Promise.resolve(readback),
        loadIcon: () => Promise.resolve(png),
      },
    )
  return { edit, rows, wrote, acknowledge, pending, eligibility, requireCourseMutation, port }
}

test('distinguishes absent course and both forms of acknowledged deletion before any write', async () => {
  const { rows, edit, wrote, pending } = fixture()
  pending.mockReturnValueOnce({ lastFailure: 'disk-full' })
  await expect(edit({ title: 'After' })).resolves.toEqual({
    kind: 'course-deleting',
    courseId,
    lastFailure: 'disk-full',
  })
  rows.set(
    'courses',
    wrap(courseRecordContract.version, {
      ...draft,
      state: 'deleting',
      deletion: { confirmedAt: createdAt, sessionIds: [], lastFailure: null },
    }),
  )
  await expect(edit({ title: 'After' })).resolves.toEqual({
    kind: 'course-deleting',
    courseId,
    lastFailure: null,
  })
  rows.delete('courses')
  await expect(edit({ title: 'After' })).resolves.toEqual({ kind: 'course-not-found', courseId })
  expect(wrote).not.toHaveBeenCalled()
})

test('refuses a damaged profile or newer course without overwriting an occupied slot', async () => {
  const { rows, edit, wrote } = fixture()
  rows.set(
    'learner_profiles',
    wrap(learnerProfileContract.version, { courseId, ownPreferences: [] }),
  )
  await expect(edit({ language: 'fr', title: 'After' })).rejects.toMatchObject({
    outcome: { kind: 'content-unavailable', reason: 'record-damaged' },
  })
  rows.set('courses', wrap(courseRecordContract.version + 1, draft))
  await expect(edit({ title: 'After' })).rejects.toMatchObject({
    outcome: { kind: 'content-unavailable', reason: 'record-newer' },
  })
  expect(wrote).not.toHaveBeenCalled()
})

test('refuses mutations while recovery forbids changes or a newer number is occupied', async () => {
  const { rows, edit, wrote, eligibility, requireCourseMutation } = fixture()
  eligibility.canChangeCourse.mockReturnValueOnce(false)
  await expect(edit({ detail: 'New' })).rejects.toMatchObject({
    outcome: { kind: 'storage-unavailable' },
  })
  rows.set(
    'courses',
    wrap(courseRecordContract.version, { ...draft, changeNumber: Number.MAX_SAFE_INTEGER }),
  )
  await expect(edit({ title: 'After' })).rejects.toMatchObject({
    outcome: { kind: 'storage-unavailable' },
  })
  rows.set('courses', wrap(courseRecordContract.version, draft))
  const occupied = {
    table: 'course_changes',
    records: [[`${courseId}/1`, { kind: 'readable', data: {}, owner: courseId }]],
    unreadableProfileRecords: [],
  } satisfies NonNullable<ReturnType<Writer['requireCourseMutation']>>[number]
  requireCourseMutation.mockReturnValue([occupied])
  await expect(edit({ title: 'After' })).rejects.toMatchObject({
    outcome: { kind: 'storage-unavailable' },
  })
  expect(wrote).not.toHaveBeenCalled()
})

test('writes a draft override without losing unrelated facts or advancing course authority', async () => {
  const { rows, edit, wrote } = fixture()
  rows.set('learner_profiles', wrap(learnerProfileContract.version, profile))
  await expect(edit({ language: null })).resolves.toMatchObject({
    kind: 'readback',
    acknowledged: null,
  })
  expect(wrote.mock.calls.map(([intent]) => intent.table)).toEqual(['learner_profiles'])
  expect(rows.get('learner_profiles')).toMatchObject(
    wrap(learnerProfileContract.version, {
      goal: 'Keep existing goal',
      excludedFacts: ['reading-languages'],
      ownPreferences: { ...profile.ownPreferences, language: null },
    }),
  )
  expect(rows.get('courses')).toEqual(wrap(courseRecordContract.version, draft))
})

test('publishes the pinned active preference once without changing plan, composition or rules', async () => {
  const { rows, edit, wrote } = fixture()
  rows.set('courses', wrap(courseRecordContract.version, active))
  await expect(edit({ detail: null })).resolves.toMatchObject({
    kind: 'readback',
    acknowledged: { courseId, changeNumber: 1 },
  })
  const preferences = { ...active.preferences, detail: null }
  expect(wrote.mock.calls.map(([intent]) => intent.table)).toEqual(['course_changes', 'courses'])
  expect(rows.get('course_changes')).toMatchObject({
    data: { infoChanges: [{ field: 'preferences', value: preferences }] },
  })
  expect(rows.get('courses')).toEqual(
    wrap(courseRecordContract.version, { ...active, preferences, changeNumber: 1 }),
  )
  await expect(edit({ title: 'New active title' })).resolves.toMatchObject({
    kind: 'readback',
    acknowledged: { courseId, changeNumber: 2 },
  })
  expect(rows.get('courses')).toEqual(
    wrap(courseRecordContract.version, {
      ...active,
      title: 'New active title',
      preferences,
      changeNumber: 2,
    }),
  )
})

test('a later exact request waits for the deciding ACK and then updates the fresh course', async () => {
  const { edit, rows, wrote, acknowledge } = fixture()
  const reached = Promise.withResolvers<undefined>()
  const resume = Promise.withResolvers<undefined>()
  wrote.mockImplementationOnce(acknowledge).mockImplementationOnce(async (intent) => {
    reached.resolve(undefined)
    await resume.promise
    return acknowledge(intent)
  })
  const first = edit({ title: 'First' })
  await reached.promise
  const second = edit({ title: 'Second' })
  expect(wrote.mock.calls.map(([intent]) => intent.table)).toEqual(['course_changes', 'courses'])
  resume.resolve(undefined)
  await Promise.all([first, second])
  expect(wrote.mock.calls.map(([intent]) => intent.table)).toEqual([
    'course_changes',
    'courses',
    'course_changes',
    'courses',
  ])
  expect(rows.get('courses')).toEqual(
    wrap(courseRecordContract.version, {
      ...draft,
      title: 'Second',
      changeNumber: 2,
    }),
  )
})

test('does not publish the numbered edit without a file-metadata ACK', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'dsh-learn-icon-staging-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const { rows, edit, wrote } = fixture(captureDirectory(root))
  wrote.mockResolvedValueOnce(false)
  await expect(edit({ title: 'After', iconPath: 'synthetic.png' })).resolves.toEqual({
    kind: 'ABORTED',
  })
  expect(wrote.mock.calls.map(([intent]) => intent.table)).toEqual(['course_files'])
  expect(rows.get('courses')).toEqual(wrap(courseRecordContract.version, draft))
})

test('records acknowledged descriptions and icon once without requiring a native caller', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'dsh-learn-icon-update-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const { rows, edit, wrote, port } = fixture(captureDirectory(root))
  const description = {
    about: 'Maps',
    outcomes: 'Read a map',
    audience: 'Beginners',
    prerequisites: 'None',
    learningFlow: 'Try a route',
  }
  const request = { shortDescription: 'Map reading', description, iconPath: 'synthetic.png' }
  const result = { kind: 'readback', readback, acknowledged: null }
  await expect(edit(request)).resolves.toEqual(result)
  expect(wrote.mock.calls.map(([intent]) => intent.table)).toEqual([
    'course_files',
    'course_changes',
    'courses',
  ])
  const saved = port.inspect(courseId)
  if (saved.kind !== 'ready' || saved.course.iconFileId === null)
    throw new Error('No acknowledged icon')
  const { iconFileId } = saved.course
  expect(rows.get('courses')).toEqual(
    wrap(courseRecordContract.version, {
      ...draft,
      shortDescription: 'Map reading',
      description,
      iconFileId,
      changeNumber: 1,
    }),
  )
  expect(rows.get('course_changes')).toMatchObject({
    data: {
      infoChanges: [
        { field: 'short-description', value: 'Map reading' },
        { field: 'description', value: description },
        { field: 'icon', value: iconFileId },
      ],
    },
  })
  await expect(edit({ ...request, description: { ...description } })).resolves.toEqual(result)
  expect(wrote).toHaveBeenCalledTimes(3)
})

test('does not treat different bytes or an unrelated stored file as the same icon', () => {
  const { rows, port } = fixture()
  const original = {
    fileId,
    courseId,
    relativePath: 'fixture.png',
    role: 'icon',
    audience: 'browser',
    fileName: 'fixture.png',
    mediaType: 'image/png',
    checksum: 'sha256:c70e4af76166f73b749e07e92cd52fbc1bafb4ba6d4ebd1f87180d96b42a0ea7',
    byteSize: 70,
    createdAt,
  }
  for (const [metadata, matches] of [
    [original, true],
    [{ ...original, checksum: `sha256:${'0'.repeat(64)}` }, false],
    [{ ...original, byteSize: 69 }, false],
    [{ ...original, role: 'step-media' }, false],
  ] as const) {
    rows.set('course_files', wrap(nativeDomain.tables.course_files.recordVersion, metadata))
    expect(port.sameIcon(courseId, fileId, png)).toBe(matches)
  }
})

test('unknown decisions are never translated into known rejection or silently retried', async () => {
  const { rows, edit, wrote } = fixture()
  wrote
    .mockResolvedValueOnce(true)
    .mockImplementationOnce(() =>
      writeConfirmed(() =>
        Promise.reject(
          Object.assign(new Error('simulated unknown status'), { code: 'unknown-state' }),
        ),
      ),
    )
  await expect(edit({ title: 'After' })).rejects.toMatchObject({
    outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
  })
  expect(wrote.mock.calls.map(([intent]) => intent.table)).toEqual(['course_changes', 'courses'])
  expect(rows.get('courses')).toEqual(wrap(courseRecordContract.version, draft))
  wrote.mockResolvedValueOnce(true).mockResolvedValueOnce(false)
  await expect(edit({ title: 'After' })).resolves.toEqual({ kind: 'ABORTED' })
  const unexpected = new TypeError('unexpected port fault')
  wrote.mockRejectedValueOnce(unexpected)
  await expect(edit({ title: 'After' })).rejects.toBe(unexpected)
  const rejected = new StoreError({ kind: 'write-failed', reason: 'disk-full' }, 'Disk full')
  wrote.mockRejectedValueOnce(rejected)
  await expect(edit({ title: 'After' })).rejects.toMatchObject({
    outcome: { kind: 'write-failed', reason: 'disk-full' },
  })
})
