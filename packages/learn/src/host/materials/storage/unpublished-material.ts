import { courseRecordContract } from '../../library/index.ts'
import type { StoreAssembly } from '../../storage/private-store.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { isCourseHistorySettled, isRecordPutSettled } from '../../storage/record-writer.ts'
import { writeConfirmed } from '../../storage/store-write-errors.ts'
import {
  MATERIAL_COPY_UNAVAILABLE,
  materialKey,
  type MaterialVersionRecord,
  processingResultKey,
  type ProcessingResultRecord,
} from './source-records.ts'
import { materialVersionsContract, processingResultsContract } from './source-snapshot.ts'

const VERSION_TABLE = 'material_versions'
const RESULT_TABLE = 'processing_results'
const FIRST = 1
type RemainderFile = { fileId: string; role: 'material-original' | 'material-result' }
type Slot = { table: typeof VERSION_TABLE | typeof RESULT_TABLE; key: string; raw: unknown }
type Store = Pick<StoreAssembly['store'], 'table'>

const firstReceivedCopy = (version: MaterialVersionRecord) =>
  version.materialVersion === FIRST &&
  version.storedState === 'received' &&
  version.copyFileIds.length <= 1 &&
  version.erasedResultNumber === null &&
  version.origin.address === '' &&
  version.origin.readAt === version.createdAt

const fileless = (version: MaterialVersionRecord) =>
  version.copyState === 'none' &&
  version.checksum === null &&
  version.volume === null &&
  version.noCopyReason === MATERIAL_COPY_UNAVAILABLE

function initialResult(data: ProcessingResultRecord, version: MaterialVersionRecord) {
  const { operationId, contentFileId, text, imageFileIds, manifest, gaps, includedPartCount } = data
  if (
    data.createdAt !== version.createdAt ||
    operationId !== null ||
    text !== null ||
    imageFileIds.length
  )
    return false
  const { transcriptFrom, settings, processors, coveredParts } = manifest
  const hasContent = includedPartCount > 0
  if (
    transcriptFrom !== null ||
    settings !== '' ||
    processors.length ||
    coveredParts.length !== includedPartCount ||
    hasContent !== (contentFileId !== null)
  )
    return false
  return gaps.every(
    (gap, index) => gap.processingKind === null && gap.gapId === `gap-${String(index + 1)}`,
  )
}

function resultFootprint(store: Store, version: MaterialVersionRecord) {
  const key = processingResultKey(version.courseId, version.materialId, FIRST, FIRST)
  const raw = store.table(RESULT_TABLE).get(key)
  if (raw === undefined) return {}
  const result = classifyRecord(key, raw, processingResultsContract)
  if (result.kind !== 'readable' || !initialResult(result.data, version)) return
  const slot: Slot = { table: RESULT_TABLE, key, raw }
  return { slot, fileId: result.data.contentFileId }
}

function stagedFootprint(store: Store, version: MaterialVersionRecord, slot: Slot) {
  const result = resultFootprint(store, version)
  if (!result) return
  const slots = result.slot ? [result.slot, slot] : [slot]
  const files: RemainderFile[] = version.copyFileIds.map((fileId) => ({
    fileId,
    role: 'material-original',
  }))
  if (result.fileId) files.push({ fileId: result.fileId, role: 'material-result' })
  return { files, slots }
}

function bindFootprint(store: Store, stillUnpublished: () => boolean, slots: Slot[]) {
  const isExact = (slot: Slot) => store.table(slot.table).get(slot.key) === slot.raw
  const unchanged = () => stillUnpublished() && slots.every(isExact)
  const isLeftover = (table: string, key: string, raw: unknown) =>
    slots.some((slot) => slot.table === table && slot.key === key && slot.raw === raw)
  return {
    unchanged,
    isLeftover,
    async retireRows(recheck: () => boolean) {
      // Retire the result first. A failed or unacknowledged retirement stops this opening.
      for (let slot = slots[0]; slot; slot = slots[0]) {
        if (!recheck()) return false
        const rows = store.table(slot.table)
        if (!(await writeConfirmed(() => rows.delete(slot.key)))) return false
        slots.shift()
      }
      return true
    },
  }
}

/**
 * Identify only the footprint of an interrupted first add. Calling this does not authorize file
 * removal: the startup owner also needs the full reference fence and any staged placements.
 * @param store The selected, authoritatively reopened private store.
 * @param admitted Changes admitted by the startup fence in the selected store opening.
 * @yields {object} Exact recoverable first-add row shapes, with a deferred recheck and retirement.
 */
export function* captureUnpublishedMaterials(
  store: Store,
  admitted: (courseId: string) => boolean,
) {
  const courseIsSettled = (courseId: string) => {
    if (
      !admitted(courseId) ||
      !isCourseHistorySettled(store, courseId) ||
      !isRecordPutSettled(store, 'courses', courseId)
    )
      return false
    const raw = store.table('courses').get(courseId)
    const row = classifyRecord(courseId, raw, courseRecordContract)
    return row.kind === 'readable' && row.data.state !== 'deleting'
  }
  for (const [key, raw] of store.table(VERSION_TABLE).entries()) {
    const version = classifyRecord(key, raw, materialVersionsContract)
    if (version.kind !== 'readable') continue
    if (!firstReceivedCopy(version.data)) continue
    const { courseId, materialId, copyFileIds } = version.data
    if (copyFileIds.length === 0 && !fileless(version.data)) continue
    const decidingKey = materialKey(courseId, materialId)
    const materials = store.table('materials')
    const stillUnpublished = () =>
      courseIsSettled(courseId) && materials.get(decidingKey) === undefined
    if (!stillUnpublished()) continue
    const stage = stagedFootprint(store, version.data, { table: VERSION_TABLE, key, raw })
    if (!stage) continue
    yield {
      courseId,
      materialId,
      files: stage.files,
      ...bindFootprint(store, stillUnpublished, stage.slots),
    }
  }
}
