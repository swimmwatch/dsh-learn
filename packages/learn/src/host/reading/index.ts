import type { CourseToolInvocation } from '../authoring/index.ts'
import { LastPlaceService } from './service/last-place.ts'
import { type AgentCourseRequest, readAgentCourse } from './service/read-agent-course.ts'
import { createReadingWriter } from './storage/course-writer.ts'
import { createLastPlaceRepository } from './storage/last-place-repository.ts'
import { createLastPlaceTransactions } from './storage/last-place-write.ts'

export { createProgramService } from './service/program.ts'
export {
  type AgentCourseReadFailure,
  type AgentCourseRequest,
  type AgentCourseSnapshot,
  projectModuleView,
  readAgentCourse,
} from './service/read-agent-course.ts'
export { bindAgentCourseSnapshot } from './storage/agent-course-snapshot.ts'
export { prepareAuthoredComposition } from './storage/authored-composition.ts'
export { createAuthoredStepContent } from './storage/authored-step-content.ts'
export { createCourseFileRepository } from './storage/course-file-repository.ts'
export {
  bindLastPlaces,
  bindReadingCourseRecords,
  readModuleComposition,
} from './storage/course-inventory.ts'
export { bindProgramSnapshot } from './storage/program-snapshot.ts'
export { bindAuthoredModuleReadback } from './storage/read-authored-module.ts'
export { createStoredText } from './storage/stored-text.ts'

/**
 * @param ports Authoritative course snapshot and current-profile conversation metadata.
 * @returns The course read scoped to the calling Agent's conversation and model provider.
 */
export function bindAgentCourseReader(ports: Parameters<typeof readAgentCourse>[2]) {
  return (request: AgentCourseRequest, agent: CourseToolInvocation['agent'], signal: AbortSignal) =>
    readAgentCourse(
      request,
      {
        sessionId: agent.session.id,
        chatModelProvider: agent.model.current()?.provider ?? null,
      },
      ports,
      signal,
    )
}

/**
 * @param store The open Learn domain.
 * @param generation The established profile generation.
 * @param logger The private metadata-only log sink.
 * @param snapshots The course inventory bound by Host composition.
 * @returns The internal reading workflow for this opening.
 */
export function createReading(
  store: Parameters<typeof createReadingWriter>[0],
  generation: Parameters<typeof createReadingWriter>[1],
  logger: Required<Parameters<typeof createLastPlaceTransactions>>[1] & {
    warn(format: string, metadata: object): void
  },
  snapshots: Parameters<typeof createReadingWriter>[3],
): LastPlaceService {
  const { writer, report, requiredVersion } = createReadingWriter(
    store,
    generation,
    (detail) => {
      logger.warn('Private store %o', detail)
    },
    snapshots,
  )
  return new LastPlaceService(
    createLastPlaceRepository(store, report, requiredVersion),
    createLastPlaceTransactions(writer, logger),
  )
}
