import { EventEmitter } from 'node:events'
import { mkdtempDisposable, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough, Readable } from 'node:stream'

import { expect, test } from 'vitest'

import { startProfileRunnerServer } from '../../../packages/learn/src/host/practice/service/runner/install-profile.ts'
import * as client from '../../../packages/learn/src/host/practice/service/runner-client.ts'

const id = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7c'
const retry = '4f5a6b7c-8d9e-4f0a-8b1c-2d3e4f5a6b7d'
const install = { kind: 'install-profile', languageProfileId: 'python-3.13-r1' } as const
const token = Buffer.alloc(32, 4).toString('base64url')
const child = () =>
  Object.assign(new EventEmitter(), {
    stdin: new PassThrough(),
    stdout: new PassThrough(),
    stderr: new PassThrough(),
  })

async function connect(home: string, docker: Parameters<typeof startProfileRunnerServer>[3]) {
  const options = {
    installationId: 'owner',
    serverVersion: 'test',
    host: { platform: 'linux', arch: 'x64' },
    exclusivePrivateHome: home,
  } as const
  const { server, socketPath } = await startProfileRunnerServer(
    home,
    Readable.from([token]),
    options,
    docker,
  )
  return Object.assign(server, { args: [socketPath, token] as const })
}

test('recovers the accepted change by ID without replay and permits an exact pin with a new ID', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const pulls: string[][] = []
  const docker = {
    command: () =>
      Promise.resolve(
        JSON.stringify({ OSType: 'linux', Architecture: 'x86_64', ServerVersion: '29' }),
      ),
    launch: (args: string[]) => {
      pulls.push(args)
      return child()
    },
  }
  {
    await using runner = await connect(home.path, docker)
    expect(await client.putChange(...runner.args, id, install)).toMatchObject({ status: 202 })
  }
  const pin = [
    'image',
    'pull',
    '--platform=linux/amd64',
    'exercism/python-test-runner@sha256:' +
      '609b6d4d19a0d586dfaeaab3bc5053978' +
      '3b6dd5b41ba8b7e8c7e06ce56bb69f5',
  ]
  expect(pulls.splice(0)).toEqual([pin])
  await using runner = await connect(home.path, docker)
  const failed = {
    status: 200,
    body: {
      changeId: id,
      request: install,
      state: 'failed',
      step: null,
      reason: 'Runner operation failed',
      controlRuns: [],
    },
  }
  expect(await client.getChange(...runner.args, id)).toEqual(failed)
  expect(await client.putChange(...runner.args, id, install)).toEqual(failed)
  expect(pulls).toEqual([])
  expect(await client.putChange(...runner.args, retry, install)).toMatchObject({ status: 202 })
  expect(pulls).toEqual([pin])
})

test.each(['failed', 'stopped'] as const)('preserves a completed %s change', async (state) => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const pull = child()
  const docker = {
    command: () =>
      Promise.resolve('{"OSType":"linux","Architecture":"x86_64","ServerVersion":"29"}'),
    launch: () => pull,
  }
  const terminal = { status: 200, body: { changeId: id, state, step: null, request: install } }
  {
    await using runner = await connect(home.path, docker)
    expect(await client.putChange(...runner.args, id, install)).toMatchObject({ status: 202 })
    if (state === 'stopped') {
      expect(await client.stopChange(...runner.args, id)).toMatchObject(terminal)
    }
    pull.emit('close', 1)
    expect(await client.getChange(...runner.args, id, 1000)).toMatchObject(terminal)
  }
  await using runner = await connect(home.path, docker)
  expect(await client.getChange(...runner.args, id)).toMatchObject(terminal)
  expect(await client.stopChange(...runner.args, id)).toMatchObject(terminal)
  expect(await client.stopChange(...runner.args, retry)).toMatchObject({ status: 404 })
})

test('refuses uncertain writes before downloading and refuses corrupt state on restart', async () => {
  await using home = await mkdtempDisposable(join(tmpdir(), 'runner-'))
  const file = join(home.path, 'change-state.json')
  const pulls: string[][] = []
  const docker = {
    command: () =>
      Promise.resolve('{"OSType":"linux","Architecture":"x86_64","ServerVersion":"29"}'),
    launch: (args: string[]) => {
      pulls.push(args)
      return child()
    },
  }
  const rejected = { status: 500, body: { error: { code: 'internal' } } }
  {
    await using runner = await connect(home.path, docker)
    await writeFile(file, '{')
    expect(await client.putChange(...runner.args, id, install)).toMatchObject(rejected)
    expect(await client.putChange(...runner.args, retry, install)).toMatchObject(rejected)
    expect(await client.getChange(...runner.args, id)).toMatchObject(rejected)
  }
  expect(pulls).toEqual([])
  await expect(connect(home.path, docker)).rejects.toThrow('Runner state could not be loaded')
})
