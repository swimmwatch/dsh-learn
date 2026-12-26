import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { sampleCourseArguments } from '../../scripts/stand/sample-course.ts'
import { apply } from '../fixtures/sample-course/index.ts'

type Learn = Parameters<typeof apply>[0]['dshLearn']
const courseId = 'f5b0d12e-bc67-4a81-b800-000000000001'
const moduleIds = [
  'f5b0d12e-bc67-4a81-b800-000000000002',
  'f5b0d12e-bc67-4a81-b800-000000000003',
  'f5b0d12e-bc67-4a81-b800-000000000004',
]
const shortText = 'Север на карте помогает сопоставить направление улицы с направлением движения.'

function substituteLearn() {
  return {
    readAuthoredCourse: vi.fn<Learn['readAuthoredCourse']>(),
    publishCourseContent: vi.fn<Learn['publishCourseContent']>(),
  }
}

test('startup publishes the text-only sample once and reads it back on every start', async () => {
  const service = substituteLearn()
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

  await apply({ dshLearn: service })
  await apply({ dshLearn: service })
  expect(service.publishCourseContent).toHaveBeenCalledTimes(1)
  expect(service.readAuthoredCourse.mock.calls).toEqual([[courseId], [courseId], [courseId]])

  const persisted = await service.readAuthoredCourse(courseId)
  if (persisted.kind !== 'readable') throw new Error('Test sample was not published')
  service.readAuthoredCourse.mockResolvedValueOnce({ ...persisted, changeNumber: 2 })
  await expect(apply({ dshLearn: service })).rejects.toThrow(
    'does not match the initial publication',
  )

  const damaged = new Error('Unreadable stored step')
  service.readAuthoredCourse.mockRejectedValueOnce(damaged)
  await expect(apply({ dshLearn: service })).rejects.toBe(damaged)
  expect(service.publishCourseContent).toHaveBeenCalledTimes(1)
})

test('only an opted-in disposable start adds fixture installation and launch arguments', async () => {
  const workspace = await mkdtemp(join(tmpdir(), 'dsh sample workspace-'))
  try {
    const option = ['--with-sample-course']
    const fixture = join(workspace, 'tests', 'fixtures', 'sample-course')
    expect(sampleCourseArguments(workspace, 'start', option, true)).toEqual({
      install: [`link:${fixture}`],
      launch: ['--patch', join(fixture, 'enable.patch.yml')],
    })
    expect(sampleCourseArguments(workspace, 'start', [], true)).toBeUndefined()
    expect(sampleCourseArguments(workspace, 'start', [], false)).toBeUndefined()
    expect(() => sampleCourseArguments(workspace, 'start', option, false)).toThrow(
      'disposable start',
    )
    expect(() => sampleCourseArguments(workspace, 'stop', option, true)).toThrow('disposable start')
  } finally {
    await rm(workspace, { recursive: true, force: true })
  }
})
