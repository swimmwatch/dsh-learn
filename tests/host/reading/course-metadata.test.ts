import { expect, test } from 'vitest'

import { parseCourseFileRecord } from '../../../packages/learn/src/host/reading/storage/course-file-record.ts'

const courseId = 'c0d0e64f-d85a-4463-9bc5-fa266db90e1b'
const fileId = 'a4ad7cc2-b5ef-4f66-87de-0e22c14d1911'
const key = `${courseId}/${fileId}`
const file = {
  fileId,
  courseId,
  role: 'icon',
  audience: 'browser',
  relativePath: 'images/icon.svg',
  fileName: 'icon.svg',
  mediaType: 'image/svg+xml',
  byteSize: 24,
  checksum: `sha256:${'a'.repeat(64)}`,
  createdAt: '2026-12-24T10:15:30.001Z',
}

test('validates a complete file reference without opening the file', () => {
  expect(parseCourseFileRecord(key, file)).toEqual(file)
})

test.each(Object.keys(file))('rejects a file record missing %s', (field) => {
  const incomplete = Object.fromEntries(Object.entries(file).filter(([name]) => name !== field))
  expect(parseCourseFileRecord(key, incomplete)).toBeUndefined()
})

test.each([
  { role: 'attachment' },
  { audience: 'public' },
  { courseId: fileId },
  { fileId: courseId },
  { byteSize: '24' },
  { byteSize: -1 },
  { absolutePath: '/files/icon.svg' },
  { owner: courseId },
])('rejects a foreign or invalid file field: %j', (override) => {
  expect(parseCourseFileRecord(key, { ...file, ...override })).toBeUndefined()
})

test.each(['step-text', 'record-text', 'hidden-test', 'reference-solution'])(
  'allows %s metadata only for the server audience',
  (role) => {
    const serverFile = { ...file, role, audience: 'server' }
    expect(parseCourseFileRecord(key, serverFile)).toEqual(serverFile)
    expect(parseCourseFileRecord(key, { ...file, role })).toBeUndefined()
  },
)

test.each([
  '',
  '/icon.svg',
  'C:icon.svg',
  '\\\\server\\share\\icon.svg',
  'images/../../icon.svg',
  'images/./icon.svg',
  'images/icon\u0000.svg',
])('rejects a path outside the portable course-relative form: %j', (relativePath) => {
  expect(parseCourseFileRecord(key, { ...file, relativePath })).toBeUndefined()
})
