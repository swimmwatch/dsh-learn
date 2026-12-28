import { expect, test, vi } from 'vitest'

import {
  type CourseUpdateRepository,
  updateCourse,
} from '../../../packages/learn/src/host/authoring/service/update-course.ts'

type ReadyCourse = Extract<ReturnType<CourseUpdateRepository['inspect']>, { kind: 'ready' }>

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const sessionId = 'fixture-chat'
const at = '2026-01-02T03:04:05.000Z'
const draft = {
  courseId,
  state: 'draft',
  changeNumber: 2,
  title: 'Before',
  shortDescription: null,
  description: null,
  iconFileId: null,
  preferences: null,
} as const
const active = {
  ...draft,
  state: 'active',
  preferences: {
    language: 'en',
    detail: 'previous detail',
    exampleContext: 'keep',
    formatLimits: null,
    readingLanguages: ['en'],
  },
} satisfies ReadyCourse['course']
const absent = { kind: 'course-not-found', courseId } as const
type Caller = Parameters<ReturnType<typeof updateCourse>>[1]
type Save = ReturnType<CourseUpdateRepository['draftPreferences']>['save']

/**
 * Record release in the same trace as publication, preference saves and readback. This lets
 * tests distinguish successful work from work that escaped or retained the ordered scope.
 * @param course - Course authority visible to inspection before the update.
 * @returns The update boundary with replaceable storage outcomes and an ordered trace.
 */
function fixture(course: ReadyCourse['course'] = draft) {
  const steps: string[] = []
  const prepare = vi.fn<ReadyCourse['prepare']>(() => {
    steps.push('prepare')
    return Promise.resolve({
      writeChange: () => {
        steps.push('change')
        return Promise.resolve(true)
      },
      writeCourse: () => {
        steps.push('course')
        return Promise.resolve(true)
      },
    })
  })
  let saved: Parameters<Save>[0] = { language: 'en', detail: 'draft override' }
  const save = vi.fn<Save>((next) => {
    saved = next
    steps.push('profile')
    return Promise.resolve(true)
  })
  const repository = {
    inspect: vi.fn<CourseUpdateRepository['inspect']>(() => ({ kind: 'ready', course, prepare })),
    admit: vi.fn<CourseUpdateRepository['admit']>(),
    sameIcon: vi.fn<CourseUpdateRepository['sameIcon']>(() => false),
    draftPreferences: vi.fn(() => ({ current: saved, save })),
  } satisfies CourseUpdateRepository
  const scope = {
    async within<T>(_id: string, work: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal) {
      if (signal?.aborted) return
      steps.push('enter')
      try {
        return await work(signal ?? new AbortController().signal)
      } finally {
        steps.push('release')
      }
    },
  }
  const readback = vi.fn<Caller['readback']>(() => {
    steps.push('readback')
    return Promise.resolve(absent)
  })
  const png = { format: 'png', bytes: Uint8Array.of(1) } as const
  const loadIcon = vi.fn<Caller['loadIcon']>(() => Promise.resolve(png))
  const sharedDetail = vi.fn(() => 'current shared detail')
  const update = updateCourse(repository, scope, sharedDetail, () => at)
  const run = (request: Omit<Parameters<typeof update>[0], 'courseId'>, signal?: AbortSignal) =>
    update({ courseId, ...request }, { sessionId, readback, loadIcon }, signal)
  return { run, steps, repository, prepare, readback, loadIcon, sharedDetail, save, png }
}

test('publishes the active patch and returns its acknowledgement independently of canonical readback', async () => {
  const { run, steps, prepare } = fixture(active)
  await expect(run({ title: ' After ', detail: null })).resolves.toEqual({
    kind: 'readback',
    readback: absent,
    acknowledged: { courseId, changeNumber: 3 },
  })
  expect(steps).toEqual(['enter', 'prepare', 'change', 'course', 'readback', 'release'])
  expect(prepare).toHaveBeenCalledExactlyOnceWith(
    {
      changeNumber: 3,
      sessionId,
      createdAt: at,
      fields: {
        title: ' After ',
        preferences: {
          language: 'en',
          detail: 'current shared detail',
          exampleContext: 'keep',
          formatLimits: null,
          readingLanguages: ['en'],
        },
      },
      icon: undefined,
    },
    expect.any(AbortSignal),
  )
})

test('invalid active language and unreadable draft icon leave every field untouched', async () => {
  const activeCase = fixture(active)
  await expect(
    activeCase.run({ title: 'After', language: null, iconPath: 'icon.png' }),
  ).resolves.toEqual({
    kind: 'invalid-input',
    issues: [{ path: 'request.language', reason: 'required', limit: null }],
  })
  expect(activeCase.loadIcon).not.toHaveBeenCalled()
  expect(activeCase.repository.admit).not.toHaveBeenCalled()
  const draftCase = fixture()
  const denied = {
    kind: 'material-unavailable',
    address: 'icon.png',
    reason: 'access-denied',
  } as const
  draftCase.loadIcon.mockResolvedValueOnce(denied)
  await expect(
    draftCase.run({ title: 'After', language: 'fr', iconPath: 'icon.png' }),
  ).resolves.toEqual(denied)
  expect(draftCase.save).not.toHaveBeenCalled()
  expect(draftCase.prepare).not.toHaveBeenCalled()
})

test('a format refusal stops the entire mixed draft update before staging or writes', async () => {
  const { run, loadIcon, repository, save, prepare } = fixture()
  loadIcon.mockResolvedValueOnce({
    kind: 'invalid-input',
    issues: [{ path: 'request.iconPath', reason: 'format', limit: null }],
  })
  await expect(
    run({ title: 'After', detail: 'New detail', iconPath: 'icon.png' }),
  ).resolves.toEqual({
    kind: 'invalid-input',
    issues: [{ path: 'request.iconPath', reason: 'format', limit: null }],
  })
  expect(repository.admit).not.toHaveBeenCalled()
  expect(prepare).not.toHaveBeenCalled()
  expect(save).not.toHaveBeenCalled()
})

test('clear saves only the named draft overrides and repeated clears do not write', async () => {
  const { run, steps, repository, save, sharedDetail } = fixture()
  await expect(run({ detail: null })).resolves.toMatchObject({
    kind: 'readback',
    acknowledged: null,
  })
  expect(steps).toEqual(['enter', 'profile', 'readback', 'release'])
  expect(repository.admit).toHaveBeenCalledExactlyOnceWith(courseId, undefined)
  expect(save).toHaveBeenCalledExactlyOnceWith(
    { language: 'en', detail: null },
    at,
    expect.any(AbortSignal),
  )
  await run({ detail: null })
  expect(save).toHaveBeenCalledTimes(1)
  await run({ language: null })
  expect(save).toHaveBeenLastCalledWith(
    { language: null, detail: null },
    at,
    expect.any(AbortSignal),
  )
  expect(sharedDetail).not.toHaveBeenCalled()
})

test('never undoes the first ACK or retries the failed part of a mixed draft update', async () => {
  const { run, steps, prepare, save, readback } = fixture()
  const failure = new Error('native deciding write did not acknowledge')
  prepare.mockImplementationOnce(() => {
    steps.push('prepare')
    return Promise.resolve({
      writeChange: () => {
        steps.push('change')
        return Promise.resolve(true)
      },
      writeCourse: () => Promise.reject(failure),
    })
  })
  const request = { title: 'After', language: 'fr', iconPath: 'icon.png' }
  await expect(run(request)).rejects.toBe(failure)
  expect(steps).toEqual(['enter', 'profile', 'prepare', 'change', 'release'])
  expect(readback).not.toHaveBeenCalled()
  await expect(run(request)).resolves.toMatchObject({ kind: 'readback', acknowledged: null })
  expect(save).toHaveBeenCalledTimes(1)
  expect(prepare).toHaveBeenCalledTimes(2)
})

test('same metadata changes neither course authority nor unrelated preferences', async () => {
  const description = {
    about: 'A',
    outcomes: 'O',
    audience: 'U',
    prerequisites: 'P',
    learningFlow: 'L',
  }
  const { run, steps, repository, prepare, sharedDetail } = fixture({ ...active, description })
  const unchanged = {
    title: 'Before',
    description: { ...description },
    language: 'en',
    detail: 'previous detail',
  }
  await expect(run(unchanged)).resolves.toMatchObject({ kind: 'readback', acknowledged: null })
  expect(steps).toEqual(['enter', 'readback', 'release'])
  expect(repository.admit).not.toHaveBeenCalled()
  await run({ language: 'fr' })
  expect(prepare).toHaveBeenLastCalledWith(
    expect.objectContaining({
      fields: {
        preferences: {
          language: 'fr',
          detail: 'previous detail',
          readingLanguages: ['en'],
          exampleContext: 'keep',
          formatLimits: null,
        },
      },
    }),
    expect.any(AbortSignal),
  )
  expect(sharedDetail).not.toHaveBeenCalled()
})

test('does not admit an absent course or a cancelled call', async () => {
  const { run, steps, repository, prepare, loadIcon, readback } = fixture()
  repository.inspect.mockReturnValueOnce(absent)
  await expect(run({ iconPath: 'icon.png' })).resolves.toEqual(absent)
  const controller = new AbortController()
  controller.abort()
  await expect(run({ title: 'After' }, controller.signal)).resolves.toEqual({ kind: 'ABORTED' })
  expect(steps).toEqual(['enter', 'release'])
  expect(loadIcon).not.toHaveBeenCalled()
  expect(prepare).not.toHaveBeenCalled()
  expect(readback).not.toHaveBeenCalled()
})

test('stops before the next write on profile refusal, cancelled staging or cancellation during icon read', async () => {
  const { run, save, prepare, loadIcon, readback, png } = fixture()
  save.mockResolvedValueOnce(false)
  await expect(run({ title: 'After', language: 'fr' })).resolves.toEqual({ kind: 'ABORTED' })
  expect(prepare).not.toHaveBeenCalled()
  prepare.mockResolvedValueOnce(undefined)
  await expect(run({ title: 'After' })).resolves.toEqual({ kind: 'ABORTED' })
  const controller = new AbortController()
  loadIcon.mockImplementationOnce(() => {
    controller.abort()
    return Promise.resolve(png)
  })
  await expect(run({ iconPath: 'icon.png' }, controller.signal)).resolves.toEqual({
    kind: 'ABORTED',
  })
  expect(prepare).toHaveBeenCalledTimes(1)
  expect(readback).not.toHaveBeenCalled()
})

test('fenced mixed update cannot begin publication if cancelled after the profile ACK', async () => {
  const { run, save, prepare } = fixture()
  const controller = new AbortController()
  save.mockImplementationOnce(() => {
    controller.abort()
    return Promise.resolve(true)
  })
  await expect(run({ language: 'fr', title: 'After' }, controller.signal)).resolves.toEqual({
    kind: 'ABORTED',
  })
  expect(prepare).not.toHaveBeenCalled()
})

test('confirmed active updates retain acknowledgement when readback throws or is cancelled', async () => {
  const { run, readback, prepare } = fixture(active)
  readback.mockRejectedValueOnce(new Error('Read failed'))
  await expect(run({ title: 'After' })).resolves.toEqual({
    kind: 'readback',
    acknowledged: { courseId, changeNumber: 3 },
    readback: { kind: 'storage-unavailable', reason: 'read-failed' },
  })
  const controller = new AbortController()
  prepare.mockResolvedValueOnce({
    writeChange: () => Promise.resolve(true),
    writeCourse: () => {
      controller.abort()
      return Promise.resolve(true)
    },
  })
  readback.mockRejectedValueOnce(new Error('Read aborted'))
  await expect(run({ title: 'After' }, controller.signal)).resolves.toEqual({
    kind: 'readback',
    acknowledged: { courseId, changeNumber: 3 },
    readback: { kind: 'ABORTED' },
  })
})

test('an icon with different bytes replaces an existing icon; omission does not touch it', async () => {
  const { run, repository, prepare, png } = fixture({ ...draft, iconFileId: 'old-icon' })
  await run({ title: 'Before' })
  expect(repository.sameIcon).not.toHaveBeenCalled()
  await run({ iconPath: 'new.png' })
  expect(repository.sameIcon).toHaveBeenCalledExactlyOnceWith(courseId, 'old-icon', png)
  expect(prepare).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ icon: png }),
    expect.any(AbortSignal),
  )
})
