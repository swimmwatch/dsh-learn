import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  mkdir,
  mkdtempDisposable,
  readdir,
  readFile,
  rename,
  stat,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Readable, Writable } from 'node:stream'

import { expect, test, vi } from 'vitest'

import {
  readRunnerToken,
  sendRunnerToken,
} from '../../../packages/learn/src/host/practice/service/runner/private-handoff.ts'
import { issueRunnerToken } from '../../../packages/learn/src/host/practice/service/runner/runner-credentials.ts'
import { prepareRunnerSocket } from '../../../packages/learn/src/host/practice/service/runner/socket-address.ts'

const longHome = join(tmpdir(), 'é'.repeat(50))
const credentialKey = (scope: string, id: string) => `${scope}/${id}`
const windows = process.platform === 'win32'

test.skipIf(windows)('owns and disposes a short private fallback', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'rh-'))
  const socket = await prepareRunnerSocket(longHome, process.platform, temp.path)
  const directory = dirname(socket.path)
  expect(dirname(directory)).toBe(temp.path)
  expect(await readdir(temp.path)).toEqual([expect.stringMatching(/^dsh-learn-[\w-]{8}$/u)])
  expect((await stat(directory)).mode & 0o777).toBe(0o700)
  expect(Buffer.byteLength(socket.path)).toBeLessThanOrEqual(100)
  await socket[Symbol.asyncDispose]()
  await socket[Symbol.asyncDispose]()
  await expect(stat(directory)).rejects.toMatchObject({ code: 'ENOENT' })
})

test.skipIf(windows)('disposes only the owned directory after failed startup', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'rh-'))
  const sibling = join(temp.path, 'dsh-learn-unowned1')
  await mkdir(sibling)
  await expect(async () => {
    await using socket = await prepareRunnerSocket(longHome, process.platform, temp.path)
    expect(dirname(socket.path)).not.toBe(sibling)
    throw new Error('Simulated startup failure')
  }).rejects.toThrow('Simulated startup failure')
  expect(await readdir(temp.path)).toEqual(['dsh-learn-unowned1'])
})

test.skipIf(windows)('preserves replacements and unrelated contents', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'rh-'))
  const socket = await prepareRunnerSocket(temp.path)
  const directory = dirname(socket.path)
  expect(dirname(directory)).toBe(temp.path)
  await writeFile(socket.path, 'not a socket')
  await expect(socket[Symbol.asyncDispose]()).rejects.toThrow('Runner socket cleanup failed')
  expect(await readFile(socket.path, 'utf8')).toBe('not a socket')

  await rename(directory, join(temp.path, 'moved'))
  await mkdir(directory)
  await socket[Symbol.asyncDispose]()
  expect((await stat(directory)).isDirectory()).toBe(true)
})

test('prepares and idempotently releases an owned Unix address without binding', async () => {
  // Use a short relative home so address selection is independent of CI's temp path.
  await using home = await mkdtempDisposable('rh-')
  await mkdir(join(home.path, 'unrelated'))
  await using socket = await prepareRunnerSocket(home.path, 'linux')
  const directory = dirname(socket.path)
  expect(dirname(directory)).toBe(home.path)
  expect(await readdir(directory)).toEqual([])
  await socket[Symbol.asyncDispose]()
  await expect(stat(directory)).rejects.toMatchObject({ code: 'ENOENT' })
  await socket[Symbol.asyncDispose]()
  expect(await readdir(home.path)).toEqual(['unrelated'])
})

test('rejects overlong Unix primary and fallback addresses without creating a directory', async () => {
  await using root = await mkdtempDisposable('rh-')
  const longRoot = join(root.path, 'é'.repeat(50))
  await mkdir(longRoot)

  await expect(prepareRunnerSocket(longRoot, 'linux', longRoot)).rejects.toThrow(
    /^Runner socket path too long$/u,
  )
  expect(await readdir(longRoot)).toEqual([])
})

test('preserves the Windows pipe address without creating a Unix fallback', async () => {
  await using fallback = await mkdtempDisposable('rh-')
  await using pipe = await prepareRunnerSocket(longHome, 'win32', fallback.path)
  expect(pipe.path).toMatch(/^\\\\\.\\pipe\\dsh-learn-[\w-]{8}$/u)
  expect(await readdir(fallback.path)).toEqual([])
})

test('rotates a fake native record and hands a token to the child only by descriptor 3', async () => {
  const modifyRecord = vi.fn(async (_key: string, mutate: () => Promise<unknown>) => mutate())
  const credentials = { modifyRecord }
  const first = await issueRunnerToken(credentials, credentialKey)
  const token = await issueRunnerToken(credentials, credentialKey)
  expect(token).not.toBe(first)
  for (const [i, value] of [first, token].entries()) {
    expect(value).toMatch(/^[\w-]{43}$/u)
    expect(Buffer.from(value, 'base64url')).toHaveLength(32)
    expect(modifyRecord.mock.calls[i]?.[0]).toBe('dsh-learn/runner-token')
    await expect(modifyRecord.mock.results[i]?.value).resolves.toEqual({
      kind: 'grant',
      payload: { token: value },
    })
  }
  const receiver = new URL(
    '../../../packages/learn/src/host/practice/service/runner/private-handoff.ts',
    import.meta.url,
  )
  const digest = createHash('sha256').update(token).digest('hex')
  const script = `
    import { createHash } from 'node:crypto'
    import { createReadStream } from 'node:fs'
    import { readRunnerToken } from ${JSON.stringify(receiver.href)}
    const channel = createReadStream('', { fd: 3 })
    const token = await readRunnerToken(channel)
    const leaked = [...process.argv, ...Object.values(process.env)].some(value => value.includes(token))
    const digest = createHash('sha256').update(token).digest('hex')
    process.exitCode = channel.destroyed && !leaked && digest === ${JSON.stringify(digest)} ? 0 : 1
  `
  const child = spawn(process.execPath, ['--input-type=module', '--eval', script], {
    env: {},
    stdio: ['ignore', 'ignore', 'ignore', 'pipe'],
    timeout: 3_000,
  })
  const exit = new Promise<number | null>((resolve, reject) => {
    child.once('error', reject).once('close', resolve)
  })
  const [, code] = await Promise.all([sendRunnerToken(child, token), exit])
  expect(code).toBe(0)
  expect(child.stdio[3]).toMatchObject({ destroyed: true })
})

test('does not return a token when the native write does not complete', async () => {
  for (const modifyRecord of [
    () => Promise.resolve(undefined),
    () => Promise.reject(new Error('private provider details')),
  ]) {
    await expect(issueRunnerToken({ modifyRecord }, credentialKey)).rejects.toThrow(
      /^Runner credential unavailable$/u,
    )
  }
})

test('rejects missing, invalid, or failed inherited handoffs with a fixed diagnostic', async () => {
  const token = Buffer.alloc(32, 4).toString('base64url')
  const diagnostic = /^Invalid runner token handoff$/u
  await expect(sendRunnerToken({ stdio: [null, null, null, null, null] }, token)).rejects.toThrow(
    diagnostic,
  )

  const closed = new Writable().destroy()
  const badWrite = new Writable({
    write: (_chunk, _encoding, done) => {
      done(new Error('private pipe details'))
    },
  })
  const malformed = new Writable()
  for (const [pipe, value] of [
    [closed, token],
    [badWrite, token],
    [malformed, 'short'],
  ] as const) {
    await expect(sendRunnerToken({ stdio: [null, null, null, pipe, null] }, value)).rejects.toThrow(
      diagnostic,
    )
    expect(pipe.destroyed).toBe(true)
  }
  const badRead = new Readable({
    read() {
      this.destroy(new Error('private pipe details'))
    },
  })
  await expect(readRunnerToken(badRead)).rejects.toThrow(diagnostic)
  expect(badRead.destroyed).toBe(true)
})
