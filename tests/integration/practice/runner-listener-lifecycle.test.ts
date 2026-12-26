import assert from 'node:assert/strict'
import { unlinkSync, writeFileSync } from 'node:fs'
import { mkdir, mkdtempDisposable, readdir, stat } from 'node:fs/promises'
import { Server } from 'node:http'
import { type ListenOptions, Server as NetServer } from 'node:net'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { Readable } from 'node:stream'

import { afterEach, expect, test, vi } from 'vitest'

import { startRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/local-server.ts'
import { getStatus } from '../../../packages/learn/src/host/practice/service/runner-client.ts'

const windows = process.platform === 'win32'
const status = {
  apiVersion: 1,
  serverVersion: 'test',
  docker: { available: true, engineVersion: '29', reason: null },
  isolation: [],
  isolationVerifiedAt: null,
  profiles: [],
  activeRuns: 0,
  changeId: null,
}
const token = Buffer.alloc(32, 2).toString('base64url')
const handoff = () => Readable.from([token])

afterEach(() => {
  vi.unstubAllEnvs()
})

test.skipIf(windows)(
  'serves authenticated status through a private fallback for a long home',
  async () => {
    await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
    const longHome = join(home.path, 'é'.repeat(50))
    await mkdir(longHome)
    vi.stubEnv('TMPDIR', home.path)
    const { server, socketPath } = await startRunnerServer(longHome, handoff(), () => status)
    const directory = dirname(socketPath)
    {
      await using listening = server
      expect(dirname(directory)).toBe(home.path)
      expect(Buffer.byteLength(socketPath)).toBeLessThanOrEqual(100)
      expect((await stat(directory)).mode & 0o777).toBe(0o700)
      expect(listening.address()).toBe(socketPath)
      await expect(getStatus(socketPath, token)).resolves.toEqual(status)
    }
    await expect(stat(directory)).rejects.toMatchObject({ code: 'ENOENT' })
  },
)

test.skipIf(windows)('waits for native close before releasing the owned path', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const sibling = join(home.path, 'unrelated')
  await mkdir(sibling)
  const entered = Promise.withResolvers<undefined>()
  const result = Promise.withResolvers<typeof status>()
  const { server, socketPath } = await startRunnerServer(home.path, handoff(), () => {
    entered.resolve(undefined)
    return result.promise
  })
  const directory = dirname(socketPath)
  const response = getStatus(socketPath, token)
  await entered.promise
  const stopped = server[Symbol.asyncDispose]()
  try {
    expect((await stat(directory)).isDirectory()).toBe(true)
  } finally {
    result.resolve(status)
    await stopped
  }
  await expect(response).resolves.toEqual(status)
  expect(server.listening).toBe(false)
  await expect(stat(directory)).rejects.toMatchObject({ code: 'ENOENT' })
  expect((await stat(sibling)).isDirectory()).toBe(true)
})

test.skipIf(windows)('releases only the prepared path after a native bind failure', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const unrelated = await startRunnerServer(home.path, handoff(), () => status)
  await using listening = unrelated.server
  using bind = vi.spyOn(Server.prototype, 'listen').mockImplementationOnce(function (
    this: Server,
    options: ListenOptions,
  ) {
    const path = options.path
    assert.ok(path)
    writeFileSync(path, 'bind obstacle', { flag: 'wx' })
    // Let the OS reject the original address, then release the test's own obstacle.
    this.once('error', () => {
      unlinkSync(path)
    })
    NetServer.prototype.listen.call(this, options)
    return this
  })
  await expect(startRunnerServer(home.path, handoff(), () => status)).rejects.toThrow(
    /^Runner listener failed to bind$/u,
  )
  expect(bind).toHaveBeenCalledOnce()
  expect(await readdir(home.path)).toEqual([basename(dirname(unrelated.socketPath))])
  expect(listening.address()).toBe(unrelated.socketPath)
  await expect(getStatus(unrelated.socketPath, token)).resolves.toEqual(status)
})
