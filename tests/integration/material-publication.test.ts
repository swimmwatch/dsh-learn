import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'

import { expect, test, vi } from 'vitest'

import { withAcquiredMaterialFile } from '../../packages/learn/src/host/materials/service/acquire-material-file.ts'
import {
  addMaterial,
  type PreparedMaterial,
  type PrepareMaterial,
} from '../../packages/learn/src/host/materials/service/add-material.ts'
import { gapDecisionContract } from '../../packages/learn/src/host/materials/storage/gap-decision-record.ts'
import { bindMaterialPublication } from '../../packages/learn/src/host/materials/storage/material-publication.ts'
import { bindSourceSnapshot } from '../../packages/learn/src/host/materials/storage/source-snapshot.ts'
import { readCourseFileMetadata } from '../../packages/learn/src/host/reading/index.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { captureDirectory } from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import type { LearnMaterialWriteAddRequest } from '../../packages/learn/src/host/types.ts'
import { publication as planFixture } from '../fixtures/storage/course-crash-profile.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const materialId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const decisionId = '3043967c-6282-4e16-a52d-bf04cc036bcc'
const at = '2026-01-02T03:04:05.000Z'
const fence = createGenerationFence({ kind: 'current' })
const eligible = () => true

const request: LearnMaterialWriteAddRequest = {
  kind: 'add',
  courseId,
  source: { kind: 'file', location: 'synthetic.txt' },
  addedBy: 'agent',
  purpose: 'fact-check',
  title: 'The first title',
}
const fixtureText = 'Synthetic retained text.'
const locator = { kind: 'unknown', label: 'unknown', start: null, end: null } as const

const draft = {
  courseId,
  title: 'A draft',
  shortDescription: null,
  description: null,
  iconFileId: null,
  origin: { kind: 'created' },
  state: 'draft',
  currentPlanVersion: null,
  currentCompositions: [],
  preferences: null,
  mainSessionId: null,
  lastPackageVersion: 0,
  rules: null,
  changeNumber: 0,
  createdAt: at,
  creationKey: 'fixture-course',
  deletion: null,
}

const fragment = (text: string) =>
  ({ locator, text, fragmentKind: 'verbatim', recognised: false, checkOriginal: false }) as const

const synthetic =
  (text = fixtureText, extra?: Pick<PreparedMaterial, 'authorizedReuse'>): PrepareMaterial =>
  (stage) =>
    stage({
      source: {
        kind: 'file',
        address: 'synthetic.txt',
        sourceLocation: '/private-fixture/synthetic.txt',
        mediaType: null,
        open: () => Readable.from([Buffer.from(fixtureText)]),
      },
      extraction: { fragments: [fragment(text)], gaps: [] },
      ...extra,
    })

test('a checked copy is staged inside its scope but decided after it, with immutable owned bytes', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-material-copy-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const original = join(root, 'private-fixture.txt')
  await writeFile(original, fixtureText)
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put(courseId, { v: 1, owner: courseId, data: draft })
    const queue = new CourseWriteQueue()
    try {
      const writer = createRecordWriter(store, fence, () => [])
      const publication = bindMaterialPublication(
        store,
        writer,
        captureDirectory(root),
        queue,
        eligible,
      )
      const order: string[] = []
      for (const table of [
        'course_files',
        'material_versions',
        'processing_results',
        'materials',
      ] as const) {
        const rows = store.table(table)
        const dispatch = rows.put.bind(rows)
        vi.spyOn(rows, 'put').mockImplementation(async (key, raw) => {
          order.push(table)
          await dispatch(key, raw)
        })
      }
      /**
       * Test scope release before the first durable record.
       * @param consume The publication's staging-only capability.
       * @param signal The current course write lifetime.
       * @returns The staged intent or acquisition refusal.
       */
      const prepare: PrepareMaterial = async (consume, signal) => {
        const result = await withAcquiredMaterialFile(
          {
            address: 'synthetic.txt',
            sourceLocation: original,
            async copy(write) {
              await write(await readFile(original))
              return undefined
            },
            onCopyFailure: () => ({ kind: 'material-unavailable', reason: 'access-denied' }),
          },
          signal,
          ({ source }) =>
            consume({
              source,
              extraction: {
                gaps: [],
                fragments: [
                  {
                    locator,
                    text: fixtureText,
                    fragmentKind: 'verbatim',
                    recognised: false,
                    checkOriginal: false,
                  },
                ],
              },
            }),
        )
        expect(order).toStrictEqual([])
        return result
      }
      const outcome = await addMaterial(publication, request, prepare)
      assert.equal(outcome.kind, 'acknowledged')
      expect(outcome.value).toMatchObject({
        title: 'The first title',
        state: 'recorded',
        completeness: 'full',
        currentVersion: 1,
        versions: [{ state: 'current', copyState: 'full' }],
      })
      const serialized = JSON.stringify(outcome)
      for (const hidden of [original, fixtureText, 'checksum', 'contentFileId'])
        expect(serialized).not.toContain(hidden)
      expect(order).toStrictEqual([
        'course_files',
        'course_files',
        'material_versions',
        'processing_results',
        'materials',
      ])
      const originalFile = [...store.table('course_files').entries()]
        .map(([key, raw]) => readCourseFileMetadata(key, raw))
        .find((file) => file?.role === 'material-original')
      assert.ok(originalFile)
      expect(
        await readFile(join(root, 'course-files', courseId, originalFile.relativePath), 'utf8'),
      ).toBe('Synthetic retained text.')
      expect(await readFile(original, 'utf8')).toBe('Synthetic retained text.')
    } finally {
      await queue.dispose()
      await store.close()
      vi.restoreAllMocks()
    }
  })
})

test('a provisional opaque gap decision is not authoritative or writable again', async ({
  onTestFinished,
}) => {
  const directory = await mkdtemp(join(tmpdir(), 'dsh-learn-material-publication-'))
  onTestFinished(() => rm(directory, { recursive: true, force: true }))
  await withNativeStore(join(directory, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const writer = createRecordWriter(store, fence, () => [])
    const data = {
      gapDecisionId: decisionId,
      courseId,
      gaps: [{ materialId, materialVersion: 1, resultNumber: 1, gapId: 'gap-1' }],
      choice: 'continue',
      confirmationId: materialId,
      decidedAt: at,
    }
    const value = { v: 1, owner: courseId, data }
    const intent = {
      table: 'gap_decisions',
      key: decisionId,
      courseId,
      value,
      contract: gapDecisionContract,
    } as const
    const rows = store.table('gap_decisions')
    const dispatch = rows.put.bind(rows)
    const written = Promise.withResolvers<undefined>()
    const release = Promise.withResolvers<undefined>()
    const ack = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, raw) => {
      await dispatch(key, raw)
      written.resolve(undefined)
      await release.promise
      throw Object.assign(new Error('synthetic acknowledgement loss'), { code: 'unknown-state' })
    })
    const writing = writer.write(intent)
    try {
      await written.promise
      expect(() => writer.read('gap_decisions', decisionId)).toThrow('Хранилище недоступно.')
      await expect(writer.write(intent)).rejects.toMatchObject({
        outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
      })
      expect(ack).toHaveBeenCalledTimes(1)
    } finally {
      release.resolve(undefined)
      await expect(writing).rejects.toMatchObject({
        outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
      })
      ack.mockRestore()
      await store.close()
    }
    const reopened = await facility.open(nativeDomain)
    try {
      const authoritative = createRecordWriter(reopened, fence, () => [])
      expect(authoritative.read('gap_decisions', decisionId)).toStrictEqual(value)
    } finally {
      await reopened.close()
    }
  })
})

for (const { name, committed, error, expected } of [
  {
    name: 'known disk failure',
    committed: false,
    error: { code: 'ERR_SQLITE_ERROR', errcode: 13 },
    expected: { kind: 'write-failed', reason: 'disk-full' },
  },
  {
    name: 'lost acknowledgement after commit',
    committed: true,
    error: { code: 'unknown-state' },
    expected: { kind: 'TOOL_OUTCOME_UNKNOWN' },
  },
  {
    name: 'unknown without commit',
    committed: false,
    error: { code: 'unknown-state' },
    expected: { kind: 'TOOL_OUTCOME_UNKNOWN' },
  },
] as const)
  test(`material interruption reopens to the durable answer: ${name}`, async ({
    onTestFinished,
  }) => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-learn-material-interruption-'))
    onTestFinished(() => rm(root, { recursive: true, force: true }))
    const directory = captureDirectory(root)
    await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
      const store = await facility.open(nativeDomain)
      const queue = new CourseWriteQueue()
      const writer = createRecordWriter(store, fence, () => [])
      const publication = bindMaterialPublication(store, writer, directory, queue, eligible)
      await store.table('courses').put(courseId, { v: 1, owner: courseId, data: draft })
      const rows = store.table('materials')
      const dispatch = rows.put.bind(rows)
      const started = Promise.withResolvers<string>()
      const release = Promise.withResolvers<undefined>()
      const put = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, raw) => {
        if (committed) await dispatch(key, raw)
        started.resolve(key)
        await release.promise
        throw Object.assign(new Error('synthetic deciding put failure'), error)
      })
      const writing = addMaterial(publication, request, synthetic())
      try {
        const key = await started.promise
        expect(() => publication.snapshot(courseId)).toThrow('Хранилище недоступно.')
        expect(() => writer.read('materials', key)).toThrow('Хранилище недоступно.')
        release.resolve(undefined)
        expect(await writing).toStrictEqual(expected)
        if (expected.kind === 'TOOL_OUTCOME_UNKNOWN') {
          const retry = vi.fn(synthetic())
          expect(await addMaterial(publication, request, retry)).toStrictEqual({
            kind: 'storage-unavailable',
            reason: 'read-failed',
          })
          expect(retry).not.toHaveBeenCalled()
        } else {
          expect(publication.snapshot(courseId)).toStrictEqual({ kind: 'readable', items: [] })
        }
        expect(put).toHaveBeenCalledTimes(1)
      } finally {
        release.resolve(undefined)
        await writing
        put.mockRestore()
        await queue.dispose()
        await store.close()
      }
      const reopened = await facility.open(nativeDomain)
      const nextQueue = new CourseWriteQueue()
      const next = bindMaterialPublication(
        reopened,
        createRecordWriter(reopened, fence, () => []),
        directory,
        nextQueue,
        eligible,
      )
      try {
        const snapshot = next.snapshot(courseId)
        assert.equal(snapshot.kind, 'readable')
        if (committed) {
          expect(snapshot.items).toMatchObject([
            {
              title: 'The first title',
              state: 'recorded',
              completeness: 'full',
              currentVersion: 1,
            },
          ])
        } else {
          expect(snapshot.items).toStrictEqual([])
        }
      } finally {
        await nextQueue.dispose()
        await reopened.close()
      }
    })
  })

test('only independently authorized reuse copies the settled result into another course', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-material-reuse-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const directory = captureDirectory(root)
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const queue = new CourseWriteQueue()
    for (const id of [courseId, materialId, decisionId]) {
      await store.table('courses').put(id, { v: 1, owner: id, data: { ...draft, courseId: id } })
    }
    const { plan, preferences } = planFixture('Fixture', 'Text', 0)
    await store.table('plan_versions').put(`${decisionId}/1`, {
      v: 1,
      owner: decisionId,
      data: { ...plan, courseId: decisionId, planVersion: 1, createdAt: at },
    })
    await store.table('courses').put(decisionId, {
      v: 1,
      owner: decisionId,
      data: {
        ...draft,
        courseId: decisionId,
        state: 'active',
        currentPlanVersion: 1,
        preferences,
        rules: plan.rules,
        changeNumber: 1,
      },
    })
    const publication = bindMaterialPublication(
      store,
      createRecordWriter(store, fence, () => []),
      directory,
      queue,
      eligible,
    )
    const snapshot = bindSourceSnapshot(store, () => {}, directory)
    try {
      const first = await addMaterial(publication, request, synthetic())
      assert.equal(first.kind, 'acknowledged')
      const { materialId: id } = first.value
      const same = await addMaterial(
        publication,
        { ...request, title: 'Ignore me', addedBy: 'learner', purpose: 'basis' },
        synthetic(),
      )
      expect(same).toMatchObject({
        kind: 'acknowledged',
        value: {
          materialId: id,
          addedBy: 'learner',
          state: 'candidate',
          title: 'The first title',
          purpose: 'fact-check',
        },
      })
      const noGrant = await addMaterial(
        publication,
        { ...request, courseId: materialId },
        synthetic('Local extraction.'),
      )
      const grant = await addMaterial(
        publication,
        { ...request, courseId: decisionId },
        synthetic('Unused local extraction.', { authorizedReuse: { courseId, materialId: id } }),
      )
      assert.equal(noGrant.kind, 'acknowledged')
      assert.equal(grant.kind, 'acknowledged')
      expect(new Set([id, noGrant.value.materialId, grant.value.materialId]).size).toBe(3)
      const activeRepeat = await addMaterial(
        publication,
        { ...request, courseId: decisionId, addedBy: 'learner' },
        synthetic(),
      )
      expect(activeRepeat).toMatchObject({
        kind: 'acknowledged',
        value: { materialId: grant.value.materialId, addedBy: 'learner', state: 'recorded' },
      })
      for (const [owner, resultId, text] of [
        [materialId, noGrant.value.materialId, 'Local extraction.'],
        [decisionId, grant.value.materialId, 'Synthetic retained text.'],
      ] as const) {
        const pin = { materialId: resultId, materialVersion: 1, resultNumber: 1 }
        const basis = { courseId: owner, changeNumber: 0 }
        expect(await snapshot.readFragments(basis, pin)).toStrictEqual({
          kind: 'readable',
          value: [{ locator, fragmentKind: 'verbatim', text }],
        })
      }
      expect([...store.table('course_files').entries()]).toHaveLength(6)
    } finally {
      await queue.dispose()
      await store.close()
    }
  })
})

test('a received closed link keeps the gap and reuses the address without exposing it', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-material-unread-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const queue = new CourseWriteQueue()
    const writer = createRecordWriter(store, fence, () => [])
    const publication = bindMaterialPublication(
      store,
      writer,
      captureDirectory(root),
      queue,
      eligible,
    )
    await store.table('courses').put(courseId, { v: 1, owner: courseId, data: draft })
    const address = 'https://fixture.invalid/private?state=synthetic'
    const open = vi.fn(() => Readable.from([Buffer.from('Private login shell.')]))
    const prepare: PrepareMaterial = (stage) =>
      stage({
        source: { kind: 'link', address, mediaType: 'text/html', open },
        extraction: { fragments: [], gaps: [{ locator, reason: 'no-access', remedy: null }] },
      })
    const link = { ...request, source: { kind: 'link' as const, location: address } }
    try {
      expect(await addMaterial(publication, { ...link, title: ' ' }, prepare)).toStrictEqual({
        kind: 'invalid-input',
        issues: [{ path: 'request.title', reason: 'empty', limit: null }],
      })
      expect(publication.snapshot(courseId)).toStrictEqual({ kind: 'readable', items: [] })
      const received = await addMaterial(publication, link, prepare)
      assert.equal(received.kind, 'acknowledged')
      expect(received.value).toMatchObject({
        completeness: 'none',
        currentVersion: null,
        gapsDecided: false,
        gaps: [{ locator, reason: 'no-access', remedy: null, decision: null }],
        versions: [{ state: 'received', copyState: 'none', noCopyReason: 'Копия недоступна.' }],
      })
      expect(JSON.stringify(received)).not.toContain('fixture.invalid')
      const key = `${courseId}/${received.value.materialId}`
      const saved = store.table('materials').get(key)
      assert.ok(
        saved &&
          typeof saved === 'object' &&
          'data' in saved &&
          typeof saved.data === 'object' &&
          saved.data !== null,
      )
      await store
        .table('materials')
        .put(key, { ...saved, data: { ...saved.data, storedState: 'excluded' } })
      const repeated = await addMaterial(publication, { ...link, title: 'Not a rename' }, prepare)
      expect(repeated).toMatchObject({
        kind: 'acknowledged',
        value: {
          materialId: received.value.materialId,
          title: 'The first title',
          state: 'candidate',
        },
      })
      expect(open).not.toHaveBeenCalled()
      expect([...store.table('course_files').entries()]).toStrictEqual([])

      const readSubtitle: PrepareMaterial = (stage) =>
        stage({
          source: {
            kind: 'file',
            address: 'synthetic.txt',
            sourceLocation: '/private-fixture/synthetic.txt',
            mediaType: null,
            open,
          },
          mediaType: 'text/vtt',
          partialCopy: true,
          extraction: {
            fragments: [fragment('A supplied fragment.')],
            gaps: [{ locator, reason: 'file-damaged', remedy: null }],
          },
        })
      expect(
        await addMaterial(publication, { ...request, transcriptOf: materialId }, readSubtitle),
      ).toStrictEqual({ kind: 'entity-not-found', entity: 'material', id: materialId })
      expect(
        await addMaterial(
          publication,
          { ...request, transcriptOf: received.value.materialId },
          readSubtitle,
        ),
      ).toStrictEqual({
        kind: 'invalid-input',
        issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
      })
      expect(open).not.toHaveBeenCalled()
      const abort = new AbortController()
      const afterStage: PrepareMaterial = async (stage, signal) => {
        const staged = await readSubtitle(stage, signal)
        abort.abort()
        return staged
      }
      expect(await addMaterial(publication, request, afterStage, abort.signal)).toStrictEqual({
        kind: 'ABORTED',
      })
      expect([...store.table('course_files').entries()]).toStrictEqual([])
      expect(await addMaterial(publication, request, readSubtitle)).toMatchObject({
        kind: 'acknowledged',
        value: {
          currentVersion: 1,
          completeness: 'partial',
          versions: [
            {
              state: 'current',
              copyState: 'partial',
              noCopyReason: 'Копия сохранена не полностью.',
            },
          ],
        },
      })
    } finally {
      await queue.dispose()
      await store.close()
    }
  })
})
