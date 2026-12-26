import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { sampleCourseArguments, standWebArguments } from '../../scripts/stand/sample-course.ts'
import { apply } from '../fixtures/sample-course/index.ts'
import { createSampleChange } from '../fixtures/sample-course/publication.ts'
import { sampleCourse } from '../fixtures/sample-course/sample.ts'

type Learn = Parameters<typeof apply>[0]['dshLearn']
const courseId = 'f5b0d12e-bc67-4a81-b800-000000000001'
const moduleIds = [
  'f5b0d12e-bc67-4a81-b800-000000000002',
  'f5b0d12e-bc67-4a81-b800-000000000003',
  'f5b0d12e-bc67-4a81-b800-000000000004',
]
const shortText = 'Север на карте помогает сопоставить направление улицы с направлением движения.'
const changedText = 'Сверьте направление по стрелке севера, затем найдите ближайший перекрёсток.'

function substituteLearn() {
  return {
    readAuthoredCourse: vi.fn<Learn['readAuthoredCourse']>(),
    publishCourseContent: vi.fn<Learn['publishCourseContent']>(),
  }
}

async function expectStartupReadback(ctx: Parameters<typeof apply>[0], line: string) {
  const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
  try {
    await apply(ctx)
    expect(stdout.mock.calls).toEqual([[line]])
  } finally {
    stdout.mockRestore()
  }
}

test('startup publishes the text-only sample once and reads it back on every start', async () => {
  const service = substituteLearn()
  const ctx = { dshLearn: service, effect: vi.fn() }
  service.readAuthoredCourse.mockResolvedValueOnce({ kind: 'missing' })
  service.publishCourseContent.mockImplementationOnce((input) => {
    expect(input.courseId).toBe(courseId)
    expect(input.expectedBasis).toBe(0)
    expect(input.draft?.creationKey).toBe('disposable-map-reading-sample')
    expect(input.plan.modules.map(({ moduleId }) => moduleId)).toEqual(moduleIds)
    expect(input.preparedModules.map(({ moduleId }) => moduleId)).toEqual([
      moduleIds[0],
      moduleIds[2],
    ])
    const [short, long] = input.preparedModules
    expect(short?.text).toBe(shortText)
    const text = long?.text ?? ''
    expect(Array.from(text).length).toBeGreaterThan(2000)
    expect(text.startsWith('🧭 Представьте прогулку')).toBe(true)
    expect(text.endsWith('Это и будет ваш проверенный маршрут.')).toBe(true)

    service.readAuthoredCourse.mockResolvedValue({
      kind: 'readable',
      courseId,
      creationKey: 'disposable-map-reading-sample',
      changeNumber: 1,
      planVersion: 1,
      moduleIds,
      preparedModules: [
        {
          moduleId: 'f5b0d12e-bc67-4a81-b800-000000000002',
          compositionNumber: 1,
          lessonId: 'f5b0d12e-bc67-4a81-b800-000000000005',
          stepId: 'f5b0d12e-bc67-4a81-b800-000000000006',
          stepVersion: 1,
          presentationRevision: 0,
          text: shortText,
        },
        {
          moduleId: 'f5b0d12e-bc67-4a81-b800-000000000004',
          compositionNumber: 1,
          lessonId: 'f5b0d12e-bc67-4a81-b800-000000000007',
          stepId: 'f5b0d12e-bc67-4a81-b800-000000000008',
          stepVersion: 1,
          presentationRevision: 0,
          text,
        },
      ],
    })
    return Promise.resolve({ kind: 'confirmed', changeNumber: 1 })
  })

  await expectStartupReadback(ctx, 'dsh-learn sample readback: initial\n')
  await expectStartupReadback(ctx, 'dsh-learn sample readback: initial\n')
  expect(service.publishCourseContent).toHaveBeenCalledTimes(1)
  expect(service.readAuthoredCourse.mock.calls).toEqual([[courseId], [courseId], [courseId]])

  const persisted = await service.readAuthoredCourse(courseId)
  if (persisted.kind !== 'readable') throw new Error('Test sample was not published')
  service.readAuthoredCourse.mockResolvedValueOnce({ ...persisted, changeNumber: 2 })
  await expect(apply(ctx)).rejects.toThrow('does not match the initial publication')

  const damaged = new Error('Unreadable stored step')
  service.readAuthoredCourse.mockRejectedValueOnce(damaged)
  await expect(apply(ctx)).rejects.toBe(damaged)
  expect(service.publishCourseContent).toHaveBeenCalledTimes(1)

  const requested = createSampleChange(service)
  const signal = new AbortController().signal
  service.publishCourseContent.mockImplementationOnce((input) => {
    expect(input.courseId).toBe(courseId)
    expect(input.expectedBasis).toBe(1)
    expect(input.draft).toBeUndefined()
    expect(input.preparedModules.map(({ text }) => text)).toEqual([
      changedText,
      persisted.preparedModules[1]?.text,
    ])
    service.readAuthoredCourse.mockResolvedValue({
      ...persisted,
      changeNumber: 2,
      planVersion: 3,
      preparedModules: persisted.preparedModules.map((module, index) => ({
        ...module,
        compositionNumber: 3,
        stepVersion: 3,
        text: index === 0 ? changedText : module.text,
      })),
    })
    return Promise.resolve({ kind: 'confirmed', changeNumber: 2 })
  })

  await expect(Promise.all([requested(signal), requested(signal)])).resolves.toEqual([
    'changed',
    'already-requested',
  ])
  expect(service.publishCourseContent).toHaveBeenCalledTimes(2)
  expect(service.publishCourseContent.mock.calls.at(-1)?.[1]).toBe(signal)
  await expectStartupReadback(ctx, 'dsh-learn sample readback: changed\n')
  await expect(createSampleChange(service)(signal)).resolves.toBe('already-changed')
  expect(service.publishCourseContent).toHaveBeenCalledTimes(2)
})

test('only an opted-in disposable start installs the fixture and sets a launcher overlay before Web arguments', async () => {
  const workspace = await mkdtemp(join(tmpdir(), 'dsh sample workspace-'))
  try {
    const option = ['--with-sample-course']
    const fixture = join(workspace, 'tests', 'fixtures', 'sample-course')
    const sample = sampleCourseArguments(workspace, 'start', option, true)
    expect(sample?.install).toEqual([`link:${fixture}`])
    const web = ['--no-open', '--host', '127.0.0.1', '--port', '43180']
    expect(standWebArguments(43180, sample)).toEqual([
      '--profile',
      'web',
      '--patch',
      join(fixture, 'enable.patch.yml'),
      ...web,
    ])
    const ordinary = sampleCourseArguments(workspace, 'start', [], true)
    expect(ordinary).toBeUndefined()
    expect(standWebArguments(43180, ordinary)).toEqual(['--profile', 'web', ...web])
    expect(sampleCourseArguments(workspace, 'start', [], false)).toBeUndefined()
    expect(() => sampleCourseArguments(workspace, 'start', option, false)).toThrow(
      'disposable start',
    )
    expect(() => sampleCourseArguments(workspace, 'stop', option, true)).toThrow('disposable start')
  } finally {
    await rm(workspace, { recursive: true, force: true })
  }
})

const initialReadback = {
  kind: 'readable',
  courseId,
  creationKey: 'disposable-map-reading-sample',
  changeNumber: 1,
  planVersion: 1,
  moduleIds,
  preparedModules: sampleCourse.preparedModules.map((module) => ({
    ...module,
    compositionNumber: 1,
    stepVersion: 1,
    presentationRevision: 0,
  })),
} as const

test('a publication acknowledgement without exact changed readback does not confirm or retry', async () => {
  const service = substituteLearn()
  service.readAuthoredCourse.mockResolvedValue(initialReadback)
  service.publishCourseContent.mockResolvedValue({ kind: 'confirmed', changeNumber: 2 })
  const change = createSampleChange(service)
  const { signal } = new AbortController()

  await expect(change(signal)).rejects.toThrow('readback did not confirm the changed course')
  await expect(change(signal)).resolves.toBe('already-requested')
  expect(service.readAuthoredCourse.mock.calls).toEqual([[courseId], [courseId]])
  expect(service.publishCourseContent).toHaveBeenCalledTimes(1)
})

test('a change request cannot seed a missing sample or write after disposal', async () => {
  const service = substituteLearn()
  service.readAuthoredCourse.mockResolvedValue({ kind: 'missing' })
  const controller = new AbortController()
  await expect(createSampleChange(service)(controller.signal)).resolves.toBe('refused')
  controller.abort()
  await expect(createSampleChange(service)(controller.signal)).resolves.toBe('refused')
  expect(service.readAuthoredCourse).toHaveBeenCalledExactlyOnceWith(courseId)

  const readback = Promise.withResolvers<Awaited<ReturnType<Learn['readAuthoredCourse']>>>()
  service.readAuthoredCourse.mockReturnValueOnce(readback.promise)
  service.publishCourseContent.mockResolvedValue({ kind: 'confirmed', changeNumber: 2 })
  const duringRead = new AbortController()
  const result = createSampleChange(service)(duringRead.signal)
  expect(service.readAuthoredCourse).toHaveBeenCalledTimes(2)
  const disposed = new Error('Fixture disposed during readback')
  duringRead.abort(disposed)
  readback.resolve(initialReadback)

  await expect(result).rejects.toBe(disposed)
  expect(service.publishCourseContent).not.toHaveBeenCalled()
})
