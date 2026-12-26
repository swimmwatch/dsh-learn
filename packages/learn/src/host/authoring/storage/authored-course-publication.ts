import assert from 'node:assert/strict'

import {
  courseContract,
  type createAuthoredStepContent,
  type createStoredText,
} from '../../reading/index.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { type AuthoredContent, authoredCourseRecords } from './authored-course-records.ts'

type Writer = ReturnType<typeof createRecordWriter>
type Scope = NonNullable<ReturnType<Writer['requireCourseMutation']>>

function nextVersion(scope: Scope, table: string, owner: string) {
  const inventory = scope.find((entry) => entry.table === table)
  assert(inventory, 'Missing authored version inventory')
  const highest = inventory.records
    .filter(([key]) => key.startsWith(`${owner}/`))
    .reduce((max, [key]) => Math.max(max, Number(key.split('/').at(-1))), 0)
  const next = highest + 1
  assert(Number.isSafeInteger(next), 'Authored version exhausted')
  return next
}

/**
 * Prepares immutable dependents inside the caller's existing course scope; these rows confer no authority.
 * @param writer Guarded native access to the profile.
 * @param files The owned text staging and metadata repository.
 * @param steps The immutable authored step repository.
 * @returns The hidden publication stage for a single authored module, lesson and step.
 */
export function createAuthoredCoursePublication(
  writer: Writer,
  files: Pick<ReturnType<typeof createStoredText>, 'write'>,
  steps: ReturnType<typeof createAuthoredStepContent>,
) {
  return async (input: AuthoredContent, signal: AbortSignal) => {
    if (signal.aborted) return
    const admitted = structuredClone(input)
    const { courseId, plan, stepId, createdAt } = admitted
    const { moduleId, sources } = plan.modules[0]
    const scope = writer.requireCourseMutation(courseId)
    assert(scope, 'Missing authored course inventory')
    const planVersion = nextVersion(scope, 'plan_versions', courseId)
    const compositionNumber = nextVersion(scope, 'compositions', `${courseId}/${moduleId}`)
    const versions = { planVersion, compositionNumber, stepVersion: 1 }
    const candidates = authoredCourseRecords(admitted, versions)
    const stepOwner = courseContract('step_contents').ownerFromKey(`${courseId}/${stepId}/1/0`)
    assert(stepOwner, 'Invalid authored step identity')
    assert([plan.materials, plan.coverage, sources].every((refs) => refs.length === 0))
    for (const { key, value, contract } of candidates) {
      const row = classifyRecord<{ courseId: string }>(key, value, contract)
      assert(row.kind === 'readable', 'Invalid authored course dependents')
    }
    const text = await files.write(courseId, admitted.text, signal).catch((error: unknown) => {
      if (!signal.aborted || error !== signal.reason) throw error
      return undefined
    })
    if (!text) return
    const stepVersion = await steps.prepare({ courseId, stepId, text, createdAt }, signal)
    if (stepVersion === undefined) return
    for (const row of authoredCourseRecords(admitted, { ...versions, stepVersion })) {
      if (!(await writer.write<{ courseId: string }>({ ...row, courseId, signal }))) return
    }
    return { planVersion, moduleId, compositionNumber, stepVersion }
  }
}
