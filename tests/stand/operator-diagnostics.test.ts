import assert from 'node:assert/strict'
import type { SpawnSyncReturns } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

import { test, vi } from 'vitest'

import { installGateway, prepareModel } from '../../scripts/stand.ts'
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

const privatePath = '/fixture/private/sentinel-external-file'
const writeError = (code: string) => Object.assign(new Error(`EEXIST: ${privatePath}`), { code })

test.each<[string, Error]>([
  ['access denied', writeError('EACCES')],
  ['directory missing', writeError('ENOENT')],
  ['untyped EEXIST', new Error(`EEXIST: ${privatePath}`)],
])('refuses a credential write without a typed collision: %s', (_, failure) => {
  vi.mocked(writeFileSync).mockImplementationOnce(() => {
    throw failure
  })
  assert.throws(() => copyGatewayKey('synthetic-source', privatePath), {
    message:
      'could not create the stand credentials file; check that the stand can write to its home',
  })
})

const archivePath = `${privatePath}.tgz`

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
  assert.throws(() => copyGatewayKey(privatePath, 'synthetic-destination'), {
    message: 'could not read the owner credentials file',
  })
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
    assert.throws(() => installGateway(archivePath), {
      message: `installing the Gateway plugin failed (${expected})`,
    })
  },
)

test('refuses a native launch error without quoting its metadata', () => {
  vi.mocked(readFileSync).mockReturnValueOnce('packages: [.]')
  childResult.mockImplementationOnce(() => {
    throw writeError('EINVAL')
  })
  assert.throws(() => installGateway(archivePath), {
    message: 'installing the Gateway plugin failed (could not run the command)',
  })
})

test('refuses a Gateway settings write without quoting the filesystem error', () => {
  vi.mocked(readFileSync).mockReturnValueOnce('packages: [.]')
  vi.mocked(writeFileSync).mockImplementationOnce(() => {
    throw writeError('EACCES')
  })
  assert.throws(() => installGateway(archivePath), {
    message: 'could not prepare Gateway dependency settings in the stand profile',
  })
})

test('refuses unverifiable installed Gateway versions without quoting the manifest', () => {
  vi.mocked(readFileSync)
    .mockReturnValueOnce('packages: [.]')
    .mockReturnValueOnce('sentinel-private-invalid-json')
  childResult.mockReturnValueOnce({ ...failedChild, status: 0 })
  assert.throws(() => installGateway(archivePath), {
    message: 'could not verify the installed Gateway plugin versions',
  })
})
