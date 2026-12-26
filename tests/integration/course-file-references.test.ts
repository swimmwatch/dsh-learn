import { existsSync } from 'node:fs'
import { mkdtemp, realpath, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'

import type { Domain } from '@deepseek-ai/dsh-storage-domain'
import { expect, test, type TestContext } from 'vitest'

import { bindReadingCourseRecords } from '../../packages/learn/src/host/reading/storage/course-inventory.ts'
import { removeCourseLeftover } from '../../packages/learn/src/host/reading/storage/remove-course-leftover.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { captureDirectory } from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { preservation } from '../../packages/learn/src/host/storage/set-aside-record.ts'
import { stageCourseFile } from '../../packages/learn/src/host/storage/stage-course-file.ts'
import { initializeStoreState } from '../../packages/learn/src/host/storage/store-state.ts'
import { type Context, withNativeStore } from './fixtures/native-store.ts'

const courseId = '00000000-0000-4000-8000-000000000001'
const stepId = '00000000-0000-4000-8000-000000000002'
const stamp = { updatedAt: '2026-01-02T03:04:05.000Z', pluginVersion: '1' }
const spec = {
  ...nativeDomain,
  tables: { ...nativeDomain.tables, extra_records: nativeDomain.tables.course_files },
}
const row = (data: unknown, owner = courseId, v = 1) => ({ v, owner, data })
const bytes = 'x'.repeat(2001)
type RemovalProof = Parameters<typeof removeCourseLeftover>[3]

async function candidate(store: Domain<typeof spec>, root: string, ctx: Context) {
  const directory = captureDirectory(root)
  const file = await stageCourseFile(directory, courseId, Readable.from([Buffer.from(bytes)]), {
    role: 'step-text',
    audience: 'server',
    fileName: 'lesson.txt',
    mediaType: 'text/plain',
  })
  const path = join(root, 'course-files', courseId, file.relativePath)
  const rows = store.table('course_files')
  const key = `${courseId}/${file.fileId}`
  await rows.put(key, row(file))
  const captured = rows.get(key)
  const inventory = { tables: spec.tables, table: store.table.bind(store) }
  const scope = () =>
    [
      ...bindReadingCourseRecords(store, () => {}),
      preservation.inspect(store.table('set_aside_records'), () => {}),
    ].map((reader) => reader.course(courseId))
  const proof: RemovalProof = {
    ownsCandidate: () => true,
    scope,
    isLeftover: () => false,
    provenance: (target) =>
      target.file === file && target.metadata === captured ? 'interrupted' : undefined,
  }
  const attempt = (changes: Partial<RemovalProof> = {}, { metadata } = { metadata: captured }) =>
    removeCourseLeftover(inventory, directory, { file, metadata }, { ...proof, ...changes })
  return { file, path, key, rows, attempt, captured, store, ctx }
}

async function fixture(
  { onTestFinished }: TestContext,
  run: (data: Awaited<ReturnType<typeof candidate>>) => Promise<void>,
) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'dsh-learn-references-')))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'test.sqlite'), async (facility, ctx) => {
    const store = await facility.open(spec)
    await initializeStoreState(store.table('store_state'), stamp, true)
    await run(await candidate(store, root, ctx))
  })
}

test('native extension rows, preserved rows and published history retain referenced files', (context) =>
  fixture(context, async ({ store, file, key, captured, rows, path, attempt, ctx }) => {
    const { fileId, checksum } = file
    const text = { kind: 'file', fileId, checksum, length: 2001, excerpt: 'x'.repeat(200) }
    const extra = store.table('extra_records')
    const owner = `${courseId}/${stepId}`
    const preserved = {
      setAsideId: stepId,
      table: 'last_places',
      key: courseId,
      raw: { text },
      problem: 'damaged',
      at: stamp.updatedAt,
    }
    const history = {
      courseId,
      stepId,
      stepVersion: 1,
      presentationRevision: 0,
      kind: 'text',
      blocks: [{ blockId: 'body', kind: 'text', modelSupplement: false, sources: [], text }],
      video: null,
      exercise: null,
      checksum,
      createdAt: stamp.updatedAt,
      origin: { origin: 'created', source: null, changes: null, checkIsOwn: true, licence: null },
    }
    const references = [
      [extra, key, row(fileId)],
      [extra, key, row({ arbitrary: [{ nested: text }] })],
      [store.table('set_aside_records'), stepId, row(preserved, courseId, 2)],
      [store.table('step_contents'), `${owner}/1/0`, row(history, owner)],
    ] as const
    for (const [table, slot, reference] of references) {
      await table.put(slot, reference)
      await expect(attempt()).resolves.toBe('referenced')
      expect(rows.get(key)).toBe(captured)
      expect(existsSync(path)).toBe(true)
      await table.delete(slot)
    }
    await extra.put(key, row({ [fileId]: 'abandoned' }))
    const abandoned = extra.get(key)
    const isLeftover: RemovalProof['isLeftover'] = (table, slot, raw) =>
      table === 'extra_records' && slot === key && raw === abandoned
    let checks = 0
    await expect(attempt({ isLeftover, ownsCandidate: () => ++checks === 1 })).resolves.toBe(
      'unknown-ownership',
    )
    let fileAtAck: boolean | undefined
    ctx.on('domain/changed', (change) => {
      if (change.operation === 'deleted' && change.table === 'course_files')
        fileAtAck = existsSync(path)
    })
    await expect(attempt({ isLeftover })).resolves.toBe('removed')
    expect(fileAtAck).toBe(false)
    expect(rows.get(key)).toBeUndefined()
  }))

test('preserves an intact unreferenced file without live provenance for that candidate', (context) =>
  fixture(context, async ({ key, captured, rows, path, attempt }) => {
    await expect(attempt({ provenance: () => undefined })).resolves.toBe('insufficient-inventory')
    expect(existsSync(path)).toBe(true)
    expect(rows.get(key)).toBe(captured)

    let checks = 0
    await expect(
      attempt({ provenance: () => (++checks === 1 ? 'interrupted' : undefined) }),
    ).resolves.toBe('insufficient-inventory')
    expect(checks).toBe(2)
    expect(existsSync(path)).toBe(true)
    expect(rows.get(key)).toBe(captured)

    const provenance = () => {
      throw new Error('Cannot read captured provenance')
    }
    await expect(attempt({ provenance })).resolves.toBe('insufficient-inventory')
    expect(existsSync(path)).toBe(true)
    expect(rows.get(key)).toBe(captured)
  }))

test('preserves a file and its matching metadata when proof is only temporary', (context) =>
  fixture(context, async ({ key, captured, rows, path, attempt }) => {
    await expect(attempt({ provenance: () => 'temporary' })).resolves.toBe('insufficient-inventory')
    expect(existsSync(path)).toBe(true)
    expect(rows.get(key)).toBe(captured)

    let checks = 0
    await expect(
      attempt({ provenance: () => (++checks === 1 ? 'interrupted' : 'temporary') }),
    ).resolves.toBe('insufficient-inventory')
    expect(checks).toBe(2)
    expect(existsSync(path)).toBe(true)
    expect(rows.get(key)).toBe(captured)
  }))

test('preserves files and records when current eligibility cannot be verified', (context) =>
  fixture(context, async ({ store, file, key, captured, rows, path, attempt }) => {
    const state = store.table('store_state')
    const current = state.get('profile')
    await state.delete('profile')
    await expect(attempt()).resolves.toBe('unknown-generation')
    for (const generation of [999, 1, 'damaged']) {
      await state.put('profile', row({ ...stamp, generation }, ''))
      await expect(attempt()).resolves.toBe('unknown-generation')
    }
    await state.put('profile', current)
    await expect(attempt({ scope: () => undefined })).resolves.toBe('insufficient-inventory')
    const extra = store.table('extra_records')
    await extra.put(key, row('future', courseId, 2))
    await expect(attempt()).resolves.toBe('insufficient-inventory')
    await extra.put(key, null)
    await expect(attempt()).resolves.toBe('unknown-ownership')
    await extra.delete(key)
    await rows.put(key, row(null))
    const malformed = { metadata: rows.get(key) }
    await expect(attempt({}, malformed)).resolves.toBe('unreadable-course-record')
    const proven = (metadata: unknown): Partial<RemovalProof> => ({
      provenance: (target) =>
        target.file === file && target.metadata === metadata ? 'interrupted' : undefined,
    })
    await expect(
      attempt({ ...proven(malformed.metadata), scope: () => [] }, malformed),
    ).resolves.toBe('insufficient-inventory')
    await rows.put(key, row({ ...file, byteSize: file.byteSize + 1 }))
    const mismatched = { metadata: rows.get(key) }
    await expect(attempt(proven(mismatched.metadata), mismatched)).resolves.toBe(
      'insufficient-inventory',
    )
    await expect(attempt()).resolves.toBe('insufficient-inventory')
    await rows.put(key, captured)
    await writeFile(path, 'z'.repeat(file.byteSize))
    await expect(attempt()).rejects.toMatchObject({ outcome: { reason: 'altered' } })
    await unlink(path)
    await expect(attempt()).rejects.toMatchObject({ outcome: { reason: 'missing' } })
    expect(rows.get(key)).toBe(captured)
    await rows.delete(key)
    await writeFile(path, bytes)
    await expect(
      attempt(
        { provenance: (target) => (target.file === file ? 'temporary' : undefined) },
        { metadata: undefined },
      ),
    ).resolves.toBe('removed')
    await store.close()
    await expect(attempt()).resolves.toBe('insufficient-inventory')
  }))
