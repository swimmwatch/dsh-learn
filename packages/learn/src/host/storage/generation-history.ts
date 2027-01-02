export { COURSE_FILE_PLACEMENTS as managedFilePlacements } from './course-file-names.ts'

export const indexRetirementGeneration = 15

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

const materialHistory = [
  ...deletionProofHistory,
  {
    ...preMaterialGeneration,
    generation: 8,
    tables: {
      ...preMaterialGeneration.tables,
      materials: 1,
      material_versions: 1,
      processing_results: 1,
    },
  },
] as const

const profileHistory = [
  ...materialHistory,
  {
    ...materialHistory[7],
    generation: 9,
    tables: {
      ...materialHistory[7].tables,
      learner_context: 1,
      practice_choice: 1,
      set_aside_records: 3,
    },
  },
] as const

const gapDecisionHistory = [
  ...profileHistory,
  {
    ...profileHistory[8],
    generation: 10,
    tables: { ...profileHistory[8].tables, gap_decisions: 1 },
  },
] as const

const studiedMarkHistory = [
  ...gapDecisionHistory,
  {
    ...gapDecisionHistory[9],
    generation: 11,
    tables: { ...gapDecisionHistory[9].tables, studied_marks: 1, set_aside_records: 4 },
  },
] as const

const knowledgeBaseHistory = [
  ...studiedMarkHistory,
  {
    ...studiedMarkHistory[10],
    generation: 12,
    tables: {
      ...studiedMarkHistory[10].tables,
      operations: 1,
      processing_parts: 1,
      knowledge_bases: 1,
    },
  },
] as const

const indexRetirementInventory = {
  ...knowledgeBaseHistory[11],
  generation: indexRetirementGeneration,
} as const
const reconciliationInventory = { ...indexRetirementInventory, generation: 16 } as const
export const baseRetirementGeneration = 17
const supersededBaseInventory = {
  ...reconciliationInventory,
  generation: baseRetirementGeneration,
} as const
const panelPreferencesInventory = {
  ...supersededBaseInventory,
  generation: 18,
  tables: { ...supersededBaseInventory.tables, panel_preferences: 1, set_aside_records: 5 },
} as const
const fixtureExerciseInventory = {
  ...panelPreferencesInventory,
  generation: 19,
  tables: { ...panelPreferencesInventory.tables, step_contents: 2, exercise_checks: 1, drafts: 1 },
} as const
const draftPreservationInventory = {
  ...fixtureExerciseInventory,
  generation: 20,
  tables: { ...fixtureExerciseInventory.tables, set_aside_records: 6 },
} as const
const choiceInventory = {
  ...draftPreservationInventory,
  generation: 21,
  tables: {
    ...draftPreservationInventory.tables,
    step_contents: 3,
    exercise_checks: 2,
    drafts: 2,
    condition_variants: 1,
    submissions: 1,
    closed_submissions: 1,
  },
} as const
export const storeGeneration = choiceInventory.generation

export const generationHistory = [
  ...knowledgeBaseHistory,
  // The strict operation shape accepts a canonical restarted closure without new record versions.
  { ...knowledgeBaseHistory[11], generation: 13 },
  // An admitted local portion may record processing before the agent calls the local pair.
  { ...knowledgeBaseHistory[11], generation: 14 },
  // The existing deletion authorities retain attempted and independently settled index effects.
  indexRetirementInventory,
  // Same-base operations can retain immutable source pins without adding a record family.
  reconciliationInventory,
  // A superseded base retains its exact native retirement evidence, not new operation history.
  supersededBaseInventory,
  panelPreferencesInventory,
  fixtureExerciseInventory,
  draftPreservationInventory,
  choiceInventory,
] as const
