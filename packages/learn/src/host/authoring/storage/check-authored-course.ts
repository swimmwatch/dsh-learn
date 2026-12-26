import { isDeepStrictEqual } from 'node:util'

import { courseRecordContract } from '../../library/index.ts'
import { courseContract, type createStoredText } from '../../reading/index.ts'
import { classifyRecord, type RecordContract } from '../../storage/record-envelope.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import type { EntityKind } from '../../types.ts'
import type { CoursePublication } from '../service/course-publication-port.ts'
import type { createAuthoredCoursePublication } from './authored-course-publication.ts'
import { authoredCourseRecords } from './authored-course-records.ts'

type Gate = Pick<CoursePublication, 'available' | 'eligible' | 'freeNumber'>
type Writer = ReturnType<typeof createRecordWriter>
type Row<T> = { table: Parameters<Writer['read']>[0]; key: string; contract: RecordContract<T> }
type ReadingRow = NonNullable<ReturnType<ReturnType<typeof courseContract>['parse']>>
const damaged = { kind: 'unreadable', owner: null, problem: 'damaged' } as const

/**
 * @param writer Guarded native access for this profile opening.
 * @param gate Existing storage readiness, recovery eligibility and higher-number checks.
 * @param prepare Existing owned publication prerequisites.
 * @param files Whole-text verification in the same locked profile.
 * @returns The scoped authored admission port.
 */
export function checkAuthoredCourse(
  writer: Writer,
  gate: Gate,
  prepare: ReturnType<typeof createAuthoredCoursePublication>,
  files: Pick<ReturnType<typeof createStoredText>, 'read'>,
) {
  function required<T>(entity: EntityKind, { table, key, contract }: Row<T>, expected?: unknown) {
    const row = classifyRecord(key, writer.read(table, key), contract)
    if (row.kind !== 'readable') throw dependentRecordError(entity, key, row)
    if (expected !== undefined && !isDeepStrictEqual(row.data, expected))
      throw dependentRecordError(entity, key, damaged)
    return row.data
  }
  return {
    available: gate.available,
    eligible: gate.eligible,
    freeNumber: gate.freeNumber,
    read(courseId: string) {
      if (!courseRecordContract.ownerFromKey(courseId)) return
      const raw = writer.read('courses', courseId)
      if (raw === undefined) return
      const row = classifyRecord(courseId, raw, courseRecordContract)
      if (row.kind !== 'readable') throw dependentRecordError('course', courseId, row)
      return row.data
    },
    async prepare(input: Parameters<typeof prepare>[0], signal: AbortSignal) {
      const prepared = await prepare(input, signal)
      if (!prepared || signal.aborted) return
      const [plan, composition] = authoredCourseRecords(input, prepared)
      required('plan-version', plan, plan.value.data)
      required('composition', composition, composition.value.data)
      const key = `${input.courseId}/${input.stepId}/${String(prepared.stepVersion)}/0`
      const step = required<ReadingRow>('step-version', {
        table: 'step_contents',
        key,
        contract: courseContract('step_contents'),
      })
      const block = 'blocks' in step && step.blocks.length === 1 ? step.blocks[0] : undefined
      if (block?.kind !== 'text' || (await files.read(input.courseId, block.text)) !== input.text)
        throw dependentRecordError('step-version', key, damaged)
      return prepared
    },
  }
}
