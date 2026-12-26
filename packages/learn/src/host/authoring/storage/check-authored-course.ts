import { isDeepStrictEqual } from 'node:util'

import { bindAuthoredCourseDrafts } from '../../library/index.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { dependentRecordError } from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import type { CoursePublication } from '../service/course-publication-port.ts'
import type { VerifiedPublication } from './authored-course-authority.ts'
import type { createAuthoredCoursePublication } from './authored-course-publication.ts'
import { authoredPlanRow } from './authored-course-records.ts'
import { verifyAuthoredAuthority } from './commit-authored-course.ts'
type Writer = ReturnType<typeof createRecordWriter>
type Admitted = Omit<VerifiedPublication, 'prepared'>
const damaged = { kind: 'unreadable', owner: null, problem: 'damaged' } as const

/**
 * @param writer Guarded native access for this profile opening.
 * @param gate Existing storage readiness, recovery eligibility and higher-number checks.
 * @param prepare Existing owned publication prerequisites.
 * @returns The native admission port for authored course publication.
 */
export function checkAuthoredCourse(
  writer: Writer,
  gate: Pick<CoursePublication, 'available' | 'eligible' | 'freeNumber'>,
  prepare: ReturnType<typeof createAuthoredCoursePublication>,
) {
  return {
    available: gate.available,
    eligible: gate.eligible,
    freeNumber: gate.freeNumber,
    ...bindAuthoredCourseDrafts(writer),
    async prepare(current: Admitted, signal: AbortSignal) {
      const { input } = current
      const prepared = await prepare(input, signal, verifyAuthoredAuthority(current))
      if (!prepared || signal.aborted) return
      const { table, key, contract, value } = authoredPlanRow(input, prepared.planVersion)
      const plan = classifyRecord(key, writer.read(table, key), contract)
      if (plan.kind !== 'readable') throw dependentRecordError('plan-version', key, plan)
      if (!isDeepStrictEqual(plan.data, value.data))
        throw dependentRecordError('plan-version', key, damaged)
      for (const { verifyComposition, verifyStep } of prepared.dependencies) {
        verifyComposition()
        await verifyStep()
      }
      return prepared
    },
  }
}
