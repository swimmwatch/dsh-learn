import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { bindReadingCourseRecords } from '../../packages/learn/src/host/reading/storage/course-inventory.ts'
import { createReadingWriter } from '../../packages/learn/src/host/reading/storage/course-writer.ts'
import { parseStepContentRecord } from '../../packages/learn/src/host/reading/storage/step-content-record.ts'
import { createStoredText } from '../../packages/learn/src/host/reading/storage/stored-text.ts'
import {
  nativeDomain,
  type openNativeDomain,
} from '../../packages/learn/src/host/storage/native-domain.ts'
import { acquireProfileStore } from '../../packages/learn/src/host/storage/profile-store-lock.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const textAtLimit = '\ufeff' + '🪐'.repeat(1998) + 'é'
const textOverLimit = textAtLimit + '!'
const utf8Digest = 0x03ce792c3494c9a5547a0b9d6cb684fe597d35faf1d4711ee883299406d60b11n

async function temporaryProfile(onTestFinished: (fn: () => Promise<void>) => void) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-learn-text-')))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  const name = 'fixture'
  const dir = join(home, 'profiles', name)
  await mkdir(dir, { recursive: true })
  return { home, name, dir }
}

async function withText<T>(
  profile: Awaited<ReturnType<typeof temporaryProfile>>,
  exercise: (
    text: ReturnType<typeof createStoredText>,
    store: Awaited<ReturnType<typeof openNativeDomain>>,
  ) => Promise<T>,
  generation: Parameters<typeof createReadingWriter>[1] = { kind: 'current' },
) {
  let opening: Promise<void> | undefined
  let result: { value: T } | undefined
  const contended = await acquireProfileStore(profile, (path, _, release, directory) => {
    opening = withNativeStore(path, async (facility) => {
      const store = await facility.open(nativeDomain)
      try {
        const { writer } = createReadingWriter(
          store,
          generation,
          () => {},
          (report) => bindReadingCourseRecords(store, report),
        )
        result = { value: await exercise(createStoredText(directory, writer), store) }
      } finally {
        await store.close()
      }
    }).finally(release)
  })
  assert(!contended && opening)
  await opening
  assert(result)
  return result.value
}

test('parses persisted 2,000-point inline and 2,001-point file text on native reopen', async ({
  onTestFinished,
}) => {
  const profile = await temporaryProfile(onTestFinished)
  const stepId = '93e371c6-5518-4d58-bf62-3b3667e2a41e'
  const owner = `${courseId}/${stepId}`
  const key = `${owner}/1/0`
  await withText(profile, async (text, store) => {
    const inline = await text.write(courseId, textAtLimit)
    const file = await text.write(courseId, textOverLimit)
    await store.table('step_contents').put(key, {
      v: 1,
      owner,
      data: {
        courseId,
        stepId,
        kind: 'text',
        stepVersion: 1,
        presentationRevision: 0,
        blocks: [inline, file].map((value, index) => ({
          blockId: `body-${String(index)}`,
          kind: 'text',
          modelSupplement: false,
          sources: [],
          text: value,
        })),
        video: null,
        exercise: null,
        origin: { origin: 'created', source: null, changes: null, checkIsOwn: true, licence: null },
        checksum: `sha256:${'ab'.repeat(32)}`,
        createdAt: '2026-12-24T10:15:30.001Z',
      },
    })
  })

  await withText(profile, async (text, store) => {
    const raw = store.table('step_contents').get(key)
    assert(raw && typeof raw === 'object' && 'data' in raw)
    const parsed = parseStepContentRecord(key, raw.data)
    const [inline, file] = parsed?.blocks ?? []
    assert(inline?.kind === 'text' && file?.kind === 'text')
    expect(inline.text).toEqual({ kind: 'inline', text: textAtLimit })
    expect(file.text).toMatchObject({
      kind: 'file',
      length: 2001,
      checksum: `sha256:${utf8Digest.toString(16).padStart(64, '0')}`,
      excerpt: '\ufeff' + '🪐'.repeat(199),
    })
    await expect(text.read(courseId, inline.text)).resolves.toBe(textAtLimit)
    await expect(text.read(courseId, file.text)).resolves.toBe(textOverLimit)
    await expect(text.write(courseId, textOverLimit + '\uD800')).rejects.toThrow(TypeError)
  })
})

const unavailable = (id: string, reason: 'missing' | 'altered' | 'unreadable') => ({
  outcome: { kind: 'content-unavailable', entity: 'file', id, reason },
})

test('requires both the reference checksum and exact code point length on full read', async ({
  onTestFinished,
}) => {
  const profile = await temporaryProfile(onTestFinished)
  const value = await withText(profile, (text) => text.write(courseId, textOverLimit))
  assert(value.kind === 'file')
  await withText(profile, async (text, store) => {
    await expect(text.read(courseId, { ...value, length: 2002 })).rejects.toMatchObject(
      unavailable(value.fileId, 'altered'),
    )
    await expect(
      text.read(courseId, { ...value, checksum: `sha256:${'0'.repeat(64)}` }),
    ).rejects.toMatchObject(unavailable(value.fileId, 'altered'))
    await expect(text.read(courseId, { ...value, fileId: courseId })).rejects.toMatchObject(
      unavailable(courseId, 'missing'),
    )
    await store.table('course_files').put(`${courseId}/${value.fileId}`, null)
    await expect(text.read(courseId, value)).rejects.toMatchObject(
      unavailable(value.fileId, 'unreadable'),
    )
  })
})

const filePath = (profile: { dir: string }, fileId: string) =>
  join(profile.dir, 'dsh-learn', 'course-files', courseId, `${fileId}.blob`)

test('refuses file-backed text before staging when the store generation is unknown', async ({
  onTestFinished,
}) => {
  const profile = await temporaryProfile(onTestFinished)
  await withText(
    profile,
    async (text, store) => {
      await expect(text.write(courseId, textOverLimit)).rejects.toMatchObject({
        outcome: { kind: 'storage-unavailable', reason: 'not-open' },
      })
      expect([...store.table('course_files').entries()]).toEqual([])
      await expect(
        readdir(join(profile.dir, 'dsh-learn', 'course-files', courseId)),
      ).rejects.toMatchObject({
        code: 'ENOENT',
      })
    },
    { kind: 'missing' },
  )
})

test.for(['missing', 'altered'] as const)(
  'returns a typed whole-text error for %s bytes instead of the excerpt',
  async (reason, { onTestFinished }) => {
    const profile = await temporaryProfile(onTestFinished)
    const value = await withText(profile, (text) => text.write(courseId, textOverLimit))
    assert(value.kind === 'file')
    const path = filePath(profile, value.fileId)
    if (reason === 'missing') await rm(path)
    else await writeFile(path, textAtLimit + '?', 'utf8')
    await withText(profile, async (text) => {
      await expect(text.read(courseId, value)).rejects.toMatchObject(
        unavailable(value.fileId, reason),
      )
    })
  },
)

test.for([true, false])(
  'finalizes bytes before the native write and gates exposure on acknowledgement %s',
  async (acknowledged, { onTestFinished }) => {
    const profile = await temporaryProfile(onTestFinished)
    await withText(profile, async (text, store) => {
      const rows = store.table('course_files')
      const nativePut = rows.put.bind(rows)
      const dispatched = Promise.withResolvers<string>()
      const release = Promise.withResolvers<undefined>()
      vi.spyOn(rows, 'put').mockImplementationOnce(async (key, row) => {
        dispatched.resolve(key)
        await release.promise
        if (!acknowledged) throw new Error('Fixture backend rejected metadata')
        await nativePut(key, row)
      })
      const writing = text.write(courseId, textOverLimit)
      try {
        const key = await Promise.race([dispatched.promise, writing.then(() => '')])
        const [owner, fileId] = key.split('/')
        expect(owner).toBe(courseId)
        assert(fileId)
        await expect(readFile(filePath(profile, fileId), 'utf8')).resolves.toBe(textOverLimit)
        await expect(Promise.race([writing, Promise.resolve('pending')])).resolves.toBe('pending')
      } finally {
        release.resolve(undefined)
      }
      if (acknowledged) await expect(writing).resolves.toMatchObject({ kind: 'file' })
      else
        await expect(writing).rejects.toMatchObject({
          outcome: { kind: 'write-failed', reason: 'backend-error' },
        })
    })
  },
)
