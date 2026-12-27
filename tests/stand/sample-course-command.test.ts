import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import {
  changeSampleCourse,
  deliverSampleRequest,
  ownsSampleProcess,
  readSampleState,
  sampleRunArguments,
} from '../../scripts/stand/sample-course-command.ts'
import { apply } from '../fixtures/sample-course/index.ts'
import { notesCourse, pythonCourses, sampleCourse } from '../fixtures/sample-course/sample.ts'

const run = '2d60dd4b-7f6a-4b13-88fd-000000000001'
const target: { pid: number; sampleRun?: string } = { pid: 123, sampleRun: run }

function substituteStand() {
  return {
    find: vi.fn<() => typeof target | undefined>().mockReturnValue(target),
    alive: vi.fn<(pid: number) => boolean>().mockReturnValue(true),
    owns: vi.fn<(pid: number, run: string) => boolean>().mockReturnValue(true),
    send: vi.fn<(run: string) => Promise<string>>().mockResolvedValue('changed'),
  }
}

test('change-sample sends one request to the recorded owned fixture and reports confirmation', async () => {
  const stand = substituteStand()
  expect(sampleRunArguments(run)).toEqual(['--sample-run', run])
  expect(sampleRunArguments()).toEqual([])
  await expect(changeSampleCourse(true, [], stand)).resolves.toBe('Sample course changed.')
  expect(stand.owns).toHaveBeenCalledExactlyOnceWith(123, run)
  expect(stand.send).toHaveBeenCalledExactlyOnceWith(run)
})

test('change-sample refuses an unowned fixture before delivery', async () => {
  const stand = substituteStand()
  stand.owns.mockReturnValue(false)
  await expect(changeSampleCourse(true, [], stand)).rejects.toThrow('not owned')
  expect(stand.send).not.toHaveBeenCalled()
})

test('ownership requires the recorded run and the exact disposable runner arguments', () => {
  const commandLine = (root: string, id: string) =>
    ['node', '/checkout/scripts/stand/serve.ts', root, '--sample-run', id, '--', 'dsh', ''].join(
      '\0',
    )
  const owns = (args?: string) =>
    ownsSampleProcess(123, '/checkout/scripts/stand/serve.ts', '/disposable', run, () => args)
  expect(owns(commandLine('/disposable', run))).toBe(true)
  expect(owns(commandLine('/lasting', run))).toBe(false)
  expect(owns(commandLine('/disposable', 'different-run'))).toBe(false)
  expect(owns()).toBe(false)
})

test('change-sample refuses lasting and alternate targets before looking for a fixture', async () => {
  const stand = substituteStand()
  await expect(changeSampleCourse(false, [], stand)).rejects.toThrow(
    'only for the disposable stand',
  )
  await expect(changeSampleCourse(true, ['--port', '43181'], stand)).rejects.toThrow('no arguments')
  expect(stand.find).not.toHaveBeenCalled()
  expect(stand.send).not.toHaveBeenCalled()
})

test('change-sample refuses missing, stopped and non-fixture stands without delivery', async () => {
  const stand = substituteStand()
  stand.find.mockReturnValueOnce(undefined)
  await expect(changeSampleCourse(true, [], stand)).rejects.toThrow('not running')
  stand.alive.mockReturnValueOnce(false)
  await expect(changeSampleCourse(true, [], stand)).rejects.toThrow('not running')
  stand.find.mockReturnValueOnce({ pid: 123 })
  await expect(changeSampleCourse(true, [], stand)).rejects.toThrow('no sample fixture')
  stand.find.mockReturnValueOnce({ pid: 123, sampleRun: '../other' })
  await expect(changeSampleCourse(true, [], stand)).rejects.toThrow('no sample fixture')
  expect(stand.owns).not.toHaveBeenCalled()
  expect(stand.send).not.toHaveBeenCalled()
})

test('an unconfirmed reply or failed handoff never causes another send', async () => {
  const stand = substituteStand()
  stand.send
    .mockResolvedValueOnce('foreign response')
    .mockRejectedValueOnce(new Error('foreign detail'))
  await expect(changeSampleCourse(true, [], stand)).rejects.toThrow('No confirmed sample response')
  expect(stand.send).toHaveBeenCalledTimes(1)
  await expect(changeSampleCourse(true, [], stand)).rejects.toThrow('No confirmed sample response')
  expect(stand.send).toHaveBeenCalledTimes(2)
})

test.skipIf(process.platform !== 'linux')(
  'the private handoff reaches the fixture service and closes on fixture disposal',
  async () => {
    const root = await mkdtemp(join(tmpdir(), 's-'))
    const directory = join(root, 'run')
    const statePath = join(directory, 'state.json')
    const publishCourseContent =
      vi.fn<Parameters<typeof apply>[0]['dshLearn']['publishCourseContent']>()
    let version = 1
    publishCourseContent.mockImplementation(() => {
      version = 2
      return Promise.resolve({ kind: 'confirmed', changeNumber: 2 })
    })
    let dispose: (() => void) | undefined
    vi.stubEnv('DSH_HOME', join(root, 'dsh-home'))
    vi.stubEnv('DSH_LEARN_SAMPLE_RUN', run)
    try {
      await mkdir(directory, { mode: 0o700 })
      await writeFile(statePath, JSON.stringify(target), { mode: 0o600 })
      await apply({
        effect: (initialize) => {
          dispose = initialize()
        },
        dshLearn: {
          publishCourseContent,
          readAuthoredCourse: (id) => {
            const course = [sampleCourse, notesCourse, ...pythonCourses].find(
              ({ courseId }) => courseId === id,
            )
            if (!course) return Promise.resolve({ kind: 'missing' })
            const currentVersion = course === sampleCourse ? version : 1
            return Promise.resolve({
              kind: 'readable',
              courseId: course.courseId,
              creationKey: course.draft.creationKey,
              changeNumber: currentVersion,
              planVersion: currentVersion,
              moduleIds: course.plan.modules.map(({ moduleId }) => moduleId),
              preparedModules: course.preparedModules.map((module, index) => ({
                ...module,
                compositionNumber: currentVersion,
                stepVersion: currentVersion,
                presentationRevision: 0,
                text:
                  currentVersion === 2 && index === 0
                    ? 'Сверьте направление по стрелке севера, затем найдите ближайший перекрёсток.'
                    : module.text,
              })),
            })
          },
        },
      })
      const stand = {
        ...substituteStand(),
        find: () => readSampleState(directory, statePath),
        send: (id: string) => deliverSampleRequest(directory, id),
      }
      await expect(changeSampleCourse(true, [], stand)).resolves.toBe('Sample course changed.')
      await expect(changeSampleCourse(true, [], stand)).rejects.toThrow('already requested')
      dispose?.()
      expect(publishCourseContent).toHaveBeenCalledTimes(1)
      expect(publishCourseContent.mock.calls[0]?.[1]?.aborted).toBe(true)
      await expect(changeSampleCourse(true, [], stand)).rejects.toThrow(
        'No confirmed sample response',
      )
    } finally {
      dispose?.()
      vi.unstubAllEnvs()
      await rm(root, { recursive: true, force: true })
    }
  },
)
