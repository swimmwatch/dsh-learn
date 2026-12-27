export { COURSE_FILE_PLACEMENTS as managedFilePlacements } from './course-file-names.ts'

export const storeGeneration = 8

const initialHistory = [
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

// Append a new row when the live inventory changes; never edit a published row.
const ownedFileHistory = [
  ...initialHistory,
  {
    ...initialHistory[0],
    generation: 2,
    filePlacements: [
      'course-files/<course-id>/<file-id>.tmp',
      'course-files/<course-id>/<file-id>.blob',
    ],
  },
] as const

const preservationHistory = [
  ...ownedFileHistory,
  {
    ...ownedFileHistory[1],
    generation: 3,
    tables: { ...ownedFileHistory[1].tables, set_aside_records: 2 },
  },
] as const

const cleanupReceiptHistory = [
  ...preservationHistory,
  {
    ...preservationHistory[2],
    generation: 4,
    filePlacements: [
      ...preservationHistory[2].filePlacements,
      'course-files/<course-id>/<file-id>.cleanup',
    ],
  },
] as const

const diagnosticHistory = [
  ...cleanupReceiptHistory,
  {
    ...cleanupReceiptHistory[3],
    generation: 5,
    tables: { ...cleanupReceiptHistory[3].tables, diagnostics: 1 },
  },
] as const

const agentRecordHistory = [
  ...diagnosticHistory,
  {
    ...diagnosticHistory[4],
    generation: 6,
    tables: {
      ...diagnosticHistory[4].tables,
      conversation_links: 1,
      learner_profiles: 1,
      confirmations: 1,
    },
  },
] as const

const deletionProofHistory = [
  ...agentRecordHistory,
  { ...agentRecordHistory[5], generation: 7 }, // Retain exact ordinary deletion proof and cleanup failures.
] as const

export const preMaterialGeneration = deletionProofHistory[6]

export const generationHistory = [
  ...deletionProofHistory,
  {
    ...preMaterialGeneration,
    generation: storeGeneration,
    tables: {
      ...preMaterialGeneration.tables,
      materials: 1,
      material_versions: 1,
      processing_results: 1,
    },
  },
] as const
