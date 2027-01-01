import type { publishCourseContent } from './service/publish-course-content.ts'
import type { VerifiedPublication } from './storage/authored-course-authority.ts'
import type { bindAuthoredCourseReadback } from './storage/read-authored-course.ts'

export { courseOnboarding } from './agent/course-onboarding.ts'
export { MAX_PROFILE_TEXT } from './model/course-learner-profile.ts'
export { CourseOperationFailure } from './model/course-operation-failure.ts'
export { type LearnerBaseline, PAIRED_EMPTY_FORMAT_SIDE } from './model/learner-fact-conflicts.ts'
export type { SavedCoursePreferences } from './model/learner-preferences.ts'
export type { createCourseLearnerProfile } from './service/course-learner-profile.ts'
export type { createCourseDraft } from './service/create-course-draft.ts'
export type { PreferencesAfterAck, SharedFactAction } from './service/learner-context.ts'
export type { CourseConversationFacts } from './service/link-course-conversation.ts'
export { startDiagnostic } from './service/start-diagnostic.ts'
export { updateDiagnostic } from './service/update-diagnostic.ts'
export { confirmationContract } from './storage/course-agent-records.ts'
export {
  bindCourseChanges,
  bindPlanVersions,
  readPlanVersion,
  readPublishedChanges,
} from './storage/course-inventory.ts'
export { bindDiagnosticWrites } from './storage/diagnostic-writes.ts'
export { parsePlanVersionRecord } from './storage/plan-version-record.ts'
export { sourceRef } from './storage/source-reference.ts'
export type { CourseToolInvocation, PrepareCourseReplyStep } from './tools/course-deletion-reply.ts'
export {
  type bindCourseDiscard,
  type CourseDiscardResult,
  type RetainIndexFrame,
} from './tools/course-deletion-tool.ts'
export type { QualifiedDeletionStore } from './tools/course-index-cleanup.ts'
export { COURSE_INDEX_CLEANUP_NEXT } from './tools/course-index-cleanup.ts'
export type { ReadCourseOpeningMessage } from './tools/course-opening-message.ts'
export type { bindCourseLinkTool, bindCourseUpdateTool } from './tools/course-write-tools.ts'

export interface AuthoredCoursePort {
  publishCourseContent: ReturnType<
    typeof publishCourseContent<
      VerifiedPublication['input'],
      VerifiedPublication['course'],
      VerifiedPublication['prepared']
    >
  >
  readAuthoredCourse(
    courseId: string,
  ): Promise<Awaited<ReturnType<ReturnType<typeof bindAuthoredCourseReadback>>> | undefined>
}
