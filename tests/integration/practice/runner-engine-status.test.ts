import { mkdtempDisposable } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'

import { expect, test, vi } from 'vitest'

import { readEngineStatus } from '../../../packages/learn/src/host/practice/service/runner/engine-status.ts'
import { startRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/local-server.ts'
import { shippedRunnerProfiles } from '../../../packages/learn/src/host/practice/service/runner/runner-profiles.ts'
import { ISOLATION_LIMITS } from '../../../packages/learn/src/host/practice/service/runner/status-contract.ts'
import { getStatus } from '../../../packages/learn/src/host/practice/service/runner-client.ts'

const token = Buffer.alloc(32, 4).toString('base64url')
const engine = { OSType: 'linux', Architecture: 'x86_64', ServerVersion: '29.1.3', Images: 0 }

test('IPC distinguishes an empty available Engine from a verified setup without pulling or probing', async () => {
  const info = { ...engine }
  const callDocker = vi.fn(() => Promise.resolve(JSON.stringify(info)))
  let verified = false
  const proof = {
    engineVersion: '29.1.3',
    serverVersion: '0.1.0',
    verifiedAt: '2026-12-24T10:00:00.000Z',
    checks: ISOLATION_LIMITS.map((limit) => ({ limit, passed: true })),
  }
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const { server } = await startRunnerServer(home.path, Readable.from([token]), () =>
    readEngineStatus({
      serverVersion: '0.1.0',
      callDocker,
      readProof: () => (verified ? proof : null),
      host: { platform: 'linux', arch: 'x64' },
    }),
  )
  await using listener = server
  const address = listener.address()
  const readStatus = () => getStatus(typeof address === 'string' ? address : '', token)
  const empty = await readStatus()
  expect(empty.docker).toEqual({ available: true, engineVersion: '29.1.3', reason: null })
  expect(empty.isolationVerifiedAt).toBeNull()
  expect(empty.profiles).toEqual([])
  expect(callDocker.mock.calls).toEqual([['docker', ['info', '--format', expect.any(String)]]])
  verified = true
  expect((await readStatus()).isolationVerifiedAt).toBe('2026-12-24T10:00:00.000Z')
  for (const change of [{ ServerVersion: '29.2.0' }, { Architecture: 'aarch64' }]) {
    Object.assign(info, engine, change)
    const status = await readStatus()
    expect([status.docker.available, status.isolationVerifiedAt]).toEqual([true, null])
  }
  Object.assign(info, engine)
  proof.checks[0] = { limit: 'network', passed: false }
  expect((await readStatus()).isolationVerifiedAt).toBeNull()
  info.OSType = 'windows'
  expect((await readStatus()).docker.available).toBe(false)
  callDocker.mockRejectedValueOnce(new Error('Synthetic Docker failure'))
  expect((await readStatus()).docker).toMatchObject({ available: false, engineVersion: null })
  callDocker.mockResolvedValueOnce('{}').mockResolvedValueOnce('{"OSType":"linux"}')
  expect((await readStatus()).docker.available).toBe(false)
  expect((await readStatus()).docker.engineVersion).toBeNull()
})

test('only the three measured upstream pins and their baselines are shipped', () => {
  const host = { platform: 'linux', arch: 'x64' } as const
  const pins = shippedRunnerProfiles('linux', 'x86_64', host)
  const expected = [
    ['python', 'sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5'],
    ['go', 'sha256:48300a2a3e67faff11b204a21eacafc0910fdeb38e76135e287880dc0a4cd565'],
    ['typescript', 'sha256:a9381217f0a91d894d0befd48bb4abcd206998d671496ff01e0d311e414c57a4'],
  ] as const
  expect(pins.map(({ image }) => image)).toEqual(
    expected.map(([language, digest]) => `exercism/${language}-test-runner@${digest}`),
  )
  expect(pins.map(({ user, env }) => [user, env])).toEqual([
    ['65534:65534', { HOME: '/tmp' }],
    ['1000:1000', { HOME: '/tmp', GOCACHE: '/home/appuser/.cache/go-build', GODEBUG: 'goindex=0' }],
    ['65534:65534', { HOME: '/tmp', NODE_OPTIONS: '--max-old-space-size=4096' }],
  ])
  const limits = pins.map(({ limits: l }) => [l.timeMs, l.memoryBytes, l.diskBytes, l.reportBytes])
  expect(limits).toEqual([
    [15_000, 536_870_912, 620_756_992, 2_048],
    [20_000, 1_073_741_824, 620_756_992, 1_048_576],
    [40_000, 1_073_741_824, 956_301_312, 8_192],
  ])
  expect(pins.map(({ architecture, emulated }) => [architecture, emulated])).toEqual(
    Array.from({ length: 3 }, () => ['amd64', false]),
  )
  expect(shippedRunnerProfiles('linux', 'aarch64', host)).toEqual([])
  expect(shippedRunnerProfiles('linux', 'x86_64', { ...host, platform: 'darwin' })).toEqual([])
})
