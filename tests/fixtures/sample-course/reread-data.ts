import type { parseCourseChangeRecord } from '../../../packages/learn/src/host/authoring/storage/course-change-record.ts'
import type { parseCourseRecord } from '../../../packages/learn/src/host/library/storage/course-record.ts'
import type {
  parseMaterialRecord,
  parseMaterialVersionRecord,
} from '../../../packages/learn/src/host/materials/storage/source-records.ts'
import type { parseModuleCompositionRecord } from '../../../packages/learn/src/host/reading/storage/composition-record.ts'
import type { SourceRef } from '../../../packages/learn/src/host/types.ts'
import type { Learn } from './publication.ts'
import { plannedModule, sampleCourse } from './sample.ts'

export const REREAD_COURSE_ID = 'f5b0d12e-bc67-4a81-b800-000000790001'
const moduleId = 'f5b0d12e-bc67-4a81-b800-000000790002'
const lessonId = 'f5b0d12e-bc67-4a81-b800-000000790003'
export const REREAD_STEP_ID = 'f5b0d12e-bc67-4a81-b800-000000790004'
const materialId = 'f5b0d12e-bc67-4a81-b800-000000790005'

export const REREAD_COURSE_TITLE = 'Reread fixture course'
export const REREAD_SOURCE_TITLE = 'Reread fixture source'
export const REREAD_INITIAL_TEXT = 'The confirmed reading fixture edition.'
export const REREAD_NEXT_TEXT = 'The newly published reading fixture edition.'

export const rereadIdentity = {
  courseId: REREAD_COURSE_ID,
  createdAt: '2026-02-25T00:00:00.000Z',
}
const title = 'Reread fixture lesson'
const { preferences } = sampleCourse
const plan = {
  ...sampleCourse.plan,
  courseTexts: { title: REREAD_COURSE_TITLE, shortDescription: null, description: null },
  modules: [plannedModule(moduleId, title, 100)],
}
export const rereadPlan = { ...plan, ...rereadIdentity, planVersion: 1 }

const currentCompositions = [{ moduleId, compositionNumber: 1 }]
export const rereadAuthority = {
  ...rereadIdentity,
  ...plan.courseTexts,
  iconFileId: null,
  origin: { kind: 'created' },
  state: 'active',
  preferences,
  rules: plan.rules,
  currentPlanVersion: 1,
  currentCompositions,
  mainSessionId: null,
  lastPackageVersion: 0,
  changeNumber: 1,
  creationKey: 'disposable-reread-fixture',
  deletion: null,
} satisfies NonNullable<ReturnType<typeof parseCourseRecord>>

const stepSlot = {
  stepId: REREAD_STEP_ID,
  stepVersion: 1,
  presentationRevision: 0,
  checkVersion: null,
  learnerActions: [],
}
export const rereadComposition = {
  ...rereadIdentity,
  moduleId,
  compositionNumber: 1,
  planVersion: 1,
  reason: 'proposed-change',
  operationId: null,
  lessons: [{ lessonId, title, steps: [stepSlot] }],
} satisfies NonNullable<ReturnType<typeof parseModuleCompositionRecord>>

export const rereadInitialChange = {
  ...rereadIdentity,
  changeNumber: 1,
  planVersion: 1,
  compositions: currentCompositions,
  removedModuleIds: [],
  rulesBefore: null,
  rulesAfter: plan.rules,
  regradedSubmissionIds: [],
  acceptedMaterials: [],
  infoChanges: [],
  basis: { kind: 'package-install', operationId: 'f5b0d12e-bc67-4a81-b800-000000790006' },
} satisfies NonNullable<ReturnType<typeof parseCourseChangeRecord>>

export const rereadSource = {
  materialId,
  materialVersion: 1,
  resultNumber: null,
  locator: { kind: 'whole', label: 'Whole source', start: null, end: null },
  fragmentKind: 'verbatim',
} satisfies SourceRef

export const rereadMaterial = {
  courseId: REREAD_COURSE_ID,
  materialId,
  title: REREAD_SOURCE_TITLE,
  kind: 'link',
  addedBy: 'package-author',
  purpose: 'basis',
  storedState: 'recorded',
  packageTransfer: 'allowed',
  packagedState: 'external',
  firstReadVersion: 1,
  acceptedVersions: [],
  sourceLocation: null,
  transcriptOf: null,
  addedAt: rereadIdentity.createdAt,
} satisfies NonNullable<ReturnType<typeof parseMaterialRecord>>

export const rereadMaterialVersion = {
  ...rereadIdentity,
  materialId,
  materialVersion: 1,
  origin: { address: 'https://example.invalid/', readAt: rereadIdentity.createdAt },
  storedState: 'closed',
  checksum: null,
  copyState: 'none',
  copyFileIds: [],
  noCopyReason: 'The reading fixture has no stored copy.',
  volume: null,
  erasedResultNumber: null,
} satisfies NonNullable<ReturnType<typeof parseMaterialVersionRecord>>

/**
 * @returns The next plain-text authored edition, for which the plan carries no source pins.
 */
export function rereadPublication() {
  return {
    courseId: REREAD_COURSE_ID,
    expectedBasis: 1,
    createdAt: new Date().toISOString(),
    plan,
    preferences,
    preparedModules: [{ moduleId, lessonId, stepId: REREAD_STEP_ID, text: REREAD_NEXT_TEXT }],
    basis: {
      kind: 'confirmation',
      confirmationId: 'f5b0d12e-bc67-4a81-b800-000000790008',
      proposalId: 'f5b0d12e-bc67-4a81-b800-000000790009',
    },
  } satisfies Parameters<Learn['publishCourseContent']>[0]
}

/**
 * @param next Whether to prove the second fixture edition instead of the seeded one.
 * @returns The authored authority and immutable edition expected from production readback.
 */
export function rereadReadback(next: boolean) {
  const version = next ? 2 : 1
  return {
    kind: 'readable',
    courseId: REREAD_COURSE_ID,
    creationKey: rereadAuthority.creationKey,
    changeNumber: version,
    planVersion: version,
    moduleIds: [moduleId],
    preparedModules: [
      {
        moduleId,
        lessonId,
        stepId: REREAD_STEP_ID,
        compositionNumber: version,
        stepVersion: version,
        presentationRevision: 0,
        text: next ? REREAD_NEXT_TEXT : REREAD_INITIAL_TEXT,
      },
    ],
  } satisfies Awaited<ReturnType<Learn['readAuthoredCourse']>>
}
