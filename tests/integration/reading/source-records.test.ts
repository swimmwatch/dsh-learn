import assert from 'node:assert/strict'
import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'

import { expect, test } from 'vitest'

import { recoverCourseChanges } from '../../../packages/learn/src/host/authoring/storage/recover-course-changes.ts'
import {
  bindSourceSnapshot,
  createSourceService,
  inspectSourceInventory,
} from '../../../packages/learn/src/host/materials/index.ts'
import { createGenerationFence } from '../../../packages/learn/src/host/storage/generation-fence.ts'
import {
  nativeDomain,
  type openNativeDomain,
} from '../../../packages/learn/src/host/storage/native-domain.ts'
import type { OwnedDirectory } from '../../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { acquireProfileStore } from '../../../packages/learn/src/host/storage/profile-store-lock.ts'
import { stageCourseFile } from '../../../packages/learn/src/host/storage/stage-course-file.ts'
import { courseId, publication } from '../../fixtures/storage/course-crash-profile.ts'
import { withNativeStore } from '../fixtures/native-store.ts'

const materialId = '93e371c6-5518-4d58-bf62-3b3667e2a41e'
const at = '2026-01-02T03:04:05.000Z'
const materialKey = `${courseId}/${materialId}`
const basis = { courseId, changeNumber: 4 }
const material = {
  courseId,
  materialId,
  title: 'Geometry',
  kind: 'link',
  addedBy: 'learner',
  purpose: 'basis',
  storedState: 'recorded',
  packageTransfer: 'forbidden',
  packagedState: null,
  firstReadVersion: 1,
  acceptedVersions: [
    { materialVersion: 3, changeNumber: 4 },
    { materialVersion: 4, changeNumber: 5 },
  ],
  sourceLocation: '/private/source',
  transcriptOf: null,
  addedAt: at,
}
const envelope = (data: unknown, v = 1, owner = courseId) => ({ v, owner, data })
const version = {
  courseId,
  materialId,
  materialVersion: 1,
  origin: { address: 'https://example.test/geometry', readAt: at },
  checksum: `sha256:${'42'.repeat(32)}`,
  copyState: 'none',
  copyFileIds: [],
  noCopyReason: 'No local copy',
  volume: { pages: 2, durationSeconds: null, byteSize: null },
  storedState: 'received',
  erasedResultNumber: null,
  createdAt: at,
}
const locator = { kind: 'page', label: 'Page 2', start: 2, end: 2 } as const
const ref = {
  materialId,
  materialVersion: 1,
  resultNumber: 1,
  locator,
  fragmentKind: 'derived',
} as const
const result = {
  courseId,
  materialId,
  materialVersion: 1,
  resultNumber: 1,
  operationId: null,
  contentFileId: null,
  text: null,
  imageFileIds: [],
  manifest: {
    processors: [{ processingKind: 'documents', processorId: 'fixture', location: 'local' }],
    settings: 'Default',
    coveredParts: [locator],
    transcriptFrom: null,
  },
  gaps: [],
  includedPartCount: 1,
  createdAt: at,
}
const foreignCourse = '93e371c6-5518-4d58-bf62-3b3667e2a41d'
const copyId = '93e371c6-5518-4d58-bf62-3b3667e2a41c'
const resultId = '93e371c6-5518-4d58-bf62-3b3667e2a41b'
const versionKey = `${materialKey}/1`
const resultKey = `${versionKey}/1`
const damagedRead = { kind: 'unreadable', reason: 'record-damaged' }
const missingRead = { kind: 'missing' }

type Store = Awaited<ReturnType<typeof openNativeDomain>>

async function withSourceStore(
  onTestFinished: (fn: () => Promise<void>) => void,
  exercise: (store: Store, directory: OwnedDirectory) => Promise<void>,
) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh-source-')))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  const name = 'fixture'
  const dir = join(home, 'profiles', name)
  await mkdir(dir, { recursive: true })
  let opening: Promise<void> | undefined
  const contended = await acquireProfileStore(
    { home, name, dir },
    (path, _, release, directory) => {
      opening = withNativeStore(path, async (facility) => {
        const store = await facility.open(nativeDomain)
        try {
          await exercise(store, directory)
        } finally {
          await store.close()
        }
      }).finally(release)
    },
  )
  assert(!contended && opening)
  await opening
}

async function seedAuthority(
  store: Store,
  planned: { materialId: string; materialVersion: number }[],
) {
  const { plan, preferences } = publication('Fixture', 'Text', 0)
  const course = {
    ...basis,
    title: 'Course',
    shortDescription: null,
    description: null,
    iconFileId: null,
    origin: { kind: 'created' },
    state: 'active',
    currentPlanVersion: 1,
    currentCompositions: [],
    preferences,
    mainSessionId: null,
    lastPackageVersion: 0,
    rules: plan.rules,
    createdAt: at,
    creationKey: 'fixture-course',
    deletion: null,
  }
  await store.table('courses').put(courseId, envelope(course))
  await store.table('plan_versions').put(
    `${courseId}/1`,
    envelope({
      ...plan,
      courseId,
      planVersion: 1,
      materials: planned,
      createdAt: at,
    }),
  )
  return course
}

const processed = (text: string) => ({
  fragments: ['verbatim', 'derived'].map((fragmentKind) => ({
    locator,
    fragmentKind,
    processingKind: 'documents',
    recognised: false,
    checkOriginal: false,
    text: fragmentKind === 'derived' ? text : 'Verbatim neighbor.',
    imageFileId: null,
    area: { boxes: [[0, 0, 1, 1]], tilt: null },
  })),
  frames: [],
})

async function seedBytes(store: Store, directory: OwnedDirectory, data: string, owner = courseId) {
  const { file, retire } = await stageCourseFile(
    directory,
    owner,
    Readable.from([Buffer.from(data)]),
    {
      role: 'material-result',
      audience: 'server',
      fileName: 'content.json',
      mediaType: 'application/json',
    },
  )
  await store.table('course_files').put(`${owner}/${file.fileId}`, envelope(file, 1, owner))
  retire()
  return file
}

test('projects only title and version basis from the exact course and acting plan', async ({
  onTestFinished,
}) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    await seedAuthority(store, [{ materialId, materialVersion: 2 }])
    await store.table('materials').put(materialKey, envelope(material))
    const snapshot = bindSourceSnapshot(store, () => {}, directory)
    const projected = {
      title: 'Geometry',
      plannedMaterialVersion: 2,
      firstReadVersion: 1,
      acceptedVersions: [
        { materialVersion: 3, changeNumber: 4 },
        { materialVersion: 4, changeNumber: 5 },
      ],
    }
    expect(snapshot.readMaterial(basis, materialId)).toStrictEqual({
      kind: 'readable',
      value: projected,
    })
    await seedAuthority(store, [])
    expect(snapshot.readMaterial(basis, materialId)).toStrictEqual({
      kind: 'readable',
      value: { ...projected, plannedMaterialVersion: null },
    })
  })
})

test('uses the last installed version at the same change when the plan has no reference', async ({
  onTestFinished,
}) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    await seedAuthority(store, [])
    const installed = [
      { materialVersion: 1, changeNumber: 4 },
      { materialVersion: 3, changeNumber: 4 },
      { materialVersion: 4, changeNumber: 5 },
    ]
    const materials = store.table('materials')
    await materials.put(materialKey, envelope({ ...material, acceptedVersions: installed }))
    const versions = store.table('material_versions')
    await versions.put(versionKey, envelope(version))
    await versions.put(`${materialKey}/3`, envelope({ ...version, materialVersion: 3 }))
    const snapshot = bindSourceSnapshot(store, () => {}, directory)
    const source = createSourceService({
      ...snapshot,
      findPublishedSource: () => ({ ...basis, kind: 'published', ref }),
      readCopyFile: () => {
        throw new Error('No copy should be read')
      },
    })
    expect(snapshot.readMaterial(basis, materialId)).toMatchObject({
      kind: 'readable',
      value: { acceptedVersions: installed, plannedMaterialVersion: null },
    })
    await expect(source.getSource({ courseId, stepId: materialId, ref })).resolves.toMatchObject({
      kind: 'source',
      source: { ref, olderVersion: true },
    })
    await materials.put(
      materialKey,
      envelope({ ...material, acceptedVersions: [...installed].reverse() }),
    )
    expect(snapshot.readMaterial(basis, materialId)).toStrictEqual(damagedRead)
  })
})

test('reads the immutable pinned excerpt and keeps the erasure marker after restoration', async ({
  onTestFinished,
}) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    await seedAuthority(store, [])
    await store.table('materials').put(materialKey, envelope(material))
    const versions = store.table('material_versions')
    await versions.put(`${materialKey}/1`, envelope(version))
    await versions.put(`${materialKey}/3`, envelope({ ...version, materialVersion: 3 }))
    const results = store.table('processing_results')
    for (const [resultNumber, text] of [
      [1, 'Pinned description.'],
      [2, 'New description.'],
    ] as const) {
      const file = await seedBytes(store, directory, JSON.stringify(processed(text)))
      await results.put(
        `${materialKey}/1/${String(resultNumber)}`,
        envelope({ ...result, resultNumber, contentFileId: file.fileId }),
      )
    }
    const source = createSourceService({
      ...bindSourceSnapshot(store, () => {}, directory),
      findPublishedSource: () => ({ ...basis, kind: 'published', ref }),
      readCopyFile: () => {
        throw new Error('No copy should be read')
      },
    })
    const read = () => source.getSource({ courseId, stepId: materialId, ref })
    await expect(read()).resolves.toMatchObject({
      kind: 'source',
      source: {
        ref,
        olderVersion: true,
        excerpt: 'Pinned description.',
        availability: 'original-only',
      },
    })
    await versions.put(
      `${materialKey}/1`,
      envelope({ ...version, storedState: 'erased', erasedResultNumber: 2 }),
    )
    await expect(read()).resolves.toMatchObject({
      kind: 'source',
      source: { excerpt: null, originalUrl: null, availability: 'unavailable' },
    })
    await versions.put(`${materialKey}/1`, envelope({ ...version, erasedResultNumber: 2 }))
    await expect(read()).resolves.toMatchObject({
      kind: 'source',
      source: { excerpt: null, availability: 'original-only' },
    })
  })
})

const erasedSource = {
  kind: 'source',
  source: {
    ref,
    availability: 'unavailable',
    excerpt: null,
    originalUrl: null,
    files: [],
    noCopyReason: 'Версия источника стёрта.',
  },
}

test('withholds the original when the version is erased during pinned result verification', async ({
  onTestFinished,
}) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    await seedAuthority(store, [])
    await store.table('materials').put(materialKey, envelope(material))
    const versions = store.table('material_versions')
    const content = await seedBytes(store, directory, JSON.stringify(processed('Pinned text.')))
    await store
      .table('processing_results')
      .put(resultKey, envelope({ ...result, contentFileId: content.fileId }))
    const snapshot = bindSourceSnapshot(store, () => {}, directory)
    const restored = { ...version, erasedResultNumber: 1 }
    const erase = () => versions.put(versionKey, envelope({ ...restored, storedState: 'erased' }))
    for (const restore of [false, true]) {
      await versions.put(versionKey, envelope(version))
      const source = createSourceService({
        ...snapshot,
        findPublishedSource: () => ({ ...basis, kind: 'published', ref }),
        readFragments: async (...args) => {
          if (!restore) {
            const verification = snapshot.readFragments(...args)
            await erase()
            return verification
          }
          await erase()
          const verification = await snapshot.readFragments(...args)
          await versions.put(versionKey, envelope(restored))
          return verification
        },
        readCopyFile: () => {
          throw new Error('No copy should be read')
        },
      })
      await expect(source.getSource({ courseId, stepId: materialId, ref })).resolves.toMatchObject(
        erasedSource,
      )
    }
  })
})

test('rechecks the pinned version after verifying copies without hiding an unreadable record', async ({
  onTestFinished,
}) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    await seedAuthority(store, [])
    await store.table('materials').put(materialKey, envelope(material))
    const fullCopy = { ...version, copyState: 'full', copyFileIds: [copyId], noCopyReason: null }
    const versions = store.table('material_versions')
    const content = await seedBytes(store, directory, JSON.stringify(processed('Pinned text.')))
    await store
      .table('processing_results')
      .put(resultKey, envelope({ ...result, contentFileId: content.fileId }))
    const restored = { ...fullCopy, erasedResultNumber: 1 }
    for (const [updated, expected] of [
      [envelope({ ...restored, storedState: 'erased' }), erasedSource],
      [
        envelope(restored),
        {
          kind: 'source',
          source: {
            availability: 'copy',
            excerpt: null,
            originalUrl: 'https://example.test/geometry',
            files: [{ fileId: copyId, url: '/dsh-learn/files/copy' }],
          },
        },
      ],
      [
        envelope(fullCopy, 2),
        { kind: 'content-unavailable', entity: 'material-version', reason: 'record-newer' },
      ],
      [undefined, { kind: 'content-unavailable', entity: 'material-version', reason: 'missing' }],
      [
        envelope({ ...restored, copyFileIds: [resultId] }),
        { kind: 'source', source: { availability: 'original-only', files: [], excerpt: null } },
      ],
    ] as const) {
      await versions.put(versionKey, envelope(fullCopy))
      const snapshot = bindSourceSnapshot(store, () => {}, directory)
      const source = createSourceService({
        ...snapshot,
        findPublishedSource: () => ({ ...basis, kind: 'published', ref }),
        readVersion: (...args) => Promise.resolve(snapshot.readVersion(...args)),
        readCopyFile: async () => {
          if (updated === undefined) await versions.delete(versionKey)
          else await versions.put(versionKey, updated)
          return {
            kind: 'verified',
            file: {
              url: '/dsh-learn/files/copy',
              fileName: 'geometry.pdf',
              mediaType: 'application/pdf',
              byteSize: 64,
              downloadable: true,
            },
          }
        },
      })
      await expect(source.getSource({ courseId, stepId: materialId, ref })).resolves.toMatchObject(
        expected,
      )
    }
  })
})

test('requires a current same-course version and explicit file association, including retained erasure', async ({
  onTestFinished,
}) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    const snapshot = bindSourceSnapshot(store, () => {}, directory)
    const originals = { courseId, fileId: copyId, role: 'material-original' }
    const results = { courseId, fileId: resultId, role: 'material-result' }
    const readUse = snapshot.readMaterialFileUse
    expect(readUse(originals)).toBeUndefined()
    const versions = store.table('material_versions')
    const fullCopy = { ...version, copyState: 'full', copyFileIds: [copyId], noCopyReason: null }
    await versions.put(`${materialKey}/1`, envelope(fullCopy))
    const resultsTable = store.table('processing_results')
    const textId = '93e371c6-5518-4d58-bf62-3b3667e2a41a'
    const resultWithImage = {
      ...result,
      contentFileId: copyId,
      imageFileIds: [resultId],
      text: {
        kind: 'file',
        fileId: textId,
        length: 2001,
        checksum: version.checksum,
        excerpt: 'Server only.',
      },
    }
    await resultsTable.put(resultKey, envelope(resultWithImage))
    expect(readUse(originals)).toBeUndefined()
    expect(readUse(results)).toBeUndefined()
    await store.table('materials').put(materialKey, envelope(material))
    expect(readUse(originals)).toStrictEqual({
      kind: 'material-original',
      courseId,
      fileId: copyId,
      erased: false,
    })
    expect(readUse(results)).toStrictEqual({
      kind: 'material-result',
      courseId,
      fileId: resultId,
      erased: false,
    })
    expect(readUse({ ...originals, role: 'material-result' })).toBeUndefined()
    expect(readUse({ ...results, fileId: textId })).toBeUndefined()
    expect(readUse({ ...results, fileId: courseId })).toBeUndefined()
    expect(readUse({ ...originals, role: 'step-media' })).toBeUndefined()
    expect(readUse({ ...originals, courseId: foreignCourse })).toBeUndefined()
    await versions.put(`${materialKey}/2`, envelope({ ...version, materialVersion: 2 }))
    await resultsTable.put(`${versionKey}/2`, envelope(resultWithImage, 2))
    expect(readUse(results)).toBeUndefined()
    await resultsTable.delete(`${versionKey}/2`)
    await versions.put(
      `${materialKey}/1`,
      envelope({ ...fullCopy, storedState: 'erased', erasedResultNumber: 1 }),
    )
    expect(readUse(originals)).toMatchObject({ erased: true })
    expect(readUse(results)).toMatchObject({ erased: true })
    await versions.put(`${materialKey}/1`, envelope({ ...fullCopy, erasedResultNumber: 1 }))
    expect(readUse(originals)).toMatchObject({ erased: false })
    expect(readUse(results)).toMatchObject({ erased: true })
    await versions.put(`${materialKey}/1`, envelope(fullCopy, 2))
    expect(readUse(originals)).toBeUndefined()
    expect(readUse(results)).toBeUndefined()
  })
})

test('classifies damaged, newer, missing and foreign records without changing them', async ({
  onTestFinished,
}) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    await seedAuthority(store, [])
    const materials = store.table('materials')
    const versions = store.table('material_versions')
    const results = store.table('processing_results')
    const damaged = envelope({ ...material, transcriptOf: { materialId, materialVersion: '1' } })
    const newer = envelope({ ...result, futureField: true }, 2)
    const foreign = envelope({ ...version, courseId: foreignCourse })
    await materials.put(materialKey, damaged)
    await versions.put(versionKey, foreign)
    await versions.put(
      `${foreignCourse}/${materialId}/1`,
      envelope({ ...version, courseId: foreignCourse }, 1, foreignCourse),
    )
    await results.put(`${versionKey}/1`, newer)
    const report: object[] = []
    const snapshot = bindSourceSnapshot(store, (row) => report.push(row), directory)
    expect(snapshot.readMaterial(basis, materialId)).toStrictEqual({
      kind: 'unreadable',
      reason: 'record-damaged',
    })
    expect(snapshot.readVersion(basis, materialId, 1)).toStrictEqual({
      kind: 'unreadable',
      reason: 'record-damaged',
    })
    expect(snapshot.readVersion(basis, materialId, 2)).toStrictEqual(missingRead)
    expect(
      snapshot.readVersion({ ...basis, courseId: foreignCourse }, materialId, 1),
    ).toMatchObject({ kind: 'readable' })
    expect(await snapshot.readFragments(basis, ref)).toStrictEqual({
      kind: 'unreadable',
      reason: 'record-damaged',
    })
    await versions.put(versionKey, envelope(version))
    expect(await snapshot.readFragments(basis, ref)).toStrictEqual({
      kind: 'unreadable',
      reason: 'record-newer',
    })
    expect(await snapshot.readFragments(basis, { ...ref, resultNumber: 2 })).toStrictEqual({
      kind: 'missing',
    })
    const fence = createGenerationFence({ kind: 'current' })
    const { courseIds, scope } = inspectSourceInventory(store, () => {})
    expect(new Set(courseIds())).toEqual(new Set([courseId, foreignCourse]))
    expect(fence.cleanupBlock(scope(courseId))).toBe('unreadable-course-record')
    expect(fence.canMutate(true, courseId, scope(courseId))).toBe(false)
    await expect(recoverCourseChanges(store, { kind: 'current' }, courseId)).resolves.toBe(false)
    expect(fence.cleanupBlock(scope(foreignCourse))).toBeUndefined()
    expect(report).toContainEqual({
      table: 'processing_results',
      key: `${versionKey}/1`,
      problem: 'newer-version',
    })
    expect(materials.get(materialKey)).toStrictEqual(damaged)
    expect(results.get(`${versionKey}/1`)).toStrictEqual(newer)
    const malformedKey = `${materialKey}/01`
    await versions.put(malformedKey, envelope(version))
    expect(fence.cleanupBlock(inspectSourceInventory(store, () => {}).scope(foreignCourse))).toBe(
      'unknown-ownership',
    )
    expect(versions.get(malformedKey)).toStrictEqual(envelope(version))
  })
})

test('never substitutes an inferred material or plan when the exact authority is absent or unreadable', async ({
  onTestFinished,
}) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    const snapshot = bindSourceSnapshot(store, () => {}, directory)
    const read = () => snapshot.readMaterial(basis, materialId)
    expect(read()).toStrictEqual(missingRead)
    await store.table('materials').put(materialKey, envelope(material))
    expect(read()).toStrictEqual(damagedRead)
    const course = await seedAuthority(store, [])
    await store.table('courses').put(courseId, envelope({ ...course, changeNumber: 5 }))
    expect(read()).toStrictEqual(damagedRead)
    await store.table('courses').put(courseId, envelope(course, 2))
    expect(read()).toStrictEqual({ kind: 'unreadable', reason: 'record-newer' })
    await store.table('courses').put(courseId, envelope(course))
    await store.table('plan_versions').put(`${courseId}/1`, envelope({ future: true }, 2))
    expect(read()).toStrictEqual({ kind: 'unreadable', reason: 'record-newer' })
  })
})

test('requires a chat text material to have no source location', async ({ onTestFinished }) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    await seedAuthority(store, [])
    const snapshot = bindSourceSnapshot(store, () => {}, directory)
    const materials = store.table('materials')
    const chat = { ...material, kind: 'chat-text' }
    await materials.put(materialKey, envelope(chat))
    expect(snapshot.readMaterial(basis, materialId)).toStrictEqual(damagedRead)
    await materials.put(materialKey, envelope({ ...chat, sourceLocation: null }))
    expect(snapshot.readMaterial(basis, materialId)).toMatchObject({ kind: 'readable' })
  })
})

test('rejects invalid stored states, counters and nested result facts without coercion', async ({
  onTestFinished,
}) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    const snapshot = bindSourceSnapshot(store, () => {}, directory)
    const versions = store.table('material_versions')
    for (const data of [
      { ...version, copyState: 'full', noCopyReason: null },
      { ...version, noCopyReason: null },
      { ...version, copyState: 'full', copyFileIds: [copyId], noCopyReason: null, checksum: null },
      { ...version, volume: { pages: 1.5, durationSeconds: null, byteSize: null } },
      { ...version, origin: { ...version.origin, sourceLocation: '/private/source' } },
      { ...version, storedState: 'current' },
    ]) {
      await versions.put(versionKey, envelope(data))
      expect(snapshot.readVersion(basis, materialId, 1)).toStrictEqual(damagedRead)
    }
    await versions.put(versionKey, envelope(version))
    const gap = {
      gapId: 'missing-page',
      reason: 'no-access',
      locator,
      processingKind: null,
      remedy: null,
    }
    const results = store.table('processing_results')
    for (const data of [
      { ...result, resultNumber: 2 },
      { ...result, includedPartCount: '1' },
      { ...result, manifest: { ...result.manifest, coveredParts: [{ ...locator, end: 1 }] } },
      { ...result, gaps: [gap, gap] },
      { ...result, text: { kind: 'inline', text: 'Content not read.' } },
      { ...result, contentFileId: copyId, text: { kind: 'inline', text: 'Private', extra: true } },
    ]) {
      await results.put(resultKey, envelope(data))
      await expect(snapshot.readFragments(basis, ref)).resolves.toStrictEqual(damagedRead)
    }
    await results.put(resultKey, envelope({ ...result, gaps: [gap] }))
    await expect(snapshot.readFragments(basis, ref)).resolves.toStrictEqual({
      kind: 'readable',
      value: [],
    })
  })
})

test('requires a fragment label to identify one place but accepts both fragment kinds there', async ({
  onTestFinished,
}) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    const snapshot = bindSourceSnapshot(store, () => {}, directory)
    await store.table('material_versions').put(versionKey, envelope(version))
    const results = store.table('processing_results')
    const valid = processed('Description.')
    const file = await seedBytes(store, directory, JSON.stringify(valid))
    await results.put(resultKey, envelope({ ...result, contentFileId: file.fileId }))
    await expect(snapshot.readFragments(basis, ref)).resolves.toStrictEqual({
      kind: 'readable',
      value: [
        { locator, fragmentKind: 'verbatim', text: 'Verbatim neighbor.' },
        { locator, fragmentKind: 'derived', text: 'Description.' },
      ],
    })
    const ambiguous = {
      ...valid,
      fragments: valid.fragments.map((fragment) =>
        fragment.fragmentKind === 'verbatim'
          ? { ...fragment, locator: { ...locator, start: 3, end: 3 } }
          : fragment,
      ),
    }
    const bad = await seedBytes(store, directory, JSON.stringify(ambiguous))
    await results.put(resultKey, envelope({ ...result, contentFileId: bad.fileId }))
    await expect(snapshot.readFragments(basis, ref)).resolves.toStrictEqual(damagedRead)
  })
})

test('retained, foreign, malformed and lost result bytes cannot furnish an excerpt', async ({
  onTestFinished,
}) => {
  await withSourceStore(onTestFinished, async (store, directory) => {
    const snapshot = bindSourceSnapshot(store, () => {}, directory)
    const versions = store.table('material_versions')
    const results = store.table('processing_results')
    const read = () => snapshot.readFragments(basis, ref)
    const verified = JSON.stringify(processed('Example.'))
    const foreign = await seedBytes(store, directory, verified, foreignCourse)
    const invalidJson = await seedBytes(store, directory, '{')
    const invalidFragment = await seedBytes(
      store,
      directory,
      JSON.stringify({ fragments: [{ text: 'Not evidence.' }], frames: [] }),
    )
    const lost = await seedBytes(store, directory, verified)
    await rm(join(directory.path, 'course-files', courseId, lost.relativePath))
    await expect(read()).resolves.toStrictEqual(missingRead)
    await versions.put(versionKey, envelope(version))
    for (const { fileId } of [foreign, invalidJson, invalidFragment, lost]) {
      await results.put(resultKey, envelope({ ...result, contentFileId: fileId }))
      await expect(read()).resolves.toStrictEqual(damagedRead)
    }
    await results.put(
      resultKey,
      envelope({
        ...result,
        contentFileId: copyId,
        text: { kind: 'inline', text: 'Not evidence.' },
      }),
    )
    await expect(read()).resolves.toStrictEqual(damagedRead)
    const slow = await seedBytes(
      store,
      directory,
      JSON.stringify(processed('x'.repeat(256 * 1024))),
    )
    await results.put(resultKey, envelope({ ...result, contentFileId: slow.fileId }))
    const pending = read()
    await versions.put(versionKey, envelope({ ...version, erasedResultNumber: 1 }))
    await expect(pending).resolves.toStrictEqual(missingRead)
  })
})
