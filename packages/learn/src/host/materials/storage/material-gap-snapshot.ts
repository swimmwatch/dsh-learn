import { isDeepStrictEqual } from 'node:util'

import { confirmationContract } from '../../authoring/index.ts'
import type { PublishedCourseStore } from '../../library/index.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import {
  isRecordPutSettled,
  requireSettledMaterialPublication,
} from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { GapChoice, GapRef, SourceLocator } from '../../types.ts'
import { bindGapDecisionRecords, type parseGapDecisionRecord } from './gap-decision-record.ts'
import { materialKey, materialVersionKey, processingResultKey } from './source-records.ts'
import { sourceInventory } from './source-snapshot.ts'

type GapPlace = Readonly<{ ref: GapRef; locator: SourceLocator }>
type ConfirmedMaterialGapDecision = Readonly<{
  confirmationId: string
  decidedAt: string
  choice: GapChoice
  gaps: readonly GapPlace[]
}>

export const gapStorageUnavailable = () =>
  storageUnavailable('read-failed', 'Хранилище недоступно.')

/**
 * Resolve exact historical places, not the current result's replacement of those places.
 * @param store The selected ready native opening.
 * @param courseId The only owner from whose rows places may be resolved.
 * @returns A metadata-only reader for gap references in that course.
 */
export function bindStoredGapPlaces(store: PublishedCourseStore, courseId: string) {
  const inventory = sourceInventory(store, () => {}, courseId)
  const materials = inventory.materials()
  const versions = inventory.versions()
  const results = inventory.results()
  return (ref: GapRef) => {
    const { materialId, materialVersion, resultNumber, gapId } = ref
    const material = materials.read(materialKey(courseId, materialId))
    const version = versions.read(materialVersionKey(courseId, materialId, materialVersion))
    const result = results.read(
      processingResultKey(courseId, materialId, materialVersion, resultNumber),
    )
    if (material.kind !== 'readable' || version.kind !== 'readable' || result.kind !== 'readable')
      throw gapStorageUnavailable()
    const gap = result.data.gaps.find((part) => part.gapId === gapId)
    if (!gap) throw gapStorageUnavailable()
    return { ref, ...gap }
  }
}

type Decision = NonNullable<ReturnType<typeof parseGapDecisionRecord>>

function requireReceipt(store: PublishedCourseStore, decision: Decision) {
  const { courseId, confirmationId, choice, gaps } = decision
  if (!isRecordPutSettled(store, 'confirmations', confirmationId)) throw gapStorageUnavailable()
  const raw = readConfirmed(() => store.table('confirmations').get(confirmationId))
  const row = classifyRecord(confirmationId, raw, confirmationContract)
  // The classifier has already corroborated the envelope owner against this course id.
  if (row.kind !== 'readable' || row.data.courseId !== courseId) throw gapStorageUnavailable()
  const { subject, answers } = row.data
  const [answer] = answers
  if (subject.kind !== 'gap-decision' || answer?.kind !== 'gap-choice' || answer.choice !== choice)
    throw gapStorageUnavailable()
  if (!isDeepStrictEqual(subject.gaps, gaps)) throw gapStorageUnavailable()
}

/**
 * Read only acknowledged deciding rows. An unreferenced answer never projects a choice.
 * @param store The same ready native opening used by the record writer.
 * @param courseId The exact owning course.
 * @returns Confirmed choices oldest first, with historical places and the original receipt.
 */
export function readConfirmedMaterialGapDecisions(
  store: PublishedCourseStore,
  courseId: string,
): readonly ConfirmedMaterialGapDecision[] {
  requireSettledMaterialPublication(store, courseId)
  const snapshot = readConfirmed(() => bindGapDecisionRecords(store, () => {}).course(courseId))
  if (snapshot.unreadableProfileRecords.length > 0) throw gapStorageUnavailable()
  if (snapshot.records.length === 0) return []
  const place = bindStoredGapPlaces(store, courseId)
  return snapshot.records
    .map(([, row]) => {
      if (row.kind !== 'readable') throw gapStorageUnavailable()
      requireReceipt(store, row.data)
      const { choice, confirmationId, decidedAt } = row.data
      return {
        choice,
        confirmationId,
        decidedAt,
        gaps: row.data.gaps.map((ref) => ({ ref, locator: place(ref).locator })),
      }
    })
    .sort((left, right) => left.decidedAt.localeCompare(right.decidedAt))
}
