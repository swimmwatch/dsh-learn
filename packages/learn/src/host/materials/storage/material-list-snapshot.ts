import { readPlanVersion } from '../../authoring/index.ts'
import { courseRecordContract, type PublishedCourseStore } from '../../library/index.ts'
import { classifyRecord, type OccupiedRecord } from '../../storage/record-envelope.ts'
import {
  requireSettledCourseAuthority,
  requireSettledMaterialPublication,
} from '../../storage/record-writer.ts'
import { storageUnavailable, StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { applicableGapChoice } from '../model/material-gap-decisions.ts'
import { projectMaterialView } from '../model/material-view.ts'
import { selectedMaterialVersion } from '../model/source-availability.ts'
import { isErasedResult } from '../model/source-fragment.ts'
import type { MaterialListReader } from '../service/list-materials.ts'
import type {
  MaterialVersionRecord,
  parseMaterialRecord,
  ProcessingResultRecord,
} from './source-records.ts'
import { sourceInventory } from './source-snapshot.ts'

type Material = NonNullable<ReturnType<typeof parseMaterialRecord>>
type Choices = Parameters<typeof applicableGapChoice>[1]
type DecisionReader = (store: PublishedCourseStore, courseId: string) => Choices
type AuthorityRead = (table: Parameters<PublishedCourseStore['table']>[0], key: string) => unknown
export type MaterialEntry = {
  material: Material
  versions: readonly MaterialVersionRecord[]
  results: readonly ProcessingResultRecord[]
  planned: number | null
  current: number | null
  selected: number | null
  previous: ReadonlySet<number>
}

const unavailable = () => storageUnavailable('read-failed', 'Хранилище недоступно.')
const confirmedReader =
  (store: PublishedCourseStore): AuthorityRead =>
  (table, key) =>
    readConfirmed(() => store.table(table).get(key))

/**
 * @param rows The classified rows in an admitted material course scope.
 * @returns Readable data; an occupied but unreadable slot cannot prove absence.
 */
function readMaterialRows<T>(rows: Iterable<[string, OccupiedRecord<T>]>) {
  return [...rows].map(([, row]) => {
    if (row.kind !== 'readable') throw unavailable()
    return row.data
  })
}

/**
 * @param entry One material and its newest-first processing rows.
 * @param version The exact owned version, carrying its erasure boundary.
 * @returns The newest still-live result, without opening any source or content file.
 */
export function latestMaterialResult(entry: MaterialEntry, version: MaterialVersionRecord) {
  if (version.storedState === 'erased') return undefined
  return entry.results.find(({ materialVersion, resultNumber }) => {
    const erased = isErasedResult(resultNumber, version.erasedResultNumber)
    return materialVersion === version.materialVersion && !erased
  })
}

/**
 * @param entry Metadata admitted by the same course authority.
 * @param choices Acknowledged decisions in the owning course, oldest first.
 * @returns The same safe material view for a list or an acknowledged write.
 */
export function projectMaterialEntry(entry: MaterialEntry, choices: Choices) {
  const { material, versions, planned, current, previous } = entry
  const latest = new Map<number, ProcessingResultRecord>()
  for (const version of versions) {
    const result = latestMaterialResult(entry, version)
    if (result) latest.set(version.materialVersion, result)
  }
  return projectMaterialView(
    material,
    versions,
    latest,
    { current, previous, approved: planned !== null },
    choices,
  )
}

function liveSelectedVersion(versions: readonly MaterialVersionRecord[], selected: number | null) {
  const version = versions.find((candidate) => candidate.materialVersion === selected)
  // An erased selection remains known. An absent selected row cannot establish authority.
  if (selected !== null && !version) throw unavailable()
  return version?.storedState === 'erased' ? undefined : version
}

/**
 * Read the deciding record before looking at any material owned by that course.
 * @param store The selected ready native opening.
 * @param courseId Exact course to check.
 * @param read Lookup from the same opening (the writer on add).
 * @returns The acknowledged, non-deleting course, or undefined if missing.
 */
export function readMaterialCourse(
  store: PublishedCourseStore,
  courseId: string,
  read: AuthorityRead = confirmedReader(store),
) {
  requireSettledCourseAuthority(store, courseId)
  requireSettledMaterialPublication(store, courseId)
  const raw = read('courses', courseId)
  if (raw === undefined) return
  const course = classifyRecord(courseId, raw, courseRecordContract)
  if (course.kind !== 'readable' || course.data.state === 'deleting') throw unavailable()
  return course.data
}

/**
 * A standalone version or result does not publish a material. Capture its deciding record and
 * course/plan authority from one opening without yielding between those reads.
 * @param store The selected ready native opening.
 * @param courseId Exact course to capture.
 * @param read Lookup of course and plan authority from the same opening (the writer on add).
 * @returns Classified, joined metadata or undefined when the course is missing.
 */
export function captureMaterialAuthority(
  store: PublishedCourseStore,
  courseId: string,
  read: AuthorityRead = confirmedReader(store),
) {
  const course = readMaterialCourse(store, courseId, read)
  if (!course) return
  const { state, changeNumber, currentPlanVersion } = course
  const plan =
    currentPlanVersion === null ? null : readPlanVersion(read, courseId, currentPlanVersion).record
  if (plan?.kind === 'unreadable') throw unavailable()
  const plannedVersions = new Map(
    plan?.data.materials.map(({ materialId, materialVersion }) => [materialId, materialVersion]),
  )
  const rows = sourceInventory(store, () => {}, courseId)
  const versions = readMaterialRows(rows.versions().entries())
  const results = readMaterialRows(rows.results().entries())
  const materials = readMaterialRows(rows.materials().entries())
  const entries = materials.map((material): MaterialEntry => {
    const { materialId, firstReadVersion, acceptedVersions } = material
    const planned = plannedVersions.get(materialId) ?? null
    const selected = selectedMaterialVersion(
      { ...material, plannedMaterialVersion: planned },
      changeNumber,
    )
    const owned = versions.filter((version) => version.materialId === materialId)
    const live = liveSelectedVersion(owned, selected)
    const previous = new Set(
      acceptedVersions
        .filter((version) => version.changeNumber <= changeNumber)
        .map(({ materialVersion }) => materialVersion),
    )
    if (firstReadVersion !== null) previous.add(firstReadVersion)
    const entry = {
      material,
      planned,
      current: live?.materialVersion ?? null,
      selected,
      previous,
      versions: owned.sort((left, right) => right.materialVersion - left.materialVersion),
      results: results
        .filter((result) => result.materialId === materialId)
        .sort((left, right) => right.resultNumber - left.resultNumber),
    }
    if (live && !latestMaterialResult(entry, live)) throw unavailable()
    return entry
  })
  return {
    courseId: course.courseId,
    state,
    origin: course.origin.kind,
    currentPlanVersion,
    withoutFullBase: plan?.data.withoutFullBase === true,
    entries,
  }
}

/**
 * @param store Ready profile opening, when storage is available.
 * @param readDecisions Same-opening acknowledged decisions, oldest first; throws if unreadable.
 * @returns A metadata-only reader with no write, file-content or recipient authority.
 */
export function bindMaterialListSnapshot(
  store: PublishedCourseStore | undefined,
  readDecisions: DecisionReader,
) {
  return (courseId: string): Awaited<ReturnType<MaterialListReader>> => {
    if (!store) return { kind: 'storage-unavailable', reason: 'not-open' }
    try {
      const capture = captureMaterialAuthority(store, courseId)
      if (!capture) return { kind: 'unreadable', reason: 'missing' }
      const choices = readDecisions(store, courseId)
      return {
        kind: 'readable',
        courseId: capture.courseId,
        items: capture.entries.map((entry) => projectMaterialEntry(entry, choices)),
      }
    } catch (error) {
      if (error instanceof StoreError && error.outcome.kind === 'storage-unavailable')
        return error.outcome
      return { kind: 'storage-unavailable', reason: 'read-failed' }
    }
  }
}
