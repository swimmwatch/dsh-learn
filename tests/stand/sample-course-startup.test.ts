import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { sampleCourseArguments, standWebArguments } from '../../scripts/stand/sample-course.ts'
import { apply } from '../fixtures/sample-course/index.ts'
import { createSampleChange, initializeSample } from '../fixtures/sample-course/publication.ts'
import { sampleCourse } from '../fixtures/sample-course/sample.ts'

type Learn = Parameters<typeof apply>[0]['dshLearn']
type Readback = Awaited<ReturnType<Learn['readAuthoredCourse']>>
const courseId = 'f5b0d12e-bc67-4a81-b800-000000000001'
const moduleIds = [
  'f5b0d12e-bc67-4a81-b800-000000000002',
  'f5b0d12e-bc67-4a81-b800-000000000003',
  'f5b0d12e-bc67-4a81-b800-000000000004',
]
const shortText = 'Север на карте помогает сопоставить направление улицы с направлением движения.'
const changedText = 'Сверьте направление по стрелке севера, затем найдите ближайший перекрёсток.'
const notesCourseId = 'f5b0d12e-bc67-4a81-b800-000000000021'
const notesReadback = {
  kind: 'readable',
  courseId: notesCourseId,
  creationKey: 'disposable-field-notes-sample',
  changeNumber: 1,
  planVersion: 1,
  moduleIds: ['f5b0d12e-bc67-4a81-b800-000000000022'],
  preparedModules: [
    {
      moduleId: 'f5b0d12e-bc67-4a81-b800-000000000022',
      lessonId: 'f5b0d12e-bc67-4a81-b800-000000000023',
      stepId: 'f5b0d12e-bc67-4a81-b800-000000000024',
      compositionNumber: 1,
      stepVersion: 1,
      presentationRevision: 0,
      text: 'Запишите место, время и одно проверяемое наблюдение, прежде чем делать вывод.',
    },
  ],
} satisfies Readback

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

test('startup publishes each text-only course once and verifies both after the targeted change', async () => {
  const service = substituteLearn()
  const ctx = { dshLearn: service, effect: vi.fn() }
  const stored = new Map<string, Readback>()
  service.readAuthoredCourse.mockImplementation((id) =>
    Promise.resolve(stored.get(id) ?? { kind: 'missing' }),
  )
  service.publishCourseContent.mockImplementationOnce((input) => {
    expect(input.courseId).toBe(courseId)
    expect(input.expectedBasis).toBe(0)
    expect(input.draft).toEqual({
      creationKey: 'disposable-map-reading-sample',
      title: 'Чтение карты',
    })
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

    stored.set(courseId, {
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

  service.publishCourseContent.mockImplementationOnce((input) => {
    expect(input.courseId).toBe(notesCourseId)
    expect(input.expectedBasis).toBe(0)
    expect(input.draft).toEqual({
      creationKey: notesReadback.creationKey,
      title: 'Ведение полевых заметок',
    })
    expect(input.plan.courseTexts?.title).toBe('Ведение полевых заметок')
    expect(input.plan.modules.map(({ moduleId }) => moduleId)).toEqual(notesReadback.moduleIds)
    expect(input.preparedModules).toEqual([
      {
        moduleId: 'f5b0d12e-bc67-4a81-b800-000000000022',
        lessonId: 'f5b0d12e-bc67-4a81-b800-000000000023',
        stepId: 'f5b0d12e-bc67-4a81-b800-000000000024',
        text: notesReadback.preparedModules[0]?.text,
      },
    ])
    stored.set(notesCourseId, notesReadback)
    return Promise.resolve({ kind: 'confirmed', changeNumber: 1 })
  })

  await expectStartupReadback(ctx, 'dsh-learn sample readback: initial\n')
  await expectStartupReadback(ctx, 'dsh-learn sample readback: initial\n')
  expect(service.publishCourseContent).toHaveBeenCalledTimes(2)
  expect(service.readAuthoredCourse.mock.calls).toEqual([
    [courseId],
    [courseId],
    [notesCourseId],
    [notesCourseId],
    [courseId],
    [notesCourseId],
  ])

  const persisted = await service.readAuthoredCourse(courseId)
  if (persisted.kind !== 'readable') throw new Error('Test sample was not published')
  service.readAuthoredCourse.mockResolvedValueOnce({ ...persisted, changeNumber: 2 })
  await expect(apply(ctx)).rejects.toThrow('does not match the expected publication')

  const damaged = new Error('Unreadable stored step')
  service.readAuthoredCourse.mockRejectedValueOnce(damaged)
  await expect(apply(ctx)).rejects.toBe(damaged)
  expect(service.publishCourseContent).toHaveBeenCalledTimes(2)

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
    stored.set(courseId, {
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
  expect(service.publishCourseContent.mock.calls.map(([input]) => input.courseId)).toEqual([
    courseId,
    notesCourseId,
    courseId,
  ])
  expect(service.publishCourseContent.mock.calls.at(-1)?.[1]).toBe(signal)
  await expectStartupReadback(ctx, 'dsh-learn sample readback: changed\n')
  await expect(createSampleChange(service)(signal)).resolves.toBe('already-changed')
  expect(service.publishCourseContent).toHaveBeenCalledTimes(3)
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
    expect(sample?.variant).toBeUndefined()
    expect(sampleCourseArguments(workspace, 'start', [...option, ...option], true)).toEqual(sample)
    const russian = ['--with-sample-course=russian-reading']
    expect(sampleCourseArguments(workspace, 'start', russian, true)).toEqual({
      install: [`link:${fixture}`],
      patch: join(fixture, 'enable.patch.yml'),
      variant: 'russian-reading',
    })
    expect(() => sampleCourseArguments(workspace, 'stop', russian, true)).toThrow(
      'disposable start',
    )
    expect(() => sampleCourseArguments(workspace, 'start', russian, false)).toThrow(
      'disposable start',
    )
    expect(() => sampleCourseArguments(workspace, 'start', [...option, ...russian], true)).toThrow(
      'Choose one sample course option',
    )
    const reread = ['--with-sample-course=source-reread']
    expect(sampleCourseArguments(workspace, 'start', reread, true)).toEqual({
      install: [`link:${fixture}`],
      patch: join(fixture, 'enable.patch.yml'),
      variant: 'source-reread',
    })
    expect(() => sampleCourseArguments(workspace, 'start', reread, false)).toThrow(
      'disposable start',
    )
    expect(() => sampleCourseArguments(workspace, 'start', [...russian, ...reread], true)).toThrow(
      'Choose one sample course option',
    )
    expect(() =>
      sampleCourseArguments(workspace, 'start', ['--with-sample-course=other'], true),
    ).toThrow('Unknown sample course variant')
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

test('the combined reread sample is restricted to the exact no-model DSL-85 slot', () => {
  const option = '--with-sample-course=russian-reading-with-reread'
  const exact = ['--port', '43188', option]
  expect(sampleCourseArguments(process.cwd(), 'start', exact, true)?.variant).toBe(
    'russian-reading-with-reread',
  )
  for (const ambiguous of [
    [option],
    ['--port', '43182', option],
    ['--port', '043188', option],
    [...exact, '--port', '43188'],
    [...exact, '--port=43188'],
    [...exact, '--with-model'],
  ]) {
    expect(() => sampleCourseArguments(process.cwd(), 'start', ambiguous, true)).toThrow(
      'requires exactly --port 43188 without a model',
    )
  }
  expect(() => sampleCourseArguments(process.cwd(), 'start', exact, false)).toThrow(
    'disposable start',
  )
})

test.each(['russian-reading', 'source-reread', 'russian-reading-with-reread'])(
  'a similarly shaped home cannot opt into the %s disposable sample',
  async (variant) => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'dsh-other-sample-')))
    const service = substituteLearn()
    try {
      await mkdir(join(root, 'run'), { mode: 0o700 })
      vi.stubEnv('DSH_HOME', join(root, 'dsh-home'))
      vi.stubEnv('DSH_LEARN_SAMPLE_RUN', 'f5b0d12e-bc67-4a81-b800-000000000033')
      vi.stubEnv('DSH_LEARN_SAMPLE_VARIANT', variant)
      await expect(apply({ dshLearn: service, effect: vi.fn(), get: vi.fn() })).rejects.toThrow(
        'Invalid disposable sample home',
      )
      vi.stubEnv('DSH_LEARN_SAMPLE_RUN', undefined)
      await expect(apply({ dshLearn: service, effect: vi.fn(), get: vi.fn() })).rejects.toThrow(
        'Sample variant requires an owned disposable profile',
      )
      expect(service.readAuthoredCourse).not.toHaveBeenCalled()
      expect(service.publishCourseContent).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllEnvs()
      await rm(root, { recursive: true, force: true })
    }
  },
)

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

test('a refused second publication stops startup and is not retried', async () => {
  const service = substituteLearn()
  service.readAuthoredCourse
    .mockResolvedValueOnce(initialReadback)
    .mockResolvedValueOnce({ kind: 'missing' })
  service.publishCourseContent.mockResolvedValue({ kind: 'course-changed' })

  await expect(apply({ dshLearn: service, effect: vi.fn() })).rejects.toThrow(
    'publication was not confirmed at the initial version (course-changed)',
  )
  expect(service.publishCourseContent.mock.calls.map(([input]) => input.courseId)).toEqual([
    notesCourseId,
  ])
  expect(service.readAuthoredCourse.mock.calls).toEqual([[courseId], [notesCourseId]])
})

test('an unknown second publication is not retried and a later start reuses exact readback', async () => {
  const service = substituteLearn()
  const ctx = { dshLearn: service, effect: vi.fn() }
  service.readAuthoredCourse
    .mockResolvedValueOnce(initialReadback)
    .mockResolvedValueOnce({ kind: 'missing' })
  const unknown = new Error('Second publication outcome unknown')
  service.publishCourseContent.mockRejectedValueOnce(unknown)

  await expect(apply(ctx)).rejects.toBe(unknown)
  expect(service.readAuthoredCourse.mock.calls).toEqual([[courseId], [notesCourseId]])

  service.readAuthoredCourse
    .mockResolvedValueOnce(initialReadback)
    .mockResolvedValueOnce(notesReadback)
  await expectStartupReadback(ctx, 'dsh-learn sample readback: initial\n')
  expect(service.publishCourseContent.mock.calls.map(([input]) => input.courseId)).toEqual([
    notesCourseId,
  ])
})

test('the second course must match exact readback both after acknowledgement and on restart', async () => {
  const service = substituteLearn()
  const ctx = { dshLearn: service, effect: vi.fn() }
  const mismatched = { ...notesReadback, creationKey: 'foreign-creation' }
  service.readAuthoredCourse
    .mockResolvedValueOnce(initialReadback)
    .mockResolvedValueOnce({ kind: 'missing' })
    .mockResolvedValueOnce(mismatched)
    .mockResolvedValueOnce(initialReadback)
    .mockResolvedValueOnce(mismatched)
  service.publishCourseContent.mockResolvedValue({ kind: 'confirmed', changeNumber: 1 })

  await expect(apply(ctx)).rejects.toThrow('readback does not match the initial publication')
  await expect(apply(ctx)).rejects.toThrow('does not match the expected publication')
  expect(service.publishCourseContent.mock.calls.map(([input]) => input.courseId)).toEqual([
    notesCourseId,
  ])
})

test('disposing during startup readback cannot publish the missing course', async () => {
  const service = substituteLearn()
  const pending = Promise.withResolvers<Readback>()
  service.readAuthoredCourse
    .mockResolvedValueOnce(initialReadback)
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(notesReadback)
  service.publishCourseContent.mockResolvedValue({ kind: 'confirmed', changeNumber: 1 })
  const effect = vi.fn<Parameters<typeof apply>[0]['effect']>()
  const startup = apply({ dshLearn: service, effect })
  const reset = effect.mock.calls[0]?.[0]()

  reset?.()
  pending.resolve({ kind: 'missing' })

  await expect(startup).rejects.toMatchObject({ name: 'AbortError' })
  expect(service.publishCourseContent).not.toHaveBeenCalled()
})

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
  const change = createSampleChange(service)
  await expect(change(controller.signal)).resolves.toBe('refused')
  await expect(change(controller.signal)).resolves.toBe('already-requested')
  controller.abort()
  await expect(createSampleChange(service)(controller.signal)).resolves.toBe('refused')
  expect(service.readAuthoredCourse).toHaveBeenCalledExactlyOnceWith(courseId)

  const readback = Promise.withResolvers<Readback>()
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

test('the disposable product fixture publishes two distinct Python courses with exact readback', async () => {
  const service = substituteLearn()
  const stored = new Map<string, Readback>()
  service.readAuthoredCourse.mockImplementation((id) =>
    Promise.resolve(stored.get(id) ?? { kind: 'missing' }),
  )
  service.publishCourseContent.mockImplementation((input) => {
    if (!input.draft) throw new Error('Expected initial fixture publication')
    stored.set(input.courseId, {
      kind: 'readable',
      courseId: input.courseId,
      creationKey: input.draft.creationKey,
      changeNumber: 1,
      planVersion: 1,
      moduleIds: input.plan.modules.map(({ moduleId }) => moduleId),
      preparedModules: input.preparedModules.map((module) => ({
        ...module,
        compositionNumber: 1,
        stepVersion: 1,
        presentationRevision: 0,
      })),
    })
    return Promise.resolve({ kind: 'confirmed', changeNumber: 1 })
  })
  await expect(initializeSample(service, new AbortController().signal, true)).resolves.toBe(
    'initial',
  )
  const inputs = service.publishCourseContent.mock.calls.map(([input]) => input)
  expect(inputs.map((input) => input.draft?.title)).toEqual([
    'Чтение карты',
    'Ведение полевых заметок',
    'Python: потоки, процессы и асинхронность',
    'Python: наблюдаемость backend',
  ])
  expect(new Set(inputs.map((input) => input.courseId)).size).toBe(4)
  expect(inputs[2]?.plan.modules.map(({ title }) => title)).toEqual([
    'Потоки',
    'Процессы',
    'Asyncio',
  ])
  expect(inputs[2]?.plan.modules.reduce((sum, module) => sum + module.weightPercent, 0)).toBe(100)
  await expect(initializeSample(service, new AbortController().signal, true)).resolves.toBe(
    'initial',
  )
  expect(service.publishCourseContent).toHaveBeenCalledTimes(4)
})
