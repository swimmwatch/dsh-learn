import { z } from 'zod'

import * as formats from '../../storage/record-formats.ts'

const composedStep = z.strictObject({
  stepId: formats.recordId,
  stepVersion: formats.recordVersion,
  presentationRevision: formats.recordCounter,
  checkVersion: formats.recordVersion.nullable(),
  learnerActions: z.array(formats.recordCounter),
})

const composedLesson = z.strictObject({
  lessonId: formats.recordId,
  title: z.string(),
  steps: z.array(composedStep).min(1),
})

const moduleCompositionRecord = z
  .strictObject({
    courseId: formats.recordId,
    moduleId: formats.recordId,
    compositionNumber: formats.recordVersion,
    planVersion: formats.recordVersion,
    lessons: z.array(composedLesson).min(1),
    reason: z.enum(['first-preparation', 'proposed-change', 'package']),
    operationId: formats.recordId.nullable(),
    createdAt: formats.recordTimestamp,
  })
  .refine(({ reason, operationId }) => reason !== 'first-preparation' || operationId !== null)
  .refine(({ lessons }) => new Set(lessons.map(({ lessonId }) => lessonId)).size === lessons.length)
  .refine(({ lessons }) => {
    const steps = lessons.flatMap(({ steps }) => steps.map(({ stepId }) => stepId))
    return new Set(steps).size === steps.length
  })

export const compositionKey = (courseId: string, moduleId: string, compositionNumber: number) =>
  `${courseId}/${moduleId}/${String(compositionNumber)}`

/**
 * Validate one keyed composition without looking up its plan or steps.
 * @param key The record key in courseId/moduleId/compositionNumber form.
 * @param value The untrusted record data.
 * @returns The composition, or undefined if its data or key is invalid.
 */
export function parseModuleCompositionRecord(key: string, value: unknown) {
  const parsed = moduleCompositionRecord.safeParse(value)
  if (!parsed.success) return undefined
  const { courseId, moduleId, compositionNumber } = parsed.data
  return key === compositionKey(courseId, moduleId, compositionNumber) ? parsed.data : undefined
}
parseModuleCompositionRecord.recordSchema = moduleCompositionRecord
