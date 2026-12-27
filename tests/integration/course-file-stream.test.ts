import { mkdir, mkdtemp, realpath, rm, truncate, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, type TestContext } from 'vitest'

import { bindCourseFilePlacement } from '../../packages/learn/src/host/storage/course-file-placement.ts'
import { captureDirectory } from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { openCourseFile } from '../../packages/learn/src/host/storage/stream-course-file.ts'

const courseId = '00000000-0000-4000-8000-000000000001'
const fileId = '00000000-0000-4000-8000-000000000002'
const relativePath = `${fileId}.blob`
const fileFailure = (reason: string) => ({
  outcome: { kind: 'content-unavailable', entity: 'file', id: fileId, reason },
})

async function ownedFixture({ onTestFinished }: TestContext, content: string) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-learn-file-stream-')))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  const directory = join(home, 'course-files', courseId)
  const path = join(directory, relativePath)
  await mkdir(directory, { recursive: true })
  await writeFile(path, content)
  const store = captureDirectory(home)
  const file = bindCourseFilePlacement(store, {
    courseId,
    fileId,
    relativePath,
    byteSize: Buffer.byteLength(content),
  })
  return { store, file, path }
}

test('reads a bounded prefix and the exact selected bytes from one owned file', async (context) => {
  const expected = 'part'.repeat(40_000)
  const { store, file } = await ownedFixture(context, `before${expected}after`)
  const opened = await openCourseFile(store, courseId, file)
  try {
    expect(opened.byteSize).toBe(160_011)
    const prefix = await opened.readPrefix(6)
    expect(Buffer.from(prefix).toString()).toBe('before')
    const reader = opened.stream({ offset: 6, length: 160_000 }).getReader()
    const chunks: Uint8Array[] = []
    for (let next = await reader.read(); !next.done; next = await reader.read()) {
      expect(next.value.byteLength).toBeLessThanOrEqual(64 * 1024)
      chunks.push(next.value)
    }
    expect(Buffer.concat(chunks).toString()).toBe(expected)
  } finally {
    await opened.dispose()
  }
})

test('disconnect stops a whole-file read that is paused between chunks', async (context) => {
  const { store, file } = await ownedFixture(context, 'body'.repeat(40_000))
  const request = new AbortController()
  const opened = await openCourseFile(store, courseId, file, request.signal)
  try {
    const reader = opened.stream().getReader()
    const first = await reader.read()
    expect(first.done).toBe(false)
    const reason = new Error('Request disconnected')
    request.abort(reason)
    const outcome = await reader.read().then(
      () => 'read returned',
      (error: unknown) => error,
    )
    expect(outcome).toBe(reason)
    await expect(opened.closed).resolves.toBeUndefined()
  } finally {
    await opened.dispose()
  }
  await expect(opened.dispose()).resolves.toBeUndefined()
})

test('rejects invalid bounds without substituting a complete body', async (context) => {
  const { store, file } = await ownedFixture(context, 'body')
  const opened = await openCourseFile(store, courseId, file)
  try {
    expect(() => opened.stream({ offset: 3, length: 2 })).toThrow(RangeError)
    await expect(opened.readPrefix(65_537)).rejects.toThrow(RangeError)
    const reader = opened.stream().getReader()
    const first = await reader.read()
    expect(Buffer.from(first.value ?? []).toString()).toBe('body')
    await expect(reader.read()).resolves.toMatchObject({ done: true })
    await expect(opened.readPrefix(1)).rejects.toMatchObject(fileFailure('unreadable'))
  } finally {
    await opened.dispose()
  }
})

test('refuses misplaced, lost or wrong-size course files before exposing a body', async (context) => {
  const { store, file } = await ownedFixture(context, 'recorded bytes')
  const differentOpening = captureDirectory(store.path)
  await expect(openCourseFile(differentOpening, courseId, file)).rejects.toMatchObject(
    fileFailure('unreadable'),
  )
  const wrongSize = bindCourseFilePlacement(store, { ...file, byteSize: 8 })
  await expect(openCourseFile(store, courseId, wrongSize)).rejects.toMatchObject(
    fileFailure('altered'),
  )
  const absentId = '00000000-0000-4000-8000-000000000003'
  const absent = bindCourseFilePlacement(store, {
    ...file,
    fileId: absentId,
    relativePath: `${absentId}.blob`,
  })
  await expect(openCourseFile(store, courseId, absent)).rejects.toMatchObject({
    outcome: { kind: 'content-unavailable', entity: 'file', id: absentId, reason: 'missing' },
  })
})

test('premature EOF fails the body rather than returning a partial selection', async (context) => {
  const { store, file, path } = await ownedFixture(context, 'recorded bytes')
  const opened = await openCourseFile(store, courseId, file)
  try {
    await truncate(path, 8)
    const reader = opened.stream().getReader()
    await expect(reader.read()).rejects.toMatchObject(fileFailure('altered'))
    await expect(opened.readPrefix(1)).rejects.toMatchObject(fileFailure('unreadable'))
  } finally {
    await opened.dispose()
  }
})

test('consumer cancellation releases a body before its first read', async (context) => {
  const { store, file } = await ownedFixture(context, 'body')
  const opened = await openCourseFile(store, courseId, file)
  try {
    await opened.stream().cancel()
    await expect(opened.readPrefix(1)).rejects.toMatchObject(fileFailure('unreadable'))
  } finally {
    await opened.dispose()
  }
})

test('an empty owned file produces no prefix or body bytes and closes', async (context) => {
  const { store, file } = await ownedFixture(context, '')
  const opened = await openCourseFile(store, courseId, file)
  try {
    expect(await opened.readPrefix(16)).toHaveLength(0)
    await expect(opened.stream().getReader().read()).resolves.toMatchObject({ done: true })
    await expect(opened.readPrefix(1)).rejects.toMatchObject(fileFailure('unreadable'))
  } finally {
    await opened.dispose()
  }
})

test('invalid recorded byte size is classified as altered', async (context) => {
  const { store, file } = await ownedFixture(context, 'body')
  const invalid = bindCourseFilePlacement(store, { ...file, byteSize: 1.5 })
  await expect(openCourseFile(store, courseId, invalid)).rejects.toMatchObject(
    fileFailure('altered'),
  )
})

test('a second selection is refused without disturbing the first', async (context) => {
  const { store, file } = await ownedFixture(context, 'body')
  const opened = await openCourseFile(store, courseId, file)
  try {
    const reader = opened.stream({ offset: 1, length: 1 }).getReader()
    expect(() => opened.stream()).toThrow()
    const selected = await reader.read()
    expect(Buffer.from(selected.value ?? []).toString()).toBe('o')
    await expect(reader.read()).resolves.toMatchObject({ done: true })
  } finally {
    await opened.dispose()
  }
})
