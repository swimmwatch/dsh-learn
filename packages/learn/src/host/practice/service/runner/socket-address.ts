import { randomBytes } from 'node:crypto'
import { type BigIntStats, lstatSync } from 'node:fs'
import { mkdir, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const MAX_SOCKET_PATH_BYTES = 100
const randomName = () => randomBytes(6).toString('base64url')
const pipePath = (name: string) => `\\\\.\\pipe\\dsh-learn-${name}`
const defaultPath = (home: string, name: string) => join(home, `runner-${name}`, `${name}.sock`)
const tooLong = (path: string) => Buffer.byteLength(path) > MAX_SOCKET_PATH_BYTES
const identity = (stat: BigIntStats) => `${stat.dev.toString()}:${stat.ino.toString()}`

/**
 * Allocate a Windows pipe address or a socket in a private Unix directory.
 * @param home Profile directory for the socket.
 * @param platform Platform whose IPC address syntax to use.
 * @returns The random socket or pipe address.
 */
export async function createSocketPath(home: string, platform = process.platform): Promise<string> {
  const name = randomName()
  if (platform === 'win32') return pipePath(name)

  const path = defaultPath(home, name)
  if (tooLong(path)) throw new Error('Runner socket path too long')
  await mkdir(dirname(path), { mode: 0o700 })
  return path
}

/**
 * Own the private directory for one start. The listener must close its own socket before disposal.
 * @param home Profile directory for the socket.
 * @param platform Platform whose IPC address syntax to use.
 * @param temporaryRoot User's temporary directory for the Unix fallback.
 * @returns Address and async disposal of the directory, never its contents.
 */
export async function prepareRunnerSocket(
  home: string,
  platform = process.platform,
  temporaryRoot = tmpdir(),
) {
  const name = randomName()
  if (platform === 'win32') return { path: pipePath(name), async [Symbol.asyncDispose]() {} }

  const primary = defaultPath(home, name)
  const path = tooLong(primary) ? join(temporaryRoot, `dsh-learn-${name}`, `${name}.sock`) : primary
  if (tooLong(path)) throw new Error('Runner socket path too long')
  const directory = dirname(path)
  await mkdir(directory, { mode: 0o700 })
  const owner = identity(lstatSync(directory, { bigint: true }))
  return {
    path,
    async [Symbol.asyncDispose]() {
      try {
        const current = lstatSync(directory, { bigint: true, throwIfNoEntry: false })
        if (current !== undefined && identity(current) === owner) await rmdir(directory)
      } catch {
        throw new Error('Runner socket cleanup failed')
      }
    },
  }
}
