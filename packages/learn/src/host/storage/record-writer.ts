import type { CourseRecordScope, createGenerationFence } from './generation-fence.ts'
import type { nativeDomain, openNativeDomain } from './native-domain.ts'
import { classifyRecord, type OccupiedRecord, type RecordContract } from './record-envelope.ts'
import { preservation, type PreservationTimeProvider } from './set-aside-record.ts'
import { storageUnavailable } from './store-error.ts'
import {
  isUnknownWriteFailure,
  putConfirmed,
  readConfirmed,
  refuseNewerCourseWrite,
} from './store-write-errors.ts'

type NativeTableName = keyof typeof nativeDomain.tables
type NativeStore = Awaited<ReturnType<typeof openNativeDomain>>
type CourseTables = Pick<NativeStore, 'table'>
type PreferenceTable = 'courses' | 'learner_profiles'
type MaterialTable = 'materials' | 'gap_decisions' | 'material_versions' | 'processing_results'
type ObservedTable =
  | PreferenceTable
  | 'course_changes'
  | 'course_files'
  | 'confirmations'
  | 'diagnostics'
  | 'studied_marks'
  | MaterialTable
type MainReservation = { before: string | null; proposed: string | null }
type ObservedPut = {
  table: ObservedTable
  courseId: string
  materialPublication: boolean
  relation?: MainReservation | undefined
}
type PutSlots = Map<string, ObservedPut>
type ObservedPuts = { pending: PutSlots; unknown: PutSlots }
const observedPuts = new WeakMap<object, ObservedPuts>()
const recordSlot = (table: ObservedTable, key: string) => `${table}/${key}`
const tracksMaterial = (table: NativeTableName): table is MaterialTable =>
  table === 'materials' ||
  table === 'gap_decisions' ||
  table === 'material_versions' ||
  table === 'processing_results'
const tracksPut = (table: NativeTableName): table is Exclude<ObservedTable, 'studied_marks'> =>
  table === 'courses' ||
  table === 'learner_profiles' ||
  table === 'course_changes' ||
  table === 'course_files' ||
  table === 'confirmations' ||
  table === 'diagnostics' ||
  tracksMaterial(table)

function observePuts(store: object) {
  const existing = observedPuts.get(store)
  if (existing) return existing
  const observed: ObservedPuts = { pending: new Map(), unknown: new Map() }
  observedPuts.set(store, observed)
  return observed
}

const isSettled = ({ pending, unknown }: ObservedPuts, table: ObservedTable, key: string) => {
  const slot = recordSlot(table, key)
  return !pending.has(slot) && !unknown.has(slot)
}

/**
 * @param store The exact ready native opening used by its writers.
 * @param table The observed record family.
 * @param key The record address to check before classifying its contents.
 * @returns Whether this opening has no unsettled deciding put for that address.
 */
export function isRecordPutSettled(store: object, table: ObservedTable, key: string) {
  const observed = observedPuts.get(store)
  return observed === undefined || isSettled(observed, table, key)
}

/**
 * @param store The exact ready native opening used by its writers.
 * @param courseId The addressed deciding record, even if its put is not visible yet.
 */
export function requireSettledCourseAuthority(store: object, courseId: string) {
  if (!isRecordPutSettled(store, 'courses', courseId))
    throw storageUnavailable('read-failed', 'Хранилище недоступно.')
}

/**
 * Read the course's material set only when all publication effects are authoritative.
 * Opaque decision keys are associated with their course at dispatch, not parsed as course IDs.
 * @param store The selected ready native opening.
 * @param courseId The owner of the publication being observed.
 */
export function requireSettledMaterialPublication(store: object, courseId: string) {
  if (!isMaterialPublicationSettled(store, courseId))
    throw storageUnavailable('read-failed', 'Хранилище недоступно.')
}

function unsettledPuts(store: object) {
  const observed = observedPuts.get(store)
  return observed ? [...observed.pending.values(), ...observed.unknown.values()] : []
}

/**
 * Diagnostic IDs are opaque and a pending put may not appear in table entries yet.
 * @param store The exact ready opening used by the writers.
 * @returns Owners whose diagnostic facts cannot be classified until acknowledgement or reopen.
 */
export function unsettledDiagnosticCourses(store: object) {
  return unsettledPuts(store)
    .filter(({ table }) => table === 'diagnostics')
    .map(({ courseId }) => courseId)
}

/**
 * @param store The ready opening whose diagnostic slots may be provisional.
 * @param courseId The addressed course, including the absence of a readable slot.
 */
export function requireSettledCourseDiagnostics(store: object, courseId: string) {
  if (unsettledDiagnosticCourses(store).includes(courseId))
    throw storageUnavailable('read-failed', 'Хранилище недоступно.')
}

function isMaterialPublicationSettled(store: object, courseId: string) {
  return !unsettledPuts(store).some((put) => put.materialPublication && put.courseId === courseId)
}

/**
 * Deletion proves the whole owned history, including a dispatched slot not yet visible to reads.
 * @param store The exact ready native opening used by its writers.
 * @param courseId The owner of the affected course history.
 * @returns Whether this opening has no pending or unknown history put for this course.
 */
export function isCourseHistorySettled(store: object, courseId: string) {
  return !unsettledPuts(store).some(
    ({ table, courseId: owner, materialPublication }) =>
      owner === courseId &&
      (materialPublication ||
        table === 'course_files' ||
        table === 'course_changes' ||
        table === 'studied_marks' ||
        table === 'confirmations' ||
        table === 'diagnostics'),
  )
}

/**
 * Compare the last settled relation with the validated intent, never a read of provisional bytes.
 * This proof is for conversation presentation only; it does not admit authority reads or writes.
 * @param store The exact ready native opening used by its writers.
 * @param sessionId The conversation whose relation to the unsettled courses is checked.
 * @param pendingDraftIds Drafts hidden by the existing conversation gate.
 * @returns Whether an unsettled course is proved main here, or undefined if no result is proved.
 */
export function observedMainReservation(
  store: object,
  sessionId: string,
  pendingDraftIds: ReadonlySet<string>,
) {
  const observed = observedPuts.get(store)
  const unsettled = new Map([...(observed?.pending ?? []), ...(observed?.unknown ?? [])])
  const unproved = new Set([...pendingDraftIds].map((id) => recordSlot('courses', id)))
  for (const [slot, { relation }] of unsettled) {
    if (!relation) {
      unproved.add(slot)
      continue
    }
    const wasMain = relation.before === sessionId
    if (wasMain !== (relation.proposed === sessionId)) unproved.add(slot)
    else {
      if (wasMain) return true
      unproved.delete(slot)
    }
  }
  return [...unproved].some((slot) => slot.startsWith(recordSlot('courses', '')))
    ? undefined
    : false
}

/**
 * Track the exact affected slot. Unknown durability neither confirms authority nor makes a
 * slot reusable just because its bytes are not visible yet.
 * @param observed Same-opening pending and unknown slots for guarded reads and publication.
 * @param observed.pending Slots with native writes still in flight.
 * @param observed.unknown Slots that can only be settled after reopening.
 * @param slot The exact table and record key, without its value.
 * @param confirm Native effects that return only after acknowledgement.
 * @param intent Exact table and owner, and minimal course relation when relevant.
 * @returns The acknowledged result of the observed effects.
 */
async function putObserved<T>(
  { pending, unknown }: ObservedPuts,
  slot: string,
  confirm: () => Promise<T>,
  intent: ObservedPut,
) {
  pending.set(slot, intent)
  try {
    return await confirm()
  } catch (error) {
    if (isUnknownWriteFailure(error)) unknown.set(slot, intent)
    throw error
  } finally {
    pending.delete(slot)
  }
}
type Write<T> = {
  key: string
  courseId: string
  value: { v: number; owner: string; data: unknown }
  contract: RecordContract<T> & { mainReservation?: (data: T) => string | null }
  materialPublication?: true | undefined
  signal?: AbortSignal | undefined
} & (
  | { table: Exclude<NativeTableName, 'set_aside_records' | 'store_state' | 'studied_marks'> }
  | {
      table: 'studied_marks'
      shouldWrite: (previous: OccupiedRecord<T> | undefined, raw: unknown) => boolean
    }
)

function checkedValue<T>({ key, value, contract, courseId }: Write<T>) {
  const record = classifyRecord(key, value, contract)
  const { owner } = record
  const ownerMatchesCourse = owner ? owner.split('/', 1)[0] === courseId : owner
  if (value.v !== contract.version || record.kind !== 'readable' || !ownerMatchesCourse)
    throw new TypeError('Invalid course record write')
  return { v: contract.version, owner: record.owner, data: record.data }
}

function mainReservation<T>(
  read: Write<T>['contract']['mainReservation'],
  previous: ReturnType<typeof classifyRecord<T>> | undefined,
  proposed: T,
): MainReservation | undefined {
  if (!read) return
  // An unreadable prior course cannot reach dispatch: its replacement is not allowed.
  return {
    before: previous?.kind === 'readable' ? read(previous.data) : null,
    proposed: read(proposed),
  }
}

/**
 * @param store The opened native domain's table accessor.
 * @param fence The established generation and ownership policy.
 * @param inspect The classified course inventory, absent if its layout is unknown.
 * @returns Guarded record access within this store opening.
 */
export function createRecordWriter(
  store: CourseTables,
  fence: ReturnType<typeof createGenerationFence>,
  inspect: (courseId: string) => CourseRecordScope | undefined,
) {
  const observed = observePuts(store)

  function inspectCourse(courseId: string) {
    requireSettledCourseAuthority(store, courseId)
    const scope = readConfirmed(() => inspect(courseId))
    refuseNewerCourseWrite(courseId, scope, fence.requiredVersion)
    return scope
  }

  function requireConfirmedSlot(table: NativeTableName, key: string) {
    if (
      (table === 'learner_profiles' ||
        table === 'course_files' ||
        table === 'confirmations' ||
        table === 'diagnostics' ||
        table === 'studied_marks' ||
        tracksMaterial(table)) &&
      !isRecordPutSettled(store, table, key)
    )
      throw storageUnavailable('read-failed', 'Хранилище недоступно.')
  }

  function admitPrior<T>(
    intent: Write<T>,
    raw: unknown,
    owner: string,
    replace?: PreservationTimeProvider,
  ) {
    const { table, key, courseId, contract } = intent
    const previous = raw === undefined ? undefined : classifyRecord(key, raw, contract)
    const scope = inspectCourse(courseId)
    // Let the owning repository decide from the same settled slot without a second read.
    const shouldWrite = table === 'studied_marks' ? intent.shouldWrite(previous, raw) : true
    const at = preservation.requiredTime({ table, key, courseId }, previous, replace)
    fence.requireMutation(owner, scope)
    if (previous && previous.owner !== owner) throw new TypeError('Cannot change record ownership')
    return { previous, at, shouldWrite }
  }

  function dispatch<T>(
    intent: Write<T>,
    put: () => Promise<void>,
    relation: MainReservation | undefined,
  ) {
    const { table, courseId, key } = intent
    if (!tracksPut(table)) return putConfirmed(put)
    // A material answer is preservation, not deciding authority. Observe its exact slot
    // for retries and cleanup, without fencing independent questions or ordinary confirmations.
    if (table === 'confirmations' && intent.materialPublication !== true) return putConfirmed(put)
    const materialPublication =
      tracksMaterial(table) || (table === 'course_files' && intent.materialPublication === true)
    requireConfirmedSlot(table, key)
    if (materialPublication) requireSettledMaterialPublication(store, courseId)
    return putObserved(observed, recordSlot(table, key), () => putConfirmed(put), {
      table,
      courseId,
      relation,
      materialPublication,
    })
  }

  function writeStudiedMark<T>(
    intent: Write<T>,
    put: () => Promise<void>,
    save?: () => Promise<void>,
  ) {
    const { courseId, key, signal } = intent
    if (signal?.aborted) return false
    const table = 'studied_marks'
    return putObserved(
      observed,
      recordSlot(table, key),
      async () => {
        // The preservation row has a fresh opaque key. An unknown ACK must still quarantine
        // the original mark address, where a repeat would otherwise preserve it a second time.
        if (save) await save()
        if (signal?.aborted) return false
        await putConfirmed(put)
        return true
      },
      { table, courseId, materialPublication: false },
    )
  }

  return {
    isSettled: (table: ObservedTable, key: string) => isSettled(observed, table, key),
    read: (table: NativeTableName, key: string) => {
      // Publication and preference writers must not merge provisional deciding or profile bytes.
      if (table === 'courses') requireSettledCourseAuthority(store, key)
      requireConfirmedSlot(table, key)
      return readConfirmed(() => store.table(table).get(key))
    },
    requireCourseMutation(courseId: string) {
      const scope = inspectCourse(courseId)
      fence.requireMutation(courseId, scope)
      return scope
    },
    /**
     * The old relation is usable only after the write fence has admitted the exact prior row.
     * @param intent Validatable replacement, address and pre-dispatch signal.
     * @param replace Explicit permission and time for preserving a replaceable damaged slot.
     * @returns Whether the native put was dispatched and acknowledged.
     */
    async write<T>(intent: Write<T>, replace?: PreservationTimeProvider) {
      const { table, key, courseId, contract, signal = { aborted: false } } = intent
      requireConfirmedSlot(table, key)
      if (table === 'diagnostics') requireSettledCourseDiagnostics(store, courseId)
      const { v, owner, data } = checkedValue(intent)
      const rows = store.table(table)
      const raw = readConfirmed(() => rows.get(key))
      const { previous, at, shouldWrite } = admitPrior(intent, raw, owner, replace)
      if (!shouldWrite) return false
      const save =
        at === undefined
          ? undefined
          : () =>
              preservation.write(store.table('set_aside_records'), owner, { table, key, raw, at })
      const put = () => rows.put(key, { v, owner, data })
      if (table === 'studied_marks') return writeStudiedMark(intent, put, save)
      if (save && !signal.aborted) await save()
      if (signal.aborted) return false
      const relation = mainReservation(contract.mainReservation, previous, data)
      await dispatch(intent, put, relation)
      return true
    },
  }
}
