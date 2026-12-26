import {
  lstat,
  mkdir,
  mkdtempDisposable,
  readdir,
  readFile,
  rename,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { runnerChangeState } from '../../../packages/learn/src/host/practice/service/runner/change-state.ts'

vi.mock('node:fs/promises', async (original) => {
  const fs = await original<typeof import('node:fs/promises')>()
  return { ...fs, lstat: vi.fn(fs.lstat), rename: vi.fn(fs.rename) }
})

const tempHome = () => mkdtempDisposable(join(tmpdir(), 'runner-state-'))
const file = (home: string) => join(home, 'change-state.json')
const open = (home: string) => runnerChangeState(home, 'installation-a')
const empty = { changes: [], profiles: [], proof: null }
const envelope = { version: 1, installationId: 'installation-a', ...empty }
const anotherId = '00000000-0000-0000-0000-000000000001'
const running = {
  changeId: '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7c',
  request: { kind: 'install-profile', languageProfileId: 'python-3.13-r1' },
  state: 'running',
  step: 'control-runs',
  reason: null,
  controlRuns: [{ languageProfileId: 'python-3.13-r1', solution: 'correct', passed: true }],
}
const verifiedAt = '2026-01-02T03:04:05.000Z'
const profile = {
  languageProfileId: 'python-3.13-r1',
  state: 'ready',
  reason: null,
  verifiedAt,
  imageDigest: 'sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5',
  architecture: 'amd64',
  emulated: false,
  limits: {
    cpus: 1,
    diskBytes: 620_756_992,
    files: 41_000,
    memoryBytes: 536_870_912,
    outputBytes: 32_768,
    processes: 256,
    reportBytes: 2_048,
    timeMs: 15_000,
  },
}
const limits =
  'network user privileges filesystem docker-access time memory cpu processes disk files output report'
const proof = {
  engineVersion: '29.1.3',
  serverVersion: 'test',
  verifiedAt,
  checks: limits.split(' ').map((limit) => ({ limit, passed: true })),
}
const changes = (...values: unknown[]) => ({ ...envelope, changes: values })
const profiles = (...values: unknown[]) => ({ ...envelope, profiles: values })
const withProof = (value: unknown) => ({ ...envelope, proof: value })
const withLimit = (cpus: unknown) => profiles({ ...profile, limits: { ...profile.limits, cpus } })
const failure = { state: 'failed', step: null, reason: 'Runner operation failed' }
const error = { state: 'error', reason: 'control:wrong', verifiedAt: null }

test('creates only a confirmed reopenable record for this installation', async () => {
  await using home = await tempHome()
  const storage = open(home.path)
  await expect(storage.read()).resolves.toEqual({ status: 'missing' })
  await expect(storage.write(empty)).resolves.toBe('confirmed')
  await expect(open(home.path).read()).resolves.toEqual({ status: 'loaded', state: empty })
  const foreign = runnerChangeState(home.path, 'installation-b')
  await expect(foreign.read()).resolves.toEqual({ status: 'mismatched' })
  await expect(foreign.write(empty)).resolves.toBe('unconfirmed')
})

test('preserves interrupted and completed changes, completed profiles and Engine proof', async () => {
  await using home = await tempHome()
  const completed = { ...running, ...failure, changeId: anotherId }
  const failed = {
    ...profile,
    ...error,
    languageProfileId: 'go-1.27-r1',
    imageDigest: 'sha256:48300a2a3e67faff11b204a21eacafc0910fdeb38e76135e287880dc0a4cd565',
    limits: {
      ...profile.limits,
      memoryBytes: 1_073_741_824,
      reportBytes: 1_048_576,
      timeMs: 20_000,
    },
  }
  const state = { changes: [running, completed], profiles: [profile, failed], proof }
  await writeFile(file(home.path), JSON.stringify({ ...envelope, ...state }))
  const storage = open(home.path)
  const read = await storage.read()
  expect(read).toEqual({ status: 'loaded', state })
  if (read.status !== 'loaded') throw new Error('Expected validated state')
  await expect(storage.write(read.state)).resolves.toBe('confirmed')
  await expect(open(home.path).read()).resolves.toEqual(read)
})
test.each([
  42,
  { ...envelope, credential: 'not-for-storage' },
  { ...envelope, version: '1' },
  { ...envelope, installationId: '' },
  { ...envelope, changes: {} },
  changes(null),
  changes({ ...running, changeId: 1 }),
  changes({ ...running, changeId: 'bogus' }),
  changes({ ...running, step: 5 }),
  changes({ ...running, ...failure, reason: 'raw text' }),
  changes(running, running),
  changes(running, { ...running, changeId: anotherId }),
  profiles(null),
  profiles(profile, profile),
  profiles({ ...profile, architecture: '' }),
  profiles({ ...profile, emulated: 'false' }),
  profiles({ ...profile, imageDigest: 1 }),
  profiles({ ...profile, limits: {} }),
  withLimit('1'),
  withLimit(0),
  profiles({ ...profile, reason: 'raw text' }),
  profiles({ ...profile, state: 'removing' }),
  profiles({ ...profile, ...error, reason: 'raw text' }),
  profiles({ ...profile, ...error, verifiedAt }),
  withProof({}),
  withProof({ ...proof, verifiedAt: 'bad' }),
  withProof({ ...proof, checks: 1 }),
  withProof({ ...proof, checks: [] }),
  withProof({ ...proof, checks: [...proof.checks.slice(1), {}] }),
  withProof({ ...proof, checks: [...proof.checks.slice(1), { limit: 'network', passed: false }] }),
])('rejects invalid restart state %# without replacing it', async (value) => {
  await using home = await tempHome()
  const original = JSON.stringify(value)
  await writeFile(file(home.path), original)
  await expect(open(home.path).read()).resolves.toEqual({ status: 'invalid' })
  await expect(open(home.path).write(empty)).resolves.toBe('unconfirmed')
  await expect(readFile(file(home.path), 'utf8')).resolves.toBe(original)
})

test.each([
  ['unsupported', Buffer.from(JSON.stringify({ ...envelope, version: 2 }))],
  ['invalid', Buffer.from('{')],
  ['invalid', Buffer.from([255])],
  ['invalid', Buffer.alloc(1024 * 1024 + 1, 32)],
])('does not replace %s file bytes %#', async (status, bytes) => {
  await using home = await tempHome()
  await writeFile(file(home.path), bytes)
  await expect(open(home.path).read()).resolves.toEqual({ status })
  await expect(open(home.path).write(empty)).resolves.toBe('unconfirmed')
  expect((await readFile(file(home.path))).equals(bytes)).toBe(true)
})
test('distinguishes unreadable records and rejects them as write targets', async () => {
  await using home = await tempHome()
  await mkdir(file(home.path))
  await expect(open(home.path).read()).resolves.toEqual({ status: 'unreadable' })
  await expect(open(home.path).write(empty)).resolves.toBe('unconfirmed')
  const nonDirectory = join(home.path, 'not-a-directory')
  await writeFile(nonDirectory, '')
  await expect(open(nonDirectory).read()).resolves.toEqual({ status: 'unreadable' })
})
test('does not interpret a missing child lookup under a file as an empty runner store', async () => {
  await using home = await tempHome()
  const nonDirectory = join(home.path, 'not-a-directory')
  await writeFile(nonDirectory, 'owner data')
  const childMissing = Object.assign(new Error('Child state lookup failed'), { code: 'ENOENT' })
  vi.mocked(lstat).mockRejectedValueOnce(childMissing)
  await expect(open(nonDirectory).read()).resolves.toEqual({ status: 'unreadable' })
  vi.mocked(lstat).mockRejectedValueOnce(childMissing)
  await expect(open(nonDirectory).write(empty)).resolves.toBe('unconfirmed')
  await expect(readFile(nonDirectory, 'utf8')).resolves.toBe('owner data')
})
test('reports uncertainty if replacement fails or readback does not match', async () => {
  await using home = await tempHome()
  const storage = open(home.path)
  const original = JSON.stringify(envelope)
  await writeFile(file(home.path), original)
  vi.mocked(rename).mockRejectedValueOnce(new Error('Replacement failed'))
  await expect(storage.write(empty)).resolves.toBe('unconfirmed')
  await expect(readFile(file(home.path), 'utf8')).resolves.toBe(original)
  await expect(readdir(home.path)).resolves.toEqual(['change-state.json'])
  vi.mocked(rename).mockImplementationOnce(async (_source, target) => {
    await writeFile(target, '{}')
  })
  await expect(storage.write(empty)).resolves.toBe('unconfirmed')
  await expect(storage.read()).resolves.toEqual({ status: 'invalid' })
})
test('rejects oversized or invalid writes before creating a record', async () => {
  await using home = await tempHome()
  await expect(runnerChangeState(home.path, 'a'.repeat(1024 * 1024)).write(empty)).resolves.toBe(
    'unconfirmed',
  )
  await expect(runnerChangeState(home.path, '').write(empty)).resolves.toBe('unconfirmed')
  await expect(readdir(home.path)).resolves.toEqual([])
})
