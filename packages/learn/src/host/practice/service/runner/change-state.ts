import { lstat, mkdtempDisposable, open, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { type ChangeState, decodeChangeState, STATE_VERSION } from './change-state-codec.ts'

const MAX_STATE_BYTES = 1024 * 1024
const UTF8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
const missing = (error: unknown) =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT'

async function boundedRead(file: string, privateHome: string) {
  const info = await lstat(file).catch(async (error: unknown) => {
    if (!missing(error)) throw error
    const home = await lstat(privateHome)
    if (!home.isDirectory()) throw error
  })
  if (!info) return { status: 'missing' } as const
  if (!info.isFile()) return { status: 'unreadable' } as const
  await using handle = await open(file, 'r')
  const bytes = Buffer.alloc(MAX_STATE_BYTES + 1)
  let length = 0
  while (length < bytes.length) {
    const { bytesRead } = await handle.read(bytes, { offset: length })
    if (bytesRead === 0) return { status: 'read', bytes: bytes.subarray(0, length) } as const
    length += bytesRead
  }
  return { status: 'invalid' } as const
}

function parse(bytes: Buffer, installationId: string) {
  try {
    const value: unknown = JSON.parse(UTF8.decode(bytes))
    return decodeChangeState(value, installationId)
  } catch {
    return { status: 'invalid' } as const
  }
}

// The caller owns a private home and must serialize access; confirmation is for process restart.
/**
 * Replace only a missing or readable journal, and confirm the exact bytes at the final address.
 * @param privateHome Retained directory belonging to this runner.
 * @param installationId Identity required both on reload and before replacing state.
 * @returns Classified reads and a writer that never acknowledges an unverified replacement.
 */
export const runnerChangeState = (privateHome: string, installationId: string) => {
  const file = join(privateHome, 'change-state.json')
  const read = async () => {
    try {
      const read = await boundedRead(file, privateHome)
      return read.status === 'read' ? parse(read.bytes, installationId) : read
    } catch {
      return { status: 'unreadable' } as const
    }
  }
  async function write(state: ChangeState) {
    try {
      const bytes = Buffer.from(
        JSON.stringify({ ...state, version: STATE_VERSION, installationId }),
      )
      if (bytes.length > MAX_STATE_BYTES) return 'unconfirmed' as const
      const parsed = parse(bytes, installationId)
      if (parsed.status !== 'loaded') return 'unconfirmed' as const
      const prior = await read()
      if (prior.status !== 'missing' && prior.status !== 'loaded') return 'unconfirmed' as const
      await using stage = await mkdtempDisposable(join(privateHome, '.change-state-'))
      const staged = join(stage.path, 'record')
      await writeFile(staged, bytes, { flag: 'wx', mode: 0o600, flush: true })
      await rename(staged, file)
      const stored = await boundedRead(file, privateHome)
      if (stored.status === 'read' && stored.bytes.equals(bytes)) return 'confirmed' as const
    } catch {
      return 'unconfirmed' as const
    }
    return 'unconfirmed' as const
  }
  return { read, write }
}
