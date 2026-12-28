import { COURSE_CLEANUP_FAILURE } from '../../../shared/course-read-errors.ts'
import { courseRecordContract } from '../../library/index.ts'
import {
  courseCleanupName,
  finalCourseFileName,
  temporaryCourseFileName,
} from '../../storage/course-file-names.ts'
import { deletionEvidenceChecksum as checksum } from '../../storage/deletion-scope-evidence.ts'
import { preMaterialGeneration, storeGeneration } from '../../storage/generation-history.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord, envelopeSchema, recordOwnerSchema } from '../../storage/record-envelope.ts'
import {
  courseAtNativeKey,
  isNativeRowKey,
  profileKey,
  recordId,
} from '../../storage/record-formats.ts'
import { setAsideV2 } from '../../storage/set-aside-record.ts'
import { readStoreGeneration } from '../../storage/store-state.ts'
import type {
  CourseDeletionScope,
  DeletionRefusal,
  ProvenCourse,
} from '../service/preview-course-deletion.ts'
import { parseConfirmationRecord, parseConversationLinkRecord } from './course-agent-records.ts'
import { inspectPublicationInventory } from './publication-inventory.ts'

type NativeTable = keyof typeof nativeDomain.tables
type DeletionGeneration = typeof storeGeneration | typeof preMaterialGeneration.generation
type Reader = Parameters<typeof inspectPublicationInventory>[0]
type Inventory = ReturnType<typeof inspectPublicationInventory>
type Registry = ReturnType<Inventory['course']>['scope']
interface CourseState {
  course: ReturnType<Inventory['courses']['read']>
  authority: unknown
}
type Files = (
  courseId: string,
  rows: ReadonlyMap<string, unknown>,
) => CourseDeletionScope['inventory']['files']
const tables = Object.keys(nativeDomain.tables) as NativeTable[]
const belongsToPriorInventory = (table: string) =>
  Object.hasOwn(preMaterialGeneration.tables, table)
const priorTables = tables.filter(belongsToPriorInventory)
const addedTables = tables.filter((table) => !belongsToPriorInventory(table))
const ownField = (raw: unknown, key: string): unknown =>
  Object.getOwnPropertyDescriptor(Object(raw), key)?.value
const unavailable = (
  id: string,
  reason: 'record-newer' | 'record-damaged' = 'record-damaged',
  requiredVersion?: string,
) =>
  ({
    kind: 'content-unavailable',
    entity: 'course',
    id,
    reason,
    ...(requiredVersion === undefined ? {} : { requiredVersion }),
  }) as const
const readFailed = { kind: 'storage-unavailable', reason: 'read-failed' } as const

function validRegistry(registry: Registry, expected: readonly NativeTable[]) {
  const names = new Set(registry.map(({ table }) => table))
  return (
    names.size === registry.length &&
    expected.every((table) => table === 'store_state' || names.has(table))
  )
}

const envelopeOwner = (raw: unknown) => recordOwnerSchema.safeParse(ownField(raw, 'owner')).data
const declaredCourse = (raw: unknown) => ownField(ownField(raw, 'data'), 'courseId')
const ownerCourse = (owner: string | null | undefined) => owner?.split('/', 1)[0]

function preservedAddress(raw: unknown) {
  const data = ownField(raw, 'data')
  const table = setAsideV2.shape.table.safeParse(ownField(data, 'table')).data
  const key = ownField(data, 'key')
  if (table && typeof key === 'string' && isNativeRowKey(nativeDomain.tables, table, key))
    return courseAtNativeKey(table, key)
}

function isNewerRow(table: NativeTable, raw: unknown) {
  const envelope = envelopeSchema.safeParse(raw).data
  if (envelope === undefined) return false
  const { v } = envelope
  const { recordVersion } = nativeDomain.tables[table]
  return v > recordVersion
}

function rawRowProblem(table: NativeTable, key: string, raw: unknown, courseId: string) {
  if (!isNativeRowKey(nativeDomain.tables, table, key)) return 'record-damaged'
  const preserved = table === 'set_aside_records' ? preservedAddress(raw) : undefined
  const owner = envelopeOwner(raw)
  const candidates = [
    courseAtNativeKey(table, key),
    ownerCourse(owner),
    declaredCourse(raw),
    preserved,
  ]
  if (candidates.includes(courseId)) {
    if (isNewerRow(table, raw)) return 'record-newer'
    if (candidates.some((candidate) => candidate !== undefined && candidate !== courseId))
      return 'record-damaged'
  }
  // An opaque preservation slot cannot prove that a foreign envelope really is foreign.
  if (table === 'set_aside_records' && (!preserved || owner !== preserved)) return 'record-damaged'
}

function rawScopeProblem(store: Reader, courseId: string) {
  let damaged = false
  for (const table of tables) {
    for (const [key, raw] of store.table(table).entries()) {
      const problem = rawRowProblem(table, key, raw, courseId)
      if (problem === 'record-newer') return problem
      if (problem === 'record-damaged') damaged = true
    }
  }
  if (damaged) return 'record-damaged'
}

function rowOwned(
  table: NativeTable,
  key: string,
  raw: unknown,
  row: Registry[number]['records'][number][1],
  courseId: string,
) {
  if (ownerCourse(row.owner) !== courseId) return false
  if (row.kind === 'readable') return true
  // A damaged opaque row cannot independently corroborate its owner's envelope.
  if (table === 'course_files' || courseAtNativeKey(table, key) !== courseId) return false
  const owner = ownField(raw, 'owner')
  const declared = declaredCourse(raw)
  if (owner !== undefined) {
    const parsed = recordOwnerSchema.safeParse(owner)
    if (parsed.data !== row.owner) return false
  }
  return declared === undefined || declared === courseId
}

function namesFile(value: unknown, ids: ReadonlySet<string>): boolean {
  if (typeof value === 'string') return ids.has(value)
  if (!value || typeof value !== 'object') return false
  return Object.entries(value).some(([key, child]) => ids.has(key) || namesFile(child, ids))
}

/**
 * A foreign row that cannot be interpreted cannot prove the absence of a file reference.
 * @param store Source of raw entries outside the proven scope.
 * @param ownedRows Table keys already proved to belong to the deletion candidate.
 * @param files Captured placements, including their on-disk aliases.
 * @param fileKeys Metadata addresses that may outlive their blobs.
 * @returns Whether a reference exists or cannot safely be ruled out.
 */
function hasExternalReference(
  store: Reader,
  ownedRows: ReadonlyMap<NativeTable, ReadonlySet<string>>,
  files: CourseDeletionScope['inventory']['files'],
  fileKeys: Iterable<string>,
) {
  const ids = new Set(files.flatMap(({ fileId, name }) => [fileId, name]))
  // An absent blob does not make its still-occupied metadata row unreferenced.
  for (const key of fileKeys) {
    const id = key.slice(key.lastIndexOf('/') + 1)
    for (const reference of [
      id,
      finalCourseFileName(id),
      temporaryCourseFileName(id),
      courseCleanupName(id),
    ])
      ids.add(reference)
  }
  if (!ids.size) return false
  return [...ownedRows].some(([table, owned]) => {
    return [...store.table(table).entries()].some(([key, raw]) => {
      if (owned.has(key)) return false
      const envelope = envelopeSchema.safeParse(raw).data
      if (!envelope) return true
      const { v } = envelope
      const { recordVersion } = nativeDomain.tables[table]
      return v > recordVersion || namesFile(raw, ids)
    })
  })
}

const isTable = (table: string): table is NativeTable => Object.hasOwn(nativeDomain.tables, table)
function collectRows(store: Reader, courseId: string, registry: Registry) {
  const rows: CourseDeletionScope['inventory']['rows'][number][] = []
  const owned = new Map<NativeTable, Set<string>>()
  for (const { table, records, unreadableProfileRecords } of registry) {
    if (!isTable(table) || unreadableProfileRecords.length) return
    owned.set(table, new Set(records.map(([key]) => key)))
    for (const [key, record] of records) {
      const raw = store.table(table).get(key)
      if (raw === undefined || !rowOwned(table, key, raw, record, courseId)) return
      if (table !== 'courses') rows.push(Object.freeze({ table, key, checksum: checksum(raw) }))
    }
  }
  rows.sort((a, b) => a.table.localeCompare(b.table, 'en') || a.key.localeCompare(b.key, 'en'))
  return { rows: Object.freeze(rows), owned }
}

const rowsIn = (registry: Registry, name: string) =>
  registry.flatMap<Registry[number]['records'][number]>(({ table, records }) =>
    table === name ? records : [],
  )

function verifiedLinks(registry: Registry) {
  const links = rowsIn(registry, 'conversation_links')
  return Object.freeze(
    links
      .flatMap(([key, row]) => {
        const link = row.kind === 'readable' && parseConversationLinkRecord(key, row.data)
        return link ? [Object.freeze({ sessionId: link.sessionId, linkedAt: link.linkedAt })] : []
      })
      .sort((a, b) => a.sessionId.localeCompare(b.sessionId, 'en')),
  )
}

function readDamagedDecision(registry: Registry) {
  let decision: { key: string; basis: CourseDeletionScope; lastFailure: string | null } | undefined
  for (const [key, row] of rowsIn(registry, 'confirmations')) {
    const confirmation =
      row.kind === 'readable' ? parseConfirmationRecord(key, row.data) : undefined
    const subject = confirmation?.subject
    if (subject?.kind !== 'delete-damaged-course') continue
    if (decision) return 'conflict' as const
    decision = { key, basis: subject.basis, lastFailure: subject.lastFailure ?? null }
  }
  return decision
}

type DamagedDecision = Exclude<ReturnType<typeof readDamagedDecision>, 'conflict' | undefined>

function identifiesDamagedDecision(
  decision: DamagedDecision,
  courseId: string,
  { course, authority }: CourseState,
  generation: DeletionGeneration,
) {
  const { basis } = decision
  if (basis.courseId !== courseId || basis.generation !== generation) return false
  if (!basis.authorityChecksum || course.kind === 'readable') return false
  if (course.kind === 'missing') return true
  return (
    course.problem !== 'newer-version' &&
    !rawRowProblem('courses', courseId, authority, courseId) &&
    checksum(authority) === basis.authorityChecksum
  )
}

function matchesDamagedDecision({ key, basis }: DamagedDecision, current: CourseDeletionScope) {
  // The deciding slot is added after the basis is captured; no other slot is exempt.
  const rows = current.inventory.rows.filter(
    (entry) => entry.table !== 'confirmations' || entry.key !== key,
  )
  return isRemainingDeletionScope(basis, {
    ...current,
    inventory: { ...current.inventory, rows },
  })
}

/**
 * Owned rows alone do not authorize cleanup. Capture file placement and reject references from
 * outside the observed scope before returning evidence that later cleanup can compare.
 * @param store - Opening used for both row inventory and reference checks.
 * @param captureFiles - Capture of managed placements for the observed file rows.
 * @param courseId - Course whose deletion scope is being proved.
 * @param registry - Classified storage families used to determine row ownership.
 * @param authority - Exact authority value to bind to the proof, when present.
 * @param generation - Inventory generation the proof describes.
 * @returns Frozen evidence, or a refusal when it cannot establish a closed scope.
 */
function takeScope(
  store: Reader,
  captureFiles: Files,
  courseId: string,
  registry: Registry,
  authority: unknown,
  generation: DeletionGeneration,
): CourseDeletionScope | DeletionRefusal {
  const observed = collectRows(store, courseId, registry)
  if (!observed) return unavailable(courseId)
  const { rows, owned } = observed
  const fileRows = new Map(
    rows
      .filter(({ table }) => table === 'course_files')
      .map(({ key }) => [key, store.table('course_files').get(key)]),
  )
  let files: ReturnType<Files>
  try {
    files = captureFiles(courseId, fileRows)
  } catch {
    return unavailable(courseId)
  }
  if (hasExternalReference(store, owned, files, fileRows.keys())) return unavailable(courseId)
  return Object.freeze({
    courseId,
    generation,
    authorityChecksum: authority === undefined ? null : checksum(authority),
    inventory: Object.freeze({
      rows,
      files: Object.freeze(files.map((file) => Object.freeze({ ...file }))),
    }),
  })
}

/**
 * A re-observed scope can have fewer slots, but cannot acquire, move or replace a slot.
 * @param expected The exact scope retained by the caller.
 * @param current The new proof, not an unclassified directory listing.
 * @returns Whether every remaining slot matches without treating new evidence as authorized.
 */
export function isRemainingDeletionScope(
  expected: CourseDeletionScope,
  current: CourseDeletionScope,
) {
  if (expected.courseId !== current.courseId || expected.generation !== current.generation)
    return false
  if (current.generation === preMaterialGeneration.generation) {
    if (expected.inventory.rows.some(({ table }) => !belongsToPriorInventory(table))) return false
  }
  if (
    current.authorityChecksum !== null &&
    current.authorityChecksum !== expected.authorityChecksum
  )
    return false
  const rows = new Map(
    expected.inventory.rows.map(({ table, key, checksum }) => [`${table}/${key}`, checksum]),
  )
  const files = new Map(
    expected.inventory.files.map(({ fileId, name, checksum }) => [`${fileId}/${name}`, checksum]),
  )
  return (
    current.inventory.rows.every(
      ({ table, key, checksum }) => rows.get(`${table}/${key}`) === checksum,
    ) &&
    current.inventory.files.every(
      ({ fileId, name, checksum }) => files.get(`${fileId}/${name}`) === checksum,
    )
  )
}

function previewFromProof(
  courseId: string,
  course: CourseState['course'],
  scope: Registry,
  proof: CourseDeletionScope,
): ProvenCourse | DeletionRefusal {
  const links = verifiedLinks(scope)
  if (course.kind === 'readable')
    return Object.freeze({
      kind: 'readable' as const,
      scope: proof,
      title: course.data.title,
      changeNumber: course.data.changeNumber,
      links,
    })
  if (proof.authorityChecksum === null) return { kind: 'course-not-found', courseId }
  return Object.freeze({
    kind: 'damaged' as const,
    scope: Object.freeze({ ...proof, authorityChecksum: proof.authorityChecksum }),
    links,
  })
}

/**
 * @param store The open store, still stamped at the material transition's predecessor.
 * @returns Whether rows exist outside the historical inventory.
 */
export const hasNonLegacyDeletionRows = (store: Reader) =>
  addedTables.some((table) => store.table(table).size !== 0)

export type PriorDeletionAuthority =
  { basis: 'readable'; courseId: string } | { basis: 'damaged'; courseId: unknown; key: string }

/**
 * @param store The open store, before material promotion.
 * @yields {object} Slots that may contain decisions. These hints can veto promotion, never grant cleanup.
 */
export function* priorDeletionAuthorities(store: Reader): Generator<PriorDeletionAuthority, void> {
  for (const [key, raw] of store.table('courses').entries()) {
    const data = ownField(raw, 'data')
    const deletion = ownField(data, 'deletion')
    const hasDeletion = deletion !== null && deletion !== undefined
    if (ownField(data, 'state') === 'deleting' || hasDeletion)
      yield { basis: 'readable', courseId: key }
  }
  for (const [key, raw] of store.table('confirmations').entries()) {
    const data = ownField(raw, 'data')
    const subject = ownField(data, 'subject')
    // The writer only persists this subject after assent. Even unreadable assent must veto promotion.
    if (ownField(subject, 'kind') === 'delete-damaged-course')
      yield { basis: 'damaged', courseId: ownField(data, 'courseId'), key }
  }
}

/**
 * Bind a read-only inventory. The caller supplies the same profile's managed-file evidence port.
 * @param store The open Learn domain.
 * @param captureFiles The locked profile's read-only physical inventory.
 * @param generation The exact live or locked pre-material inventory.
 * @returns A preview read and an independent capture for rechecking a known target.
 */
export function bindCourseDeletionInventory(
  store: Reader,
  captureFiles: Files,
  generation: DeletionGeneration = storeGeneration,
) {
  const legacy = generation === preMaterialGeneration.generation
  function readState(courseId: string): CourseState | DeletionRefusal {
    try {
      const status = readStoreGeneration(store.table('store_state').get(profileKey), generation)
      if (status.kind === 'newer')
        return unavailable(courseId, 'record-newer', status.pluginVersion)
      if (status.kind !== 'current') return unavailable(courseId)
      if (!recordId.safeParse(courseId).success)
        return { kind: 'course-not-found', courseId } as const
      const authority = store.table('courses').get(courseId)
      const course =
        authority === undefined
          ? { kind: 'missing' as const }
          : classifyRecord(courseId, authority, courseRecordContract)
      return { course, authority }
    } catch {
      return readFailed
    }
  }
  function inventory(courseId: string) {
    const { scope } = inspectPublicationInventory(store).course(courseId)
    return legacy ? scope.filter(({ table }) => belongsToPriorInventory(table)) : scope
  }
  function capture(courseId: string, authority: unknown, scope: Registry) {
    if (legacy && hasNonLegacyDeletionRows(store)) return unavailable(courseId)
    if (!validRegistry(scope, legacy ? priorTables : tables)) return unavailable(courseId)
    const problem = rawScopeProblem(store, courseId)
    if (problem) return unavailable(courseId, problem)
    return takeScope(store, captureFiles, courseId, scope, authority, generation)
  }
  function preview(courseId: string, state: CourseState) {
    try {
      const { course, authority } = state
      const scope = inventory(courseId)
      const decision = readDamagedDecision(scope)
      if (decision === 'conflict') return unavailable(courseId)
      if (decision && !identifiesDamagedDecision(decision, courseId, state, generation))
        return unavailable(courseId)
      const proof = capture(courseId, authority, scope)
      if (!decision)
        return 'kind' in proof ? proof : previewFromProof(courseId, course, scope, proof)
      const exact = !('kind' in proof) && matchesDamagedDecision(decision, proof)
      return {
        kind: 'course-deleting',
        courseId,
        lastFailure: exact ? decision.lastFailure : COURSE_CLEANUP_FAILURE.scope,
      } as const
    } catch {
      return readFailed
    }
  }
  return {
    capture(courseId: string): CourseDeletionScope | DeletionRefusal {
      const state = readState(courseId)
      if ('kind' in state) return state
      try {
        return capture(courseId, state.authority, inventory(courseId))
      } catch {
        return readFailed
      }
    },
    previewEvidence(courseId: string): ProvenCourse | DeletionRefusal {
      const state = readState(courseId)
      if ('kind' in state) return state
      const { course } = state
      // An acknowledged native state is reportable even if safe cleanup is currently blocked.
      if (course.kind === 'readable' && course.data.state === 'deleting')
        return { kind: 'course-deleting', courseId, lastFailure: course.data.deletion.lastFailure }
      return preview(courseId, state)
    },
  }
}
