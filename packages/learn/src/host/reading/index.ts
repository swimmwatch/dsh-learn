import type { CourseToolInvocation } from '../authoring/index.ts'
import { LastPlaceService } from './service/last-place.ts'
import {
  createMarkStudied,
  type MarkStudiedPorts,
  type MarkStudiedQueue,
} from './service/mark-studied.ts'
import {
  type AgentCourseRequest,
  readAgentCourse,
  type ReadPorts,
} from './service/read-agent-course.ts'
import type { ReadingStorage } from './storage/bind-course-leftovers.ts'
import { createReadingWriter } from './storage/course-writer.ts'
import { createLastPlaceRepository } from './storage/last-place-repository.ts'
import { createLastPlaceTransactions } from './storage/last-place-write.ts'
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
export { bindProgramSnapshot, bindPublishedProgress } from './storage/program-snapshot.ts'
export { bindAuthoredModuleReadback } from './storage/read-authored-module.ts'
export { bindStepSnapshot } from './storage/step-snapshot.ts'
export { createStoredText } from './storage/stored-text.ts'
export { storedText } from './storage/stored-text-schema.ts'

type KnowledgeBaseRead = NonNullable<ReadPorts['readKnowledgeBase']>
type Agent = CourseToolInvocation['agent']

/**
 * @param ports Authoritative course snapshot and current-profile conversation metadata.
 * @param readKnowledgeBase Addressed build history and the current chat's local observation.
 * @returns The course read scoped to the calling Agent's conversation and model provider.
 */
export function bindAgentCourseReader(
  ports: Omit<ReadPorts, 'readKnowledgeBase'>,
  readKnowledgeBase: (
    agent: Agent,
    course: Parameters<KnowledgeBaseRead>[0],
    signal: AbortSignal,
    inScope: boolean,
  ) => ReturnType<KnowledgeBaseRead>,
) {
  return (request: AgentCourseRequest, agent: Agent, signal: AbortSignal, inScope = false) =>
    readAgentCourse(
      request,
      {
        sessionId: agent.session.id,
        chatModelProvider: agent.model.current()?.provider ?? null,
      },
      {
        ...ports,
        readKnowledgeBase: (course) => readKnowledgeBase(agent, course, signal, inScope),
      },
      signal,
    )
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
    bindMarkStudied(
      queue: MarkStudiedQueue,
      eligibility: CourseChangeEligibility,
      ports: Omit<MarkStudiedPorts, 'readMark' | 'put'>,
    ) {
      const { failure, ...writes } = bindStudiedMarkWrite(
        store,
        writer,
        eligibility,
        requiredVersion,
      )
      const mark = createMarkStudied(queue, { ...ports, ...writes })
      return (...args: Parameters<typeof mark>) => mark(...args).catch(failure)
    },
  })
}
