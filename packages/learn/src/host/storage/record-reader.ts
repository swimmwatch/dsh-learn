import {
  classifyRecord,
  type OccupiedRecord,
  type RecordContract,
  type UnreadableRecord,
} from './record-envelope.ts'

export interface RecordDiagnostic {
  table: string
  key: string
  problem: UnreadableRecord['problem']
}

export type RecordDiagnosticSink = (diagnostic: RecordDiagnostic) => void

interface ClassifiedCourseSnapshot<T> {
  table: string
  records: [string, OccupiedRecord<T>][]
  unreadableProfileRecords: string[]
}

export type CourseRecordScope = readonly ClassifiedCourseSnapshot<unknown>[]

/**
 * Classify a table snapshot once while leaving native rows untouched.
 * @param table The native table name for diagnostics.
 * @param rows The native table snapshot source.
 * @param rows.entries Gets its occupied keys and raw values.
 * @param contract The injected table-specific record contract.
 * @param report The sink for diagnostics containing only metadata.
 * @param validKey Validates a native address before classification and reporting.
 * @returns Key and course reads over this snapshot.
 */
export function createRecordReader<T>(
  table: string,
  rows: { entries(): Iterable<[string, unknown]> },
  contract: RecordContract<T>,
  report: RecordDiagnosticSink,
  validKey?: (key: string) => boolean,
) {
  const records = new Map<string, OccupiedRecord<T>>()
  const unknownOwnerKeys: string[] = []
  for (const [key, raw] of rows.entries()) {
    const invalidKey = validKey?.(key) === false
    const record: OccupiedRecord<T> = invalidKey
      ? { kind: 'unreadable', owner: null, problem: 'damaged' }
      : classifyRecord(key, raw, contract)
    const diagnosticKey = invalidKey ? '[invalid-key]' : key
    records.set(key, record)
    if (record.owner === null) unknownOwnerKeys.push(diagnosticKey)
    if (record.kind === 'unreadable') report({ table, key: diagnosticKey, problem: record.problem })
  }
  return {
    entries() {
      return records.entries()
    },
    read(key: string) {
      return records.get(key) ?? { kind: 'missing' as const }
    },
    *courseIds() {
      for (const { owner } of records.values()) {
        const [id] = (owner ?? '').split('/', 1)
        if (id) yield id
      }
    },
    course(courseId: string): ClassifiedCourseSnapshot<T> {
      const courseRecords: [string, OccupiedRecord<T>][] = []
      for (const [key, record] of records) {
        if (record.owner?.split('/', 1)[0] === courseId) courseRecords.push([key, record])
      }
      // Classification keeps an empty owner only for tables that establish profile scope.
      return { table, records: courseRecords, unreadableProfileRecords: [...unknownOwnerKeys] }
    },
  }
}
