import { randomBytes } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const MAX_SOCKET_PATH_BYTES = 100

/**
 * Allocate a Windows pipe address or a socket in a private Unix directory.
 * @param home Profile directory for the socket.
 * @param platform Platform whose IPC address syntax to use.
 * @returns The random socket or pipe address.
 */
export async function createSocketPath(home: string, platform = process.platform): Promise<string> {
  const name = randomBytes(6).toString('base64url')
  if (platform === 'win32') return `\\\\.\\pipe\\dsh-learn-${name}`

  const path = join(home, `runner-${name}`, `${name}.sock`)
  if (Buffer.byteLength(path) > MAX_SOCKET_PATH_BYTES)
    throw new Error('Runner socket path too long')
  await mkdir(dirname(path), { mode: 0o700 })
  return path
}
