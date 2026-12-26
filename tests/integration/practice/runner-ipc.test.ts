import { mkdtempDisposable } from 'node:fs/promises'
import { type IncomingMessage, request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { text } from 'node:stream/consumers'

import { expect, test } from 'vitest'

import { startRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/local-server.ts'
import { prepareRunnerSocket } from '../../../packages/learn/src/host/practice/service/runner/socket-address.ts'
import { getStatus } from '../../../packages/learn/src/host/practice/service/runner-client.ts'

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
const token = Buffer.alloc(32, 1).toString('base64url')
const BAD_REQUEST = 400
const UNAUTHORIZED = 401

async function withRunner(
  run: (socketPath: string) => Promise<void>,
  provide: Parameters<typeof startRunnerServer>[2] = () => status,
) {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const { server, socketPath } = await startRunnerServer(home.path, Readable.from([token]), provide)
  await using listening = server
  expect(listening.address()).toBe(socketPath)
  await run(socketPath)
}

test('reads typed status from an authenticated native IPC listener', async () => {
  await withRunner(async (socketPath) => {
    await expect(getStatus(socketPath, token)).resolves.toEqual(status)
    await expect(getStatus(socketPath, 'incorrect')).rejects.toThrow('Runner status request failed')
  })
  await expect(getStatus('', token)).rejects.toThrow('Runner status request failed')
})

test('refuses missing, wrong and disallowed authenticated requests without echoing input', async () => {
  await withRunner(async (socketPath) => {
    const authorization = `Bearer ${token}`
    for (const [path, headers, expected, code] of [
      ['/v1/status', {}, UNAUTHORIZED, 'unauthorized'],
      ['/v1/status', { authorization: `Bearer ${'x'.repeat(43)}` }, UNAUTHORIZED, 'unauthorized'],
      ['/v1/status?image=caller', { authorization }, BAD_REQUEST, 'invalid-request'],
      ['/v1/status', { authorization, 'content-length': '1' }, BAD_REQUEST, 'invalid-request'],
      [
        '/v1/status',
        { authorization, 'transfer-encoding': 'chunked' },
        BAD_REQUEST,
        'invalid-request',
      ],
    ] as const) {
      const response = await new Promise<IncomingMessage>((resolve, reject) => {
        request({ path, socketPath, headers }, resolve).on('error', reject).end('x')
      })
      expect(response.statusCode).toBe(expected)
      const body = await text(response)
      expect(body).toContain(`"code":"${code}"`)
      expect(body).not.toContain(token)
    }
  })
})

test('enforces a two-second status deadline', async () => {
  await withRunner(
    async (socketPath) => {
      const start = performance.now()
      await expect(getStatus(socketPath, token)).rejects.toThrow('Runner status request failed')
      expect(performance.now() - start).toBeGreaterThanOrEqual(1_950)
      expect(performance.now() - start).toBeLessThan(3_000)
    },
    () => new Promise(() => {}),
  )
})

test('rejects an overlong Unix fallback and prepares a Windows pipe address', async () => {
  const longHome = join(tmpdir(), 'é'.repeat(50))
  await using pipe = await prepareRunnerSocket(longHome, 'win32')
  expect(pipe.path).toMatch(/^\\\\\.\\pipe\\dsh-learn-/u)
  await expect(prepareRunnerSocket(longHome, 'linux', longHome)).rejects.toThrow(
    'Runner socket path too long',
  )
})

test('does not open a listener for invalid private handoff input', async () => {
  const pipe = Readable.from(['x'.repeat(44)])
  await expect(startRunnerServer(tmpdir(), pipe, () => status)).rejects.toThrow(
    'Invalid runner token handoff',
  )
  expect(pipe.destroyed).toBe(true)
})
