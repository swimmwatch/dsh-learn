import {
  bindAuthoredModuleReadback,
  createAuthoredStepContent,
  createStoredText,
} from '../../reading/index.ts'
import { createGenerationFence } from '../../storage/generation-fence.ts'
import { createRecordWriter } from '../../storage/record-writer.ts'
import { createAuthoredCoursePublication } from './authored-course-publication.ts'
import { checkAuthoredCourse } from './check-authored-course.ts'
import { createCommitAuthoredCourse } from './commit-authored-course.ts'
import { createCoursePublication } from './course-publication.ts'
import { inspectPublicationInventory } from './publication-inventory.ts'
import { bindAuthoredCourseReadback } from './read-authored-course.ts'
import { recoverCourseChanges } from './recover-course-changes.ts'

/**
 * @param store The open Learn domain.
 * @param generation The established profile generation.
 * @param directory Proof from the held profile lock.
 * @returns Numbered recovery and the guarded adapters for ready authoring.
 */
export function bindAuthoredPublication(
  store: Parameters<typeof recoverCourseChanges>[0],
  generation: Parameters<typeof createGenerationFence>[0],
  directory: Parameters<typeof createStoredText>[0],
) {
  return {
    steps: {
      recoverNumberedPublications: {
        courses: () => inspectPublicationInventory(store).courseIds(),
        recover: (id: string) => recoverCourseChanges(store, generation, id),
      },
    },
    ready(
      eligibility: Parameters<typeof createCoursePublication>[1],
      available: () => boolean,
    ): {
      admission: ReturnType<typeof checkAuthoredCourse>
      commit: ReturnType<typeof createCommitAuthoredCourse>
      readAuthoredCourse: ReturnType<typeof bindAuthoredCourseReadback>
      readStoredText: ReturnType<typeof createStoredText>['read']
    } {
      const writer = createRecordWriter(
        store,
        createGenerationFence(generation),
        (courseId) => inspectPublicationInventory(store).course(courseId).scope,
      )
      const files = createStoredText(directory, writer)
      const steps = createAuthoredStepContent(writer, files)
      const prepare = createAuthoredCoursePublication(writer, files, steps)
      const gate = createCoursePublication(writer, eligibility, available)
      const admission = checkAuthoredCourse(writer, gate, prepare)
      const readModule = bindAuthoredModuleReadback(writer.read, (...args) => files.read(...args))
      return {
        admission,
        commit: createCommitAuthoredCourse(writer),
        readStoredText: (...args) => files.read(...args),
        readAuthoredCourse: bindAuthoredCourseReadback(
          (id) => admission.read(id),
          writer.read,
          readModule,
        ),
      }
    },
  }
}
