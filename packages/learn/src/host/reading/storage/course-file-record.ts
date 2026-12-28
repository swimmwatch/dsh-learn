import { z } from 'zod'

import * as formats from '../../storage/record-formats.ts'

const serverRoles = ['step-text', 'record-text', 'hidden-test', 'reference-solution'] as const
const serverOnlyRoles = new Set<string>(serverRoles)

const fileRole = z.enum([
  ...serverRoles,
  'icon',
  'step-media',
  'dataset',
  'material-original',
  'material-result',
  'answer',
])

const relativePath = z.string().refine((value) => {
  if (/[\\:]/.test(value) || value.includes('\0')) return false
  const parts = value.split('/')
  return parts.every((part) => part !== '' && part !== '.' && part !== '..')
})

const courseFileRecord = z
  .strictObject({
    fileId: formats.recordId,
    courseId: formats.recordId,
    role: fileRole,
    audience: z.enum(['browser', 'server']),
    relativePath,
    fileName: z.string(),
    mediaType: z.string(),
    byteSize: formats.recordCounter,
    checksum: formats.recordChecksum,
    createdAt: formats.recordTimestamp,
  })
  .refine(({ audience, role }) => audience === 'server' || !serverOnlyRoles.has(role))

export const courseFileKey = (courseId: string, fileId: string) => `${courseId}/${fileId}`

/**
 * Validate one keyed file metadata record without accessing its path.
 * @param key The record key in storage.
 * @param value The untrusted record data.
 * @returns The file record, or undefined if its data or key is invalid.
 */
export function parseCourseFileRecord(key: string, value: unknown) {
  const parsed = courseFileRecord.safeParse(value)
  if (!parsed.success) return undefined
  const { courseId, fileId } = parsed.data
  return key === courseFileKey(courseId, fileId) ? parsed.data : undefined
}
parseCourseFileRecord.recordSchema = courseFileRecord
