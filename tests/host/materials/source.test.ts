import { expect, test } from 'vitest'

import { createSourceService } from '../../../packages/learn/src/host/materials/service/source.ts'

const courseId = 'c78b15c4-dd61-4d86-b118-8d8301144805'
const stepId = '73d1ed40-3258-4980-a11a-0b38b018f82d'
const ref = {
  materialId: '4bf041ad-9c2d-4c8f-b130-a07036964d50',
  materialVersion: 2,
  resultNumber: 3,
  locator: { kind: 'page', label: 'Page 7', start: 7, end: 7 },
  fragmentKind: 'verbatim',
} as const
const request = { courseId, stepId, ref }
const published = { kind: 'published', courseId, changeNumber: 20, refs: [ref] } as const
const readAt = '2026-04-04T10:00:00.000Z'
const material = {
  title: 'Field notes',
  planVersion: null,
  acceptedVersions: [],
  firstReadVersion: 2,
}
const version = {
  erased: false,
  erasedResultNumber: null,
  origin: { address: 'https://example.test/notes', readAt },
  copyFileIds: [],
  noCopyReason: 'Копия не была сохранена.',
}

test('opens the exact reference of a removed step without substituting a newer read', async () => {
  const service = createSourceService({
    readPublishedSources: (course, step) =>
      course === courseId && step === stepId
        ? published
        : { kind: 'entity-not-found', entity: 'step', id: step },
    readMaterial: () => ({ kind: 'readable', value: material }),
    readVersion: (_basis, _id, number) =>
      number === 2 ? { kind: 'readable', value: version } : { kind: 'missing' },
    readFragments: () => ({ kind: 'missing' }),
    readCopyFile: unexpectedRead,
  })
  await expect(service.getSource(request)).resolves.toEqual({
    kind: 'source',
    source: {
      title: 'Field notes',
      ref,
      olderVersion: false,
      availability: 'original-only',
      excerpt: null,
      readAt: '2026-04-04T10:00:00.000Z',
      originalUrl: 'https://example.test/notes',
      noCopyReason: 'Копия не была сохранена.',
      files: [],
    },
  })
})

const laterAcceptance = [
  { materialVersion: 8, changeNumber: 14 },
  { materialVersion: 3, changeNumber: 20 },
  { materialVersion: 9, changeNumber: 21 },
]

test.each([
  { planVersion: 2, acceptedVersions: laterAcceptance, firstReadVersion: 1, expected: false },
  { planVersion: null, acceptedVersions: laterAcceptance, firstReadVersion: 1, expected: true },
  {
    planVersion: null,
    acceptedVersions: [{ materialVersion: 9, changeNumber: 21 }],
    firstReadVersion: 1,
    expected: false,
  },
  { planVersion: null, acceptedVersions: [], firstReadVersion: 3, expected: true },
  { planVersion: null, acceptedVersions: [], firstReadVersion: null, expected: false },
  { planVersion: 8, acceptedVersions: laterAcceptance, firstReadVersion: 1, expected: false },
])(
  'checks olderVersion using plan $planVersion, accepted and first read $firstReadVersion → $expected',
  async ({ expected, ...basis }) => {
    const service = createSourceService({
      readPublishedSources: () => published,
      readMaterial: () => ({ kind: 'readable', value: { ...material, ...basis } }),
      readVersion: (_basis, _id, number) => {
        if (number === 9) throw new Error('Unconfirmed acceptance must not be used')
        if (number === 8) return { kind: 'readable', value: { ...version, erased: true } }
        return { kind: 'readable', value: version }
      },
      readFragments: () => ({ kind: 'missing' }),
      readCopyFile: unexpectedRead,
    })
    await expect(service.getSource(request)).resolves.toMatchObject({
      kind: 'source',
      source: { ref: { materialVersion: 2 }, olderVersion: expected },
    })
  },
)

test('uses only the exact locator and fragment kind from the pinned result', async () => {
  const derived = { ...ref, fragmentKind: 'derived' } as const
  const service = createSourceService({
    readPublishedSources: () => ({ ...published, refs: [derived] }),
    readMaterial: () => ({ kind: 'readable', value: material }),
    readVersion: () => ({ kind: 'readable', value: version }),
    readFragments: (_basis, pin) => ({
      kind: 'readable',
      value:
        pin.resultNumber === 3 && pin.materialVersion === 2 && pin.materialId === ref.materialId
          ? [
              { ...ref, text: 'Not the requested fragment kind.' },
              { ...derived, locator: { ...ref.locator, start: 6 }, text: 'Neighboring pages.' },
              { ...derived, text: 'A diagram showing the two branches.' },
            ]
          : [{ ...derived, text: 'This is a later result.' }],
    }),
    readCopyFile: unexpectedRead,
  })
  await expect(service.getSource({ ...request, ref: derived })).resolves.toMatchObject({
    kind: 'source',
    source: { ref: { fragmentKind: 'derived' }, excerpt: 'A diagram showing the two branches.' },
  })
})

test('lists verified copy files in stored order and names a lost file without leaking private evidence', async () => {
  const file = {
    url: '/dsh-learn/files/copy',
    fileName: 'notes.pdf',
    mediaType: 'application/pdf',
    byteSize: 64,
    downloadable: true,
    checksum: 'private checksum',
    path: '/private/notes.pdf',
  }
  const service = createSourceService({
    readPublishedSources: () => published,
    readMaterial: () => ({ kind: 'readable', value: material }),
    readVersion: () => ({
      kind: 'readable',
      value: {
        ...version,
        copyFileIds: ['second', 'lost', 'first'],
        noCopyReason: 'Не все страницы сохранены.',
      },
    }),
    readFragments: () => ({ kind: 'readable', value: [{ ...ref, text: 'Read exactly.' }] }),
    readCopyFile: (_basis, fileId) =>
      fileId === 'lost' ? { kind: 'altered', fileName: 'lost.pdf' } : { kind: 'verified', file },
  })
  const result = await service.getSource(request)
  expect(result).toEqual({
    kind: 'source',
    source: {
      availability: 'copy',
      title: 'Field notes',
      ref,
      olderVersion: false,
      excerpt: 'Read exactly.',
      originalUrl: 'https://example.test/notes',
      readAt: '2026-04-04T10:00:00.000Z',
      noCopyReason: 'Не все страницы сохранены. Файл копии «lost.pdf» изменён.',
      files: [
        {
          fileId: 'second',
          url: '/dsh-learn/files/copy',
          fileName: 'notes.pdf',
          mediaType: 'application/pdf',
          byteSize: 64,
          downloadable: true,
        },
        {
          fileId: 'first',
          url: '/dsh-learn/files/copy',
          fileName: 'notes.pdf',
          mediaType: 'application/pdf',
          byteSize: 64,
          downloadable: true,
        },
      ],
    },
  })
  await expect(service.readProvenSource({ courseId, changeNumber: 20 }, ref)).resolves.toEqual(
    result,
  )
  await expect(service.getSource(request)).resolves.toEqual(result)
})

test('does not open retained content of an erased version', async () => {
  const service = createSourceService({
    readPublishedSources: () => published,
    readMaterial: () => ({ kind: 'readable', value: material }),
    readVersion: () => ({
      kind: 'readable',
      value: {
        ...version,
        erased: true,
        erasedResultNumber: 3,
        copyFileIds: ['retained-file'],
      },
    }),
    readFragments: unexpectedRead,
    readCopyFile: unexpectedRead,
  })
  await expect(service.getSource(request)).resolves.toMatchObject({
    kind: 'source',
    source: {
      title: 'Field notes',
      ref,
      readAt: '2026-04-04T10:00:00.000Z',
      availability: 'unavailable',
      originalUrl: null,
      noCopyReason: 'Версия источника стёрта.',
      files: [],
      excerpt: null,
    },
  })
})

test('omits an erased pinned result when the same version becomes readable again', async () => {
  const service = createSourceService({
    readPublishedSources: () => published,
    readMaterial: () => ({ kind: 'readable', value: material }),
    readVersion: () => ({ kind: 'readable', value: { ...version, erasedResultNumber: 3 } }),
    readFragments: unexpectedRead,
    readCopyFile: unexpectedRead,
  })
  await expect(service.getSource(request)).resolves.toMatchObject({
    kind: 'source',
    source: { ref: { resultNumber: 3 }, availability: 'original-only', excerpt: null },
  })
})

test('rejects candidates reported for a different course', async () => {
  const service = createSourceService({
    readPublishedSources: () => ({
      ...published,
      courseId: '37c07e97-5c66-4da5-8af7-82875a529616',
    }),
    readMaterial: unexpectedRead,
    readVersion: unexpectedRead,
    readFragments: unexpectedRead,
    readCopyFile: unexpectedRead,
  })
  await expect(service.getSource(request)).resolves.toEqual({
    kind: 'entity-not-found',
    entity: 'material',
    id: ref.materialId,
  })
})

test.each([
  ['http://example.test/notes', 'original-only', 'http://example.test/notes'],
  ['file:///private/notes.pdf', 'unavailable', null],
  ['https://', 'unavailable', null],
  ['https://sample@example.test/notes', 'unavailable', null],
] as const)(
  'reports lost copies without guessing another URL: %s',
  async (address, availability, originalUrl) => {
    const service = createSourceService({
      readPublishedSources: () => published,
      readMaterial: () => ({ kind: 'readable', value: material }),
      readVersion: () => ({
        kind: 'readable',
        value: {
          ...version,
          origin: { address, readAt },
          copyFileIds: ['lost', 'unknown'],
          noCopyReason: null,
        },
      }),
      readFragments: () => ({
        kind: 'readable',
        value: [{ ...ref, locator: { ...ref.locator, end: 9 }, text: 'Not the pinned place.' }],
      }),
      readCopyFile: (_basis, id) =>
        id === 'lost'
          ? { kind: 'missing', fileName: 'notes.pdf' }
          : { kind: 'unreadable', fileName: null },
    })
    await expect(service.getSource(request)).resolves.toMatchObject({
      kind: 'source',
      source: {
        availability,
        originalUrl,
        excerpt: null,
        files: [],
        noCopyReason: 'Файл копии «notes.pdf» отсутствует. Файл копии не читается.',
        readAt: '2026-04-04T10:00:00.000Z',
      },
    })
  },
)

test('keeps a full copy for a reference with no processing result', async () => {
  const unprocessed = { ...ref, resultNumber: null }
  const service = createSourceService({
    readPublishedSources: () => ({ ...published, refs: [unprocessed] }),
    readMaterial: () => ({ kind: 'readable', value: material }),
    readVersion: () => ({
      kind: 'readable',
      value: {
        ...version,
        origin: { address: 'notes.pdf', readAt },
        copyFileIds: ['notes'],
        noCopyReason: null,
      },
    }),
    readFragments: unexpectedRead,
    readCopyFile: () => ({
      kind: 'verified',
      file: {
        url: '/dsh-learn/files/notes',
        fileName: 'notes.pdf',
        mediaType: 'application/pdf',
        byteSize: 64,
        downloadable: true,
      },
    }),
  })
  await expect(service.getSource({ ...request, ref: unprocessed })).resolves.toMatchObject({
    kind: 'source',
    source: {
      availability: 'copy',
      originalUrl: null,
      noCopyReason: null,
      excerpt: null,
      files: [{ fileId: 'notes' }],
    },
  })
})

test.each([
  [{ kind: 'missing' }, { kind: 'entity-not-found', entity: 'material' }],
  [
    { kind: 'unreadable', reason: 'record-newer' },
    { kind: 'content-unavailable', entity: 'material', reason: 'record-newer' },
  ],
] as const)('keeps the typed refusal for a %o material', async (result, expected) => {
  const service = createSourceService({
    readPublishedSources: () => published,
    readMaterial: () => result,
    readVersion: unexpectedRead,
    readFragments: unexpectedRead,
    readCopyFile: unexpectedRead,
  })
  await expect(service.getSource(request)).resolves.toEqual({ ...expected, id: ref.materialId })
})

test.each([
  [{ kind: 'missing' }, 'missing'],
  [{ kind: 'unreadable', reason: 'record-damaged' }, 'record-damaged'],
] as const)('does not fall back from a %o pinned version', async (result, reason) => {
  const service = createSourceService({
    readPublishedSources: () => published,
    readMaterial: () => ({ kind: 'readable', value: { ...material, planVersion: 4 } }),
    readVersion: (_basis, _id, number) => (number === 2 ? result : unexpectedRead()),
    readFragments: unexpectedRead,
    readCopyFile: unexpectedRead,
  })
  await expect(service.getSource(request)).resolves.toEqual({
    kind: 'content-unavailable',
    entity: 'material-version',
    id: '4bf041ad-9c2d-4c8f-b130-a07036964d50/2',
    reason,
  })
})

test('does not use a reference from another step or a never-published revision', async () => {
  const otherStep = '73d1ed40-3258-4980-a11a-0b38b018f82e'
  const service = createSourceService({
    readPublishedSources: (_course, step) =>
      step === otherStep ? published : { ...published, refs: [] },
    readMaterial: unexpectedRead,
    readVersion: unexpectedRead,
    readFragments: unexpectedRead,
    readCopyFile: unexpectedRead,
  })
  await expect(service.getSource(request)).resolves.toEqual({
    kind: 'entity-not-found',
    entity: 'material',
    id: ref.materialId,
  })
})

const unexpectedRead = (): never => {
  throw new Error('Rejected source must not read material evidence')
}

type SourceRequest = Parameters<ReturnType<typeof createSourceService>['getSource']>[0]

const changedRefs: [string, SourceRequest['ref']][] = [
  ['material identifier', { ...ref, materialId: '4bf041ad-9c2d-4c8f-b130-a07036964d51' }],
  ['material version', { ...ref, materialVersion: 4 }],
  ['result number', { ...ref, resultNumber: null }],
  ['fragment kind', { ...ref, fragmentKind: 'derived' }],
  ['locator kind', { ...ref, locator: { ...ref.locator, kind: 'step' } }],
  ['locator label', { ...ref, locator: { ...ref.locator, label: 'Page seven' } }],
  ['locator start', { ...ref, locator: { ...ref.locator, start: 6 } }],
  ['locator end', { ...ref, locator: { ...ref.locator, end: 8 } }],
]

test.each(changedRefs)('rejects a published reference with a different %s', async (_, changed) => {
  const service = createSourceService({
    readPublishedSources: () => ({ kind: 'published', courseId, changeNumber: 20, refs: [ref] }),
    readMaterial: unexpectedRead,
    readVersion: unexpectedRead,
    readFragments: unexpectedRead,
    readCopyFile: unexpectedRead,
  })
  await expect(service.getSource({ ...request, ref: changed })).resolves.toEqual({
    kind: 'entity-not-found',
    entity: 'material',
    id: changed.materialId,
  })
})

test.each([
  { kind: 'diagnostic-required', courseId },
  { kind: 'course-not-found', courseId },
  { kind: 'course-deleting', courseId, cleanupFailed: true },
  { kind: 'storage-unavailable', reason: 'not-open' },
  { kind: 'content-unavailable', entity: 'course', id: courseId, reason: 'record-newer' },
  { kind: 'entity-not-found', entity: 'step', id: stepId },
] as const)('returns $kind before looking up material evidence', async (refusal) => {
  const service = createSourceService({
    readPublishedSources: () => refusal,
    readMaterial: unexpectedRead,
    readVersion: unexpectedRead,
    readFragments: unexpectedRead,
    readCopyFile: unexpectedRead,
  })
  await expect(service.getSource(request)).resolves.toEqual(refusal)
})

test('does not publish an openable copy after cancellation during verification', async () => {
  const abort = new AbortController()
  const reason = new Error('Source closed')
  const service = createSourceService({
    readPublishedSources: () => published,
    readMaterial: () => ({ kind: 'readable', value: material }),
    readVersion: () => ({ kind: 'readable', value: { ...version, copyFileIds: ['notes'] } }),
    readFragments: () => ({ kind: 'unreadable', reason: 'record-damaged' }),
    readCopyFile: (_basis, _id, signal) => {
      if (signal === abort.signal) abort.abort(reason)
      return { kind: 'missing', fileName: 'notes.pdf' }
    },
  })
  await expect(service.getSource(request, abort.signal)).rejects.toBe(reason)
})
