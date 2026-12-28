import type { CourseRecordScope, createGenerationFence } from './generation-fence.ts'
import type { nativeDomain, openNativeDomain } from './native-domain.ts'
import { classifyRecord, type RecordContract } from './record-envelope.ts'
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
type ObservedTable = PreferenceTable | 'course_changes'
type MainReservation = { before: string | null; proposed: string | null }
type PutSlots = Map<string, MainReservation | undefined>
type ObservedPuts = { pending: PutSlots; unknown: PutSlots }
const observedPuts = new WeakMap<object, ObservedPuts>()
const recordSlot = (table: ObservedTable, key: string) => `${table}/${key}`
const tracksPut = (table: NativeTableName): table is ObservedTable =>
  table === 'courses' || table === 'learner_profiles' || table === 'course_changes'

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
 * Deletion proves the whole owned history, including a dispatched slot not yet visible to reads.
 * @param store The exact ready native opening used by its writers.
 * @param courseId The owner portion of the numbered record keys.
 * @returns Whether this opening has no pending or unknown history put for this course.
 */
export function isCourseHistorySettled(store: object, courseId: string) {
  const observed = observedPuts.get(store)
  if (!observed) return true
  const prefix = recordSlot('course_changes', `${courseId}/`)
  return ![...observed.pending.keys(), ...observed.unknown.keys()].some((slot) =>
    slot.startsWith(prefix),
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
  for (const [slot, relation] of unsettled) {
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
 * Track exact puts, not the whole operation. An unreadable ACK neither confirms authority nor
 * makes a numbered history slot reusable just because its bytes are not visible yet.
 * @param observed Same-opening pending and unknown slots for guarded reads and publication.
 * @param observed.pending Slots with native writes still in flight.
 * @param observed.unknown Slots that can only be settled after reopening.
 * @param slot The exact table and record key, without its value.
 * @param put The native effect whose table may show provisional bytes.
 * @param reservation The minimal relation before and after the intended course put, if supplied.
 */
async function putObserved(
  { pending, unknown }: ObservedPuts,
  slot: string,
  put: () => Promise<void>,
  reservation: MainReservation | undefined,
) {
  pending.set(slot, reservation)
  try {
    await putConfirmed(put)
  } catch (error) {
    if (isUnknownWriteFailure(error)) unknown.set(slot, reservation)
    throw error
  } finally {
    pending.delete(slot)
  }
}
interface Write<T> {
  table: Exclude<NativeTableName, 'set_aside_records' | 'store_state'>
  key: string
  courseId: string
  value: { v: number; owner: string; data: unknown }
  contract: RecordContract<T> & { mainReservation?: (data: T) => string | null }
  signal?: AbortSignal | undefined
}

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

  function requireConfirmedLearnerSlot(table: NativeTableName, key: string) {
    if (table === 'learner_profiles' && !isRecordPutSettled(store, table, key))
      throw storageUnavailable('read-failed', 'Хранилище недоступно.')
  }

  return {
    isSettled: (table: ObservedTable, key: string) => isSettled(observed, table, key),
    read: (table: NativeTableName, key: string) => {
      // Publication and preference writers must not merge provisional deciding or profile bytes.
      if (table === 'courses') requireSettledCourseAuthority(store, key)
      requireConfirmedLearnerSlot(table, key)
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
      requireConfirmedLearnerSlot(table, key)
      const { v, owner, data } = checkedValue(intent)
      const rows = store.table(table)
      const raw = readConfirmed(() => rows.get(key))
      const previous = raw === undefined ? undefined : classifyRecord(key, raw, contract)
      const scope = inspectCourse(courseId)
      const at = preservation.requiredTime({ table, key, courseId }, previous, replace)
      fence.requireMutation(owner, scope)
      if (previous && previous.owner !== owner)
        throw new TypeError('Cannot change record ownership')
      if (at !== undefined && !signal.aborted)
        await preservation.write(store.table('set_aside_records'), owner, { table, key, raw, at })
      if (signal.aborted) return false
      const put = () => rows.put(key, { v, owner, data })
      if (tracksPut(table)) {
        const relation = mainReservation(contract.mainReservation, previous, data)
        await putObserved(observed, recordSlot(table, key), put, relation)
      } else await putConfirmed(put)
      return true
    },
  }
}
