import { createHash } from 'node:crypto'

import type { StoredText } from './stored-text-schema.ts'

export interface AuthoredText {
  courseId: string
  stepId: string
  text: StoredText
  createdAt: string
}

/**
 * @param input The authored text identity and its storage reference.
 * @param stepVersion The next occupied-key-derived step version.
 * @param full The verified full text behind the reference.
 * @returns The immutable first presentation of this authored step version.
 */
export function authoredStepRecord(input: AuthoredText, stepVersion: number, full: string) {
  const { courseId, stepId, text, createdAt } = input
  const checksum = `sha256:${createHash('sha256').update(full).digest('hex')}`
  const block = { blockId: 'body', kind: 'text', modelSupplement: false, sources: [], text }
  const origin = {
    origin: 'created',
    source: null,
    changes: null,
    checkIsOwn: true,
    licence: null,
  }
  return {
    courseId,
    stepId,
    kind: 'text',
    stepVersion,
    presentationRevision: 0,
    blocks: [block],
    video: null,
    exercise: null,
    origin,
    checksum,
    createdAt,
  }
}
