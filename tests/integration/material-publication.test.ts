import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'

import { expect, test, vi } from 'vitest'

import { withAcquiredMaterialFile } from '../../packages/learn/src/host/materials/service/acquire-material-file.ts'
import {
  addMaterial,
  type MaterialPublication,
  type PreparedMaterial,
  type PrepareMaterial,
} from '../../packages/learn/src/host/materials/service/add-material.ts'
import { gapDecisionContract } from '../../packages/learn/src/host/materials/storage/gap-decision-record.ts'
import { bindMaterialPublication } from '../../packages/learn/src/host/materials/storage/material-publication.ts'
import {
  bindSourceSnapshot,
  materialsContract,
  materialVersionsContract,
  processingResultsContract,
} from '../../packages/learn/src/host/materials/storage/source-snapshot.ts'
import {
  createCourseFileRepository,
  readCourseFileMetadata,
} from '../../packages/learn/src/host/reading/index.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  nativeDomain,
  type openNativeDomain,
} from '../../packages/learn/src/host/storage/native-domain.ts'
import { captureDirectory } from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { classifyRecord } from '../../packages/learn/src/host/storage/record-envelope.ts'
import {
  createRecordWriter,
  isCourseHistorySettled,
} from '../../packages/learn/src/host/storage/record-writer.ts'
import { StoreError } from '../../packages/learn/src/host/storage/store-error.ts'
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

test('invalid add fields cannot enter preparation or the course write scope', async () => {
  const within = vi.fn<MaterialPublication['within']>()
  const prepare = vi.fn(synthetic())
  const source = request.source
  const bad = (fields: object) => Object.assign({}, request, fields)
  const cases: ReadonlyArray<
    readonly [LearnMaterialWriteAddRequest, string, string, number | null]
  > = [
    [bad({ courseId: 'invalid' }), 'courseId', 'format', null],
    [bad({ purpose: 'invalid' }), 'purpose', 'unknown-value', null],
    [bad({ addedBy: 'package-author' }), 'addedBy', 'unknown-value', null],
    [bad({ transcriptOf: 'invalid' }), 'transcriptOf', 'unknown-value', null],
    [bad({ source: { kind: 'invalid' } }), 'source.kind', 'unknown-value', null],
    [
      bad({ source: { ...source, text: 'Not a location' } }),
      'source.text',
      'not-allowed-together',
      null,
    ],
    [bad({ source: { kind: 'file' } }), 'source.location', 'required', null],
    [bad({ source: { ...source, location: ' ' } }), 'source.location', 'empty', null],
    [
      bad({ source: { ...source, location: 'a'.repeat(4097) } }),
      'source.location',
      'too-long',
      4096,
    ],
    [bad({ title: 'a'.repeat(201) }), 'title', 'too-long', 200],
  ]
  for (const [invalid, field, reason, limit] of cases) {
    expect(await addMaterial({ within }, invalid, prepare)).toStrictEqual({
      kind: 'invalid-input',
      issues: [{ path: `request.${field}`, reason, limit }],
    })
  }
  expect(within).not.toHaveBeenCalled()
  expect(prepare).not.toHaveBeenCalled()
})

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

/**
 * @param onTestFinished Removes only this fixture's retained profile.
 * @param exercise The real store, queue and adapter for one synthetic course.
 */
async function withPublicationFixture(
  onTestFinished: (cleanup: () => Promise<void>) => void,
  exercise: (facts: {
    store: Awaited<ReturnType<typeof openNativeDomain>>
    writer: ReturnType<typeof createRecordWriter>
    queue: CourseWriteQueue
    directory: ReturnType<typeof captureDirectory>
    publication: ReturnType<typeof bindMaterialPublication>
  }) => Promise<void>,
) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-material-boundary-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  const directory = captureDirectory(root)
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const queue = new CourseWriteQueue()
    const writer = createRecordWriter(store, fence, () => [])
    const publication = bindMaterialPublication(store, writer, directory, queue, eligible)
    try {
      await store.table('courses').put(courseId, { v: 1, owner: courseId, data: draft })
      await exercise({ store, writer, queue, directory, publication })
    } finally {
      await queue.dispose()
      await store.close()
      vi.restoreAllMocks()
    }
  })
}

function fromFile(
  prepared: Pick<PreparedMaterial, 'extraction'> & Partial<PreparedMaterial>,
): PreparedMaterial {
  return {
    source: {
      kind: 'file',
      address: 'synthetic.txt',
      sourceLocation: '/private-fixture/synthetic.txt',
      mediaType: null,
      open: () => Readable.from([Buffer.from(fixtureText)]),
    },
    ...prepared,
  }
}

const fileContent = { fragments: [fragment(fixtureText)], gaps: [] }
const unsafe = { kind: 'storage-unavailable', reason: 'read-failed' }
const invalidSource = {
  kind: 'invalid-input',
  issues: [{ path: 'request.source', reason: 'unknown-value', limit: null }],
}
const missingSource = {
  kind: 'invalid-input',
  issues: [{ path: 'request.source', reason: 'required', limit: null }],
}

test('a preparation cannot publish a missing, mismatched, invalid or unstable acquisition', async ({
  onTestFinished,
}) => {
  await withPublicationFixture(onTestFinished, async ({ publication, store, writer }) => {
    expect(await addMaterial(publication, request)).toStrictEqual(missingSource)
    expect(
      await addMaterial(publication, request, () => Promise.resolve({ kind: 'staged' })),
    ).toStrictEqual(missingSource)
    const candidate = fromFile({ extraction: fileContent })
    const refused: ReadonlyArray<PreparedMaterial> = [
      fromFile({
        extraction: fileContent,
        source: { kind: 'link', address: 'fixture.invalid', open: null, mediaType: null },
      }),
      fromFile({ extraction: { fragments: [], gaps: [] } }),
      fromFile({ extraction: { fragments: [fragment(' ')], gaps: [] } }),
      fromFile({
        extraction: {
          fragments: [
            {
              ...fragment(fixtureText),
              locator: { kind: 'page', label: 'Heading', start: 1, end: 1 },
            },
            {
              ...fragment(fixtureText),
              locator: { kind: 'page', label: 'Heading', start: 2, end: 2 },
            },
          ],
          gaps: [],
        },
      }),
      fromFile({
        extraction: {
          fragments: [],
          gaps: [
            Object.assign(
              { locator, reason: 'no-access' as const, remedy: null },
              { reason: 'invalid' },
            ),
          ],
        },
      }),
    ]
    for (const bad of refused) {
      expect(await addMaterial(publication, request, (stage) => stage(bad))).toStrictEqual(
        invalidSource,
      )
    }
    const twice: PrepareMaterial = async (stage) => {
      expect(await stage(candidate)).toStrictEqual({ kind: 'staged' })
      return stage(candidate)
    }
    expect(await addMaterial(publication, request, twice)).toStrictEqual(invalidSource)
    assert.equal(candidate.source.kind, 'file')
    const feed = vi
      .fn(candidate.source.open)
      .mockImplementationOnce(() => Readable.from([Buffer.from('Changing input')]))
    const unstable = { ...candidate, source: { ...candidate.source, open: feed } }
    expect(await addMaterial(publication, request, (stage) => stage(unstable))).toStrictEqual(
      unsafe,
    )
    const nativeRead = writer.read
    const occupied = vi
      .spyOn(writer, 'read')
      .mockImplementation((table, key) =>
        table === 'material_versions' ? null : nativeRead(table, key),
      )
    expect(await addMaterial(publication, request, synthetic())).toStrictEqual(unsafe)
    occupied.mockRestore()
    expect(publication.snapshot(courseId)).toStrictEqual({ kind: 'readable', items: [] })
    expect([...store.table('course_files').entries()]).toStrictEqual([])
  })
})

test('missing, corrupt and ineligible authority or cancellation never trigger preparation', async ({
  onTestFinished,
}) => {
  await withPublicationFixture(
    onTestFinished,
    async ({ publication, store, writer, queue, directory }) => {
      const prepare = vi.fn(synthetic())
      expect(
        await addMaterial(publication, { ...request, courseId: decisionId }, prepare),
      ).toStrictEqual({ kind: 'entity-not-found', entity: 'course', id: decisionId })
      expect(publication.snapshot(decisionId)).toStrictEqual({
        kind: 'unreadable',
        reason: 'missing',
      })
      const closed = bindMaterialPublication(store, writer, directory, queue, () => false)
      expect(await addMaterial(closed, request, prepare)).toStrictEqual(unsafe)
      const abort = new AbortController()
      abort.abort()
      expect(await addMaterial(publication, request, prepare, abort.signal)).toStrictEqual({
        kind: 'ABORTED',
      })
      const put = (data: unknown) =>
        store.table('courses').put(courseId, { v: 1, owner: courseId, data })
      const { plan, preferences } = planFixture('Fixture', 'Text', 0)
      for (const record of [
        null,
        {
          ...draft,
          state: 'deleting',
          deletion: { confirmedAt: at, sessionIds: [], lastFailure: null },
        },
        {
          ...draft,
          state: 'active',
          currentPlanVersion: 1,
          preferences,
          rules: plan.rules,
          changeNumber: 1,
        },
      ]) {
        await put(record)
        expect(await addMaterial(publication, request, prepare)).toStrictEqual(unsafe)
      }
      expect(prepare).not.toHaveBeenCalled()
      await put(draft)
      const midflight = new AbortController()
      const stopped: PrepareMaterial = (_stage, signal) => {
        midflight.abort()
        signal.throwIfAborted()
        return Promise.resolve({ kind: 'staged' })
      }
      expect(await addMaterial(publication, request, stopped, midflight.signal)).toStrictEqual({
        kind: 'ABORTED',
      })
      const inaccessible: PrepareMaterial = () =>
        Promise.reject(
          new StoreError(
            { kind: 'content-unavailable', reason: 'missing', entity: 'material', id: materialId },
            'fixture',
          ),
        )
      expect(await addMaterial(publication, request, inaccessible)).toStrictEqual(unsafe)
      await store
        .table('materials')
        .put(`${courseId}/${materialId}`, { v: 1, owner: courseId, data: null })
      expect(await addMaterial(publication, request, prepare)).toStrictEqual(unsafe)
      expect([...store.table('course_files').entries()]).toStrictEqual([])
    },
  )
})

const untitled = { kind: 'add', addedBy: 'learner', purpose: 'basis' } as const
const extractionWithGap = {
  fragments: [fragment('Partly ready.')],
  gaps: [{ locator, reason: 'file-damaged', remedy: null }],
} as const

test('default labels and repeat projections do not reveal protected source locations', async ({
  onTestFinished,
}) => {
  await withPublicationFixture(onTestFinished, async ({ publication, store }) => {
    const text = {
      ...untitled,
      courseId,
      source: { kind: 'chat-text' as const, text: 'Private pasted fixture.' },
    }
    const pasted = await addMaterial(publication, text)
    assert.equal(pasted.kind, 'acknowledged')
    expect(pasted.value).toMatchObject({ title: 'Текст из чата', currentVersion: 1 })
    expect(JSON.stringify(pasted)).not.toContain('Private pasted fixture.')
    const pastedAlias = fromFile({
      extraction: fileContent,
      source: {
        kind: 'file',
        address: 'same.txt',
        sourceLocation: '/private-fixture/same.txt',
        mediaType: null,
        open: () => Readable.from([Buffer.from('Private pasted fixture.')]),
      },
    })
    assert.equal(pastedAlias.source.kind, 'file')
    const same = await addMaterial(publication, request, (stage) => stage(pastedAlias))
    expect(same).toStrictEqual(pasted)
    expect(await addMaterial(publication, text)).toStrictEqual(pasted)

    const file = { ...untitled, courseId, source: request.source }
    const basename = await addMaterial(publication, file, synthetic())
    expect(basename).toMatchObject({ kind: 'acknowledged', value: { title: 'synthetic.txt' } })
    const withoutLabel = fromFile({
      extraction: fileContent,
      partialCopy: true,
      source: { ...pastedAlias.source, address: '/private-fixture/same.txt' },
    })
    expect(await addMaterial(publication, file, (stage) => stage(withoutLabel))).toMatchObject({
      kind: 'acknowledged',
      value: { title: 'Файл', versions: [{ origin: { address: '' } }] },
    })

    const src = { kind: 'source-course' as const, location: 'https://course.invalid/sample' }
    const sourceCourse: PrepareMaterial = (stage) =>
      stage({
        source: { kind: 'source-course', address: src.location, mediaType: null, open: null },
        extraction: extractionWithGap,
        documentTitle: 'A reader-supplied title',
      })
    expect(
      await addMaterial(publication, { ...untitled, courseId, source: src }, sourceCourse),
    ).toMatchObject({ kind: 'acknowledged', value: { title: 'A reader-supplied title' } })

    const moved = fromFile({ extraction: fileContent })
    assert.equal(moved.source.kind, 'file')
    const newPath = {
      ...moved,
      source: { ...moved.source, sourceLocation: '/private-fixture/moved.txt' },
    }
    expect(await addMaterial(publication, file, (stage) => stage(newPath))).toStrictEqual(basename)
    expect([...store.table('materials').entries()]).toHaveLength(4)

    const link = {
      ...untitled,
      courseId,
      source: { kind: 'link' as const, location: 'https://fixture.invalid/unread' },
    }
    const notText: PrepareMaterial = (stage) =>
      stage({
        source: {
          kind: 'link',
          address: link.source.location,
          mediaType: 'application/octet-stream',
          open: () => Readable.from([Buffer.from('Unread binary')]),
        },
        extraction: {
          fragments: [],
          gaps: [{ locator, reason: 'format-unsupported', remedy: null }],
        },
      })
    expect(await addMaterial(publication, link, notText)).toMatchObject({
      kind: 'acknowledged',
      value: { title: 'Ссылка', currentVersion: null, versions: [{ copyState: 'full' }] },
    })
  })
})

test('cancellation after staging, during file acknowledgement, and on repeat admits no deciding put', async ({
  onTestFinished,
}) => {
  await withPublicationFixture(onTestFinished, async ({ publication, store }) => {
    const first = await addMaterial(publication, request, synthetic())
    assert.equal(first.kind, 'acknowledged')
    for (const addedBy of ['agent', 'learner'] as const) {
      const requestAbort = new AbortController()
      const prepare: PrepareMaterial = async (stage, signal) => {
        const prepared = await synthetic()(stage, signal)
        requestAbort.abort()
        return prepared
      }
      expect(
        await addMaterial(publication, { ...request, addedBy }, prepare, requestAbort.signal),
      ).toStrictEqual({ kind: 'ABORTED' })
    }
    const gate = new AbortController()
    const table = store.table('course_files')
    const put = table.put.bind(table)
    const fileWrites = vi.spyOn(table, 'put').mockImplementation(async (key, value) => {
      await put(key, value)
      if (fileWrites.mock.calls.length === 2) gate.abort()
    })
    const different = fromFile({ extraction: fileContent, partialCopy: true })
    expect(
      await addMaterial(publication, request, (stage) => stage(different), gate.signal),
    ).toStrictEqual({ kind: 'ABORTED' })
    expect(publication.snapshot(courseId)).toStrictEqual({ kind: 'readable', items: [first.value] })
    expect([...store.table('material_versions').entries()]).toHaveLength(1)
  })
})

test('pending material, version and file puts cannot furnish content or deletion proof', async ({
  onTestFinished,
}) => {
  await withPublicationFixture(
    onTestFinished,
    async ({ publication, store, writer, directory }) => {
      const first = await addMaterial(publication, request, synthetic())
      assert.equal(first.kind, 'acknowledged')
      const materialId = first.value.materialId
      const key = `${courseId}/${materialId}`
      const tables = store.table('materials')
      const raw = tables.get(key)
      const material = classifyRecord(key, raw, materialsContract)
      assert.equal(material.kind, 'readable')
      const value = { v: 1, owner: courseId, data: material.data }
      const snapshot = bindSourceSnapshot(store, () => {}, directory)
      const basis = { courseId, changeNumber: 0 }
      const pin = { materialId, materialVersion: 1, resultNumber: 1 }
      const files = [...store.table('course_files').entries()].map(([key, raw]) =>
        readCourseFileMetadata(key, raw),
      )
      const original = files.find((item) => item?.role === 'material-original')
      const result = files.find((item) => item?.role === 'material-result')
      assert.ok(original && result)
      const read = () => snapshot.readFragments(basis, pin)
      const hold = Promise.withResolvers<undefined>()
      const spy = vi.spyOn(tables, 'put').mockImplementationOnce(async () => {
        await hold.promise
      })
      const inFlight = read()
      const deciding = writer.write({
        table: 'materials',
        key,
        courseId,
        value,
        contract: materialsContract,
      })
      try {
        expect(isCourseHistorySettled(store, courseId)).toBe(false)
        expect(() => snapshot.readMaterial(basis, materialId)).toThrow('Хранилище недоступно.')
        expect(snapshot.readMaterialFileUse(original)).toBeUndefined()
        await expect(read()).rejects.toMatchObject({ outcome: unsafe })
        await expect(inFlight).rejects.toMatchObject({ outcome: unsafe })
      } finally {
        hold.resolve(undefined)
        await deciding
        spy.mockRestore()
      }
      const privateRows = store.table('course_files')
      const pauseFile = Promise.withResolvers<undefined>()
      const filePut = vi.spyOn(privateRows, 'put').mockImplementationOnce(async () => {
        await pauseFile.promise
      })
      const changingFile = createCourseFileRepository(directory, writer).confirm(result)
      try {
        await expect(read()).rejects.toMatchObject({ outcome: unsafe })
        expect(snapshot.readMaterialFileUse(result)).toBeUndefined()
      } finally {
        pauseFile.resolve(undefined)
        await changingFile
        filePut.mockRestore()
      }
      const resultKey = `${key}/1/1`
      const storedResult = classifyRecord(
        resultKey,
        store.table('processing_results').get(resultKey),
        processingResultsContract,
      )
      assert.equal(storedResult.kind, 'readable')
      const imageId = decisionId
      await store.table('processing_results').put(resultKey, {
        v: 1,
        owner: courseId,
        data: { ...storedResult.data, imageFileIds: [imageId] },
      })
      const image = { courseId, fileId: imageId, role: 'material-result' }
      expect(snapshot.readMaterialFileUse(image)).toMatchObject({
        kind: 'material-result',
        erased: false,
      })
      const versionKey = `${key}/1`
      const versions = store.table('material_versions')
      const version = classifyRecord(versionKey, versions.get(versionKey), materialVersionsContract)
      assert.equal(version.kind, 'readable')
      const pauseVersion = Promise.withResolvers<undefined>()
      const versionPut = vi.spyOn(versions, 'put').mockImplementationOnce(async () => {
        await pauseVersion.promise
      })
      const changingVersion = writer.write({
        table: 'material_versions',
        key: versionKey,
        courseId,
        value: { v: 1, owner: courseId, data: version.data },
        contract: materialVersionsContract,
      })
      try {
        expect(snapshot.readMaterialFileUse(image)).toBeUndefined()
        expect(snapshot.readMaterialFileUse(original)).toBeUndefined()
      } finally {
        pauseVersion.resolve(undefined)
        await changingVersion
        versionPut.mockRestore()
      }
    },
  )
})

test('projection honors an acting plan, confirmed gap choice and an erased historical version', async ({
  onTestFinished,
}) => {
  await withPublicationFixture(onTestFinished, async ({ publication, store }) => {
    const first = await addMaterial(publication, request, (stage) =>
      stage(fromFile({ extraction: extractionWithGap })),
    )
    assert.equal(first.kind, 'acknowledged')
    const ref = first.value.gaps[0]?.ref
    assert.ok(ref)
    const id = first.value.materialId
    const key = `${courseId}/${id}/1`
    const { plan, preferences } = planFixture('Fixture', 'Text', 0)
    await store.table('plan_versions').put(`${courseId}/1`, {
      v: 1,
      owner: courseId,
      data: {
        ...plan,
        courseId,
        planVersion: 1,
        createdAt: at,
        materials: [{ materialId: id, materialVersion: 1 }],
      },
    })
    await store.table('courses').put(courseId, {
      v: 1,
      owner: courseId,
      data: {
        ...draft,
        state: 'active',
        currentPlanVersion: 1,
        preferences,
        rules: plan.rules,
        changeNumber: 1,
      },
    })
    const seed = {
      gapDecisionId: decisionId,
      courseId,
      choice: 'continue',
      confirmationId: materialId,
      decidedAt: at,
    }
    await store.table('gap_decisions').put(decisionId, {
      v: 1,
      owner: courseId,
      data: {
        ...seed,
        gaps: [
          { ...ref, materialVersion: 2 },
          { ...ref, resultNumber: 2 },
          { ...ref, gapId: 'other-place' },
          ref,
        ],
      },
    })
    expect(publication.snapshot(courseId)).toMatchObject({
      kind: 'readable',
      items: [{ state: 'approved', gapsDecided: true, gaps: [{ decision: 'continue' }] }],
    })
    const versions = store.table('material_versions')
    const original = versions.get(key)
    assert.ok(
      original &&
        typeof original === 'object' &&
        'data' in original &&
        original.data &&
        typeof original.data === 'object',
    )
    await versions.put(key, {
      ...original,
      data: { ...original.data, storedState: 'erased', erasedResultNumber: 1 },
    })
    expect(publication.snapshot(courseId)).toMatchObject({
      kind: 'readable',
      items: [{ currentVersion: null, completeness: 'none', versions: [{ state: 'erased' }] }],
    })
    const restored = await addMaterial(publication, request, synthetic())
    expect(restored).toMatchObject({ kind: 'acknowledged', value: { state: 'recorded' } })
    const stored = classifyRecord(
      `${courseId}/${id}`,
      store.table('materials').get(`${courseId}/${id}`),
      materialsContract,
    )
    assert.equal(stored.kind, 'readable')
    await store.table('materials').put(`${courseId}/${decisionId}`, {
      v: 1,
      owner: courseId,
      data: { ...stored.data, materialId: decisionId, firstReadVersion: null },
    })
    const snapshot = publication.snapshot(courseId)
    assert.equal(snapshot.kind, 'readable')
    const item = snapshot.items.find(({ materialId }) => materialId === decisionId)
    expect(item).toStrictEqual({
      ...first.value,
      materialId: decisionId,
      state: 'recorded',
      completeness: 'none',
      currentVersion: null,
      gaps: [],
      gapsDecided: true,
      versions: [],
    })
  })
})

test('only an owned video can accompany publication of a received subtitle', async ({
  onTestFinished,
}) => {
  await withPublicationFixture(onTestFinished, async ({ publication }) => {
    const source = { kind: 'link' as const, location: 'https://fixture.invalid/video' }
    const open = () => Readable.from([Buffer.from('Video bytes.')])
    const acquire: PrepareMaterial = (stage) =>
      stage({
        source: { kind: 'link', address: source.location, mediaType: 'video/mp4', open },
        extraction: {
          fragments: [],
          gaps: [{ locator, reason: 'speech-not-analysed', remedy: null }],
        },
      })
    const video = await addMaterial(publication, { ...request, source }, acquire)
    assert.equal(video.kind, 'acknowledged')
    const transcriptOf = video.value.materialId
    expect(
      await addMaterial(publication, { ...request, source, transcriptOf }, acquire),
    ).toMatchObject({
      kind: 'invalid-input',
      issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
    })
    expect(await addMaterial(publication, { ...request, transcriptOf }, synthetic())).toMatchObject(
      {
        kind: 'invalid-input',
        issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
      },
    )
    const acquireSubtitle: PrepareMaterial = (stage) =>
      stage(fromFile({ extraction: fileContent, mediaType: 'application/x-subrip' }))
    expect(
      await addMaterial(publication, { ...request, transcriptOf }, acquireSubtitle),
    ).toMatchObject({
      kind: 'acknowledged',
      value: { currentVersion: 1, transcriptOf: null },
    })
  })
})

test('a same-profile grant cannot reuse a missing, augmented, corrupt or withdrawn result', async ({
  onTestFinished,
}) => {
  await withPublicationFixture(
    onTestFinished,
    async ({ publication, store, directory, writer }) => {
      const first = await addMaterial(publication, request, synthetic())
      assert.equal(first.kind, 'acknowledged')
      const id = first.value.materialId
      const sourceResult = `${courseId}/${id}/1/1`
      const rows = store.table('processing_results')
      const previous = classifyRecord(
        sourceResult,
        rows.get(sourceResult),
        processingResultsContract,
      )
      assert.equal(previous.kind, 'readable')
      const { data } = previous
      const grant = { courseId, materialId: id }
      const ready = synthetic('Prepared locally.', { authorizedReuse: grant })
      const setResult = (change: Partial<typeof data>) =>
        rows.put(sourceResult, { v: 1, owner: courseId, data: { ...data, ...change } })
      const snapshot = bindSourceSnapshot(store, () => {}, directory)
      const next = async (prepare: PrepareMaterial, source = request.source) => {
        const owner = randomUUID()
        await store
          .table('courses')
          .put(owner, { v: 1, owner, data: { ...draft, courseId: owner } })
        const result = await addMaterial(
          publication,
          { ...request, courseId: owner, source },
          prepare,
        )
        if (result.kind !== 'acknowledged') return result
        return snapshot.readFragments(
          { courseId: owner, changeNumber: 0 },
          {
            materialId: result.value.materialId,
            materialVersion: 1,
            resultNumber: 1,
          },
        )
      }
      const local = {
        kind: 'readable',
        value: [{ locator, fragmentKind: 'verbatim', text: 'Prepared locally.' }],
      }
      expect(
        await next(
          synthetic('Prepared locally.', { authorizedReuse: { ...grant, materialId: decisionId } }),
        ),
      ).toStrictEqual(local)
      const loc = 'https://fixture.invalid/another-kind'
      const prepareLink: PrepareMaterial = (stage) =>
        stage({
          source: {
            kind: 'link',
            address: loc,
            mediaType: 'text/plain',
            open: () => Readable.from([Buffer.from(fixtureText)]),
          },
          extraction: { fragments: [fragment('Prepared locally.')], gaps: [] },
          authorizedReuse: grant,
        })
      expect(await next(prepareLink, { kind: 'link', location: loc })).toStrictEqual(local)
      await setResult({ operationId: decisionId })
      expect(await next(ready)).toStrictEqual(local)

      const original = [...store.table('course_files').entries()]
        .map(([key, raw]) => readCourseFileMetadata(key, raw))
        .find((file) => file?.courseId === courseId && file.role === 'material-original')
      assert.ok(original)
      await setResult({ contentFileId: original.fileId })
      expect(await next(ready)).toStrictEqual(unsafe)
      // The referenced file still has verified bytes but those bytes are not a result payload.
      const files = createCourseFileRepository(directory, writer)
      await files.confirm({ ...original, role: 'material-result', audience: 'server' })
      expect(await next(ready)).toStrictEqual(local)

      await setResult({})
      const read = writer.read
      let reads = 0
      const source = vi.spyOn(writer, 'read').mockImplementation((table, key) => {
        // The authorized course vanishes between initial authority and the post-I/O check.
        if (table === 'courses' && key === courseId && ++reads === 2) return undefined
        return read(table, key)
      })
      expect(await next(ready)).toStrictEqual(local)
      expect(reads).toBe(2)
      source.mockRestore()

      const otherBytes = fromFile({
        extraction: { fragments: [fragment('Prepared locally.')], gaps: [] },
        authorizedReuse: grant,
      })
      assert.equal(otherBytes.source.kind, 'file')
      const notMatching = {
        ...otherBytes,
        source: {
          ...otherBytes.source,
          open: () => Readable.from([Buffer.from('Different bytes.')]),
        },
      }
      expect(await next((stage) => stage(notMatching))).toStrictEqual(local)
    },
  )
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
