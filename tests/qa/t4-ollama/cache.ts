import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import {
  copyFile,
  lstat,
  mkdir,
  mkdtemp,
  open,
  readdir,
  readFile,
  realpath,
  rename,
  rm,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const marker = 't4-synthetic-corpus-v1'
const sides = ['learn', 'index'] as const
type Inventory = Record<string, string>

async function digest(path: string, signal: AbortSignal) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path, { signal })) hash.update(chunk as Buffer)
  return hash.digest('hex')
}

async function inventory(root: string, signal: AbortSignal) {
  const files: Inventory = {}
  async function visit(name: string) {
    signal.throwIfAborted()
    const path = join(root, name)
    const stat = await lstat(path)
    if (stat.isDirectory()) {
      for (const child of (await readdir(path)).sort()) await visit(`${name}/${child}`)
      return
    }
    assert(stat.isFile() && stat.nlink === 1, 'Corpus cache refuses links and special files')
    files[name] = await digest(path, signal)
  }
  for (const side of sides) {
    assert((await lstat(join(root, side))).isDirectory())
    await visit(side)
    assert(
      Object.keys(files).some((name) => name.startsWith(`${side}/`)),
      `Missing cache ${side} data`,
    )
  }
  return files
}

async function copyInventory(from: string, to: string, files: Inventory, signal: AbortSignal) {
  for (const name of Object.keys(files)) {
    signal.throwIfAborted()
    const folder = name.slice(0, name.lastIndexOf('/'))
    await mkdir(join(to, folder), { recursive: true, mode: 0o700 })
    await copyFile(join(from, name), join(to, name))
  }
  assert.deepEqual(await inventory(to, signal), files, 'Corpus copy changed')
}

export type Access = {
  path: string
  restore: (destination: string) => Promise<boolean>
  capture: (produce: (staging: string) => Promise<void>) => Promise<void>
  invalidate: () => Promise<void>
}

export class RejectedCache extends Error {}

/**
 * @param access The already locked cache slot.
 * @param copy The disposable destination for a verified copy.
 * @param attempt Runs and closes one complete fixture; only a typed rejection permits a rebuild.
 * @param note This run's cache decision evidence.
 * @param signal Shared QA deadline, which never invalidates a capsule.
 * @param validate Verify complete owned contents before starting a restored fixture.
 */
export async function runCorpusFixture(
  access: Pick<Access, 'restore' | 'invalidate'>,
  copy: string,
  attempt: (restoredFrom?: string) => Promise<void>,
  note: (decision: object) => Promise<void>,
  signal: AbortSignal,
  validate?: (copy: string) => Promise<void>,
) {
  if (await access.restore(copy)) {
    try {
      await validate?.(copy)
      signal.throwIfAborted()
      await attempt(copy)
      return
    } catch (error) {
      signal.throwIfAborted()
      if (!(error instanceof RejectedCache)) throw error
      await note({ decision: 'rejected', failure: error.message })
      signal.throwIfAborted()
      await access.invalidate()
    }
  }
  signal.throwIfAborted()
  await note({ decision: 'build-both' })
  signal.throwIfAborted()
  await attempt()
}

const missing = (error: unknown) =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT'

async function ownsCapsule(path: string, fingerprint: string) {
  try {
    assert.equal(await realpath(path), path)
  } catch (error) {
    if (missing(error)) return false
    throw error
  }
  const ownerPath = join(path, 'owner')
  const file = await lstat(ownerPath)
  assert(file.isFile() && file.nlink === 1 && file.size < 256)
  assert.equal(await readFile(ownerPath, 'utf8'), `${marker}:${fingerprint}`)
  return true
}

async function checkedInventory(path: string, signal: AbortSignal) {
  const sealPath = join(path, 'seal.json')
  const stat = await lstat(sealPath)
  assert(stat.isFile() && stat.nlink === 1 && stat.size < 2_000_000)
  const seal = JSON.parse(await readFile(sealPath, 'utf8')) as unknown
  const files = await inventory(path, signal)
  assert.deepEqual(files, seal)
  return files
}

async function syncFile(path: string, writable = false) {
  const handle = await open(path, writable ? 'r+' : 'r')
  try {
    await handle.sync()
  } finally {
    await handle.close()
  }
}

async function flushCapsule(
  staging: string,
  files: Inventory,
  signal: AbortSignal,
  windowsFixture: boolean,
) {
  const dirs = new Set([staging])
  for (const name of [...Object.keys(files), 'owner', 'seal.json']) {
    signal.throwIfAborted()
    const file = join(staging, name)
    await syncFile(file, windowsFixture)
    for (let folder = dirname(file); folder !== staging; folder = dirname(folder)) dirs.add(folder)
  }
  // Windows fixture files are flushed, but Win32 has no POSIX directory-fsync contract.
  if (windowsFixture) return
  for (const dir of [...dirs].sort((a, b) => b.length - a.length)) {
    signal.throwIfAborted()
    await syncFile(dir)
  }
}

async function isWindowsFixture(root: string, parent: string | undefined) {
  if (process.platform !== 'win32' || parent === undefined) return false
  assert.equal(dirname(root), parent)
  assert.equal(dirname(parent), await realpath(tmpdir()))
  assert.equal(await realpath(parent), parent)
  assert((await lstat(parent)).isDirectory())
  return true
}

/**
 * @param root Explicit disposable QA-only cache directory beneath an owned parent.
 * @param basis Stable effective identity of both synthetic indexes and native records.
 * @param signal QA deadline; expiry is not a cache miss.
 * @param run One owner using the lock; no partially sealed capsule is visible.
 * @param temporaryParent A fresh offline test directory under the OS temp root, never a live cache.
 * @returns Result of the protected operation.
 */
export async function withCorpusCache<T>(
  root: string,
  basis: object,
  signal: AbortSignal,
  run: (access: Access) => Promise<T>,
  temporaryParent?: string,
) {
  signal.throwIfAborted()
  const windowsFixture = await isWindowsFixture(root, temporaryParent)
  await mkdir(root, { mode: 0o700 }).catch((error: unknown) => {
    if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error
  })
  assert.equal(await realpath(root), root)
  const rootStat = await lstat(root)
  // On Windows the fresh offline fixture inherits its temp-directory ACL; stat mode is synthetic.
  assert(
    rootStat.isDirectory() && (windowsFixture || (rootStat.mode & 0o077) === 0),
    'Corpus cache must be private',
  )
  const fingerprint = createHash('sha256').update(JSON.stringify(basis)).digest('hex')
  const path = join(root, `${marker}-${fingerprint}`)
  const lockPath = `${path}.lock`
  const lock = await open(lockPath, 'wx', 0o600)
  let owned = false
  try {
    const invalidate = async () => {
      if (!owned) return
      assert.equal(await realpath(path), path)
      await rm(path, { recursive: true })
      owned = false
    }
    const restore = async (destination: string) => {
      owned = await ownsCapsule(path, fingerprint)
      if (!owned) return false
      let files: Inventory
      try {
        files = await checkedInventory(path, signal)
      } catch (error) {
        signal.throwIfAborted()
        const damage =
          error instanceof assert.AssertionError || error instanceof SyntaxError || missing(error)
        if (!damage) throw error
        await invalidate()
        return false
      }
      await mkdir(destination, { mode: 0o700 })
      await copyInventory(path, destination, files, signal)
      return true
    }
    /** @param produce Exclusive writer whose returned files are closed and complete. */
    const capture = async (produce: (staging: string) => Promise<void>) => {
      assert(!owned, 'Do not replace an admitted capsule')
      const staging = await mkdtemp(join(root, '.staging-'))
      try {
        await produce(staging)
        const files = await inventory(staging, signal)
        await writeFile(join(staging, 'seal.json'), JSON.stringify(files), {
          flag: 'wx',
          mode: 0o600,
        })
        await writeFile(join(staging, 'owner'), `${marker}:${fingerprint}`, {
          flag: 'wx',
          mode: 0o600,
        })
        await flushCapsule(staging, files, signal, windowsFixture)
        signal.throwIfAborted()
        await rename(staging, path)
        if (!windowsFixture) await syncFile(root)
        owned = true
      } finally {
        assert.equal(dirname(staging), root)
        await rm(staging, { recursive: true, force: true })
      }
    }
    return await run({ path, restore, capture, invalidate })
  } finally {
    await lock.close()
    await unlink(lockPath)
  }
}
