import { isDeepStrictEqual } from 'node:util'

import type { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'
import { sampleCourse } from './sample.ts'

type Learn = Pick<DshLearnService, 'publishCourseContent' | 'readAuthoredCourse'>

const expected = {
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
} satisfies Extract<Awaited<ReturnType<Learn['readAuthoredCourse']>>, { kind: 'readable' }>

/**
 * @param ctx The disposable stand's Host context.
 * @param ctx.dshLearn The in-process Learn service.
 */
export async function apply(ctx: { dshLearn: Learn }): Promise<void> {
  const { dshLearn } = ctx
  const { courseId } = sampleCourse
  const current = await dshLearn.readAuthoredCourse(courseId)
  if (current.kind !== 'missing') {
    if (!isDeepStrictEqual(current, expected))
      throw new Error(
        `Disposable sample course does not match the initial publication (${current.kind})`,
      )
    return
  }

  const published = await dshLearn.publishCourseContent(sampleCourse)
  if (published.kind !== 'confirmed' || published.changeNumber !== expected.changeNumber)
    throw new Error(
      `Disposable sample course publication was not confirmed at the initial version (${published.kind})`,
    )
  if (!isDeepStrictEqual(await dshLearn.readAuthoredCourse(courseId), expected))
    throw new Error('Disposable sample course readback does not match the initial publication')
}
