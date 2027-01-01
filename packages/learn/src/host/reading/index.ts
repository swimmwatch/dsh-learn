import type { CourseToolInvocation } from '../authoring/index.ts'
import type { CourseWriteScope } from './service/course-write-scope.ts'
import { LastPlaceService, type SaveLastPlacePorts } from './service/last-place.ts'
import { createMarkStudied, type MarkStudiedPorts } from './service/mark-studied.ts'
import {
  type AgentCourseRequest,
  readAgentCourse,
  type ReadPorts,
} from './service/read-agent-course.ts'
import { createResetDraft, createSaveDraft, type SaveDraftPorts } from './service/save-draft.ts'
import type { bindAgentCourseSnapshot } from './storage/agent-course-snapshot.ts'
import type { ReadingStorage } from './storage/bind-course-leftovers.ts'
import { bindChoiceVariants } from './storage/choice-variants.ts'
import { createReadingWriter, readingWriteFailure } from './storage/course-writer.ts'
import { bindDraftWrite } from './storage/draft-write.ts'
import { createLastPlaceRepository } from './storage/last-place-repository.ts'
import { createLastPlaceTransactions, lastPlaceAdmission } from './storage/last-place-write.ts'
import type { ReadingOpeningFields } from './storage/reading-opening.ts'
import { bindStudiedMarkWrite, type CourseChangeEligibility } from './storage/studied-mark-write.ts'

export { createCourseFileHandler } from './http/course-file.ts'
export type { CourseFileUse } from './model/file-link.ts'
export { COURSE_FILE_PREFIX } from './model/file-link.ts'
export { createProgramService } from './service/program.ts'
export {
  type AgentCourseReadFailure,
  type AgentCourseRequest,
  type AgentCourseSnapshot,
  projectModuleView,
  readAgentCourse,
} from './service/read-agent-course.ts'
export { resetDraftIssues, saveDraftIssues } from './service/save-draft.ts'
export { createStepService, publishedStepAddressIssues, stepRequestIssues } from './service/step.ts'
export { bindAgentCourseSnapshot } from './storage/agent-course-snapshot.ts'
export { prepareAuthoredComposition } from './storage/authored-composition.ts'
export { createAuthoredStepContent } from './storage/authored-step-content.ts'
export { bindCourseFileAccess, fileAccessFailure } from './storage/course-file-access.ts'
export { courseFileKey } from './storage/course-file-record.ts'
export {
  createCourseFileRepository,
  readCourseFileMetadata,
} from './storage/course-file-repository.ts'
export {
  bindLastPlaces,
  bindReadingCourseRecords,
  readModuleComposition,
} from './storage/course-inventory.ts'
export { bindPanelCourseAdmission } from './storage/course-read-facts.ts'
export { readingWriteFailure } from './storage/course-writer.ts'
export { bindProgramSnapshot, bindPublishedProgress } from './storage/program-snapshot.ts'
export { bindAuthoredModuleReadback } from './storage/read-authored-module.ts'
export { bindStepSnapshot } from './storage/step-snapshot.ts'
export { createStoredText } from './storage/stored-text.ts'
export { storedText } from './storage/stored-text-schema.ts'

type KnowledgeBaseRead = NonNullable<ReadPorts['readKnowledgeBase']>
type Agent = CourseToolInvocation['agent']
type SnapshotReader = ReturnType<typeof bindAgentCourseSnapshot>
type CourseOrder = {
  within<T>(
    id: string,
    work: (active: AbortSignal) => Promise<T>,
    signal: AbortSignal,
  ): Promise<T | undefined>
}

/**
 * @param ports Authoritative course snapshot and current-profile conversation metadata.
 * @param readKnowledgeBase Addressed build history and the current chat's local observation.
 * @param queue The existing course order, already held by metadata readback.
 * @returns The course read scoped to the calling Agent's conversation and model provider.
 */
export function bindAgentCourseReader(
  ports: Pick<ReadPorts, 'readConversations'> & { readSnapshot: SnapshotReader },
  readKnowledgeBase: (
    agent: Agent,
    course: Parameters<KnowledgeBaseRead>[0],
    signal: AbortSignal,
  ) => ReturnType<KnowledgeBaseRead>,
  queue: CourseOrder,
) {
  /**
   * @param request The addressed course read.
   * @param agent The live chat receiving the result.
   * @param signal The request and opening lifetime.
   * @param inScope Metadata readback already owns the same course slot.
   * @returns One ordered read, or an immediate refusal of known unsettled authority.
   */
  const read = async (
    request: AgentCourseRequest,
    agent: Agent,
    signal: AbortSignal,
    inScope = false,
  ) => {
    if (!inScope) {
      // Do not wait on a known-unsettled deciding write. A successful preflight grants nothing:
      // the capture below still runs in order, after all prior course work.
      const authority = ports.readSnapshot.readAuthority(request.courseId)
      if (authority.kind === 'storage-unavailable') return authority
    }
    return readAgentCourse(
      request,
      {
        sessionId: agent.session.id,
        chatModelProvider: agent.model.current()?.provider ?? null,
      },
      {
        ...ports,
        ...(inScope ? {} : { within: (work) => queue.within(request.courseId, work, signal) }),
        readKnowledgeBase: (course) => readKnowledgeBase(agent, course, signal),
      },
      signal,
    )
  }
  return Object.assign(read, { readAuthority: ports.readSnapshot.readAuthority })
}

type ReadingOpening = ReadingStorage & ReadingOpeningFields

/**
 * @param storage The current opening and the Host-composed course inventory and log sink.
 * @returns The internal reading workflow for this opening.
 */
export function createReading(storage: ReadingOpening) {
  const { store, generation, logger, bindCourseInventory } = storage
  const { writer, report, requiredVersion } = createReadingWriter(
    store,
    generation,
    (detail) => {
      logger.warn('Private store %o', detail)
    },
    bindCourseInventory,
  )
  const lastPlace = new LastPlaceService(
    createLastPlaceRepository(store, report, requiredVersion),
    createLastPlaceTransactions(writer, logger),
  )
  return Object.assign(lastPlace, {
    bindSaveLastPlace(
      queue: CourseWriteScope,
      eligibility: CourseChangeEligibility,
      ports: Omit<SaveLastPlacePorts, 'requireChange'>,
    ) {
      const requireChange = lastPlaceAdmission(writer, eligibility)
      const save = lastPlace.bindSave(queue, { ...ports, requireChange })
      return (...args: Parameters<typeof save>) => save(...args).catch(readingWriteFailure)
    },
    bindMarkStudied(
      queue: CourseWriteScope,
      eligibility: CourseChangeEligibility,
      ports: Omit<MarkStudiedPorts, 'readMark' | 'put'>,
    ) {
      const writes = bindStudiedMarkWrite(store, writer, eligibility, requiredVersion)
      const mark = createMarkStudied(queue, { ...ports, ...writes })
      return (...args: Parameters<typeof mark>) => mark(...args).catch(readingWriteFailure)
    },
    bindChoiceVariants(eligibility: CourseChangeEligibility) {
      return bindChoiceVariants(store, writer, eligibility, report)
    },
    bindDraftCommands(
      queue: CourseWriteScope,
      eligibility: CourseChangeEligibility,
      ports: Omit<SaveDraftPorts, 'read' | 'put'>,
    ) {
      const writes = bindDraftWrite(store, writer, eligibility, report)
      const save = createSaveDraft(queue, { ...ports, ...writes })
      const reset = createResetDraft(queue, { ...ports, ...writes })
      return {
        saveDraft: (...args: Parameters<typeof save>) => save(...args).catch(readingWriteFailure),
        resetDraft: (...args: Parameters<typeof reset>) =>
          reset(...args).catch(readingWriteFailure),
      }
    },
  })
}
