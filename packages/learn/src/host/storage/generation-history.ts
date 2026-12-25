export const storeGeneration = 1

// Learn currently stores file metadata only. Task 60 must supply this inventory from
// its physical file placement rules when it introduces them.
export const managedFilePlacements: readonly string[] = []

// Append a new row when the live inventory changes; never edit a published row.
export const generationHistory = [
  {
    generation: 1,
    tables: {
      courses: 1,
      plan_versions: 1,
      compositions: 1,
      step_contents: 1,
      course_files: 1,
      course_changes: 1,
      last_places: 1,
      set_aside_records: 1,
      store_state: 1,
    },
    filePlacements: [],
    retentionReasons: ['unknown-generation', 'unknown-ownership', 'unreadable-course-record'],
  },
] as const
