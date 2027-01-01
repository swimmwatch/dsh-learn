import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createConnection } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { StandOperatorError } from '../../scripts/stand/operator-error.ts'
import {
  changeSampleCourse,
  deliverSampleRequest,
  ownsSampleProcess,
  readSampleState,
  rereadSampleCourse,
  sampleRunArguments,
} from '../../scripts/stand/sample-course-command.ts'
import { listenSampleCommand, sampleEndpoint } from '../../scripts/stand/sample-course-ipc.ts'
import { apply } from '../fixtures/sample-course/index.ts'
import { notesCourse, pythonCourses, sampleCourse } from '../fixtures/sample-course/sample.ts'

const run = '2d60dd4b-7f6a-4b13-88fd-000000000001'
const target: { pid: number; sampleRun?: string } = { pid: 123, sampleRun: run }
const unconfirmed = 'No confirmed sample response. Verify the course before another request.'

function expectSampleRefusal(result: Promise<string>, message: string): Promise<void> {
  return assert.rejects(result, { constructor: StandOperatorError, message })
}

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
  await expectSampleRefusal(changeSampleCourse(true, [], stand), 'The sample fixture is not owned.')
  expect(stand.send).not.toHaveBeenCalled()
})

test.each([
  ['retire-reread-source', 'source-retired', 'edition-published', 'Reread source retired.'],
  ['publish-reread-edition', 'edition-published', 'source-retired', 'Reread edition published.'],
] as const)(
  '%s requires its own confirmation from the owned fixture',
  async (command, reply, other, message) => {
    const stand = substituteStand()
    await expectSampleRefusal(
      rereadSampleCourse(command, false, [], stand),
      `${command} is only for the disposable stand`,
    )
    await expectSampleRefusal(
      rereadSampleCourse(command, true, ['--port', '43181'], stand),
      `${command} takes no arguments`,
    )
    expect(stand.find).not.toHaveBeenCalled()
    stand.owns.mockReturnValueOnce(false)
    await expectSampleRefusal(
      rereadSampleCourse(command, true, [], stand),
      'The sample fixture is not owned.',
    )
    expect(stand.send).not.toHaveBeenCalled()

    stand.send
      .mockResolvedValueOnce(reply)
      .mockResolvedValueOnce(other)
      .mockResolvedValueOnce('refused')
    await expect(rereadSampleCourse(command, true, [], stand)).resolves.toBe(message)
    expect(stand.send).toHaveBeenCalledExactlyOnceWith(run)
    await expectSampleRefusal(rereadSampleCourse(command, true, [], stand), unconfirmed)
    await expectSampleRefusal(
      rereadSampleCourse(command, true, [], stand),
      'The sample fixture refused the reread command.',
    )
    expect(stand.send.mock.calls).toEqual([[run], [run], [run]])
  },
)

test('ownership requires the recorded run and the exact disposable runner arguments', () => {
  const commandLine = [
    'node',
    '/checkout/scripts/stand/serve.ts',
    '/disposable',
    '--sample-run',
    '2d60dd4b-7f6a-4b13-88fd-000000000001',
    '--',
    'dsh',
    '',
  ].join('\0')
  const read = vi.fn<(pid: number) => string | undefined>()
  const ownership = {
    pid: 123,
    runner: '/checkout/scripts/stand/serve.ts',
    root: '/disposable',
    sampleRun: run,
  }
  const owns = () => ownsSampleProcess(ownership, read)
  read.mockReturnValueOnce(commandLine)
  expect(owns()).toBe(true)
  expect(read).toHaveBeenCalledExactlyOnceWith(123)
  for (const [part, other] of [
    ['/checkout/scripts/stand/serve.ts', '/other-checkout/scripts/stand/serve.ts'],
    ['/disposable', '/lasting'],
    [run, '2d60dd4b-7f6a-4b13-88fd-000000000002'],
  ] as const) {
    read.mockReturnValueOnce(commandLine.replace(part, other))
    expect(owns()).toBe(false)
  }
  expect(owns()).toBe(false)
})

// Failure changes sample ownership, not filesystem or process behavior.
test.skipIf(process.platform !== 'linux')(
  'a port-bound sample requires the recorded port',
  async () => {
    const directory = await mkdtemp(join(tmpdir(), 's-'))
    const statePath = join(directory, 'state.json')
    try {
      await writeFile(statePath, JSON.stringify({ ...target, port: 43180 }), { mode: 0o600 })
      assert.deepEqual(readSampleState(directory, statePath, 43180), target)
      assert.throws(() => readSampleState(directory, statePath, 43182), {
        message: 'The disposable sample state is not on the selected port.',
      })
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  },
)

test('port-bound sample ownership refuses a different profile or trailing arguments', () => {
  const webArguments = ['--profile', 'web', '--no-open', '--host', '127.0.0.1', '--port', '43180']
  const command = [
    'node',
    '/checkout/scripts/stand/serve.ts',
    '/disposable',
    '--sample-run',
    run,
    '--',
    'dsh',
  ]
  const ownership = {
    pid: 123,
    runner: '/checkout/scripts/stand/serve.ts',
    root: '/disposable',
    sampleRun: run,
    webArguments,
  }
  assert.equal(
    ownsSampleProcess(ownership, () => [...command, ...webArguments, ''].join('\0')),
    true,
  )
  for (const args of [
    ['--profile', 'other', '--no-open', '--host', '127.0.0.1', '--port', '43180'],
    [...webArguments, '--port', '43182'],
  ]) {
    assert.equal(
      ownsSampleProcess(ownership, () => [...command, ...args, ''].join('\0')),
      false,
    )
  }
})

test('ordinary retained runner requires the complete no-sample 43180 command', () => {
  const command = ['node', '/checkout/scripts/stand/serve.ts', '/disposable']
  const webArguments = ['--profile', 'web', '--no-open', '--host', '127.0.0.1', '--port', '43180']
  const owner = { pid: 123, runner: command[1] ?? '', root: '/disposable' }
  const read = (middle: string[], tail: string[]) => () =>
    [...command, ...middle, '--', 'dsh', ...tail, ''].join('\0')
  assert.equal(ownsSampleProcess({ ...owner, webArguments }, read([], webArguments)), true)
  assert.equal(ownsSampleProcess(owner, read([], webArguments)), false)
  assert.equal(
    ownsSampleProcess({ ...owner, webArguments }, read(['--sample-run', run], webArguments)),
    false,
  )
  assert.equal(
    ownsSampleProcess({ ...owner, webArguments }, read([], [...webArguments, '--port', '43181'])),
    false,
  )
})

test('change-sample refuses lasting and alternate targets before looking for a fixture', async () => {
  const stand = substituteStand()
  await expectSampleRefusal(
    changeSampleCourse(false, [], stand),
    'change-sample is only for the disposable stand',
  )
  await expectSampleRefusal(
    changeSampleCourse(true, ['--port', '43181'], stand),
    'change-sample takes no arguments',
  )
  expect(stand.find).not.toHaveBeenCalled()
  expect(stand.send).not.toHaveBeenCalled()
})

test('change-sample refuses missing, stopped and non-fixture stands without delivery', async () => {
  const stand = substituteStand()
  const notRunning = 'The disposable stand is not running.'
  const noFixture = 'The running stand has no sample fixture.'
  stand.find.mockReturnValueOnce(undefined)
  await expectSampleRefusal(changeSampleCourse(true, [], stand), notRunning)
  stand.alive.mockReturnValueOnce(false)
  await expectSampleRefusal(changeSampleCourse(true, [], stand), notRunning)
  stand.find.mockReturnValueOnce({ pid: 123 })
  await expectSampleRefusal(changeSampleCourse(true, [], stand), noFixture)
  stand.find.mockReturnValueOnce({ pid: 123, sampleRun: '../other' })
  await expectSampleRefusal(changeSampleCourse(true, [], stand), noFixture)
  expect(stand.owns).not.toHaveBeenCalled()
  expect(stand.send).not.toHaveBeenCalled()
})

test('an unconfirmed reply or failed handoff never causes another send', async () => {
  const stand = substituteStand()
  stand.send
    .mockResolvedValueOnce('foreign response')
    .mockRejectedValueOnce(new Error('foreign detail'))
  await expectSampleRefusal(changeSampleCourse(true, [], stand), unconfirmed)
  expect(stand.send).toHaveBeenCalledExactlyOnceWith(run)
  await expectSampleRefusal(changeSampleCourse(true, [], stand), unconfirmed)
  expect(stand.send.mock.calls).toEqual([[run], [run]])
})

test('an already-changed acknowledgement reports that no write was dispatched', async () => {
  const stand = substituteStand()
  stand.send.mockResolvedValueOnce('already-changed')
  await expect(changeSampleCourse(true, [], stand)).resolves.toBe(
    'Sample course was already changed; no write dispatched.',
  )
  expect(stand.send).toHaveBeenCalledExactlyOnceWith(run)
})

test.each([
  ['already-requested', 'A sample change was already requested on this start.'],
  ['refused', 'The sample fixture refused the change.'],
])('a %s acknowledgement keeps its typed refusal without replay', async (reply, message) => {
  const stand = substituteStand()
  stand.send.mockResolvedValueOnce(reply)
  await expectSampleRefusal(changeSampleCourse(true, [], stand), message)
  expect(stand.send).toHaveBeenCalledExactlyOnceWith(run)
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
          /**
           * Project the revised text and version only for the selected sample. Keep the other
           * courses readable and unchanged so command verification cannot accept a broad rewrite.
           * @param id - Course identity the command asks to read back.
           * @returns Fixture readback at the observed version, or a missing-course result.
           */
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
      const retire = deliverSampleRequest(directory, run, 'retire-reread-source')
      const publish = deliverSampleRequest(directory, run, 'publish-reread-edition')
      await expect(Promise.all([retire, publish])).resolves.toEqual(['refused', 'refused'])
      await expectSampleRefusal(
        changeSampleCourse(true, [], stand),
        'A sample change was already requested on this start.',
      )
      dispose?.()
      expect(publishCourseContent).toHaveBeenCalledTimes(1)
      expect(publishCourseContent.mock.calls[0]?.[0].courseId).toBe(
        'f5b0d12e-bc67-4a81-b800-000000000001',
      )
      expect(publishCourseContent.mock.calls[0]?.[1]?.aborted).toBe(true)
      await expectSampleRefusal(changeSampleCourse(true, [], stand), unconfirmed)
    } finally {
      dispose?.()
      vi.unstubAllEnvs()
      await rm(root, { recursive: true, force: true })
    }
  },
)

test.skipIf(process.platform !== 'linux')(
  'the private reread handoff selects only the two declared writer callbacks',
  async () => {
    const directory = await mkdtemp(join(tmpdir(), 's-'))
    const lifetime = new AbortController()
    const retire = vi.fn<(signal: AbortSignal) => Promise<'source-retired'>>()
    const publish = vi.fn<(signal: AbortSignal) => Promise<'edition-published'>>()
    retire.mockResolvedValue('source-retired')
    publish.mockResolvedValue('edition-published')
    const endpoint = sampleEndpoint(directory, run)
    try {
      await listenSampleCommand(
        endpoint,
        {
          'retire-reread-source': retire,
          'publish-reread-edition': publish,
        },
        lifetime,
      )
      await expect(deliverSampleRequest(directory, run)).resolves.toBe('refused')
      await expect(sendRawFrame(endpoint, 'retire-reread-source\nkey=value')).resolves.toBe('')
      expect(retire).not.toHaveBeenCalled()
      expect(publish).not.toHaveBeenCalled()

      await expect(deliverSampleRequest(directory, run, 'retire-reread-source')).resolves.toBe(
        'source-retired',
      )
      expect(publish).not.toHaveBeenCalled()
      await expect(deliverSampleRequest(directory, run, 'publish-reread-edition')).resolves.toBe(
        'edition-published',
      )
      expect(retire).toHaveBeenCalledExactlyOnceWith(lifetime.signal)
      expect(publish).toHaveBeenCalledExactlyOnceWith(lifetime.signal)
    } finally {
      lifetime.abort()
      await rm(directory, { recursive: true, force: true })
    }
  },
)

function sendRawFrame(endpoint: string, frame: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = createConnection(endpoint)
    let reply = ''
    socket.setEncoding('utf8').on('data', (part: string) => {
      reply += part
    })
    socket.once('connect', () => socket.end(frame))
    socket.once('error', reject)
    socket.once('end', () => {
      resolve(reply)
    })
  })
}
