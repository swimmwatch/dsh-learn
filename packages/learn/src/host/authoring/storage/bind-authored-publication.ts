import { listStoredCourseIds } from '../../library/index.ts'
import {
  createAuthoredStepContent,
  type createReading,
  createStoredText,
} from '../../reading/index.ts'
import { createGenerationFence } from '../../storage/generation-fence.ts'
import { createRecordWriter } from '../../storage/record-writer.ts'
import { createAuthoredCoursePublication } from './authored-course-publication.ts'
import { checkAuthoredCourse } from './check-authored-course.ts'
import { createCommitAuthoredCourse } from './commit-authored-course.ts'
import { createCoursePublication } from './course-publication.ts'
import { recoverCourseChanges } from './recover-course-changes.ts'

/**
 * @param store The open Learn domain.
 * @param generation The established profile generation.
 * @param directory Proof from the held profile lock.
 * @param snapshots The Host's bound course inventory.
 * @returns Numbered recovery and the guarded adapters for ready authoring.
 */
export function bindAuthoredPublication(
  store: Parameters<typeof recoverCourseChanges>[0],
  generation: Parameters<typeof createGenerationFence>[0],
  directory: Parameters<typeof createStoredText>[0],
  snapshots: Parameters<typeof createReading>[3],
) {
  return {
    steps: {
      2: {
        courses: () => listStoredCourseIds(store),
        recover: (id: string) => recoverCourseChanges(store, generation, id),
      },
    },
    ready(
      eligibility: Parameters<typeof createCoursePublication>[1],
      available: () => boolean,
    ): {
      admission: ReturnType<typeof checkAuthoredCourse>
      commit: ReturnType<typeof createCommitAuthoredCourse>
    } {
      const inventory = snapshots(() => {})
      const writer = createRecordWriter(store, createGenerationFence(generation), (courseId) =>
        inventory.map((reader) => reader.course(courseId)),
      )
      const files = createStoredText(directory, writer)
      const steps = createAuthoredStepContent(writer, files)
      const prepare = createAuthoredCoursePublication(writer, files, steps)
      const gate = createCoursePublication(writer, eligibility, available)
      return {
        admission: checkAuthoredCourse(writer, gate, prepare, files),
        commit: createCommitAuthoredCourse(writer),
      }
    },
  }
}
