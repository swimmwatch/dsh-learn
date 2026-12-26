import { expect, test } from 'vitest'

import { parseStepContentRecord } from '../../../packages/learn/src/host/reading/storage/step-content-record.ts'

const courseId = '3f0e5c1a-3d91-4dae-a379-03eae506908a'
const stepId = 'cb5f4506-8ca1-401b-bd84-06e166fbcb73'
const fileId = '913caaf3-3be5-4c9e-b9a8-c2e38c06d5c6'
const checksum = `sha256:${'ab'.repeat(32)}`
const source = {
  materialId: '051755e3-1faf-4442-adcf-32438a82d420',
  materialVersion: 2,
  resultNumber: null,
  locator: { kind: 'page', label: 'Page 2', start: 2, end: 2 },
  fragmentKind: 'verbatim',
}
const text = { kind: 'text', blockId: 'body', modelSupplement: false, sources: [source] }
const image = {
  kind: 'image',
  blockId: 'figure-1',
  fileId: null,
  altText: 'A repeating pattern',
  caption: null,
  modelSupplement: true,
  sources: [],
}
const origin = {
  origin: 'adapted',
  source,
  changes: 'Expanded the introduction',
  checkIsOwn: false,
  licence: 'Original licence',
}
const content = {
  courseId,
  stepId,
  kind: 'text',
  stepVersion: 4,
  presentationRevision: 0,
  blocks: [{ ...text, text: { kind: 'inline', text: 'Original' } }, image],
  video: null,
  exercise: null,
  origin,
  checksum,
  createdAt: '2026-12-24T10:15:30.001Z',
}
const key = `${courseId}/${stepId}/4/0`

test('preserves ordered text and image metadata and exact independent revisions', () => {
  const later = { ...content, presentationRevision: 1, blocks: [{ ...image, fileId }] }
  expect(parseStepContentRecord(key, content)).toStrictEqual(content)
  expect(parseStepContentRecord(`${courseId}/${stepId}/4/1`, later)).toStrictEqual(later)
  expect(parseStepContentRecord(key, later)).toBeUndefined()
  expect(parseStepContentRecord(`${courseId}/${stepId}/1/4`, later)).toBeUndefined()
  expect(parseStepContentRecord(key, content)?.blocks).toStrictEqual(content.blocks)
})

test('requires a null origin source for created text', () => {
  const created = { ...content, origin: { ...origin, origin: 'created', licence: null } }
  expect(parseStepContentRecord(key, created)).toBeUndefined()
  const withoutSource = { ...created, origin: { ...created.origin, source: null } }
  expect(parseStepContentRecord(key, withoutSource)).toStrictEqual(withoutSource)
})

const inlineText = 'a'.repeat(1999) + '🧩'
const fileText = { kind: 'file', fileId, length: 2001, checksum, excerpt: '🧩'.repeat(200) }

test.each([
  ['2,000 code points inline', { kind: 'inline', text: inlineText }, true],
  ['2,001 code points inline', { kind: 'inline', text: `${inlineText}🧩` }, false],
  ['2,001 code points in a file with a 200-point excerpt', fileText, true],
  ['2,000 code points in a file', { ...fileText, length: 2000 }, false],
  ['a 201-code-point excerpt', { ...fileText, excerpt: `${fileText.excerpt}🧩` }, false],
  ['a string file length', { ...fileText, length: '2001' }, false],
  ['a fractional file length', { ...fileText, length: 2001.5 }, false],
  ['a missing file length', { ...fileText, length: undefined }, false],
  ['a malformed file ID', { ...fileText, fileId: 'text.md' }, false],
  ['a malformed file checksum', { ...fileText, checksum: 'sha256:abcd' }, false],
  ['a non-text excerpt', { ...fileText, excerpt: 200 }, false],
  ['foreign file metadata', { ...fileText, path: 'text.md' }, false],
  ['foreign inline metadata', { kind: 'inline', text: '', fileId }, false],
])('validates the StoredText representation for %s', (_description, storedText, valid) => {
  const record = { ...content, blocks: [{ ...text, text: storedText }] }
  expect(parseStepContentRecord(key, record)).toStrictEqual(valid ? record : undefined)
})

test.each([
  ['unsupported step kind', { kind: 'exercise' }],
  ['non-null video', { video: {} }],
  ['non-null exercise', { exercise: {} }],
  ['missing exercise', { exercise: undefined }],
  ['foreign top-level field', { checkVersion: 1 }],
  ['missing blocks', { blocks: [] }],
  ['unsupported block kind', { blocks: [{ ...image, kind: 'slides' }] }],
  ['foreign image field', { blocks: [{ ...image, text: fileText }] }],
  ['duplicate block ID', { blocks: [image, image] }],
  ['empty block ID', { blocks: [{ ...image, blockId: '' }] }],
  ['overlong block ID', { blocks: [{ ...image, blockId: 'b'.repeat(65) }] }],
  ['missing transferred source', { origin: { ...origin, origin: 'transferred', source: null } }],
  ['missing adaptation changes', { origin: { ...origin, changes: null } }],
  ['created content with a licence', { origin: { ...origin, origin: 'created', source: null } }],
  ['invalid shared source reference', { origin: { ...origin, source: { ...source, extra: 1 } } }],
])('rejects step content with %s', (_description, fields) => {
  expect(parseStepContentRecord(key, { ...content, ...fields })).toBeUndefined()
})
