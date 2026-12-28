import { expect, test } from 'vitest'

import {
  parseMaterialRecord,
  parseMaterialVersionRecord,
  parseProcessingResultRecord,
} from '../../../packages/learn/src/host/materials/storage/source-records.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const materialId = '93e371c6-5518-4d58-bf62-3b3667e2a41e'
const fileId = '93e371c6-5518-4d58-bf62-3b3667e2a41c'
const at = '2026-01-02T03:04:05.000Z'
const materialKey = `${courseId}/${materialId}`
const versionKey = `${materialKey}/1`
const resultKey = `${versionKey}/1`

test('requires a chat text material to have no source location at its stored key', () => {
  const chat = {
    courseId,
    materialId,
    title: 'Geometry',
    kind: 'chat-text',
    addedBy: 'learner',
    purpose: 'basis',
    storedState: 'recorded',
    packageTransfer: 'forbidden',
    packagedState: null,
    firstReadVersion: 1,
    acceptedVersions: [{ materialVersion: 3, changeNumber: 4 }],
    sourceLocation: null,
    transcriptOf: null,
    addedAt: at,
  }
  expect(parseMaterialRecord(materialKey, chat)).toStrictEqual(chat)
  expect(
    parseMaterialRecord(materialKey, { ...chat, sourceLocation: '/private/source' }),
  ).toBeUndefined()
})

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

test('retains the exact keyed version with nullable volume facts and no erasure', () => {
  expect(parseMaterialVersionRecord(versionKey, version)).toStrictEqual(version)
})

test.each([
  ['full copy with no files', { copyState: 'full', noCopyReason: null }],
  ['no-copy state without a reason', { noCopyReason: null }],
  [
    'full copy without a checksum',
    { copyState: 'full', copyFileIds: [fileId], noCopyReason: null, checksum: null },
  ],
  ['fractional page count', { volume: { ...version.volume, pages: 1.5 } }],
  ['surplus origin location', { origin: { ...version.origin, sourceLocation: '/private/source' } }],
  ['illegal stored state', { storedState: 'current' }],
] as const)('rejects a keyed material version with %s', (_case, changes) => {
  expect(parseMaterialVersionRecord(versionKey, { ...version, ...changes })).toBeUndefined()
})

const locator = { kind: 'page', label: 'Page 2', start: 2, end: 2 }
const gap = {
  gapId: 'missing-page',
  reason: 'no-access',
  locator,
  processingKind: null,
  remedy: null,
}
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

test('retains the exact keyed result with null content and one gap', () => {
  const withGap = { ...result, gaps: [gap] }
  expect(parseProcessingResultRecord(resultKey, withGap)).toStrictEqual(withGap)
})

test.each([
  ['a mismatched result number', { resultNumber: 2 }],
  ['a string included part count', { includedPartCount: '1' }],
  [
    'a reversed covered range',
    { manifest: { ...result.manifest, coveredParts: [{ ...locator, end: 1 }] } },
  ],
  ['a duplicate gap', { gaps: [gap, gap] }],
  ['an unknown gap reason', { gaps: [{ ...gap, reason: 'not-a-gap-reason' }] }],
  ['inline text without content', { text: { kind: 'inline', text: 'Content not read.' } }],
  [
    'a surplus text field',
    { contentFileId: fileId, text: { kind: 'inline', text: 'Private', extra: true } },
  ],
] as const)('rejects a keyed processing result with %s', (_case, changes) => {
  expect(parseProcessingResultRecord(resultKey, { ...result, ...changes })).toBeUndefined()
})
