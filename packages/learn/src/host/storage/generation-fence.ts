import type { createRecordReader } from './record-reader.ts'
import type { StoreGeneration } from './store-state.ts'

export const cleanupReasons = {
  generation: 'unknown-generation',
  ownership: 'unknown-ownership',
  course: 'unreadable-course-record',
} as const

type CourseSnapshot = ReturnType<ReturnType<typeof createRecordReader>['course']>
const hasUnknownOwners = (snapshots: readonly CourseSnapshot[]) =>
  snapshots.some(({ unreadableProfileRecords }) => unreadableProfileRecords.length > 0)

/**
 * @param generation The result of establishing the profile stamp.
 * @returns Policies over the classified snapshots of the affected course, not cleanup actions.
 */
export function createGenerationFence(generation: StoreGeneration) {
  return {
    requiredVersion: generation.kind === 'newer' ? generation.pluginVersion : undefined,
    canMutate(layoutKnown: boolean, owner: string | null, snapshots: readonly CourseSnapshot[]) {
      return (
        generation.kind === 'current' &&
        layoutKnown &&
        owner !== null &&
        !hasUnknownOwners(snapshots) &&
        snapshots.every(({ table, records }) =>
          records.every(
            ([, record]) =>
              record.kind === 'readable' ||
              (table !== 'courses' && record.problem !== 'newer-version'),
          ),
        )
      )
    },
    cleanupBlock(snapshots: readonly CourseSnapshot[]) {
      if (generation.kind !== 'current') return cleanupReasons.generation
      if (hasUnknownOwners(snapshots)) return cleanupReasons.ownership
      if (snapshots.some(({ records }) => records.some(([, row]) => row.kind === 'unreadable')))
        return cleanupReasons.course
      return undefined
    },
  }
}
