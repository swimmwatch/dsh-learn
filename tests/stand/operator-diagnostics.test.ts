import assert from 'node:assert/strict'
import type { SpawnSyncReturns } from 'node:child_process'
import { existsSync, lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, Server } from 'node:net'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { test, vi } from 'vitest'

import { packageProblems, readArchive } from '../../scripts/package-check/archive.ts'
import {
  assertComposedConfig,
  assertDsl85FreshProfile,
  installGateway,
  packCandidate,
  prepareModel,
  standFailureMessage,
  start,
  systemctlOrThrow,
  waitReady,
} from '../../scripts/stand.ts'
import { copyGatewayKey } from '../../scripts/stand/model.ts'
import { sampleCourseArguments } from '../../scripts/stand/sample-course.ts'
import { changeSampleCourse } from '../../scripts/stand/sample-course-command.ts'

const { childResult, missingFixturePath } = vi.hoisted(() => ({
  childResult: vi.fn<(command: string, args: string[]) => SpawnSyncReturns<string>>(),
  missingFixturePath: (): never => {
    throw Object.assign(new Error('missing fixture path'), { code: 'ENOENT' })
  },
}))
vi.mock('node:child_process', () => ({ spawnSync: childResult }))
vi.mock('node:net', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:net')>()
  return { ...actual, createServer: vi.fn(actual.createServer) }
})
vi.mock('node:fs', () => ({
  existsSync: vi.fn(() => false),
  lstatSync: vi.fn(missingFixturePath),
  mkdirSync: vi.fn(),
  readFileSync: vi.fn(() => 'records: {dt-gateway/gateway-key: {kind: api-key, key: fake-key}}'),
  rmSync: vi.fn(),
  writeFileSync: vi.fn(),
}))
vi.mock('../../scripts/package-check/archive.ts', () => ({
  readArchive: vi.fn(() => new Map<string, Buffer>()),
  packageProblems: vi.fn(() => ['sentinel-archive-member']),
}))

const privatePath = '/fixture/private/sentinel-external-file'
const writeError = (code: string) => Object.assign(new Error(`EEXIST: ${privatePath}`), { code })

const writeRefusal =
  'could not create the stand credentials file; check that the stand can write to its home'

test.skipIf(process.platform !== 'linux')(
  'native reading refuses prior data before namespace, installation or model setup',
  async () => {
    const { statSync } = await vi.importActual<typeof import('node:fs')>('node:fs')
    const occupied = statSync(fileURLToPath(new URL('.', import.meta.url)))
    const stat = vi.mocked(lstatSync).mockImplementation((path) => {
      if (typeof path === 'string' && path.endsWith('dsh-home')) return occupied
      return missingFixturePath()
    })
    const read = vi.mocked(readFileSync).mockClear()
    childResult.mockClear()
    vi.stubEnv('DSH_LEARN_STEP6_CONTINUE_READING', 'russian-design-batch')
    vi.stubEnv('DSH_LEARN_DESIGN_READING_WITNESS', 'native-material-only')
    vi.stubEnv('DSH_LEARN_RUSSIAN_DESIGN_PORT', '43180')
    const sample = sampleCourseArguments(
      join('fixture'),
      'start',
      ['--with-sample-course=russian-reading'],
      true,
    )
    try {
      await assert.rejects(start(43180, false, sample), {
        message: 'The native reading witness requires a fresh disposable profile',
      })
      await assert.rejects(start(43180, true, sample), {
        message: 'The native reading witness requires the owned 43180 sample without a model',
      })
      await assert.rejects(start(43186, false, sample), {
        message: 'The native reading witness requires the owned 43180 sample without a model',
      })
      assert.deepEqual(childResult.mock.calls, [])
      assert.deepEqual(read.mock.calls, [])
    } finally {
      stat.mockReset()
      vi.unstubAllEnvs()
    }
  },
)

test('the DSL-85 fixture refuses prior credential or model installation metadata', () => {
  const home = join('fixture', 'dsl85', 'dsh-home')
  for (const entry of [
    join(home, '.credentials.yaml'),
    join(home, 'profiles', 'web', 'node_modules', '@doubletapp', 'dsh-dt-gateway'),
  ]) {
    assert.throws(
      () => {
        assertDsl85FreshProfile(home, (path) => path === entry)
      },
      { message: 'The DSL-85 sample requires a fresh disposable profile' },
    )
  }
  assert.doesNotThrow(() => {
    assertDsl85FreshProfile(home, () => false)
  })
})

test.each<[string, Error, string]>([
  ['access denied', writeError('EACCES'), writeRefusal],
  ['directory missing', writeError('ENOENT'), writeRefusal],
  ['untyped EEXIST', new Error(`EEXIST: ${privatePath}`), writeRefusal],
  [
    'typed EEXIST without matching prose',
    Object.assign(new Error(privatePath), { code: 'EEXIST' }),
    'the stand already has a credentials file; reset the stand first',
  ],
])('reports the credential write outcome: %s', (_, failure, expected) => {
  vi.mocked(writeFileSync).mockImplementationOnce(() => {
    throw failure
  })
  assert.throws(
    () => {
      copyGatewayKey('synthetic-source', privatePath)
    },
    { message: expected },
  )
})

const archivePath = `${privatePath}.tgz`
const installModelFixture = () => {
  installGateway(archivePath)
}

test('reports the missing model archive without printing its external path', () => {
  vi.mocked(readFileSync).mockReturnValueOnce(
    JSON.stringify({ dependencies: { '@doubletapp/dsh-dt-gateway': `file:${archivePath}` } }),
  )
  assert.throws(prepareModel, {
    message: 'the Gateway plugin archive is missing; check the owner web profile installation',
  })
})

test('refuses an unreadable model profile without quoting the filesystem error', () => {
  vi.mocked(readFileSync).mockImplementationOnce(() => {
    throw writeError('EACCES')
  })
  assert.throws(prepareModel, { message: 'could not read the owner web profile manifest' })
})

test('refuses a malformed model profile without quoting the document', () => {
  vi.mocked(readFileSync).mockReturnValueOnce('sentinel-private-invalid-json')
  assert.throws(prepareModel, { message: 'the owner web profile manifest is not valid JSON' })
})

test('refuses unreadable source credentials without quoting the filesystem error', () => {
  vi.mocked(readFileSync).mockImplementationOnce(() => {
    throw writeError('EACCES')
  })
  assert.throws(
    () => {
      copyGatewayKey(privatePath, 'synthetic-destination')
    },
    {
      message: 'could not read the owner credentials file',
    },
  )
})

const failedChild: SpawnSyncReturns<string> = {
  status: 27,
  stdout: 'sentinel-fake-credential sentinel-fake-launch-address',
  stderr: 'sentinel-child-stderr',
  signal: null,
  pid: 4321,
  output: [],
}

test(
  'disposable start refuses unavailable namespace support before invoking DSH or reading model data',
  {
    skip: process.platform !== 'linux',
  },
  async () => {
    childResult.mockClear().mockReturnValueOnce(failedChild)
    const read = vi.mocked(readFileSync).mockClear()
    try {
      await assert.rejects(start(43182, true), {
        message: 'the Linux disposable stand needs unprivileged Bubblewrap PID isolation',
      })
      assert.deepEqual(childResult.mock.calls, [])
      assert.deepEqual(read.mock.calls, [])
    } finally {
      childResult.mockReset()
    }
  },
)

test.skipIf(process.platform !== 'linux').each([
  { executable: '/usr/bin/setpriv', uid: 1201, mode: 0o100755 },
  { executable: '/usr/bin/setpriv', uid: 0, mode: 0o104755 },
  { executable: '/usr/bin/bwrap', uid: 1201, mode: 0o100755 },
  { executable: '/usr/bin/bwrap', uid: 0, mode: 0o100775 },
])(
  'disposable start refuses an untrusted executable at $executable before dispatch',
  async (entry) => {
    const { statSync } = await vi.importActual<typeof import('node:fs')>('node:fs')
    const info = statSync(fileURLToPath(import.meta.url))
    const trusted = Object.assign(info, { uid: 0, mode: 0o100755 })
    const untrusted = Object.assign(statSync(fileURLToPath(import.meta.url)), {
      uid: entry.uid,
      mode: entry.mode,
    })
    using uid = vi.spyOn(process, 'getuid').mockReturnValue(1201)
    const stat = vi.mocked(lstatSync)
    stat.mockImplementation((path) => {
      if (path === entry.executable) return untrusted
      if (path === '/usr/bin/bwrap' || path === '/usr/bin/setpriv') return trusted
      return missingFixturePath()
    })
    childResult.mockClear()
    try {
      await assert.rejects(start(43182, true), {
        message: 'the Linux disposable stand needs unprivileged Bubblewrap PID isolation',
      })
      assert.equal(uid.mock.calls.length, 1)
      assert.deepEqual(childResult.mock.calls, [])
    } finally {
      stat.mockReset()
    }
  },
)

test(
  'disposable start checks the reserved port before model setup or install',
  {
    skip: process.platform !== 'linux',
  },
  async () => {
    const { statSync } = await vi.importActual<typeof import('node:fs')>('node:fs')
    const executable = Object.assign(statSync(fileURLToPath(import.meta.url)), {
      uid: 0,
      mode: 0o100755,
    })
    using uid = vi.spyOn(process, 'getuid').mockReturnValue(1201)
    const stat = vi.mocked(lstatSync)
    stat.mockImplementation((path) => {
      if (path === '/usr/bin/bwrap' || path === '/usr/bin/setpriv') return executable
      return missingFixturePath()
    })
    childResult.mockClear().mockReturnValueOnce({
      ...failedChild,
      status: 0,
      output: [null, null, '', '{"child-pid": 1202}'],
    })
    const share = new Server()
    using listen = vi.spyOn(share, 'listen').mockImplementation(() => {
      share.emit('error', writeError('EADDRINUSE'))
      return share
    })
    vi.mocked(createServer).mockReturnValueOnce(share)
    const read = vi.mocked(readFileSync).mockClear()
    try {
      await assert.rejects(start(43182, true), { message: 'port 43182 still in use' })
      assert.equal(listen.mock.calls.length, 1)
      const call = listen.mock.calls[0]
      assert.ok(call)
      assert.equal(call[0], 43182)
      assert.equal(call[1], '127.0.0.1')
      assert.equal(uid.mock.calls.length, 1)
      assert.equal(childResult.mock.calls.length, 1, 'only the namespace capability probe can run')
      const probe = childResult.mock.calls[0]
      assert.ok(probe)
      assert.equal(probe[0], '/usr/bin/setpriv')
      assert.deepEqual(probe[1].slice(0, 8), [
        '--no-new-privs',
        '--',
        '/usr/bin/bwrap',
        '--unshare-pid',
        '--as-pid-1',
        '--new-session',
        '--cap-drop',
        'ALL',
      ])
      assert.deepEqual(read.mock.calls, [])
    } finally {
      stat.mockReset()
      childResult.mockReset()
    }
  },
)

test.each<[string, SpawnSyncReturns<string>, string]>([
  ['stderr present', failedChild, 'exit 27'],
  ['only stdout present', { ...failedChild, stderr: '' }, 'exit 27'],
  ['interrupted', { ...failedChild, status: null, signal: 'SIGTERM' }, 'did not exit normally'],
  [
    'native error',
    { ...failedChild, status: 0, error: writeError('ENOBUFS') },
    'could not run the command',
  ],
])(
  'reports Gateway install failure without echoing child diagnostics: %s',
  (_, result, expected) => {
    vi.mocked(readFileSync).mockReturnValueOnce('packages: [.]')
    childResult.mockReturnValueOnce(result)
    assert.throws(installModelFixture, {
      message: `installing the Gateway plugin failed (${expected})`,
    })
  },
)

test('refuses a native launch error without quoting its metadata', () => {
  vi.mocked(readFileSync).mockReturnValueOnce('packages: [.]')
  childResult.mockImplementationOnce(() => {
    throw writeError('EINVAL')
  })
  assert.throws(installModelFixture, {
    message: 'installing the Gateway plugin failed (could not run the command)',
  })
})

test('refuses a Gateway settings write without quoting the filesystem error', () => {
  vi.mocked(readFileSync).mockReturnValueOnce('packages: [.]')
  vi.mocked(writeFileSync).mockImplementationOnce(() => {
    throw writeError('EACCES')
  })
  assert.throws(installModelFixture, {
    message: 'could not prepare Gateway dependency settings in the stand profile',
  })
})

test('refuses unverifiable installed Gateway versions without quoting the manifest', () => {
  vi.mocked(readFileSync)
    .mockReturnValueOnce('packages: [.]')
    .mockReturnValueOnce('sentinel-private-invalid-json')
  childResult.mockReturnValueOnce({ ...failedChild, status: 0 })
  assert.throws(installModelFixture, {
    message: 'could not verify the installed Gateway plugin versions',
  })
})

test.each(['ENOENT', 'EACCES'])('rejects the supplied archive at its first read: %s', (code) => {
  const read = vi.mocked(readFileSync).mockClear()
  const write = vi.mocked(writeFileSync).mockClear()
  read.mockImplementationOnce(() => {
    throw writeError(code)
  })
  assert.throws(
    () => packCandidate(archivePath),
    (error) => {
      assert.equal(standFailureMessage(error), 'the archive is not installable')
      return true
    },
  )
  assert.deepEqual(read.mock.calls, [[archivePath]])
  assert.deepEqual(write.mock.calls, [])
})

test('rejects candidate archives without displaying package checker details', () => {
  vi.mocked(readFileSync).mockReturnValueOnce(Buffer.from('inert archive input'))
  assert.throws(() => packCandidate(archivePath), { message: 'the archive is not installable' })
})

test('checks and copies the same supplied bytes before verifying the stored archive', () => {
  const bytes = Buffer.from('inert archive input')
  const files = new Map([['package.json', Buffer.from('{"name":"fixture-package"}')]])
  const read = vi.mocked(readFileSync).mockClear()
  const parse = vi.mocked(readArchive).mockClear()
  const write = vi.mocked(writeFileSync).mockClear()
  read.mockReturnValueOnce(bytes).mockReturnValueOnce(bytes)
  parse.mockReturnValueOnce(files).mockReturnValueOnce(files)
  vi.mocked(packageProblems).mockReturnValueOnce([]).mockReturnValueOnce([])

  const candidate = packCandidate(archivePath)
  assert(candidate.path.endsWith('fixture-package-4c5117e992cb.tgz'))
  assert.deepEqual(read.mock.calls, [[archivePath], [candidate.path]])
  assert.deepEqual(parse.mock.calls, [[bytes], [bytes]])
  assert.deepEqual(write.mock.calls, [[candidate.path, bytes, { mode: 0o600 }]])
  assert.equal(candidate.name, 'fixture-package')
  assert.deepEqual(candidate.files, files)
})

test('rejects composed configuration without quoting matching child output', () => {
  assert.throws(
    () => {
      assertComposedConfig(`entry: ${archivePath} sentinel-private-config`, [privatePath])
    },
    { message: 'composed configuration reaches a forbidden root' },
  )
})

test('reports inactive startup without forwarding the child warning', async () => {
  vi.mocked(existsSync).mockReturnValueOnce(true)
  vi.mocked(readFileSync)
    .mockReturnValueOnce(privatePath)
    .mockReturnValueOnce(
      `dsh web: http://stand.invalid/\ndsh: warning: ${privatePath} did not activate sentinel-private-config\n`,
    )
  await assert.rejects(waitReady({ running: () => true, pause: () => Promise.resolve() }), {
    message: 'unhealthy start: a DSH entry did not activate',
  })
})

test.each([
  { running: false, message: 'dsh exited during startup' },
  { running: true, message: 'dsh did not report readiness' },
])('keeps bounded startup reason: $message', async ({ running, message }) => {
  await assert.rejects(waitReady({ running: () => running, pause: () => Promise.resolve() }), {
    message,
  })
})

test('formats a lasting service failure without quoting the command or child data', () => {
  childResult.mockReturnValueOnce(failedChild)
  assert.throws(
    () => {
      systemctlOrThrow('starting the lasting stand', 'start', archivePath)
    },
    { message: 'starting the lasting stand failed (exit 27)' },
  )
})

test('reports a fixed message for unforeseen native or non-Error failures', () => {
  for (const error of [writeError('EACCES'), 'sentinel-string-failure']) {
    assert.equal(standFailureMessage(error), 'the stand operation failed unexpectedly')
  }
})

test('projects the sample owner’s read-before-retry guidance after an unknown acknowledgement', async () => {
  const sampleRun = '2d60dd4b-7f6a-4b13-88fd-000000000001'
  const send = vi.fn<(run: string) => Promise<string>>().mockRejectedValue(writeError('EIO'))
  await assert.rejects(
    changeSampleCourse(true, [], {
      find: () => ({ pid: 123, sampleRun }),
      alive: (pid) => pid === 123,
      owns: (pid, run) => pid === 123 && run === sampleRun,
      send,
    }),
    (error) => {
      assert.equal(
        standFailureMessage(error),
        'No confirmed sample response. Verify the course before another request.',
      )
      return true
    },
  )
  assert.deepEqual(send.mock.calls, [[sampleRun]])
})

test('projects the actual sample option refusal but not the same prose from an untrusted error', () => {
  const expected = '--with-sample-course is only for a disposable start'
  assert.throws(
    () => sampleCourseArguments('synthetic-checkout', 'start', ['--with-sample-course'], false),
    (error) => {
      assert.equal(standFailureMessage(error), expected)
      return true
    },
  )
  for (const error of [new Error(expected), new Error(`${expected} ${privatePath}`)]) {
    assert.equal(standFailureMessage(error), 'the stand operation failed unexpectedly')
  }
})

test('projects a safe model refusal through the CLI failure boundary', () => {
  vi.mocked(readFileSync).mockReturnValueOnce('sentinel-private-invalid-json')
  assert.throws(prepareModel, (error) => {
    assert.equal(standFailureMessage(error), 'the owner web profile manifest is not valid JSON')
    return true
  })
})
