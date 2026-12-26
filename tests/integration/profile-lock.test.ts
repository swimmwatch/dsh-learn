import { execFileSync, fork } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { expect, test } from 'vitest'

import { tryAcquireProfileLock } from '../../packages/learn/src/host/storage/profile-lock.ts'

const childScript = fileURLToPath(
  new URL('../fixtures/storage/profile-lock-child.ts', import.meta.url),
)

function temporaryRoot(onTestFinished: (cleanup: () => void) => void): string {
  const root = mkdtempSync(join(tmpdir(), 'dsh-learn-profile-lock-'))
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true })
  })
  return root
}

function probe(database: string): string {
  return execFileSync(process.execPath, [childScript, database], {
    encoding: 'utf8',
    timeout: 5000,
  }).trim()
}

test('excludes a real contender until release without locking another profile', async ({
  onTestFinished,
}) => {
  const root = temporaryRoot(onTestFinished)
  const database = join(root, 'state.sqlite')
  const otherProfile = join(root, 'other')
  mkdirSync(otherProfile)
  const holder = await tryAcquireProfileLock(database)
  if (holder.status !== 'acquired') throw new Error('Expected the holder to acquire the lock')
  try {
    expect(probe(database)).toBe('contended')
    expect(probe(join(otherProfile, 'state.sqlite'))).toBe('acquired')
  } finally {
    await holder.release()
  }
  await holder.release()
  expect(statSync(`${database}.lock`).isFile()).toBe(true)
  expect(probe(database)).toBe('acquired')
  expect(readdirSync(root).sort()).toEqual(['other', 'state.sqlite.lock'])
})

test('a new process acquires the retained lock file after forced termination', async ({
  onTestFinished,
}) => {
  const database = join(temporaryRoot(onTestFinished), 'state.sqlite')
  const holder = fork(childScript, [database], { execArgv: [] })
  const stopped = new Promise((resolve) => {
    holder.once('close', (code, signal) => {
      resolve({ code, signal })
    })
  })
  try {
    const ready = once(holder, 'message', { signal: AbortSignal.timeout(10_000) }).then(
      ([message]: unknown[]) => message,
    )
    expect(await Promise.race([ready, stopped])).toBe('acquired')
    const lockPath = `${database}.lock`
    const { ino } = statSync(lockPath, { bigint: true })
    const contender = await tryAcquireProfileLock(database)
    try {
      expect(contender.status).toBe('contended')
    } finally {
      if (contender.status === 'acquired') await contender.release()
    }

    expect(holder.kill('SIGKILL')).toBe(true)
    expect(await stopped).toEqual({ code: null, signal: 'SIGKILL' })
    expect(statSync(lockPath, { bigint: true }).ino).toBe(ino)
    expect(probe(database)).toBe('acquired')
    expect(statSync(lockPath, { bigint: true }).ino).toBe(ino)
  } finally {
    if (!holder.killed) holder.kill('SIGKILL')
    await stopped
  }
}, 20_000)

test('reports an acquisition failure instead of contention', async ({ onTestFinished }) => {
  const database = join(temporaryRoot(onTestFinished), 'missing', 'state.sqlite')
  await expect(tryAcquireProfileLock(database)).rejects.toMatchObject({ code: 'ENOENT' })
})
