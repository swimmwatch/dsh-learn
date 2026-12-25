import { expect, test, vi } from 'vitest'

import {
  launchDocker,
  runDockerCheckCommand,
} from '../../../packages/learn/src/host/practice/service/runner/docker-check-adapter.ts'
import { readDockerEngine } from '../../../packages/learn/src/host/practice/service/runner/docker-engine.ts'

const { command, launch } = vi.hoisted(() => ({
  command: vi.fn<() => Promise<{ stdout: string }>>(),
  launch: vi.fn(),
}))
vi.mock('node:child_process', () => ({
  execFile: Object.assign(() => undefined, {
    [Symbol.for('nodejs.util.promisify.custom')]: command,
  }),
  spawn: launch,
}))

test.each(['tcp://127.0.0.1:2375', 'ssh://other', 'npipe:////./pipe/docker_engine', 'unknown', ''])(
  'does not dispatch native Engine commands or launch for unverified endpoint %j',
  async (host) => {
    command.mockReset().mockResolvedValueOnce({ stdout: JSON.stringify(host) })
    await expect(readDockerEngine()).resolves.toBeNull()
    expect(command).toHaveBeenCalledExactlyOnceWith(
      'docker',
      ['context', 'inspect', '--format', expect.stringContaining('.Endpoints')],
      expect.any(Object),
    )
    expect(() => launchDocker(['image', 'pull'], new AbortController().signal)).toThrow()
    expect(launch).not.toHaveBeenCalled()
  },
)

test('pins Engine reads, command execution and attach to the same selected Unix socket', async () => {
  const host = 'unix:///run/user/1030/docker.sock'
  const info = '{"OSType":"linux","Architecture":"x86_64","ServerVersion":"29.1.3"}'
  command
    .mockReset()
    .mockResolvedValueOnce({ stdout: JSON.stringify(host) })
    .mockResolvedValue({ stdout: info })
  await expect(readDockerEngine()).resolves.toMatchObject({ version: '29.1.3' })
  await runDockerCheckCommand(['container', 'stop', 'container-id'])
  const { signal } = new AbortController()
  launchDocker(['container', 'start', '--attach', 'container-id'], signal)
  expect(command).toHaveBeenCalledTimes(3)
  expect(command).toHaveBeenNthCalledWith(
    2,
    'docker',
    ['--host', host, 'info', '--format', expect.any(String)],
    expect.any(Object),
  )
  expect(command).toHaveBeenNthCalledWith(
    3,
    'docker',
    ['--host', host, 'container', 'stop', 'container-id'],
    expect.any(Object),
  )
  expect(launch).toHaveBeenCalledExactlyOnceWith(
    'docker',
    ['--host', host, 'container', 'start', '--attach', 'container-id'],
    expect.objectContaining({ signal }),
  )
})
