import { isDeepStrictEqual } from 'node:util'

import type { DshLearnService } from '../../../packages/learn/src/host/rpc.ts'
import { RUSSIAN_READING_SAMPLE } from '../../../scripts/stand/layout.ts'
import { sampleReply } from '../../../scripts/stand/sample-course-ipc.ts'
import { notesCourse, pythonCourses, sampleCourse } from './sample.ts'

export type Learn = Pick<DshLearnService, 'publishCourseContent' | 'readAuthoredCourse'>
type Readback = Awaited<ReturnType<Learn['readAuthoredCourse']>>
const sampleCourses = [sampleCourse, notesCourse] as const
type Selection = boolean | typeof RUSSIAN_READING_SAMPLE
function fixtureCourses(selection: Selection) {
  // The named design data need the change command's original map course, but not the other legacy rows.
  if (selection === RUSSIAN_READING_SAMPLE) return [sampleCourse]
  return selection ? [...sampleCourses, ...pythonCourses] : sampleCourses
}

type FixtureCourse = (typeof sampleCourses)[number] | (typeof pythonCourses)[number]
const initialReadback = (course: FixtureCourse) =>
  ({
    kind: 'readable',
    courseId: course.courseId,
    creationKey: course.draft.creationKey,
    changeNumber: 1,
    planVersion: 1,
    moduleIds: course.plan.modules.map(({ moduleId }) => moduleId),
    preparedModules: course.preparedModules.map((module) => ({
      ...module,
      compositionNumber: 1,
      stepVersion: 1,
      presentationRevision: 0,
    })),
  }) satisfies Extract<Readback, { kind: 'readable' }>
const initial = initialReadback(sampleCourse)

const revised = (index: number, original: string) =>
  index === 0
    ? 'Сверьте направление по стрелке севера, затем найдите ближайший перекрёсток.'
    : original
const changedNumber = initial.changeNumber + 1

/**
 * Prove the exact revised sample without treating allocated version numbers as publication evidence.
 * @param current - Readback of the sample's published authority and its dependents.
 * @returns Whether the complete expected change is visible, allowing gaps in allocated plan or content versions.
 */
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

/**
 * @param dshLearn The in-process Learn service owned by the disposable fixture.
 * @param signal The lifetime of this fixture activation.
 * @param selection Whether the legacy run includes its Python courses, or only the shared change target for the named variant.
 * @returns The first sample's state, after exact readback of the entire set.
 */
export async function initializeSample(
  dshLearn: Learn,
  signal: AbortSignal,
  selection: Selection = false,
): Promise<'initial' | 'changed'> {
  signal.throwIfAborted()
  let state: 'initial' | 'changed' = 'initial'
  // Publications are independent. A later start can reuse a course confirmed before an interruption.
  for (const course of fixtureCourses(selection)) {
    const expected = initialReadback(course)
    const current = await dshLearn.readAuthoredCourse(course.courseId)
    signal.throwIfAborted()
    if (isDeepStrictEqual(current, expected)) continue
    if (course === sampleCourse && isChanged(current)) {
      state = 'changed'
      continue
    }
    if (current.kind !== 'missing') {
      throw new Error(
        `Disposable sample course does not match the expected publication (${current.kind})`,
      )
    }
    const published = await dshLearn.publishCourseContent(course, signal)
    signal.throwIfAborted()
    if (published.kind !== 'confirmed' || published.changeNumber !== expected.changeNumber)
      throw new Error(
        `Disposable sample course publication was not confirmed at the initial version (${published.kind})`,
      )
    const stored = await dshLearn.readAuthoredCourse(course.courseId)
    signal.throwIfAborted()
    if (!isDeepStrictEqual(stored, expected))
      throw new Error('Disposable sample course readback does not match the initial publication')
  }
  return state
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
    if (result.kind !== 'confirmed') return sampleReply.refused
    signal.throwIfAborted()
    const stored = await dshLearn.readAuthoredCourse(courseId)
    signal.throwIfAborted()
    if (result.changeNumber !== changedNumber || !isChanged(stored))
      throw new Error('Disposable sample readback did not confirm the changed course')
    return sampleReply.changed
  }
}
