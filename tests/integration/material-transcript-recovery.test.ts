import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'

import { expect, test, vi } from 'vitest'

import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import { readSubtitleCues } from '../../packages/learn/src/host/materials/model/read-subtitle-cues.ts'
import {
  addMaterial,
  type PrepareMaterial,
} from '../../packages/learn/src/host/materials/service/add-material.ts'
import { updateMaterial } from '../../packages/learn/src/host/materials/service/update-material.ts'
import { readConfirmedMaterialGapDecisions } from '../../packages/learn/src/host/materials/storage/material-gap-snapshot.ts'
import { bindMaterialListSnapshot } from '../../packages/learn/src/host/materials/storage/material-list-snapshot.ts'
import { bindMaterialPublication } from '../../packages/learn/src/host/materials/storage/material-publication.ts'
import { bindMaterialUpdate } from '../../packages/learn/src/host/materials/storage/material-update.ts'
import { bindSourceSnapshot } from '../../packages/learn/src/host/materials/storage/source-snapshot.ts'
import { createCourseFileRepository } from '../../packages/learn/src/host/reading/index.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import {
  nativeDomain,
  type openNativeDomain,
} from '../../packages/learn/src/host/storage/native-domain.ts'
import { captureDirectory } from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { profileKey } from '../../packages/learn/src/host/storage/record-formats.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { stageCourseFile } from '../../packages/learn/src/host/storage/stage-course-file.ts'
import { prepareStartupRecovery } from '../../packages/learn/src/host/storage/startup-recovery.ts'
import { readStoreGeneration } from '../../packages/learn/src/host/storage/store-state.ts'
import { courseId, initializeProfile, stepId } from '../fixtures/storage/course-crash-profile.ts'
import { withNativeStore } from './fixtures/native-store.ts'

async function profile(onTestFinished: (run: () => Promise<void>) => void) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-transcripts-'))
  onTestFinished(() => rm(root, { force: true, recursive: true }))
  await initializeProfile(root)
  return join(root, 'profiles', 'test-profile', 'dsh-learn')
}

const eligible = () => true
const at = (start: number, end: number) =>
  ({ kind: 'time', label: `${String(start)}–${String(end)} с`, start, end }) as const
const videoPreparation =
  (name: string): PrepareMaterial =>
  (stage) =>
    stage({
      source: {
        kind: 'file',
        address: name,
        sourceLocation: name,
        mediaType: null,
        open: () => Readable.from([Buffer.from(name)]),
      },
      mediaType: 'video/mp4',
      extraction: {
        fragments: [],
        gaps: [
          { locator: at(0, 3), reason: 'speech-not-analysed', remedy: null },
          { locator: at(2, 10), reason: 'speech-not-analysed', remedy: null },
          { locator: at(0, 3), reason: 'image-not-analysed', remedy: null },
        ],
      },
    })
const captions = Buffer.from('1\n00:00:01,000 --> 00:00:03,000\nSynthetic caption.\n')
const subtitle: PrepareMaterial = (stage) =>
  stage({
    source: {
      kind: 'file',
      address: 'captions.srt',
      sourceLocation: 'captions.srt',
      mediaType: null,
      open: () => Readable.from([captions]),
    },
    mediaType: 'application/x-subrip',
    extraction: readSubtitleCues(captions, 'srt'),
  })

const vtt = Buffer.from('WEBVTT\n\n00:01.000 --> 00:03.000\nSupplied words.\n')
const webvtt: PrepareMaterial = (stage) =>
  stage({
    source: {
      kind: 'file',
      address: 'captions.vtt',
      sourceLocation: 'captions.vtt',
      mediaType: null,
      open: () => Readable.from([vtt]),
    },
    mediaType: 'text/vtt',
    extraction: readSubtitleCues(vtt, 'webvtt'),
  })
const request = {
  kind: 'add',
  courseId,
  source: { kind: 'file', location: 'fixture' },
  addedBy: 'learner',
  purpose: 'basis',
} as const

async function add(
  publication: ReturnType<typeof bindMaterialPublication>,
  prepare: PrepareMaterial,
  transcriptOf?: string,
) {
  const result = await addMaterial(
    publication,
    { ...request, ...(transcriptOf ? { transcriptOf } : {}) },
    prepare,
  )
  assert(result.kind === 'acknowledged', `add failed: ${result.kind}`)
  return result.value
}

// Native close/reopen and public workflow projections, never the reader's private transforms.
async function withOpening(
  root: string,
  run: (facts: ReturnType<typeof opening>) => Promise<void>,
) {
  await withNativeStore(join(root, 'courses.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    const facts = opening(store, root)
    try {
      await run(facts)
    } finally {
      await facts.queue.dispose()
      await store.close()
    }
  })
}

function opening(store: Awaited<ReturnType<typeof openNativeDomain>>, root: string) {
  const directory = captureDirectory(root)
  const generation = readStoreGeneration(store.table('store_state').get(profileKey))
  const inventory = inspectPublicationInventory(store)
  const writer = createRecordWriter(
    store,
    createGenerationFence(generation),
    (id) => inventory.course(id).scope,
  )
  const queue = new CourseWriteQueue()
  const publication = bindMaterialPublication(store, writer, directory, queue, eligible)
  const updates = bindMaterialUpdate(writer, queue, eligible, publication)
  const facts = bindSourceSnapshot(store, () => {}, directory)
  const list = bindMaterialListSnapshot(store, readConfirmedMaterialGapDecisions)
  return { store, writer, directory, queue, publication, updates, facts, generation, list }
}

test('add publishes readable subtitle cues then links an immutable video result without closing frame gaps', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, facts, store }) => {
    const video = await add(publication, videoPreparation('one.mp4'))
    const linked = await add(publication, subtitle, video.materialId)
    expect(linked.transcriptOf).toEqual({ materialId: video.materialId, materialVersion: 1 })
    const basis = { courseId, changeNumber: 0 }
    const read = (materialId: string, resultNumber: number) =>
      facts.readFragments(basis, { materialId, materialVersion: 1, resultNumber })
    const cues = {
      kind: 'readable',
      value: [
        {
          locator: { kind: 'time', label: '1–3 с', start: 1, end: 3 },
          fragmentKind: 'verbatim',
          text: 'Synthetic caption.',
        },
      ],
    }
    expect(await read(linked.materialId, 1)).toEqual(cues)
    expect(await read(video.materialId, 2)).toEqual(cues)
    expect(await read(video.materialId, 1)).toEqual({ kind: 'readable', value: [] })
    expect(
      store.table('processing_results').get(`${courseId}/${video.materialId}/1/2`),
    ).toMatchObject({
      data: {
        operationId: null,
        manifest: { transcriptFrom: { materialId: linked.materialId, materialVersion: 1 } },
      },
    })
    expect(view(publication, video.materialId)).toMatchObject({
      currentVersion: 1,
      gaps: [
        { reason: 'speech-not-analysed', locator: { start: 3, end: 10 } },
        { reason: 'image-not-analysed', locator: { start: 0, end: 3 } },
      ],
    })
  })
})

function view(publication: ReturnType<typeof bindMaterialPublication>, id: string) {
  const snapshot = publication.snapshot(courseId)
  assert(snapshot.kind === 'readable')
  const item = snapshot.items.find(({ materialId }) => materialId === id)
  assert(item)
  return item
}

test('a lost relink result acknowledgement settles on reopen before restoring the old video', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  let first = ''
  let second = ''
  let captionsId = ''
  await withOpening(root, async ({ publication, store, updates, list }) => {
    first = (await add(publication, videoPreparation('one.mp4'))).materialId
    second = (await add(publication, videoPreparation('two.mp4'))).materialId
    captionsId = (await add(publication, subtitle, first)).materialId
    const table = store.table('processing_results')
    const put = table.put.bind(table)
    const injected = vi.spyOn(table, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      throw Object.assign(new Error('Synthetic loss of acknowledgement'), { code: 'unknown-state' })
    })
    try {
      const request = {
        kind: 'update',
        courseId,
        materialId: captionsId,
        transcriptOf: second,
      } as const
      expect(await updateMaterial(updates, request)).toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
      expect(list(courseId)).toMatchObject({ kind: 'storage-unavailable' })
      expect(await updateMaterial(updates, request)).toMatchObject({ kind: 'storage-unavailable' })
    } finally {
      injected.mockRestore()
    }
  })
  await withOpening(root, async ({ publication, facts, queue, store }) => {
    const state = store.table('store_state')
    const stamp = state.get(profileKey)
    await state.put(profileKey, {
      v: 1,
      owner: '',
      data: { generation: 11, pluginVersion: '1.0.0', updatedAt: '2026-01-02T03:04:05.000Z' },
    })
    await publication.transcripts.recover(queue.signal)
    expect(view(publication, captionsId).transcriptOf).toEqual({
      materialId: first,
      materialVersion: 1,
    })
    await state.put(profileKey, stamp)

    const materials = store.table('materials')
    const key = `${courseId}/${captionsId}`
    const confirmed = materials.get(key)
    assert(confirmed && typeof confirmed === 'object')
    await materials.put(key, { ...confirmed, owner: stepId })
    await publication.transcripts.recover(queue.signal)
    expect(materials.get(key)).toMatchObject({ owner: stepId })
    expect(
      await facts.readFragments(
        { courseId, changeNumber: 0 },
        { materialId: first, materialVersion: 1, resultNumber: 3 },
      ),
    ).toEqual({ kind: 'missing' })
    await materials.put(key, confirmed)
  })
  for (let reopen = 0; reopen < 2; reopen += 1) {
    await withOpening(root, async ({ publication, facts, generation, queue }) => {
      await prepareStartupRecovery(
        { finishTechnicalWrites: publication.transcripts.recover },
        generation.kind,
        queue.signal,
      )
      expect(view(publication, captionsId).transcriptOf).toEqual({
        materialId: second,
        materialVersion: 1,
      })
      const read = (materialId: string, resultNumber: number) =>
        facts.readFragments(
          { courseId, changeNumber: 0 },
          { materialId, materialVersion: 1, resultNumber },
        )
      expect(await read(first, 2)).toMatchObject({
        kind: 'readable',
        value: [{ text: 'Synthetic caption.' }],
      })
      expect(await read(first, 3)).toEqual({ kind: 'readable', value: [] })
      expect(await read(first, 4)).toEqual({ kind: 'missing' })
      expect(await read(second, 2)).toMatchObject({
        kind: 'readable',
        value: [{ text: 'Synthetic caption.' }],
      })
      expect(await read(second, 3)).toEqual({ kind: 'missing' })
    })
  }
})

test('exclusion decides first, startup restores speech gaps, and returning does not rewrite a pin', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  let video = ''
  let captionsId = ''
  await withOpening(root, async ({ publication, store, updates }) => {
    video = (await add(publication, videoPreparation('one.mp4'))).materialId
    captionsId = (await add(publication, subtitle, video)).materialId
    const table = store.table('materials')
    const put = table.put.bind(table)
    const injected = vi.spyOn(table, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      throw Object.assign(new Error('Synthetic loss of exclusion acknowledgement'), {
        code: 'unknown-state',
      })
    })
    try {
      expect(
        await updateMaterial(updates, {
          kind: 'update',
          courseId,
          materialId: captionsId,
          excluded: true,
        }),
      ).toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
    } finally {
      injected.mockRestore()
    }
  })
  await withOpening(root, async ({ publication, store, updates, queue }) => {
    await publication.transcripts.recover(queue.signal)
    expect(view(publication, captionsId)).toMatchObject({
      state: 'excluded',
      transcriptOf: { materialId: video, materialVersion: 1 },
    })
    expect(view(publication, video).gaps).toMatchObject([
      { reason: 'speech-not-analysed', locator: { start: 0, end: 3 } },
      { reason: 'speech-not-analysed', locator: { start: 2, end: 10 } },
      { reason: 'image-not-analysed', locator: { start: 0, end: 3 } },
    ])
    const lostReturn = vi.spyOn(store.table('processing_results'), 'put').mockRejectedValueOnce(
      Object.assign(new Error('Synthetic loss before the return result reaches SQLite'), {
        code: 'unknown-state',
      }),
    )
    try {
      expect(
        await updateMaterial(updates, {
          kind: 'update',
          courseId,
          materialId: captionsId,
          excluded: false,
        }),
      ).toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
    } finally {
      lostReturn.mockRestore()
    }
  })
  await withOpening(root, async ({ publication, facts, updates, queue }) => {
    await publication.transcripts.recover(queue.signal)
    expect(
      await updateMaterial(updates, {
        kind: 'update',
        courseId,
        materialId: captionsId,
        excluded: false,
        transcriptOf: video,
      }),
    ).toMatchObject({
      kind: 'acknowledged',
      value: { state: 'candidate' },
    })
    const read = (resultNumber: number) =>
      facts.readFragments(
        { courseId, changeNumber: 0 },
        { materialId: video, materialVersion: 1, resultNumber },
      )
    expect(await read(2)).toMatchObject({
      kind: 'readable',
      value: [{ text: 'Synthetic caption.' }],
    })
    expect(await read(3)).toEqual({ kind: 'readable', value: [] })
    expect(await read(4)).toMatchObject({
      kind: 'readable',
      value: [{ text: 'Synthetic caption.' }],
    })
    expect(await read(5)).toEqual({ kind: 'missing' })
  })
})

test('a foreign target or non-video target cannot publish add or update metadata', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, updates }) => {
    const foreign = await addMaterial(
      publication,
      { ...request, courseId: stepId },
      videoPreparation('foreign.mp4'),
    )
    assert(foreign.kind === 'acknowledged')
    const target = foreign.value.materialId
    const missing = { kind: 'entity-not-found', entity: 'material', id: target }
    expect(await addMaterial(publication, { ...request, transcriptOf: target }, subtitle)).toEqual(
      missing,
    )
    expect(publication.snapshot(courseId)).toMatchObject({ kind: 'readable', items: [] })
    const source = await add(publication, subtitle)
    const patch = {
      kind: 'update',
      courseId,
      materialId: source.materialId,
      title: 'Never stored',
    } as const
    expect(await updateMaterial(updates, { ...patch, transcriptOf: target })).toEqual(missing)
    expect(await updateMaterial(updates, { ...patch, transcriptOf: source.materialId })).toEqual({
      kind: 'invalid-input',
      issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
    })
    expect(view(publication, source.materialId)).toMatchObject({
      title: 'captions.srt',
      transcriptOf: null,
    })
    const sameCourse = await add(publication, videoPreparation('one.mp4'))
    const malformed: PrepareMaterial = (stage, signal) =>
      subtitle(
        (prepared) =>
          stage({
            ...prepared,
            extraction: {
              fragments: [
                {
                  locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
                  text: 'Not a cue',
                  fragmentKind: 'verbatim',
                  recognised: false,
                  checkOriginal: false,
                },
              ],
              gaps: [],
            },
          }),
        signal,
      )
    expect(
      await addMaterial(
        publication,
        { ...request, transcriptOf: sameCourse.materialId },
        malformed,
      ),
    ).toMatchObject({
      kind: 'invalid-input',
      issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
    })
  })
})

test('ordinary subtitle publication must acknowledge before any video effect', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, store, facts }) => {
    const { materialId } = await add(publication, videoPreparation('one.mp4'))
    const table = store.table('course_files')
    const put = table.put.bind(table)
    const cancel = new AbortController()
    const fault = vi.spyOn(table, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      cancel.abort()
    })
    try {
      expect(
        await addMaterial(
          publication,
          { ...request, transcriptOf: materialId },
          subtitle,
          cancel.signal,
        ),
      ).toEqual({ kind: 'ABORTED' })
    } finally {
      fault.mockRestore()
    }
    const snapshot = publication.snapshot(courseId)
    assert(snapshot.kind === 'readable')
    expect(snapshot.items.map(({ materialId }) => materialId)).toEqual([materialId])
    expect(
      await facts.readFragments(
        { courseId, changeNumber: 0 },
        { materialId, materialVersion: 1, resultNumber: 2 },
      ),
    ).toEqual({ kind: 'missing' })
  })
})

test('checksum reuse cannot turn a non-subtitle material into a video transcript', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication }) => {
    const video = await add(publication, videoPreparation('one.mp4'))
    const text = await addMaterial(publication, {
      ...request,
      source: { kind: 'chat-text', text: captions.toString() },
      title: 'Earlier chat text',
    })
    assert(text.kind === 'acknowledged')
    expect(
      await addMaterial(publication, { ...request, transcriptOf: video.materialId }, subtitle),
    ).toEqual({
      kind: 'invalid-input',
      issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
    })
    expect(view(publication, text.value.materialId)).toMatchObject({
      kind: 'chat-text',
      title: 'Earlier chat text',
      transcriptOf: null,
    })
  })
})

/**
 * Seed an already completed recognition result through the existing owned placement seam.
 * @param opening The synthetic native opening.
 * @param opening.store The native domain containing the fixture course.
 * @param opening.writer The guarded writer for its private file metadata.
 * @param opening.directory The matching managed directory.
 * @param materialId The fixture video.
 */
async function seedRecognition(
  { store, writer, directory }: ReturnType<typeof opening>,
  materialId: string,
) {
  const place = { kind: 'time', label: '0–3 с', start: 0, end: 3 }
  const content = {
    fragments: [
      {
        locator: place,
        fragmentKind: 'verbatim',
        processingKind: 'speech',
        recognised: true,
        checkOriginal: false,
        text: 'Originally recognized words.',
        imageFileId: null,
        area: null,
      },
    ],
    frames: [],
  }
  const staged = await stageCourseFile(
    directory,
    courseId,
    Readable.from([Buffer.from(JSON.stringify(content))]),
    {
      role: 'material-result',
      audience: 'server',
      fileName: 'result.json',
      mediaType: 'application/json',
    },
  )
  assert(await createCourseFileRepository(directory, writer, 'material').confirm(staged.file))
  await store.table('processing_results').put(`${courseId}/${materialId}/1/2`, {
    v: 1,
    owner: courseId,
    data: {
      courseId,
      materialId,
      materialVersion: 1,
      resultNumber: 2,
      operationId: stepId,
      contentFileId: staged.file.fileId,
      text: null,
      imageFileIds: [],
      gaps: [],
      includedPartCount: 1,
      manifest: { processors: [], settings: '', coveredParts: [place], transcriptFrom: null },
      createdAt: '2026-01-02T03:04:05.000Z',
    },
  })
  staged.retire()
}

test('excluding WebVTT restores recognized speech while older video and subtitle pins stay readable', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async (opening) => {
    const { publication, updates, facts } = opening
    const video = await add(publication, videoPreparation('one.mp4'))
    await seedRecognition(opening, video.materialId)
    const subtitle = await add(publication, webvtt, video.materialId)
    const update = await updateMaterial(updates, {
      kind: 'update',
      courseId,
      materialId: subtitle.materialId,
      excluded: true,
    })
    expect(update).toMatchObject({ kind: 'acknowledged', value: { state: 'excluded' } })
    const read = (resultNumber: number) =>
      facts.readFragments(
        { courseId, changeNumber: 0 },
        { materialId: video.materialId, materialVersion: 1, resultNumber },
      )
    expect(await read(2)).toMatchObject({
      kind: 'readable',
      value: [{ text: 'Originally recognized words.' }],
    })
    expect(await read(3)).toMatchObject({ kind: 'readable', value: [{ text: 'Supplied words.' }] })
    expect(await read(4)).toMatchObject({
      kind: 'readable',
      value: [{ text: 'Originally recognized words.' }],
    })
    const returned = await add(publication, webvtt)
    expect(returned).toMatchObject({
      materialId: subtitle.materialId,
      state: 'candidate',
      transcriptOf: { materialId: video.materialId, materialVersion: 1 },
    })
    expect(await read(5)).toMatchObject({ kind: 'readable', value: [{ text: 'Supplied words.' }] })
  })
})

const lost = () =>
  Object.assign(new Error('Synthetic loss of acknowledgement'), { code: 'unknown-state' })

test('a first interrupted attachment preserves the standalone file and surfaces another lost startup ACK', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  let video = ''
  let other = ''
  let file = ''
  await withOpening(root, async ({ publication, store, updates }) => {
    video = (await add(publication, videoPreparation('one.mp4'))).materialId
    other = (await add(publication, videoPreparation('two.mp4'))).materialId
    file = (await add(publication, subtitle)).materialId
    const table = store.table('processing_results')
    const put = table.put.bind(table)
    const cancel = new AbortController()
    const fault = vi.spyOn(table, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      cancel.abort()
    })
    const request = { kind: 'update', courseId, materialId: file, transcriptOf: video } as const
    try {
      expect(await updateMaterial(updates, request, cancel.signal)).toEqual({ kind: 'ABORTED' })
      expect(view(publication, file).transcriptOf).toBeNull()
      expect(await updateMaterial(updates, request)).toMatchObject({ kind: 'storage-unavailable' })
    } finally {
      fault.mockRestore()
    }
  })
  await withOpening(root, async ({ publication, store, queue }) => {
    const table = store.table('processing_results')
    const key = `${courseId}/${video}/1/2`
    const row = table.get(key)
    assert(row && typeof row === 'object' && 'data' in row)
    assert(row.data && typeof row.data === 'object')
    const alternative = `${courseId}/${other}/1/2`
    await table.put(alternative, { ...row, data: { ...row.data, materialId: other } })
    await publication.transcripts.recover(queue.signal)
    expect(view(publication, file).transcriptOf).toBeNull()
    await table.delete(alternative)

    const version = store.table('material_versions').get(`${courseId}/${video}/1`)
    assert(version && typeof version === 'object' && 'data' in version)
    const data = version.data
    assert(
      data && typeof data === 'object' && 'copyFileIds' in data && Array.isArray(data.copyFileIds),
    )
    const originals: readonly unknown[] = data.copyFileIds
    const [original] = originals
    assert(typeof original === 'string')
    await table.put(key, { ...row, data: { ...row.data, contentFileId: original } })
    await publication.transcripts.recover(queue.signal)
    expect(view(publication, file).transcriptOf).toBeNull()
    await table.put(key, { ...row, data: { ...row.data, contentFileId: null } })
    await publication.transcripts.recover(queue.signal)
    expect(view(publication, file).transcriptOf).toBeNull()
    expect(view(publication, video).currentVersion).toBeNull()
    await table.put(key, row)
  })
  await withOpening(root, async ({ publication, store, queue }) => {
    expect(view(publication, file).transcriptOf).toBeNull()
    const table = store.table('materials')
    const put = table.put.bind(table)
    const fault = vi.spyOn(table, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      throw lost()
    })
    try {
      await expect(publication.transcripts.recover(queue.signal)).rejects.toMatchObject({
        outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
      })
    } finally {
      fault.mockRestore()
    }
  })
  await withOpening(root, async ({ publication, queue, facts }) => {
    await publication.transcripts.recover(queue.signal)
    expect(view(publication, file).transcriptOf).toEqual({ materialId: video, materialVersion: 1 })
    expect(view(publication, video).currentVersion).toBe(1)
    const basis = { courseId, changeNumber: 0 }
    expect(
      await facts.readFragments(basis, { materialId: video, materialVersion: 1, resultNumber: 3 }),
    ).toEqual({ kind: 'missing' })
  })
})

test('exclusion still restores the old video when the subtitle version has already been erased', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, store, updates, facts }) => {
    const video = await add(publication, videoPreparation('one.mp4'))
    const { materialId } = await add(publication, subtitle, video.materialId)
    const versions = store.table('material_versions')
    const key = `${courseId}/${materialId}/1`
    const row = versions.get(key)
    assert(row && typeof row === 'object' && 'data' in row)
    assert(row.data && typeof row.data === 'object')
    await versions.put(key, {
      ...row,
      data: { ...row.data, storedState: 'erased', erasedResultNumber: 1 },
    })
    expect(
      await updateMaterial(updates, { kind: 'update', courseId, materialId, excluded: true }),
    ).toMatchObject({ kind: 'acknowledged', value: { state: 'excluded' } })
    const basis = { courseId, changeNumber: 0 }
    expect(
      await facts.readFragments(basis, {
        materialId: video.materialId,
        materialVersion: 1,
        resultNumber: 2,
      }),
    ).toMatchObject({ kind: 'readable', value: [{ text: 'Synthetic caption.' }] })
    expect(
      await facts.readFragments(basis, {
        materialId: video.materialId,
        materialVersion: 1,
        resultNumber: 3,
      }),
    ).toEqual({ kind: 'readable', value: [] })
    expect(
      await updateMaterial(updates, { kind: 'update', courseId, materialId, excluded: false }),
    ).toMatchObject({ kind: 'acknowledged', value: { state: 'candidate' } })
    expect(
      await facts.readFragments(basis, {
        materialId: video.materialId,
        materialVersion: 1,
        resultNumber: 4,
      }),
    ).toEqual({ kind: 'missing' })
  })
})

test('the transcript capability cannot dispatch twice or outlive the admitted update scope', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, updates, facts, writer, queue }) => {
    const video = await add(publication, videoPreparation('one.mp4'))
    const { materialId } = await add(publication, subtitle)
    const unbound = bindMaterialUpdate(writer, queue, eligible, {
      snapshot: (id) => publication.snapshot(id),
    })
    expect(
      await updateMaterial(unbound, {
        kind: 'update',
        courseId,
        materialId,
        transcriptOf: video.materialId,
      }),
    ).toEqual({
      kind: 'invalid-input',
      issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
    })
    expect(view(publication, materialId).transcriptOf).toBeNull()
    let escaped: (() => Promise<unknown>) | undefined
    const result = await updates.within(courseId, materialId, async ({ updateTranscript }) => {
      assert(updateTranscript)
      escaped = () => updateTranscript(video.materialId, {})
      const admitted = updateTranscript(video.materialId, {})
      expect(await escaped()).toEqual({ kind: 'ABORTED' })
      return admitted
    })
    expect(result).toMatchObject({ kind: 'acknowledged' })
    assert(escaped)
    expect(await escaped()).toEqual({ kind: 'ABORTED' })
    expect(view(publication, materialId).transcriptOf).toEqual({
      materialId: video.materialId,
      materialVersion: 1,
    })
    expect(
      await facts.readFragments(
        { courseId, changeNumber: 0 },
        { materialId: video.materialId, materialVersion: 1, resultNumber: 3 },
      ),
    ).toEqual({ kind: 'missing' })
  })
})
