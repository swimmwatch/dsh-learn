import assert from 'node:assert/strict'

import {
  type createAuthoredStepContent,
  type createStoredText,
  prepareAuthoredComposition,
} from '../../reading/index.ts'
import { nextVersion } from '../../storage/next-owned-version.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import type { VerifiedPublication } from './authored-course-authority.ts'
import { type AuthoredContent, authoredPlanRow } from './authored-course-records.ts'

type Writer = ReturnType<typeof createRecordWriter>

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
  return async (
    input: AuthoredContent,
    signal: AbortSignal,
    verifyAuthority?: (pointers: VerifiedPublication['prepared']) => void,
  ) => {
    if (signal.aborted) return
    const admitted = structuredClone(input)
    const { courseId, plan, lessonId, stepId, createdAt } = admitted
    const { moduleId, sources, title } = plan.modules[0]
    const scope = writer.requireCourseMutation(courseId)
    assert(scope, 'Missing authored course inventory')
    const planVersion = nextVersion(scope, 'plan_versions', courseId)
    const planRow = authoredPlanRow(admitted, planVersion)
    const composition = prepareAuthoredComposition(writer, scope, {
      planVersion,
      moduleId,
      courseId,
      lessonId,
      stepId,
      title,
      createdAt,
    })
    const pointers = { planVersion, moduleId, compositionNumber: composition.compositionNumber }
    steps.assertIdentity(courseId, stepId)
    assert([plan.materials, plan.coverage, sources].every((refs) => refs.length === 0))
    const { key, value, contract } = planRow
    assert(classifyRecord(key, value, contract).kind === 'readable', 'Invalid authored course plan')
    verifyAuthority?.(pointers)
    const text = await files.write(courseId, admitted.text, signal).catch((error: unknown) => {
      if (!signal.aborted || error !== signal.reason) throw error
      return undefined
    })
    if (!text) return
    const step = await steps.prepare({ courseId, stepId, text, createdAt }, signal)
    if (!step) return
    const { stepVersion } = step
    if (!(await writer.write({ ...planRow, courseId, signal }))) return
    const verifyComposition = await composition.write(stepVersion, signal)
    if (!verifyComposition) return
    return { ...pointers, stepVersion, verifyStep: step.verify, verifyComposition }
  }
}
