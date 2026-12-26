import type { courseRecordContract } from '../../library/index.ts'
import type { AuthoredContent } from './authored-course-records.ts'
import type { courseChangeContract } from './course-rename-records.ts'

type Course = NonNullable<ReturnType<typeof courseRecordContract.parse>>
type Change = NonNullable<ReturnType<typeof courseChangeContract.parse>>
export interface VerifiedPublication {
  input: AuthoredContent & {
    preferences: NonNullable<Course['preferences']>
    basis: Extract<Change['basis'], { kind: 'confirmation' }>
  }
  course: Course
  prepared: { planVersion: number; compositions: Course['currentCompositions'] }
  changeNumber: number
}

/**
 * @param verified The current course and its verified, still hidden authored dependents.
 * @returns The specific authored change and its deciding authority.
 */
export function authoredAuthority(verified: VerifiedPublication) {
  const { input, course, prepared, changeNumber } = verified
  const { courseId, createdAt, plan, basis } = input
  const { planVersion, compositions } = prepared
  const currentModules = new Set(compositions.map(({ moduleId }) => moduleId))
  const first = course.state === 'draft'
  const texts = first ? plan.courseTexts : null
  const preferences = course.preferences ?? input.preferences
  const infoChanges: Change['infoChanges'] = first
    ? [{ field: 'preferences', value: preferences }]
    : []
  if (texts)
    infoChanges.push(
      { field: 'title', value: texts.title },
      { field: 'short-description', value: texts.shortDescription },
      { field: 'description', value: texts.description },
    )
  const change: Change = {
    courseId,
    changeNumber,
    planVersion,
    compositions,
    removedModuleIds: course.currentCompositions
      .map((entry) => entry.moduleId)
      .filter((id) => !currentModules.has(id)),
    rulesBefore: course.rules,
    rulesAfter: plan.rules,
    regradedSubmissionIds: [],
    acceptedMaterials: [],
    infoChanges,
    basis,
    createdAt,
  }
  const next: Course = {
    ...course,
    ...texts,
    state: 'active',
    deletion: null,
    currentPlanVersion: planVersion,
    currentCompositions: compositions,
    preferences,
    rules: plan.rules,
    changeNumber,
  }
  return { change, course: next }
}
