import type { createGenerationFence } from './generation-fence.ts'
import type { nativeDomain, openNativeDomain } from './native-domain.ts'
import { classifyRecord, type RecordContract } from './record-envelope.ts'
import { preservation } from './set-aside-record.ts'
import { putConfirmed, readConfirmed, refuseNewerCourseWrite } from './store-write-errors.ts'

type Scope = Parameters<ReturnType<typeof createGenerationFence>['canMutate']>[2]
type NativeTableName = keyof typeof nativeDomain.tables
type NativeStore = Awaited<ReturnType<typeof openNativeDomain>>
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
  store: Pick<NativeStore, 'table'>,
  fence: ReturnType<typeof createGenerationFence>,
  inspect: (courseId: string) => Scope | undefined,
) {
  function inspectCourse(courseId: string) {
    const scope = readConfirmed(() => inspect(courseId))
    refuseNewerCourseWrite(courseId, scope, fence.requiredVersion)
    return scope
  }

  return {
    read: (table: NativeTableName, key: string) => readConfirmed(() => store.table(table).get(key)),
    requireCourseMutation(courseId: string) {
      const scope = inspectCourse(courseId)
      fence.requireMutation(courseId, scope)
      return scope
    },
    async write<T>(intent: Write<T>, replace?: Parameters<typeof preservation.requiredTime>[2]) {
      const { table, key, courseId, contract, signal = { aborted: false } } = intent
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
      await putConfirmed(() => rows.put(key, { v, owner, data }))
      return true
    },
  }
}
