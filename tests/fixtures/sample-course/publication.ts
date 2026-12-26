import { isDeepStrictEqual } from 'node:util'

import type { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'
import { sampleReply } from '../../../scripts/stand/sample-course-ipc.ts'
import { sampleCourse } from './sample.ts'

export type Learn = Pick<DshLearnService, 'publishCourseContent' | 'readAuthoredCourse'>
type Readback = Awaited<ReturnType<Learn['readAuthoredCourse']>>

const initial = {
  kind: 'readable',
  courseId: sampleCourse.courseId,
  creationKey: sampleCourse.draft.creationKey,
  changeNumber: 1,
  planVersion: 1,
  moduleIds: sampleCourse.plan.modules.map(({ moduleId }) => moduleId),
  preparedModules: sampleCourse.preparedModules.map((module) => ({
    ...module,
    compositionNumber: 1,
    stepVersion: 1,
    presentationRevision: 0,
  })),
} satisfies Extract<Readback, { kind: 'readable' }>

const revised = (index: number, original: string) =>
  index === 0
    ? 'Сверьте направление по стрелке севера, затем найдите ближайший перекрёсток.'
    : original
const changedNumber = initial.changeNumber + 1

function isChanged(current: Readback): boolean {
  if (current.kind !== 'readable' || current.planVersion <= initial.planVersion) return false
  // An interrupted earlier request can occupy hidden version numbers without publishing.
  if (
    current.preparedModules.some(
      ({ compositionNumber, stepVersion }) => compositionNumber <= 1 || stepVersion <= 1,
    )
  )
    return false
  return isDeepStrictEqual(
    {
      ...current,
      planVersion: 1,
      preparedModules: current.preparedModules.map((module) => ({
        ...module,
        compositionNumber: 1,
        stepVersion: 1,
      })),
    },
    {
      ...initial,
      changeNumber: changedNumber,
      preparedModules: initial.preparedModules.map((module, index) => ({
        ...module,
        text: revised(index, module.text),
      })),
    },
  )
}

/** @param dshLearn The in-process Learn service owned by the disposable fixture. */
export async function initializeSample(dshLearn: Learn): Promise<void> {
  const { courseId } = sampleCourse
  const current = await dshLearn.readAuthoredCourse(courseId)
  if (current.kind !== 'missing') {
    if (!isDeepStrictEqual(current, initial) && !isChanged(current))
      throw new Error(
        `Disposable sample course does not match the initial publication or its change (${current.kind})`,
      )
    return
  }
  const published = await dshLearn.publishCourseContent(sampleCourse)
  if (published.kind !== 'confirmed' || published.changeNumber !== initial.changeNumber)
    throw new Error(
      `Disposable sample course publication was not confirmed at the initial version (${published.kind})`,
    )
  if (!isDeepStrictEqual(await dshLearn.readAuthoredCourse(courseId), initial))
    throw new Error('Disposable sample course readback does not match the initial publication')
}

/**
 * @param dshLearn The only writer; at most one explicit attempt per fixture activation.
 * @returns The command that publishes only the known initial sample.
 */
export function createSampleChange(dshLearn: Learn) {
  let requested = false
  return async (signal: AbortSignal) => {
    if (requested) return sampleReply.alreadyRequested
    requested = true
    if (signal.aborted) return sampleReply.refused
    const { courseId, plan, preferences, preparedModules } = sampleCourse
    const current = await dshLearn.readAuthoredCourse(courseId)
    signal.throwIfAborted()
    if (isChanged(current)) return sampleReply.alreadyChanged
    if (!isDeepStrictEqual(current, initial)) return sampleReply.refused
    const result = await dshLearn.publishCourseContent(
      {
        courseId,
        plan,
        preferences,
        preparedModules: preparedModules.map((module, index) => ({
          ...module,
          text: revised(index, module.text),
        })),
        expectedBasis: initial.changeNumber,
        createdAt: new Date().toISOString(),
        basis: {
          kind: 'confirmation',
          confirmationId: 'f5b0d12e-bc67-4a81-b800-000000000011',
          proposalId: 'f5b0d12e-bc67-4a81-b800-000000000012',
        },
      },
      signal,
    )
    return result.kind === 'confirmed' && result.changeNumber === changedNumber
      ? sampleReply.changed
      : sampleReply.refused
  }
}
