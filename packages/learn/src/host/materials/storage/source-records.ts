import { z } from 'zod'

import { sourceRef } from '../../authoring/index.ts'
import { storedText } from '../../reading/index.ts'
import * as formats from '../../storage/record-formats.ts'
import { samePlace } from '../model/source-fragment.ts'

const material = z
  .strictObject({
    courseId: formats.recordId,
    materialId: formats.recordId,
    title: z.string(),
    kind: z.enum(['file', 'link', 'chat-text', 'source-course']),
    addedBy: z.enum(['learner', 'agent', 'package-author']),
    purpose: z.enum(['basis', 'fact-check']),
    storedState: z.enum(['candidate', 'recorded', 'excluded']),
    packageTransfer: z.enum(['allowed', 'forbidden', 'undecided']),
    packagedState: z.enum(['included', 'external', 'provided-by-recipient']).nullable(),
    firstReadVersion: formats.recordVersion.nullable(),
    acceptedVersions: z
      .array(
        z.strictObject({
          materialVersion: formats.recordVersion,
          changeNumber: formats.recordCounter,
        }),
      )
      .refine((versions) =>
        versions.every(({ changeNumber }, index) => {
          const previous = versions[index - 1]
          // An installation can accept several versions in the same change; their order is significant.
          return !previous || previous.changeNumber <= changeNumber
        }),
      ),
    sourceLocation: z.string().nullable(),
    transcriptOf: formats.materialVersionRef.nullable(),
    addedAt: formats.recordTimestamp,
  })
  .refine(({ kind, sourceLocation }) => kind !== 'chat-text' || sourceLocation === null)

const origin = z.strictObject({ address: z.string(), readAt: formats.recordTimestamp })
const seconds = z.number().nonnegative()
const volume = z.strictObject({
  pages: formats.recordCounter.nullable(),
  durationSeconds: seconds.nullable(),
  byteSize: formats.recordCounter.nullable(),
})
const version = z
  .strictObject({
    courseId: formats.recordId,
    ...formats.materialVersionRef.shape,
    origin,
    checksum: formats.recordChecksum.nullable(),
    copyState: z.enum(['full', 'partial', 'none']),
    copyFileIds: z.array(formats.recordId),
    noCopyReason: z.string().nullable(),
    volume: volume.nullable(),
    storedState: z.enum(['received', 'closed', 'declined', 'erased']),
    erasedResultNumber: formats.recordVersion.nullable(),
    createdAt: formats.recordTimestamp,
  })
  .refine(({ copyState, copyFileIds, noCopyReason, checksum }) => {
    if ((copyState === 'none') !== (copyFileIds.length === 0)) return false
    if ((copyState === 'full') !== (noCopyReason === null)) return false
    return copyState === 'none' || checksum !== null
  })
export type MaterialVersionRecord = z.infer<typeof version>

const { locator, fragmentKind } = sourceRef.shape
const processingKind = z.enum(['documents', 'speech', 'search-data', 'image-description'])
const processor = z.strictObject({
  processingKind,
  processorId: z.string().min(1),
  location: z.enum(['local', 'cloud']),
})
const manifest = z.strictObject({
  processors: z.array(processor),
  settings: z.string(),
  coveredParts: z.array(locator),
  transcriptFrom: formats.materialVersionRef.nullable(),
})
const gap = z.strictObject({
  gapId: z.string().min(1).max(64),
  locator,
  reason: z.enum([
    'no-recognition',
    'no-access',
    'format-unsupported',
    'file-damaged',
    'blank-or-damaged',
    'image-not-analysed',
    'speech-not-analysed',
    'scope-exceeded',
    'no-transfer-consent',
    'processor-failed',
    'processing-stopped',
    'outcome-unknown',
    'not-in-package',
    'source-checks-missing',
  ]),
  processingKind: processingKind.nullable(),
  remedy: z.string().nullable(),
})
const result = z
  .strictObject({
    courseId: formats.recordId,
    ...formats.materialVersionRef.shape,
    resultNumber: formats.recordVersion,
    operationId: formats.recordId.nullable(),
    contentFileId: formats.recordId.nullable(),
    text: storedText.nullable(),
    imageFileIds: z.array(formats.recordId),
    manifest,
    gaps: z
      .array(gap)
      .refine((gaps) => new Set(gaps.map(({ gapId }) => gapId)).size === gaps.length),
    includedPartCount: formats.recordCounter,
    createdAt: formats.recordTimestamp,
  })
  .refine(({ contentFileId, text }) => contentFileId !== null || text === null)
export type ProcessingResultRecord = z.infer<typeof result>

const coordinate = z.number().min(0).max(1)
const box = z
  .tuple([coordinate, coordinate, coordinate, coordinate])
  .refine(([left, top, right, bottom]) => left <= right && top <= bottom)
const area = z.strictObject({ boxes: z.array(box), tilt: z.number().nullable() })
const fragment = z.strictObject({
  locator,
  fragmentKind,
  processingKind: processingKind.nullable(),
  recognised: z.boolean(),
  checkOriginal: z.boolean(),
  text: z.string(),
  imageFileId: formats.recordId.nullable(),
  area: area.nullable(),
})
export const processedContent = z
  .strictObject({
    fragments: z.array(fragment),
    frames: z.array(z.strictObject({ at: seconds, imageFileId: formats.recordId })),
  })
  .refine(({ fragments }) => {
    const places = new Map<string, z.infer<typeof locator>>()
    for (const { locator } of fragments) {
      const previous = places.get(locator.label)
      if (previous && !samePlace(previous, locator)) return false
      places.set(locator.label, locator)
    }
    return true
  })

export const materialKey = (courseId: string, materialId: string) => `${courseId}/${materialId}`
export const materialVersionKey = (courseId: string, materialId: string, number: number) =>
  `${materialKey(courseId, materialId)}/${String(number)}`
export const processingResultKey = (
  courseId: string,
  materialId: string,
  version: number,
  number: number,
) => `${materialVersionKey(courseId, materialId, version)}/${String(number)}`

/**
 * @param key The exact key in the materials table.
 * @param value The untrusted envelope payload.
 * @returns Strict material data at that key, or undefined.
 */
export function parseMaterialRecord(key: string, value: unknown) {
  const { data } = material.safeParse(value)
  return data && key === materialKey(data.courseId, data.materialId) ? data : undefined
}

parseMaterialRecord.recordSchema = material

/**
 * @param key The exact key in the material versions table.
 * @param value The untrusted envelope payload.
 * @returns Strict version data at that key, or undefined.
 */
export function parseMaterialVersionRecord(key: string, value: unknown) {
  const { data } = version.safeParse(value)
  return data && key === materialVersionKey(data.courseId, data.materialId, data.materialVersion)
    ? data
    : undefined
}

parseMaterialVersionRecord.recordSchema = version

/**
 * @param key The exact key in the processing results table.
 * @param value The untrusted envelope payload.
 * @returns Strict immutable result data at that key, or undefined.
 */
export function parseProcessingResultRecord(key: string, value: unknown) {
  const { data } = result.safeParse(value)
  if (!data) return undefined
  const { courseId, materialId, materialVersion, resultNumber } = data
  return key === processingResultKey(courseId, materialId, materialVersion, resultNumber)
    ? data
    : undefined
}

parseProcessingResultRecord.recordSchema = result
