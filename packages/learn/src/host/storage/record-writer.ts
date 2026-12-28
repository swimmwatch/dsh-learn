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
type ObservedPuts = { pending: Set<string>; unknown: Set<string> }
const observedPuts = new WeakMap<object, ObservedPuts>()
const recordSlot = (table: ObservedTable, key: string) => `${table}/${key}`
const tracksPut = (table: NativeTableName): table is ObservedTable =>
  table === 'courses' || table === 'learner_profiles' || table === 'course_changes'

function observePuts(store: object) {
  const existing = observedPuts.get(store)
  if (existing) return existing
  const observed: ObservedPuts = { pending: new Set(), unknown: new Set() }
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
  return ![...observed.pending, ...observed.unknown].some((slot) => slot.startsWith(prefix))
}

/**
 * Track exact puts, not the whole operation. An unreadable ACK neither confirms authority nor
 * makes a numbered history slot reusable just because its bytes are not visible yet.
 * @param observed Same-opening pending and unknown slots for guarded reads and publication.
 * @param observed.pending Slots with native writes still in flight.
 * @param observed.unknown Slots that can only be settled after reopening.
 * @param slot The exact table and record key, without its value.
 * @param put The native effect whose table may show provisional bytes.
 */
async function putObserved(
  { pending, unknown }: ObservedPuts,
  slot: string,
  put: () => Promise<void>,
) {
  pending.add(slot)
  try {
    await putConfirmed(put)
  } catch (error) {
    if (isUnknownWriteFailure(error)) unknown.add(slot)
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
  contract: RecordContract<T>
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
      if (tracksPut(table)) await putObserved(observed, recordSlot(table, key), put)
      else await putConfirmed(put)
      return true
    },
  }
}
