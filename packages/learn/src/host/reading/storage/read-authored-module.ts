import {
  dependentRecordError,
  mismatchedRecord,
  requireDependentRecord,
} from '../../storage/record-read-errors.ts'
import type { createRecordWriter } from '../../storage/record-writer.ts'
import { authoredTextChecksum } from './authored-step-record.ts'
import { courseContract, readModuleComposition } from './course-inventory.ts'
import { stepContentKey } from './step-content-record.ts'
import type { createStoredText } from './stored-text.ts'

const contents = courseContract('step_contents')

const only = <T>(items: readonly T[]) => (items.length === 1 ? items[0] : undefined)

/**
 * @param read Acknowledged reads from the locked course store.
 * @param text Complete text access for that opening.
 * @returns Readback of one authored composition, not a general lesson reader.
 */
export function bindAuthoredModuleReadback(
  read: ReturnType<typeof createRecordWriter>['read'],
  text: ReturnType<typeof createStoredText>['read'],
) {
  return async (
    courseId: string,
    planVersion: number,
    pointer: Parameters<typeof readModuleComposition>[2],
  ) => {
    const { moduleId, compositionNumber } = pointer
    const { key, record } = readModuleComposition(read, courseId, pointer)
    if (record.kind === 'unreadable') throw dependentRecordError('composition', key, record)
    const composition = record.data
    const lesson = only(composition.lessons)
    const step = lesson && only(lesson.steps)
    if (composition.planVersion !== planVersion || !lesson || !step)
      throw mismatchedRecord('composition', key)

    const { stepId, stepVersion, presentationRevision } = step
    const contentKey = stepContentKey(courseId, stepId, stepVersion, presentationRevision)
    const content = requireDependentRecord(
      'step-version',
      contentKey,
      read('step_contents', contentKey),
      contents,
    )
    const block = only(content.blocks)
    if (content.kind !== 'text' || block?.kind !== 'text')
      throw mismatchedRecord('step-version', contentKey)
    const full = await text(courseId, block.text)
    if (authoredTextChecksum(full) !== content.checksum.toLowerCase())
      throw mismatchedRecord('step-version', contentKey)
    return {
      moduleId,
      compositionNumber,
      lessonId: lesson.lessonId,
      stepId,
      stepVersion,
      presentationRevision,
      text: full,
    }
  }
}
