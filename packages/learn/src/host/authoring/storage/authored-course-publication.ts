import assert from 'node:assert/strict'

import {
  type createAuthoredStepContent,
  type createStoredText,
  prepareAuthoredComposition,
} from '../../reading/index.ts'
import { nextVersion } from '../../storage/next-owned-version.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import type { VerifiedPublication } from './authored-course-authority.ts'
import {
  type AuthoredContent,
  authoredPlanRow,
  matchPreparedModules,
} from './authored-course-records.ts'
import { writeAuthoredSteps } from './write-authored-steps.ts'

/**
 * @param writer Guarded native access to the profile.
 * @param files The owned text staging and metadata repository.
 * @param steps The immutable authored step repository.
 * @returns The hidden publication stage for the authored plan and prepared subset.
 */
export function createAuthoredCoursePublication(
  writer: ReturnType<typeof createRecordWriter>,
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
    const { courseId, createdAt } = admitted
    const scope = writer.requireCourseMutation(courseId)
    assert(scope, 'Missing authored course inventory')
    const planVersion = nextVersion(scope, 'plan_versions', courseId)
    const planRow = authoredPlanRow(admitted, planVersion)
    const modules = matchPreparedModules(admitted).map((module) => {
      steps.assertIdentity(courseId, module.stepId)
      const composition = prepareAuthoredComposition(writer, scope, {
        ...module,
        courseId,
        createdAt,
        planVersion,
      })
      return { ...module, composition }
    })
    const compositions = modules.map(({ moduleId, composition }) => ({
      moduleId,
      compositionNumber: composition.compositionNumber,
    }))
    verifyAuthority?.({ planVersion, compositions })
    const stepsWritten = await writeAuthoredSteps(admitted, modules, files, steps, signal)
    if (!stepsWritten) return
    if (!(await writer.write({ ...planRow, courseId, signal }))) return
    const dependencies = []
    for (const { composition, stepVersion, verify } of stepsWritten) {
      const verifyComposition = await composition.write(stepVersion, signal)
      if (!verifyComposition) return
      dependencies.push({ stepVersion, verifyStep: verify, verifyComposition })
    }
    return { planVersion, compositions, dependencies }
  }
}
