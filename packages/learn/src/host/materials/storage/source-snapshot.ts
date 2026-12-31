import { readPlanVersion } from '../../authoring/index.ts'
import { courseRecordContract, type PublishedCourseStore } from '../../library/index.ts'
import { courseFileKey, type CourseFileUse, readCourseFileMetadata } from '../../reading/index.ts'
import { bindCourseFilePlacement } from '../../storage/course-file-placement.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import type { OwnedDirectory } from '../../storage/owned-directory-chain.ts'
import { readCourseFile } from '../../storage/read-course-file.ts'
import {
  classifyRecord,
  type OccupiedRecord,
  type RecordContract,
  type UnreadableRecord,
} from '../../storage/record-envelope.ts'
import { isNativeRowKey } from '../../storage/record-formats.ts'
import { recordReadReason } from '../../storage/record-read-errors.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { isRecordPutSettled } from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import { isErasedResult } from '../model/source-fragment.ts'
import type { CourseBasis, ResultPin, SourceFacts } from '../service/source.ts'
import { bindGapDecisionRecords } from './gap-decision-record.ts'
import {
  materialKey,
  materialVersionKey,
  type MaterialVersionRecord,
  parseMaterialRecord,
  parseMaterialVersionRecord,
  parseProcessingResultRecord,
  processedContent,
  processingResultKey,
  type ProcessingResultRecord,
} from './source-records.ts'

type Table = keyof typeof nativeDomain.tables
type MaterialFile = { courseId: string; fileId: string; role: string }
type SourceTable = 'materials' | 'material_versions' | 'processing_results'

function courseContract<T extends { courseId: string }>(
  table: SourceTable,
  parse: RecordContract<T>['parse'],
): RecordContract<T> {
  return {
    version: nativeDomain.tables[table].recordVersion,
    parse,
    ownerOf: ({ courseId }) => courseId,
    ownerFromKey: (key) =>
      isNativeRowKey(nativeDomain.tables, table, key) ? key.split('/', 1)[0] : undefined,
  }
}

export const materialsContract = {
  ...courseContract('materials', parseMaterialRecord),
  // Only mutable deciding fields can restore earlier search pins. Numbered results and versions
  // have their own identities; descriptive metadata and staged records do not decide participation.
  materialBasis: ({
    storedState,
    firstReadVersion,
    acceptedVersions,
    transcriptOf,
  }: NonNullable<ReturnType<typeof parseMaterialRecord>>) => ({
    storedState,
    firstReadVersion,
    acceptedVersions,
    transcriptOf,
  }),
}
export const materialVersionsContract = courseContract(
  'material_versions',
  parseMaterialVersionRecord,
)
export const processingResultsContract = courseContract(
  'processing_results',
  parseProcessingResultRecord,
)

/**
 * @param store The selected ready native opening.
 * @param report Metadata-only diagnostics for its occupied rows.
 * @param courseId Optional owner filter; this inventory does not by itself prove acknowledgement.
 * @returns Classified source record readers for the supplied scope.
 */
export function sourceInventory(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  courseId?: string,
) {
  function bind<T>(table: SourceTable, contract: RecordContract<T>) {
    const entries = readConfirmed(() => [...store.table(table).entries()])
    const rows =
      courseId === undefined ? entries : entries.filter(([key]) => key.startsWith(`${courseId}/`))
    return createRecordReader(table, { entries: () => rows }, contract, report)
  }
  return {
    materials: () => bind('materials', materialsContract),
    versions: () => bind('material_versions', materialVersionsContract),
    results: () => bind('processing_results', processingResultsContract),
  }
}

/**
 * @param store The selected ready native opening.
 * @param report Metadata-only diagnostics for its occupied rows.
 * @returns Existing fence inputs for the source tables, without readable payloads.
 */
export function inspectSourceInventory(store: PublishedCourseStore, report: RecordDiagnosticSink) {
  const { materials, versions, results } = sourceInventory(store, report)
  const decisions = bindGapDecisionRecords(store, report)
  const readers = [materials(), versions(), results(), decisions].map((reader) => ({
    table: reader.table,
    *entries(): Iterable<[string, OccupiedRecord<undefined>]> {
      for (const [key, row] of reader.entries())
        yield [key, row.kind === 'readable' ? { ...row, data: undefined } : row]
    },
    courseIds: () => reader.courseIds(),
    course(courseId: string) {
      const { table, records, unreadableProfileRecords } = reader.course(courseId)
      return {
        table,
        unreadableProfileRecords,
        records: records.map<[string, OccupiedRecord<undefined>]>(([key, row]) => [
          key,
          row.kind === 'readable' ? { ...row, data: undefined } : row,
        ]),
      }
    },
  }))
  return {
    readers,
    courseIds: () => readers.flatMap((reader) => [...reader.courseIds()]),
    scope: (courseId: string) => readers.map((reader) => reader.course(courseId)),
  }
}

const missing = { kind: 'missing' } as const
const unreadable = (problem: UnreadableRecord['problem']) =>
  ({
    kind: 'unreadable',
    reason: recordReadReason(problem),
  }) as const

function project<T, U>(row: OccupiedRecord<T> | typeof missing, value: (data: T) => U) {
  if (row.kind === 'missing') return missing
  if (row.kind === 'unreadable') return unreadable(row.problem)
  return { kind: 'readable', value: value(row.data) } as const
}

const isErased = ({ storedState }: MaterialVersionRecord) => storedState === 'erased'

function readSourceRow<T>(
  store: PublishedCourseStore,
  table: SourceTable | 'courses',
  key: string,
  contract: RecordContract<T>,
) {
  if (!isRecordPutSettled(store, table, key))
    throw storageUnavailable('read-failed', 'Хранилище недоступно.')
  const raw = readConfirmed(() => store.table(table).get(key))
  return raw === undefined ? missing : classifyRecord(key, raw, contract)
}

function pinnedVersion(
  version: OccupiedRecord<MaterialVersionRecord> | typeof missing,
  number: number,
) {
  if (version.kind === 'unreadable') return unreadable(version.problem)
  if (version.kind === 'missing') return missing
  if (isErased(version.data)) return { kind: 'erased' } as const
  return isErasedResult(number, version.data.erasedResultNumber) ? missing : version
}

function readResultFile(store: PublishedCourseStore, courseId: string, fileId: string) {
  const table = 'course_files'
  const key = courseFileKey(courseId, fileId)
  if (!isRecordPutSettled(store, table, key))
    throw storageUnavailable('read-failed', 'Хранилище недоступно.')
  const file = readCourseFileMetadata(
    key,
    readConfirmed(() => store.table(table).get(key)),
  )
  return file?.role === 'material-result' ? file : undefined
}

/**
 * Recheck only the addressed metadata. The caller already verified and retained the bytes.
 * @param store The same opening that confirmed the owning course.
 * @param courseId The owning course, taken from the retained snapshot.
 * @param pin The exact material, version and numbered result, regardless of current selection.
 * @returns Whether the exact result still has acknowledged, non-erased placement.
 */
export function hasPinnedMaterialText(
  store: PublishedCourseStore,
  courseId: string,
  pin: ResultPin,
) {
  const { materialId, materialVersion, resultNumber } = pin
  const material = readSourceRow(
    store,
    'materials',
    materialKey(courseId, materialId),
    materialsContract,
  )
  if (material.kind !== 'readable') return false
  const versionKey = materialVersionKey(courseId, materialId, materialVersion)
  const version = readSourceRow(store, 'material_versions', versionKey, materialVersionsContract)
  if (pinnedVersion(version, resultNumber).kind !== 'readable') return false
  const resultKey = processingResultKey(courseId, materialId, materialVersion, resultNumber)
  const result = readSourceRow(store, 'processing_results', resultKey, processingResultsContract)
  if (result.kind !== 'readable') return false
  const { contentFileId, includedPartCount } = result.data
  return contentFileId === null
    ? includedPartCount === 0
    : readResultFile(store, courseId, contentFileId) !== undefined
}

/**
 * @param bytes Verified bytes of a private material-result file.
 * @returns Strictly decoded content without a reference to its original placement.
 */
export function decodeContent(bytes: Uint8Array) {
  let raw: unknown
  try {
    raw = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    return undefined
  }
  return processedContent.safeParse(raw).data
}

function settledOwner(store: PublishedCourseStore, readers: ReturnType<typeof sourceInventory>) {
  const materials = readers.materials()
  return ({ courseId, materialId }: { courseId: string; materialId: string }) => {
    const key = materialKey(courseId, materialId)
    if (!isRecordPutSettled(store, 'materials', key)) return false
    return materials.read(key).kind === 'readable'
  }
}

function owningOriginal(
  store: PublishedCourseStore,
  fileId: string,
  readers: ReturnType<typeof sourceInventory>,
) {
  const owns = settledOwner(store, readers)
  let erased: boolean | undefined
  for (const [key, version] of readers.versions().entries()) {
    if (version.kind === 'unreadable') return undefined
    const { copyFileIds } = version.data
    if (!copyFileIds.includes(fileId)) continue
    if (!isRecordPutSettled(store, 'material_versions', key) || !owns(version.data))
      return undefined
    // A conflicting live reference cannot bypass an erasure marker.
    erased = isErased(version.data) || erased === true
  }
  return erased
}

function isPrivateResultFile(fileId: string, { contentFileId, text }: ProcessingResultRecord) {
  return fileId === contentFileId || (text?.kind === 'file' && fileId === text.fileId)
}

/**
 * Require acknowledged ownership for a result image without hiding unrelated settled files.
 * @param store The selected ready native opening.
 * @param fileId Exact file being considered for browser use.
 * @param readers Classified source records for the file's course.
 * @returns Whether the image is erased, or undefined if public use cannot be proved.
 */
function owningResult(
  store: PublishedCourseStore,
  fileId: string,
  readers: ReturnType<typeof sourceInventory>,
) {
  const owns = settledOwner(store, readers)
  const versions = readers.versions()
  const ownsResult = (key: string, data: ProcessingResultRecord) =>
    isRecordPutSettled(store, 'processing_results', key) && owns(data)
  const settledVersion = (key: string) => {
    if (isRecordPutSettled(store, 'material_versions', key)) return versions.read(key)
  }
  let erased: boolean | undefined
  for (const [key, result] of readers.results().entries()) {
    if (result.kind === 'unreadable') return undefined
    const { courseId, materialId, materialVersion, resultNumber, imageFileIds } = result.data
    // Only the result's images can be visible; the JSON and StoredText are server-only.
    if (isPrivateResultFile(fileId, result.data)) return undefined
    if (!imageFileIds.includes(fileId)) continue
    if (!ownsResult(key, result.data)) return undefined
    const versionKey = materialVersionKey(courseId, materialId, materialVersion)
    const version = settledVersion(versionKey)
    if (version?.kind !== 'readable') return undefined
    const erasedResult = isErasedResult(resultNumber, version.data.erasedResultNumber)
    erased = isErased(version.data) || erasedResult || erased === true
  }
  return erased
}

/**
 * @param store The ready native domain in the selected profile opening.
 * @param report Metadata-only diagnostics for its occupied rows.
 * @param directory The directory from the same opening's profile lock.
 * @returns Classified source facts and the material arm of same-opening file-use admission.
 */
export function bindSourceSnapshot(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
  directory: OwnedDirectory,
) {
  // Only the most recent small result is retained; the cache has no file authority.
  const maxReusableBytes = 8 * 1024 * 1024
  let lastContent:
    { bytes: Uint8Array; decoded: NonNullable<ReturnType<typeof decodeContent>> } | undefined
  const read = (table: Table, key: string) => readConfirmed(() => store.table(table).get(key))
  function row<T>(table: SourceTable | 'courses', key: string, contract: RecordContract<T>) {
    const record = readSourceRow(store, table, key, contract)
    if (record.kind === 'unreadable') report({ table, key, problem: record.problem })
    return record
  }

  function plannedVersion({ courseId, changeNumber }: CourseBasis, materialId: string) {
    const course = row('courses', courseId, courseRecordContract)
    if (course.kind === 'unreadable') return unreadable(course.problem)
    if (course.kind !== 'readable' || course.data.state !== 'active') return unreadable('damaged')
    // Do not mix the proved change with a different acting plan after an intervening write.
    if (course.data.changeNumber !== changeNumber) return unreadable('damaged')
    const {
      table,
      key,
      record: plan,
    } = readPlanVersion(read, courseId, course.data.currentPlanVersion)
    if (plan.kind === 'unreadable') {
      report({ table, key, problem: plan.problem })
      return unreadable(plan.problem)
    }
    const ref = plan.data.materials.find((ref) => ref.materialId === materialId)
    return ref?.materialVersion ?? null
  }

  const versionRow = (courseId: string, materialId: string, version: number) =>
    row(
      'material_versions',
      materialVersionKey(courseId, materialId, version),
      materialVersionsContract,
    )

  /**
   * Result metadata must prove a managed placement before its bytes can be decoded as fragments.
   * A cancelled read propagates cancellation rather than misreporting damaged storage.
   * @param courseId Owner used to address and verify the private result.
   * @param fileId Exact file named by the classified result record.
   * @param signal The read lifetime checked across file I/O.
   * @returns Only response-safe fragment fields, or classified unreadability.
   */
  async function verifiedContent(courseId: string, fileId: string, signal?: AbortSignal) {
    const file = readResultFile(store, courseId, fileId)
    if (!file) return unreadable('damaged')
    let bytes: Uint8Array
    try {
      const placement = bindCourseFilePlacement(directory, file)
      bytes = await readCourseFile(directory, courseId, placement)
    } catch {
      signal?.throwIfAborted()
      return unreadable('damaged')
    }
    signal?.throwIfAborted()
    // Every invocation still verifies the actual open file, length and checksum. Reuse only
    // the pure decode, and only after exact equality with the newly verified bytes.
    const decoded =
      lastContent && Buffer.compare(bytes, lastContent.bytes) === 0
        ? lastContent.decoded
        : decodeContent(bytes)
    if (!decoded) return unreadable('damaged')
    lastContent = bytes.byteLength <= maxReusableBytes ? { bytes, decoded } : undefined
    return {
      kind: 'readable',
      value: decoded.fragments,
      frameIds: decoded.frames.map(({ imageFileId }) => imageFileId),
    } as const
  }

  function readMaterialFileUse({
    courseId,
    fileId,
    role,
  }: MaterialFile): CourseFileUse | undefined {
    if (role !== 'material-original' && role !== 'material-result') return undefined
    if (!isRecordPutSettled(store, 'course_files', courseFileKey(courseId, fileId)))
      return undefined
    const readers = sourceInventory(store, report, courseId)
    const erased =
      role === 'material-original'
        ? owningOriginal(store, fileId, readers)
        : owningResult(store, fileId, readers)
    return erased === undefined ? undefined : { kind: role, courseId, fileId, erased }
  }

  async function readPinnedFragments(courseId: string, pin: ResultPin, signal?: AbortSignal) {
    signal?.throwIfAborted()
    const { materialId, materialVersion, resultNumber } = pin
    const owner = materialKey(courseId, materialId)
    if (!isRecordPutSettled(store, 'materials', owner))
      throw storageUnavailable('read-failed', 'Хранилище недоступно.')
    const readVersion = () =>
      pinnedVersion(versionRow(courseId, materialId, materialVersion), resultNumber)
    const version = readVersion()
    if (version.kind !== 'readable') return version
    const key = processingResultKey(courseId, materialId, materialVersion, resultNumber)
    const result = row('processing_results', key, processingResultsContract)
    if (result.kind === 'missing') return missing
    if (result.kind === 'unreadable') return unreadable(result.problem)
    if (result.data.contentFileId === null)
      return { kind: 'readable', value: [], frameIds: [] } as const
    const content = await verifiedContent(courseId, result.data.contentFileId, signal)
    if (!isRecordPutSettled(store, 'materials', owner))
      throw storageUnavailable('read-failed', 'Хранилище недоступно.')
    const current = readVersion()
    return current.kind === 'readable' ? content : current
  }

  const sourceFacts = {
    readMaterial(basis, materialId, signal?: AbortSignal) {
      signal?.throwIfAborted()
      const key = materialKey(basis.courseId, materialId)
      const material = row('materials', key, materialsContract)
      if (material.kind === 'missing') return missing
      if (material.kind === 'unreadable') return unreadable(material.problem)
      const planned = plannedVersion(basis, materialId)
      if (typeof planned === 'object' && planned !== null) return planned
      return project(material, ({ title, firstReadVersion, acceptedVersions }) => ({
        title,
        firstReadVersion,
        acceptedVersions,
        plannedMaterialVersion: planned,
      }))
    },
    readVersion({ courseId }, materialId, number, signal?: AbortSignal) {
      signal?.throwIfAborted()
      const version = versionRow(courseId, materialId, number)
      return project(version, (data) => {
        const { erasedResultNumber, origin, copyFileIds, noCopyReason } = data
        return { erased: isErased(data), erasedResultNumber, origin, copyFileIds, noCopyReason }
      })
    },
    async readFragments({ courseId }, pin, signal?: AbortSignal) {
      const read = await readPinnedFragments(courseId, pin, signal)
      if (read.kind !== 'readable') return read
      return {
        kind: 'readable',
        value: read.value.map(({ locator, fragmentKind, text }) => ({
          locator,
          fragmentKind,
          text,
        })),
      }
    },
  } satisfies Pick<SourceFacts, 'readMaterial' | 'readVersion' | 'readFragments'>
  return { ...sourceFacts, readMaterialFileUse, readPinnedFragments }
}
