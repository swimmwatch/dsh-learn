import assert from 'node:assert/strict'
import type { SpawnSyncReturns } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

import { test, vi } from 'vitest'

import {
  assertComposedConfig,
  installGateway,
  prepareModel,
  readCandidate,
  standFailureMessage,
  systemctlOrThrow,
  waitReady,
} from '../../scripts/stand.ts'
import { copyGatewayKey } from '../../scripts/stand/model.ts'

const { childResult } = vi.hoisted(() => ({
  childResult: vi.fn<() => SpawnSyncReturns<string>>(),
}))
vi.mock('node:child_process', () => ({ spawnSync: childResult }))
vi.mock('node:fs', () => ({
  existsSync: vi.fn(() => false),
  readFileSync: vi.fn(() => 'records: {dt-gateway/gateway-key: {kind: api-key, key: fake-key}}'),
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

test('rejects candidate archives without displaying filesystem or package checker details', () => {
  const loadCandidate = () => readCandidate(archivePath)
  vi.mocked(readFileSync).mockImplementationOnce(() => {
    throw writeError('ENOENT')
  })
  assert.throws(loadCandidate, { message: 'the archive is not installable' })
  vi.mocked(readFileSync).mockReturnValueOnce(Buffer.from('inert archive input'))
  assert.throws(loadCandidate, { message: 'the archive is not installable' })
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

test('preserves the sample no-replay instruction only at its matching boundary', () => {
  const noReplay = 'No confirmed sample response. Verify the course before another request.'
  assert.equal(standFailureMessage(new Error(noReplay), 'change'), noReplay)
  assert.equal(standFailureMessage(new Error(noReplay)), 'the stand operation failed unexpectedly')
  assert.equal(
    standFailureMessage(new Error(`${noReplay} ${privatePath}`), 'change'),
    'the stand operation failed unexpectedly',
  )
  const sampleOption = '--with-sample-course is only for a disposable start'
  assert.equal(standFailureMessage(new Error(sampleOption), 'option'), sampleOption)
})

test('projects a safe model refusal through the CLI failure boundary', () => {
  vi.mocked(readFileSync).mockReturnValueOnce('sentinel-private-invalid-json')
  assert.throws(prepareModel, (error) => {
    assert.equal(standFailureMessage(error), 'the owner web profile manifest is not valid JSON')
    return true
  })
})
