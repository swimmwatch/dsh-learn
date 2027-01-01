import assert from 'node:assert/strict'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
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
import { bindMaterialChatSnapshots } from '../../packages/learn/src/host/materials/storage/material-chat-snapshot.ts'
import { bindMaterialGapPublication } from '../../packages/learn/src/host/materials/storage/material-gap-publication.ts'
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
  const root = await mkdtemp(join(await realpath(tmpdir()), 'dsh-learn-transcripts-'))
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

// Failure changes the typed snapshot adapter, not confirmation policy or text release authority.
test('resolves absent courses and only the versions the confirmed material inventory can prove', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, facts, queue, store }) => {
    const snapshot = bindMaterialChatSnapshots(
      store,
      queue,
      facts.readPinnedFragments,
      publication.transcripts.requireSettled,
    )
    const signal = queue.signal
    const missing = '00000000-0000-4000-8000-000000000042'
    expect(await snapshot.readGaps(missing, [])).toEqual({ kind: 'unreadable', reason: 'missing' })
    expect(
      await snapshot.text.readPlacement({ courseId: missing, materialId: missing }, signal),
    ).toEqual({ kind: 'course-not-found', courseId: missing })

    const { materialId } = await add(publication, videoPreparation('unread-snapshot.mp4'))
    const address = { courseId, materialId }
    const pin = { ...address, materialVersion: 1 }
    expect(await snapshot.text.readPlacement(address, signal)).toEqual({
      kind: 'placed',
      currentVersion: null,
      versions: [1],
    })
    expect(
      await snapshot.readGaps(courseId, [{ materialId: missing, materialVersion: 1 }]),
    ).toMatchObject({ kind: 'readable', versions: [{ materialId, materialVersion: 1 }] })
    expect(await snapshot.text.readSnapshot(pin, signal)).toMatchObject({
      kind: 'readable',
      value: { materialVersion: 1, resultNumber: 1, fragments: [] },
    })

    // A placed, wholly unread material can lose its version; the old address cannot read another version.
    await store.table('material_versions').delete(`${courseId}/${materialId}/1`)
    const gaps = await snapshot.readGaps(courseId, [])
    expect(gaps).toMatchObject({ kind: 'readable', versions: [] })
    expect(await snapshot.text.readSnapshot(pin, signal)).toEqual({
      kind: 'unavailable',
      reason: 'record-damaged',
    })

    await store.table('materials').delete(`${courseId}/${materialId}`)
    expect(await snapshot.text.readPlacement(address, signal)).toEqual({
      kind: 'entity-not-found',
      entity: 'material',
      id: materialId,
    })
    expect(await snapshot.text.readSnapshot(pin, signal)).toEqual({
      kind: 'unavailable',
      reason: 'missing',
    })
  })
})

test('rejects an erased, missing or inconsistent result at the exact confirmed text anchor', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, facts, queue, store }) => {
    const snapshot = bindMaterialChatSnapshots(
      store,
      queue,
      facts.readPinnedFragments,
      publication.transcripts.requireSettled,
    )
    const unread = await add(publication, videoPreparation('missing-result.mp4'))
    const { materialId } = await add(publication, subtitle)
    const anchor = { courseId, materialId, materialVersion: 1 }
    const pinnedResult = store.table('processing_results')
    const key = `${courseId}/${materialId}/1/1`
    expect(await snapshot.text.readSnapshot(anchor, queue.signal)).toMatchObject({
      kind: 'readable',
      value: { resultNumber: 1, fragments: [{ text: 'Synthetic caption.' }] },
    })

    // The classified join uses entries; the verified file reader opens only this exact result by key.
    const read = vi.spyOn(pinnedResult, 'get').mockReturnValueOnce(undefined)
    try {
      expect(await snapshot.text.readSnapshot(anchor, queue.signal)).toEqual({
        kind: 'unavailable',
        reason: 'missing',
      })
      expect(read).toHaveBeenCalledExactlyOnceWith(key)
    } finally {
      read.mockRestore()
    }
    await patchFixture(pinnedResult, key, { contentFileId: null })
    expect(await snapshot.text.readSnapshot(anchor, queue.signal)).toEqual({
      kind: 'unavailable',
      reason: 'record-damaged',
    })

    const versionKey = `${courseId}/${materialId}/1`
    await patchFixture(store.table('material_versions'), versionKey, { storedState: 'erased' })
    expect(await snapshot.text.readSnapshot(anchor, queue.signal)).toEqual({
      kind: 'unavailable',
      reason: 'erased',
    })

    await pinnedResult.delete(`${courseId}/${unread.materialId}/1/1`)
    const unreadAnchor = { ...anchor, materialId: unread.materialId }
    expect(await snapshot.text.readSnapshot(unreadAnchor, queue.signal)).toEqual({
      kind: 'unavailable',
      reason: 'record-damaged',
    })
    expect(await snapshot.text.readSnapshot(anchor, AbortSignal.abort())).toEqual({
      kind: 'unavailable',
      reason: 'record-damaged',
    })
  })
})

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
      data: { generation: 21, pluginVersion: '1.0.0', updatedAt: '2026-01-02T03:04:05.000Z' },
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
    const malformed: PrepareMaterial = (stage, signal, location) =>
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
        location,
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
 * @param speech Already recognized fixture phrases and their actual ranges.
 * @param completed The number of completed parts, independent of fragment count.
 */
async function seedRecognition(
  { store, writer, directory }: ReturnType<typeof opening>,
  materialId: string,
  speech = [{ start: 0, end: 3, text: 'Originally recognized words.' }],
  completed = speech.length,
) {
  const content = {
    fragments: speech.map(({ start, end, text }) => ({
      locator: at(start, end),
      fragmentKind: 'verbatim',
      processingKind: 'speech',
      recognised: true,
      checkOriginal: false,
      text,
      imageFileId: null,
      area: null,
    })),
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
      includedPartCount: completed,
      manifest: {
        processors: [],
        settings: '',
        coveredParts: content.fragments.map(({ locator }) => locator),
        transcriptFrom: null,
      },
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

test('keeps later recognition in time order and reports a straddling fragment tail without its text', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async (opening) => {
    const { publication, facts } = opening
    const video = (await add(publication, videoPreparation('one.mp4'))).materialId
    await seedRecognition(
      opening,
      video,
      [
        { start: 2, end: 5, text: 'Cannot locate these words inside this span.' },
        { start: 2.5, end: 5, text: 'Also no alignment for this overlapping phrase.' },
        { start: 6, end: 8, text: 'Later recognized phrase.' },
      ],
      1,
    )
    await add(publication, subtitle, video)
    const tails = view(publication, video).gaps.map(({ ref }) => ref.gapId)
    expect(new Set(tails).size).toBe(2)
    const replacement = await add(publication, webvtt, video)
    expect(view(publication, video).gaps.map(({ ref }) => ref.gapId)).toEqual(tails)
    expect(replacement.transcriptOf).toEqual({ materialId: video, materialVersion: 1 })
    const read = (resultNumber: number) =>
      facts.readFragments(
        { courseId, changeNumber: 0 },
        { materialId: video, materialVersion: 1, resultNumber },
      )
    expect(await read(3)).toEqual({
      kind: 'readable',
      value: [
        {
          locator: { kind: 'time', label: '1–3 с', start: 1, end: 3 },
          fragmentKind: 'verbatim',
          text: 'Synthetic caption.',
        },
        {
          locator: { kind: 'time', label: '6–8 с', start: 6, end: 8 },
          fragmentKind: 'verbatim',
          text: 'Later recognized phrase.',
        },
      ],
    })
    expect(view(publication, video).gaps).toMatchObject([
      {
        reason: 'speech-not-analysed',
        locator: { kind: 'time', label: '3–5 с', start: 3, end: 5 },
      },
      {
        reason: 'speech-not-analysed',
        locator: { kind: 'time', label: '3–5 с', start: 3, end: 5 },
      },
    ])
    expect(await read(2)).toMatchObject({
      kind: 'readable',
      value: [
        { text: 'Cannot locate these words inside this span.' },
        { text: 'Also no alignment for this overlapping phrase.' },
        { text: 'Later recognized phrase.' },
      ],
    })
  })
})

test('a choice on the narrower speech gap cannot approve restored speech, and frame identity stays stable', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, store, queue, writer, list, updates }) => {
    const video = (await add(publication, videoPreparation('one.mp4'))).materialId
    const file = (await add(publication, subtitle, video)).materialId
    const [remainder, frame] = view(publication, video).gaps
    assert(remainder && frame)
    expect(remainder.locator).toEqual({ kind: 'time', label: '3–10 с', start: 3, end: 10 })
    expect(frame.ref.gapId).toBe('gap-3')
    const gaps = bindMaterialGapPublication(store, writer, queue, {
      callId: 'narrow-speech-place',
      canChangeCourse: eligible,
      requireTranscriptSettled: publication.transcripts.requireSettled,
      read: () => Promise.resolve({ kind: 'unreadable', reason: 'missing' }),
    })
    const receipt = await gaps.withWrite(courseId, queue.signal, (scope) =>
      scope.publish({
        sessionId: 'narrow-speech-place',
        questionId: '3043967c-6282-4e16-a52d-bf04cc036bcc',
        shownText: 'Speech from 3 to 10 seconds',
        shown: {
          gaps: [remainder],
          affectedTopics: [],
          choices: ['continue', 'replace', 'postpone'],
        },
        choice: 'continue',
      }),
    )
    expect(receipt).toMatchObject({ kind: 'acknowledged' })
    const decided = list(courseId)
    assert(decided.kind === 'readable')
    expect(decided.items.find(({ materialId }) => materialId === video)?.gaps).toMatchObject([
      { decision: 'continue' },
      { decision: null },
    ])
    expect(
      await updateMaterial(updates, { kind: 'update', courseId, materialId: file, excluded: true }),
    ).toMatchObject({ kind: 'acknowledged' })
    const restored = view(publication, video).gaps
    expect(restored).toMatchObject([
      { locator: { start: 0, end: 3 }, decision: null },
      { locator: { start: 2, end: 10 }, decision: null },
      { ref: { gapId: 'gap-3' }, decision: null },
    ])
    expect(restored[1]?.ref.gapId).not.toBe(remainder.ref.gapId)
  })
})

const lost = () =>
  Object.assign(new Error('Synthetic loss of acknowledgement'), { code: 'unknown-state' })

for (const interruption of ['before result', 'after result', 'repeated add before result']) {
  test(`return with a competing transcript interrupted ${interruption} never implies participation`, async ({
    onTestFinished,
  }) => {
    const root = await profile(onTestFinished)
    let video = ''
    let file = ''
    let competing = ''
    await withOpening(root, async ({ publication, store, updates }) => {
      video = (await add(publication, videoPreparation('one.mp4'))).materialId
      file = (await add(publication, subtitle, video)).materialId
      expect(
        await updateMaterial(updates, {
          kind: 'update',
          courseId,
          materialId: file,
          excluded: true,
        }),
      ).toMatchObject({ kind: 'acknowledged', value: { state: 'excluded' } })
      competing = (await add(publication, webvtt, video)).materialId
      const rows = store.table('processing_results')
      const put = rows.put.bind(rows)
      const fault = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
        if (interruption === 'after result') await put(key, value)
        throw lost()
      })
      const returning = { kind: 'update', courseId, materialId: file, excluded: false } as const
      try {
        const result =
          interruption === 'repeated add before result'
            ? await addMaterial(publication, request, subtitle)
            : await updateMaterial(updates, returning)
        expect(result).toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
      } finally {
        fault.mockRestore()
      }
    })
    await withOpening(root, async ({ publication, facts, queue, updates }) => {
      await publication.transcripts.recover(queue.signal)
      expect(view(publication, file)).toMatchObject({
        state: 'excluded',
        transcriptOf: { materialId: video, materialVersion: 1 },
      })
      expect(view(publication, competing)).toMatchObject({
        state: 'candidate',
        transcriptOf: { materialId: video, materialVersion: 1 },
      })
      const read = (resultNumber: number) =>
        facts.readFragments(
          { courseId, changeNumber: 0 },
          { materialId: video, materialVersion: 1, resultNumber },
        )
      expect(await read(4)).toMatchObject({
        kind: 'readable',
        value: [{ text: 'Supplied words.' }],
      })
      if (interruption === 'after result') {
        expect(await read(5)).toMatchObject({
          kind: 'readable',
          value: [{ text: 'Synthetic caption.' }],
        })
        expect(
          await updateMaterial(updates, {
            kind: 'update',
            courseId,
            materialId: file,
            excluded: false,
          }),
        ).toMatchObject({ kind: 'storage-unavailable' })
        expect(await read(6)).toEqual({ kind: 'missing' })
      } else {
        expect(await read(5)).toEqual({ kind: 'missing' })
      }
    })
  })
}

test('a same-pin return after baseline restoration keeps the landed result without guessing at participation', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  let video = ''
  let file = ''
  const returning = () => ({ kind: 'update', courseId, materialId: file, excluded: false }) as const
  await withOpening(root, async ({ publication, store, updates }) => {
    video = (await add(publication, videoPreparation('one.mp4'))).materialId
    file = (await add(publication, subtitle, video)).materialId
    expect(await updateMaterial(updates, { ...returning(), excluded: true })).toMatchObject({
      kind: 'acknowledged',
    })
    const rows = store.table('processing_results')
    const put = rows.put.bind(rows)
    const fault = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      throw lost()
    })
    try {
      expect(await updateMaterial(updates, returning())).toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
    } finally {
      fault.mockRestore()
    }
  })
  await withOpening(root, async ({ facts, publication, queue, updates }) => {
    await publication.transcripts.recover(queue.signal)
    expect(view(publication, file).state).toBe('excluded')
    const read = (resultNumber: number) =>
      facts.readFragments(
        { courseId, changeNumber: 0 },
        { materialId: video, materialVersion: 1, resultNumber },
      )
    expect(await read(3)).toEqual({ kind: 'readable', value: [] })
    expect(await read(4)).toMatchObject({
      kind: 'readable',
      value: [{ text: 'Synthetic caption.' }],
    })
    expect(await updateMaterial(updates, returning())).toMatchObject({
      kind: 'storage-unavailable',
    })
    expect(await read(5)).toEqual({ kind: 'missing' })
  })
})

test('cancellation while reading standalone cues cannot fence independent later writes', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, store, updates, facts }) => {
    const video = (await add(publication, videoPreparation('one.mp4'))).materialId
    const file = (await add(publication, subtitle)).materialId
    const row = fixtureRow(store.table('processing_results').get(`${courseId}/${file}/1/1`))
    assert('contentFileId' in row.data && typeof row.data.contentFileId === 'string')
    const cueKey = `${courseId}/${row.data.contentFileId}`
    const rows = store.table('course_files')
    const priorKeys = [...rows.entries()].map(([key]) => key)
    const get = rows.get.bind(rows)
    const cancel = new AbortController()
    const fault = vi.spyOn(rows, 'get').mockImplementation((key) => {
      if (key === cueKey) cancel.abort()
      return get(key)
    })
    try {
      expect(
        await updateMaterial(
          updates,
          {
            kind: 'update',
            courseId,
            materialId: file,
            transcriptOf: video,
          },
          cancel.signal,
        ),
      ).toEqual({ kind: 'ABORTED' })
    } finally {
      fault.mockRestore()
    }
    expect([...rows.entries()].map(([key]) => key)).toEqual(priorKeys)
    expect(view(publication, file).transcriptOf).toBeNull()
    expect(
      await facts.readFragments(
        { courseId, changeNumber: 0 },
        {
          materialId: video,
          materialVersion: 1,
          resultNumber: 2,
        },
      ),
    ).toEqual({ kind: 'missing' })
    expect(
      await updateMaterial(updates, {
        kind: 'update',
        courseId,
        materialId: video,
        title: 'Independent update',
      }),
    ).toMatchObject({ kind: 'acknowledged', value: { title: 'Independent update' } })
  })
})

function fixtureRow(raw: unknown) {
  assert(raw && typeof raw === 'object' && 'data' in raw)
  assert(raw.data && typeof raw.data === 'object')
  return { ...raw, data: raw.data }
}

type FixtureTable = Pick<ReturnType<ReturnType<typeof opening>['store']['table']>, 'get' | 'put'>

async function patchFixture(table: FixtureTable, key: string, patch: object) {
  const row = fixtureRow(table.get(key))
  await table.put(key, { ...row, data: { ...row.data, ...patch } })
}

async function resultBytes({ writer, directory }: ReturnType<typeof opening>, bytes: string) {
  const staged = await stageCourseFile(directory, courseId, Readable.from([Buffer.from(bytes)]), {
    role: 'material-result',
    audience: 'server',
    fileName: 'result.json',
    mediaType: 'application/json',
  })
  assert(await createCourseFileRepository(directory, writer, 'material').confirm(staged.file))
  staged.retire()
  return staged.file.fileId
}

async function replaceMediaType(store: ReturnType<typeof opening>['store'], video: string) {
  const row = fixtureRow(store.table('material_versions').get(`${courseId}/${video}/1`))
  assert('copyFileIds' in row.data && Array.isArray(row.data.copyFileIds))
  const ids: readonly unknown[] = row.data.copyFileIds
  const fileId = ids[0]
  assert(typeof fileId === 'string')
  await patchFixture(store.table('course_files'), `${courseId}/${fileId}`, {
    mediaType: 'application/pdf',
  })
}

const bindRequest = (file: string, video: string) =>
  ({ kind: 'update', courseId, materialId: file, transcriptOf: video }) as const
const editTitle = (file: string) =>
  ({ kind: 'update', courseId, materialId: file, title: 'Independent update' }) as const

const unknownTime = { kind: 'unknown', label: 'unknown', start: null, end: null } as const

for (const duration of [10, null]) {
  test(`keeps unknown speech conservative and leaves non-speech and gap identity intact (duration ${String(duration)})`, async ({
    onTestFinished,
  }) => {
    const root = await profile(onTestFinished)
    let video = ''
    let file = ''
    await withOpening(root, async (opening) => {
      const { publication, store, updates } = opening
      video = (await add(publication, videoPreparation('one.mp4'))).materialId
      file = (await add(publication, subtitle)).materialId
      const rows = store.table('processing_results')
      const frameId = 'subtitle-speech-2-1'
      const timed = at(7, 9)
      const fragment = {
        fragmentKind: 'verbatim',
        recognised: true,
        checkOriginal: false,
        imageFileId: null,
        area: null,
      }
      const contentFileId = await resultBytes(
        opening,
        JSON.stringify({
          fragments: [
            {
              ...fragment,
              processingKind: 'speech',
              locator: unknownTime,
              text: 'Not aligned to a known time.',
            },
            {
              ...fragment,
              processingKind: 'image-description',
              locator: timed,
              text: 'An existing frame description.',
            },
          ],
          frames: [],
        }),
      )
      await patchFixture(rows, `${courseId}/${video}/1/1`, {
        contentFileId,
        includedPartCount: 2,
        gaps: [
          {
            gapId: 'original-unknown',
            locator: unknownTime,
            reason: 'speech-not-analysed',
            processingKind: null,
            remedy: null,
          },
          {
            gapId: 'later',
            locator: timed,
            reason: 'speech-not-analysed',
            processingKind: null,
            remedy: null,
          },
          {
            gapId: frameId,
            locator: timed,
            reason: 'image-not-analysed',
            processingKind: null,
            remedy: null,
          },
        ],
      })
      await patchFixture(store.table('material_versions'), `${courseId}/${video}/1`, {
        volume: { byteSize: null, pages: null, durationSeconds: duration },
      })
      const put = rows.put.bind(rows)
      const fault = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
        await put(key, value)
        throw lost()
      })
      try {
        expect(await updateMaterial(updates, bindRequest(file, video))).toEqual({
          kind: 'TOOL_OUTCOME_UNKNOWN',
        })
      } finally {
        fault.mockRestore()
      }
    })
    await withOpening(root, async ({ publication, facts, queue, updates }) => {
      await publication.transcripts.recover(queue.signal)
      expect(view(publication, file).transcriptOf).toEqual({
        materialId: video,
        materialVersion: 1,
      })
      expect(
        await facts.readFragments(
          { courseId, changeNumber: 0 },
          {
            materialId: video,
            materialVersion: 1,
            resultNumber: 2,
          },
        ),
      ).toMatchObject({
        kind: 'readable',
        value: [{ text: 'Synthetic caption.' }, { text: 'An existing frame description.' }],
      })
      const [unlocated, later, frame, tail] = view(publication, video).gaps
      const uncovered =
        duration === null ? unknownTime : { kind: 'time', label: '3–10 с', start: 3, end: 10 }
      expect(unlocated?.locator).toEqual(uncovered)
      expect(tail?.locator).toEqual(uncovered)
      expect(later?.ref.gapId).toBe('later')
      expect(frame?.ref.gapId).toBe('subtitle-speech-2-1')
      expect(new Set(view(publication, video).gaps.map(({ ref }) => ref.gapId)).size).toBe(4)
      expect(
        await updateMaterial(updates, { ...bindRequest(file, video), excluded: true }),
      ).toMatchObject({ kind: 'acknowledged' })
      expect(view(publication, video).gaps[1]?.ref.gapId).toBe('later')
    })
  })
}

test('repeating a confirmed binding does not append and excluding a superseded subtitle cannot restore over the winner', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, store, updates }) => {
    const video = (await add(publication, videoPreparation('one.mp4'))).materialId
    const first = (await add(publication, subtitle, video)).materialId
    const latest = (await add(publication, webvtt, video)).materialId
    const rows = store.table('processing_results')
    const before = [...rows.entries()]
    expect(await updateMaterial(updates, bindRequest(latest, video))).toMatchObject({
      kind: 'acknowledged',
    })
    expect(
      await updateMaterial(updates, {
        kind: 'update',
        courseId,
        materialId: first,
        excluded: true,
      }),
    ).toMatchObject({ kind: 'acknowledged', value: { state: 'excluded' } })
    expect([...rows.entries()]).toEqual(before)
    expect(view(publication, latest).transcriptOf).toEqual({
      materialId: video,
      materialVersion: 1,
    })
  })
})

test('excluding a subtitle with an erased target does not recreate the erased video', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, store, updates }) => {
    const video = (await add(publication, videoPreparation('one.mp4'))).materialId
    const file = (await add(publication, subtitle, video)).materialId
    await patchFixture(store.table('material_versions'), `${courseId}/${video}/1`, {
      storedState: 'erased',
      erasedResultNumber: 2,
    })
    expect(
      await updateMaterial(updates, { kind: 'update', courseId, materialId: file, excluded: true }),
    ).toMatchObject({
      kind: 'acknowledged',
      value: {
        state: 'excluded',
        transcriptOf: { materialId: video, materialVersion: 1 },
      },
    })
    expect(store.table('processing_results').get(`${courseId}/${video}/1/3`)).toBeUndefined()
  })
})

test('the transcript continuation refuses an unproved course without dispatching', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  const absentCourse = '26fa0fae-5ed1-4ce3-ae07-e6fdd9f0e2e8'
  await withOpening(root, async ({ publication, store, queue }) => {
    const video = (await add(publication, videoPreparation('one.mp4'))).materialId
    const file = (await add(publication, subtitle)).materialId
    const rows = store.table('processing_results')
    const before = [...rows.entries()]
    await expect(
      queue.within(absentCourse, (signal) =>
        publication.transcripts.change(absentCourse, file, video, {}, signal),
      ),
    ).rejects.toMatchObject({ outcome: { kind: 'storage-unavailable', reason: 'read-failed' } })
    expect([...rows.entries()]).toEqual(before)
    expect(view(publication, file).transcriptOf).toBeNull()
  })
})

test('an excluded subtitle cannot gain or move a pin without returning and publishing its cues', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, store, updates }) => {
    const video = (await add(publication, videoPreparation('one.mp4'))).materialId
    const other = (await add(publication, videoPreparation('two.mp4'))).materialId
    const file = (await add(publication, subtitle)).materialId
    const excluded = { kind: 'update', courseId, materialId: file, excluded: true } as const
    const issue = {
      kind: 'invalid-input',
      issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
    }
    expect(await updateMaterial(updates, excluded)).toMatchObject({ kind: 'acknowledged' })
    const rows = store.table('processing_results')
    const before = [...rows.entries()]
    expect(await updateMaterial(updates, bindRequest(file, video))).toEqual(issue)
    expect(view(publication, file)).toMatchObject({ state: 'excluded', transcriptOf: null })
    expect([...rows.entries()]).toEqual(before)
    expect(
      await updateMaterial(updates, { ...bindRequest(file, video), excluded: false }),
    ).toMatchObject({
      kind: 'acknowledged',
      value: { state: 'candidate', transcriptOf: { materialId: video, materialVersion: 1 } },
    })
    expect(rows.get(`${courseId}/${video}/1/2`)).toMatchObject({
      data: {
        operationId: null,
        manifest: { transcriptFrom: { materialId: file, materialVersion: 1 } },
      },
    })
    expect(await updateMaterial(updates, excluded)).toMatchObject({ kind: 'acknowledged' })
    const restored = [...rows.entries()]
    expect(await updateMaterial(updates, bindRequest(file, video))).toMatchObject({
      kind: 'acknowledged',
      value: { state: 'excluded', transcriptOf: { materialId: video, materialVersion: 1 } },
    })
    expect(await updateMaterial(updates, bindRequest(file, other))).toEqual(issue)
    expect([...rows.entries()]).toEqual(restored)
    expect(view(publication, file).transcriptOf).toEqual({ materialId: video, materialVersion: 1 })
  })
})

for (const landed of [false, true]) {
  test(`return and attach reopens using an exact result only (landed: ${String(landed)})`, async ({
    onTestFinished,
  }) => {
    const root = await profile(onTestFinished)
    let video = ''
    let file = ''
    await withOpening(root, async ({ publication, store, updates }) => {
      video = (await add(publication, videoPreparation('one.mp4'))).materialId
      file = (await add(publication, subtitle)).materialId
      expect(
        await updateMaterial(updates, {
          kind: 'update',
          courseId,
          materialId: file,
          excluded: true,
        }),
      ).toMatchObject({ kind: 'acknowledged' })
      const rows = store.table('processing_results')
      const put = rows.put.bind(rows)
      const fault = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
        if (landed) await put(key, value)
        throw lost()
      })
      try {
        expect(
          await updateMaterial(updates, { ...bindRequest(file, video), excluded: false }),
        ).toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
      } finally {
        fault.mockRestore()
      }
    })
    await withOpening(root, async ({ publication, queue, facts }) => {
      await publication.transcripts.recover(queue.signal)
      const result = await facts.readFragments(
        { courseId, changeNumber: 0 },
        {
          materialId: video,
          materialVersion: 1,
          resultNumber: 2,
        },
      )
      if (landed) {
        expect(view(publication, file)).toMatchObject({
          state: 'candidate',
          transcriptOf: { materialId: video, materialVersion: 1 },
        })
        expect(result).toMatchObject({ kind: 'readable', value: [{ text: 'Synthetic caption.' }] })
      } else {
        expect(view(publication, file)).toMatchObject({ state: 'excluded', transcriptOf: null })
        expect(result).toEqual({ kind: 'missing' })
      }
    })
  })
}

const doubtful = [
  'missing prior material',
  'missing prior version',
  'missing prior result',
  'tied heads',
  'missing subtitle',
  'wrong subtitle version',
  'unread subtitle',
  'non-video target',
  'incorrect part count',
] as const
const settled = ['older head', 'erased subtitle', 'excluded relink'] as const

for (const scenario of [...doubtful, ...settled]) {
  test(`recovery uses confirmed exact relink authority: ${scenario}`, async ({
    onTestFinished,
  }) => {
    const root = await profile(onTestFinished)
    let first = ''
    let second = ''
    let file = ''
    await withOpening(root, async ({ publication, store, updates }) => {
      first = (await add(publication, videoPreparation('one.mp4'))).materialId
      second = (await add(publication, videoPreparation('two.mp4'))).materialId
      file = (await add(publication, subtitle, first)).materialId
      if (scenario === 'excluded relink') {
        expect(
          await updateMaterial(updates, { ...bindRequest(file, first), excluded: true }),
        ).toMatchObject({ kind: 'acknowledged' })
      }
      const rows = store.table('processing_results')
      const put = rows.put.bind(rows)
      const crash = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
        await put(key, value)
        throw lost()
      })
      try {
        expect(
          await updateMaterial(updates, { ...bindRequest(file, second), excluded: false }),
        ).toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
      } finally {
        crash.mockRestore()
      }
      const materials = store.table('materials')
      const versions = store.table('material_versions')
      const prior = `${courseId}/${first}`
      const source = `${courseId}/${file}`
      const pending = `${courseId}/${second}/1/2`
      const boundAt = '2026-03-01T04:05:06.000Z'
      const orderHeads = async (createdAt: string) => {
        await patchFixture(rows, `${prior}/1/2`, { createdAt: boundAt })
        await patchFixture(rows, pending, { createdAt })
      }
      const prepare = {
        'missing prior material': () => materials.delete(prior),
        'missing prior version': async () => {
          await patchFixture(materials, prior, { firstReadVersion: null })
          await versions.delete(`${prior}/1`)
        },
        'missing prior result': async () => {
          await patchFixture(materials, prior, { firstReadVersion: null })
          await rows.delete(`${prior}/1/1`)
          await rows.delete(`${prior}/1/2`)
        },
        'tied heads': () => orderHeads(boundAt),
        'older head': () => orderHeads('2026-03-01T04:05:05.000Z'),
        'missing subtitle': () => materials.delete(source),
        'wrong subtitle version': () =>
          patchFixture(rows, pending, {
            manifest: {
              processors: [],
              settings: '',
              coveredParts: [at(1, 3)],
              transcriptFrom: { materialId: file, materialVersion: 2 },
            },
          }),
        'unread subtitle': () => patchFixture(rows, `${source}/1/1`, { includedPartCount: 0 }),
        'non-video target': () => replaceMediaType(store, second),
        'incorrect part count': () => patchFixture(rows, pending, { includedPartCount: 2 }),
        'erased subtitle': () =>
          patchFixture(versions, `${source}/1`, { storedState: 'erased', erasedResultNumber: 1 }),
      }
      if (scenario !== 'excluded relink') await prepare[scenario]()
    })
    await withOpening(root, async ({ publication, store, queue, updates }) => {
      const rows = store.table('processing_results')
      const pending = `${courseId}/${second}/1/2`
      const old = rows.get(pending)
      await publication.transcripts.recover(queue.signal)
      expect(rows.get(pending)).toEqual(old)
      if (scenario !== 'missing subtitle') {
        expect(view(publication, file)).toMatchObject({
          state: 'candidate',
          transcriptOf: {
            materialId: scenario === 'excluded relink' ? second : first,
            materialVersion: 1,
          },
        })
      }
      if (scenario === 'older head' || scenario === 'erased subtitle') {
        expect(rows.get(`${courseId}/${second}/1/3`)).toMatchObject({
          data: { manifest: { transcriptFrom: null } },
        })
      } else {
        expect(rows.get(`${courseId}/${second}/1/3`)).toBeUndefined()
      }
      const expected = settled.some((name) => name === scenario)
        ? 'acknowledged'
        : 'storage-unavailable'
      expect(await updateMaterial(updates, editTitle(second))).toMatchObject({ kind: expected })
    })
  })
}

for (const damage of ['unparseable', 'frames only', 'untimed', 'recognized'] as const) {
  test(`cannot use ${damage} guarded content as standalone cues`, async ({ onTestFinished }) => {
    const root = await profile(onTestFinished)
    await withOpening(root, async (opening) => {
      const { publication, store, updates, facts } = opening
      const video = (await add(publication, videoPreparation('one.mp4'))).materialId
      const file = (await add(publication, subtitle)).materialId
      const locator =
        damage === 'untimed'
          ? { kind: 'unknown', label: 'unknown', start: null, end: null }
          : at(1, 3)
      const cue = {
        locator,
        fragmentKind: 'verbatim',
        processingKind: null,
        recognised: damage === 'recognized',
        checkOriginal: false,
        text: 'Not an admissible cue.',
        imageFileId: null,
        area: null,
      }
      const content =
        damage === 'frames only'
          ? { fragments: [], frames: [{ at: 1, imageFileId: stepId }] }
          : { fragments: [cue], frames: [] }
      const contentFileId = await resultBytes(
        opening,
        damage === 'unparseable' ? '{}' : JSON.stringify(content),
      )
      await patchFixture(store.table('processing_results'), `${courseId}/${file}/1/1`, {
        contentFileId,
      })
      expect(await updateMaterial(updates, bindRequest(file, video))).toMatchObject({
        kind: 'storage-unavailable',
      })
      expect(view(publication, file).transcriptOf).toBeNull()
      expect(
        await facts.readFragments(
          { courseId, changeNumber: 0 },
          {
            materialId: video,
            materialVersion: 1,
            resultNumber: 2,
          },
        ),
      ).toEqual({ kind: 'missing' })
      expect(await updateMaterial(updates, editTitle(video))).toMatchObject({
        kind: 'acknowledged',
      })
    })
  })
}

for (const slot of ['absent', 'no live baseline', 'maximal'] as const) {
  test(`cannot append to a video with an ${slot} result slot`, async ({ onTestFinished }) => {
    const root = await profile(onTestFinished)
    await withOpening(root, async ({ publication, store, updates }) => {
      const video = (await add(publication, videoPreparation('one.mp4'))).materialId
      const file = (await add(publication, subtitle)).materialId
      const rows = store.table('processing_results')
      const key = `${courseId}/${video}/1/1`
      const baseline = fixtureRow(rows.get(key))
      if (slot === 'absent') await rows.delete(key)
      if (slot === 'no live baseline') {
        await rows.put(`${courseId}/${video}/1/2`, {
          ...baseline,
          data: { ...baseline.data, resultNumber: 2 },
        })
        await patchFixture(store.table('material_versions'), `${courseId}/${video}/1`, {
          erasedResultNumber: 1,
        })
        const linked = {
          processors: [],
          settings: '',
          coveredParts: [],
          transcriptFrom: { materialId: file, materialVersion: 1 },
        }
        await patchFixture(rows, `${courseId}/${video}/1/2`, { manifest: linked })
      }
      if (slot === 'maximal') {
        await rows.put(`${courseId}/${video}/1/9007199254740991`, {
          ...baseline,
          data: { ...baseline.data, resultNumber: 9007199254740991 },
        })
      }
      const before = [...rows.entries()]
      expect(await updateMaterial(updates, bindRequest(file, video))).toMatchObject({
        kind: 'storage-unavailable',
      })
      expect([...rows.entries()]).toEqual(before)
      expect(view(publication, file).transcriptOf).toBeNull()
    })
  })
}

test('lost or omitted attachment acknowledgements preserve a staged-file fence', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  for (const point of ['before file metadata', 'after file metadata'] as const) {
    await withOpening(root, async ({ publication, store, updates, facts }) => {
      const video = (await add(publication, videoPreparation(`${point}.mp4`))).materialId
      const file = (await add(publication, subtitle)).materialId
      const rows = store.table('course_files')
      const priorKeys = new Set([...rows.entries()].map(([key]) => key))
      const cancel = new AbortController()
      const get = rows.get.bind(rows)
      const put = rows.put.bind(rows)
      const spy =
        point === 'before file metadata'
          ? vi.spyOn(rows, 'get').mockImplementation((key) => {
              if (!priorKeys.has(key)) cancel.abort()
              return get(key)
            })
          : vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
              await put(key, value)
              cancel.abort()
            })
      try {
        expect(await updateMaterial(updates, bindRequest(file, video), cancel.signal)).toEqual({
          kind: 'ABORTED',
        })
      } finally {
        spy.mockRestore()
      }
      const placed = [...rows.entries()].filter(([key]) => !priorKeys.has(key))
      expect(placed).toHaveLength(point === 'before file metadata' ? 0 : 1)
      expect(view(publication, file).transcriptOf).toBeNull()
      expect(
        await facts.readFragments(
          { courseId, changeNumber: 0 },
          {
            materialId: video,
            materialVersion: 1,
            resultNumber: 2,
          },
        ),
      ).toEqual({ kind: 'missing' })
      expect(await updateMaterial(updates, editTitle(video))).toMatchObject({
        kind: 'storage-unavailable',
      })
    })
  }
})

test('an erased selected video cannot silently link the transcript to an undecided version', async ({
  onTestFinished,
}) => {
  const root = await profile(onTestFinished)
  await withOpening(root, async ({ publication, store, updates, facts }) => {
    const video = (await add(publication, videoPreparation('two-versions.mp4'))).materialId
    const file = (await add(publication, subtitle, video)).materialId
    const nextFile = (await add(publication, webvtt)).materialId
    const key = `${courseId}/${video}`
    const versions = store.table('material_versions')
    const first = fixtureRow(versions.get(`${key}/1`))
    await versions.put(`${key}/2`, { ...first, data: { ...first.data, materialVersion: 2 } })
    await versions.put(`${key}/1`, {
      ...first,
      data: { ...first.data, storedState: 'erased', erasedResultNumber: 2 },
    })
    const results = store.table('processing_results')
    const baseline = fixtureRow(results.get(`${key}/1/1`))
    await results.put(`${key}/2/1`, { ...baseline, data: { ...baseline.data, materialVersion: 2 } })
    expect(
      await updateMaterial(updates, {
        kind: 'update',
        courseId,
        materialId: nextFile,
        transcriptOf: video,
      }),
    ).toEqual({
      kind: 'invalid-input',
      issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
    })
    expect(view(publication, nextFile).transcriptOf).toBeNull()
    expect(view(publication, file).transcriptOf).toEqual({ materialId: video, materialVersion: 1 })
    expect(
      await facts.readFragments(
        { courseId, changeNumber: 0 },
        { materialId: video, materialVersion: 2, resultNumber: 2 },
      ),
    ).toEqual({ kind: 'missing' })

    // A proposed replacement is not the initial unread target when the V1 row is absent either.
    await patchFixture(store.table('materials'), key, { firstReadVersion: null })
    await versions.delete(`${key}/1`)
    expect(await updateMaterial(updates, bindRequest(nextFile, video))).toEqual({
      kind: 'invalid-input',
      issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
    })
    expect(results.get(`${key}/2/2`)).toBeUndefined()
  })
})

for (const damage of ['empty', 'another transcript']) {
  test(`reopen cannot prove publication from a pinned manifest with ${damage} content`, async ({
    onTestFinished,
  }) => {
    const root = await profile(onTestFinished)
    let video = ''
    let file = ''
    await withOpening(root, async ({ publication, store, updates }) => {
      video = (await add(publication, videoPreparation('one.mp4'))).materialId
      const other = (await add(publication, videoPreparation('two.mp4'))).materialId
      await add(publication, webvtt, other)
      file = (await add(publication, subtitle)).materialId
      const rows = store.table('processing_results')
      const foreign = fixtureRow(rows.get(`${courseId}/${other}/1/2`))
      assert('contentFileId' in foreign.data && typeof foreign.data.contentFileId === 'string')
      const otherContentId = foreign.data.contentFileId
      const put = rows.put.bind(rows)
      const crash = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
        const row = fixtureRow(value)
        const content =
          damage === 'empty'
            ? { contentFileId: null, includedPartCount: 0 }
            : { contentFileId: otherContentId }
        await put(key, { ...row, data: { ...row.data, ...content } })
        throw lost()
      })
      try {
        expect(
          await updateMaterial(updates, {
            kind: 'update',
            courseId,
            materialId: file,
            transcriptOf: video,
          }),
        ).toEqual({ kind: 'TOOL_OUTCOME_UNKNOWN' })
      } finally {
        crash.mockRestore()
      }
    })
    await withOpening(root, async ({ publication, queue, store }) => {
      const rows = store.table('processing_results')
      const key = `${courseId}/${video}/1/2`
      const prior = rows.get(key)
      assert(prior)
      await publication.transcripts.recover(queue.signal)
      expect(view(publication, file).transcriptOf).toBeNull()
      expect(view(publication, video).currentVersion).toBeNull()
      expect(rows.get(key)).toEqual(prior)
      expect(rows.get(`${courseId}/${video}/1/3`)).toBeUndefined()
    })
  })
}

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
