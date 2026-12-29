import { hasStoredCourse } from '../../library/index.ts'
import { captureUnpublishedMaterials } from '../../materials/index.ts'
import { bindCourseFilePlacement } from '../../storage/course-file-placement.ts'
import {
  courseFileCleanupBlock,
  courseMaterialCleanupBlock,
} from '../../storage/course-file-references.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import type { StoreAssembly } from '../../storage/private-store.ts'
import { readCourseFile } from '../../storage/read-course-file.ts'
import { isCourseHistorySettled } from '../../storage/record-writer.ts'
import { preservation } from '../../storage/set-aside-record.ts'
import type { CaptureLeftovers } from '../../storage/startup-recovery.ts'
import { writeConfirmed } from '../../storage/store-write-errors.ts'
import { courseFileKey } from './course-file-record.ts'
import { readCourseFileMetadata } from './course-file-repository.ts'
import { bindLastPlaces } from './course-inventory.ts'
import { captureCourseLeftoverFiles } from './course-leftover-inventory.ts'
import type { CourseInventory } from './course-writer.ts'
import { removeCourseLeftover } from './remove-course-leftover.ts'
import { continueCourseFileCleanup } from './resume-course-file-cleanup.ts'

export type ReadingStorage = {
  store: Pick<StoreAssembly['store'], 'table'>
  bindCourseInventory: CourseInventory
}
type StageCandidate = IterableElement<ReturnType<typeof captureCourseLeftoverFiles>>
type MaterialRemainder = IterableElement<ReturnType<typeof captureUnpublishedMaterials>>

/**
 * Capture only candidates already proved eligible at startup, then recheck them inside the course
 * queue before removing anything. An unreadable candidate is not an orphan.
 * @param opening Recovery inputs from the same locked profile.
 * @param opening.store Confirmed records used to exclude occupied references.
 * @param opening.scope Holds the directory identity and current mutation queue.
 * @param opening.scope.directory The only private directory eligible for cleanup.
 * @param opening.scope.queue Serializes the deferred cleanup with course operations.
 * @param opening.bindCourseInventory Classifiers for the course's remaining record scope.
 * @returns A capture step that produces deferred, revalidating cleanup jobs.
 */
export const bindCourseLeftovers =
  ({
    store,
    scope: { directory, queue },
    bindCourseInventory,
  }: ReadingStorage & { scope: StoreAssembly['scope'] }): CaptureLeftovers =>
  (eligibility, signal) => {
    const inventory = { tables: nativeDomain.tables, table: store.table.bind(store) }
    const known = (id: string) => hasStoredCourse(store, id)
    const jobs: (() => Promise<unknown>)[] = []
    const staged = new Map<string, StageCandidate>()
    const blockedCourses = new Set<string>()
    for (const candidate of captureCourseLeftoverFiles(directory, known)) {
      const { courseId, fileId } = candidate.file
      staged.set(courseFileKey(courseId, fileId), candidate)
    }

    const courseProof = (courseId: string) => ({
      ownsCandidate: () =>
        !signal.aborted &&
        known(courseId) &&
        eligibility.canChangeCourse(courseId) &&
        isCourseHistorySettled(store, courseId),
      scope: () =>
        [
          ...bindCourseInventory(() => {}),
          bindLastPlaces(store, () => {}),
          preservation.inspect(store.table('set_aside_records'), () => {}),
        ].map((reader) => reader.course(courseId)),
      isLeftover: () => false,
    })

    /**
     * Reuse the identical file/reference gate for ordinary files and a classified material residue.
     * @param candidate An already captured stage pair or resumable receipt, never a new file.
     * @returns Revalidating checks and the existing file-and-metadata removal sequence.
     */
    function inspect(candidate: StageCandidate) {
      const { courseId, fileId } = candidate.file
      const proof = courseProof(courseId)
      const key = courseFileKey(courseId, fileId)
      const rows = inventory.table('course_files')
      const metadata = rows.get(key)
      const check = () => courseFileCleanupBlock(inventory, { fileId, key, metadata }, proof)
      return {
        check,
        checkMaterial(material: MaterialRemainder) {
          return courseFileCleanupBlock(
            inventory,
            { fileId, key, metadata, unpublishedMaterialId: material.materialId },
            { ...proof, isLeftover: material.isLeftover },
          )
        },
        verifyInterrupted: async (data: NonNullable<ReturnType<typeof readCourseFileMetadata>>) =>
          readCourseFile(directory, courseId, bindCourseFilePlacement(directory, data)),
        remove: () => {
          if (metadata === undefined && 'provenance' in candidate)
            return removeCourseLeftover(
              inventory,
              directory,
              { ...candidate, metadata },
              {
                ...proof,
                provenance: candidate.provenance,
              },
            )
          const approval = candidate.receipt
            ? { receipt: candidate.receipt }
            : { authorize: () => candidate.authorize(metadata) }
          return continueCourseFileCleanup(directory, candidate.file, metadata, {
            ...approval,
            check,
            deleteMetadata: () => writeConfirmed(() => rows.delete(key)),
          })
        },
      }
    }

    for (const candidate of staged.values()) {
      const { courseId } = candidate.file
      if (!eligibility.canChangeCourse(courseId)) continue
      try {
        const job = inspect(candidate)
        if (!job.check()) jobs.push(async () => queue.within(courseId, job.remove))
      } catch {
        // An unavailable candidate has no proof for removal.
      }
    }

    /**
     * A material batch needs every file and every reference to be proved before retiring any rows.
     * @param material The captured first-add rows; there may be no associated files at all.
     */
    function bindMaterialJobs(material: MaterialRemainder) {
      const { courseId, materialId } = material
      const placements = material.files.map(({ fileId, role }) => {
        const key = courseFileKey(courseId, fileId)
        const candidate = staged.get(key)
        const data = readCourseFileMetadata(key, inventory.table('course_files').get(key))
        if (!candidate || !('provenance' in candidate) || data?.role !== role) return
        const job = inspect(candidate)
        return { job, data, interrupted: () => candidate.provenance() === 'interrupted' }
      })
      const proved = placements.filter((placement) => placement !== undefined)
      if (proved.length !== placements.length) return
      const materialProof = { ...courseProof(courseId), isLeftover: material.isLeftover }
      const checkReferences =
        proved.length === 0
          ? () => !courseMaterialCleanupBlock(inventory, materialId, materialProof)
          : () =>
              proved.every(({ job, interrupted }) => interrupted() && !job.checkMaterial(material))
      const check = () => material.unchanged() && checkReferences()
      if (!check()) return
      jobs.push(async () =>
        queue.within(courseId, async () => {
          if (blockedCourses.has(courseId) || !check()) return
          try {
            for (const { job, data } of proved) await job.verifyInterrupted(data)
            if (!(await material.retireRows(check))) return
            for (const { job } of proved) await job.remove()
          } catch (error) {
            blockedCourses.add(courseId)
            throw error
          }
        }),
      )
    }
    try {
      for (const material of captureUnpublishedMaterials(store, (courseId) =>
        eligibility.canChangeCourse(courseId),
      )) {
        try {
          bindMaterialJobs(material)
        } catch {
          // Unknown placement cannot turn a reference into an orphan.
        }
      }
    } catch {
      // An unavailable material inventory cannot supply further candidates.
    }
    return Promise.resolve(async () => {
      for (const remove of jobs) await remove().catch(() => undefined)
    })
  }

type IterableElement<T> = T extends Iterable<infer E> ? E : never
