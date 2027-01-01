import assert from 'node:assert/strict'

import type { apply as applySqlite } from '@deepseek-ai/dsh-storage-sqlite'
import type { PeerScope } from '@deepseek-ai/dsh-typert-protocol'

import {
  type AuthoredCoursePort,
  bindDiagnosticWrites,
  CourseOperationFailure,
  readPlanVersion,
  startDiagnostic,
  updateDiagnostic,
} from './authoring/index.ts'
import { createCourseLearnerProfile } from './authoring/service/course-learner-profile.ts'
import { createCourseDraft } from './authoring/service/create-course-draft.ts'
import { decideCourseDeletion } from './authoring/service/decide-course-deletion.ts'
import {
  type ArchiveCourseConversation,
  finishCourseDeletion,
  finishPreMaterialDeletions,
} from './authoring/service/finish-course-deletion.ts'
import { createLearnerContext } from './authoring/service/learner-context.ts'
import { linkCourseConversation } from './authoring/service/link-course-conversation.ts'
import { publishCourseContent } from './authoring/service/publish-course-content.ts'
import { updateCourse } from './authoring/service/update-course.ts'
import { bindAuthoredPublication } from './authoring/storage/bind-authored-publication.ts'
import { bindCourseDeletionCleanup } from './authoring/storage/cleanup-course-deletion.ts'
import { bindCourseAgentRecords } from './authoring/storage/course-agent-records.ts'
import {
  bindCourseConversationLinks,
  bindCourseLinkFacts,
} from './authoring/storage/course-conversation-links.ts'
import { bindCourseDeletionDecision } from './authoring/storage/course-deletion-decision.ts'
import { bindCourseDeletionStatus } from './authoring/storage/course-deletion-status.ts'
import { bindCourseDraftWrites } from './authoring/storage/course-draft-writes.ts'
import {
  activeCourseIndexWork,
  bindCourseIndexProvenance,
} from './authoring/storage/course-index-provenance.ts'
import { bindCourseLearnerRecords } from './authoring/storage/course-learner-profile.ts'
import { bindCourseUpdate, readSavedDraftPreferences } from './authoring/storage/course-update.ts'
import { bindDraftLearnerFacts } from './authoring/storage/draft-learner-facts.ts'
import { bindLearnerContext } from './authoring/storage/learner-context-record.ts'
import { bindPriorDeletions } from './authoring/storage/pre-material-deletions.ts'
import {
  bindPublicationCourseRecords,
  inspectPublicationInventory,
} from './authoring/storage/publication-inventory.ts'
import {
  bindNativeCourseConversations,
  describeCourseDeletion,
} from './authoring/tools/course-conversation-facts.ts'
import {
  type CourseDeletionReplies,
  registerCourseDeletionReplies,
} from './authoring/tools/course-deletion-reply.ts'
import { bindCourseDiscard } from './authoring/tools/course-deletion-tool.ts'
import { bindCourseIndexCleanup } from './authoring/tools/course-index-cleanup.ts'
import { registerCourseOpeningMessages } from './authoring/tools/course-opening-message.ts'
import { bindCourseLinkTool, bindCourseUpdateTool } from './authoring/tools/course-write-tools.ts'
import { LIBRARY_CHANGES, LibraryChanges } from './library/events/index.ts'
import {
  bindAgentCourseListSnapshot,
  bindCourseSnapshots,
  bindDiagnosticHistorySnapshot,
  bindSavedCoursePreferences,
  createLibraryService,
  readDiagnosticHistory,
} from './library/index.ts'
import { CourseToolError } from './library/tools/course-tool-error.ts'
import { bindCourseToolOperations } from './library/tools/course-tool-operations.ts'
import {
  type CourseOperations,
  type CourseToolCaller,
  registerCourseTools,
} from './library/tools/register-course-tools.ts'
import {
  bindBuildExecutors,
  bindInterruptedKnowledgeBases,
  bindKnowledgeBaseRecords,
  bindMaterialChatSnapshots,
  bindMaterialGapPublication,
  bindMaterialListSnapshot,
  bindMaterialOperations,
  bindMaterialPublication,
  bindMaterialSearchSnapshot,
  bindMaterialUpdate,
  bindReadBuildOperations,
  bindSourceSnapshot,
  bindStopKnowledgeBase,
  createSourceService,
  LOCAL_SEARCH_OBSERVATION,
  type LocalSearchObservationSource,
  type MaterialOperations,
  qdrantVectorStore,
  readConfirmedMaterialGapDecisions,
  registerLocalSearchCommands,
  scopeKnowledgeBaseOperationReads,
} from './materials/index.ts'
import {
  bindChoiceSubmissionAccess,
  createChoiceSubmissions,
  createPracticeChoice,
  isPendingChoice,
  type PendingChoiceSubmission,
  readChoiceSubmissions,
  resolveSubmissionIssues,
} from './practice/index.ts'
import { bindPracticeChoice } from './practice/storage/practice-choice-record.ts'
import {
  bindAgentCourseReader,
  bindAgentCourseSnapshot,
  bindCourseFileAccess,
  bindPanelCourseAdmission,
  bindProgramSnapshot,
  bindPublishedProgress,
  bindStepSnapshot,
  COURSE_FILE_PREFIX,
  createCourseFileHandler,
  createProgramService,
  createReading,
  createStepService,
  type createStoredText,
  fileAccessFailure,
  publishedStepAddressIssues,
  readingWriteFailure,
  readModuleComposition,
  resetDraftIssues,
  saveDraftIssues,
  stepRequestIssues,
} from './reading/index.ts'
import {
  bindCourseLeftovers,
  type ReadingStorage,
} from './reading/storage/bind-course-leftovers.ts'
import {
  bindCourseDeletionFileRemoval,
  bindCourseDeletionFiles,
} from './reading/storage/course-deletion-files.ts'
import { DshLearnService } from './rpc.ts'
import { type BundleInventory, readSidebarAvailability } from './sidebar-availability.ts'
import { createGenerationFence } from './storage/generation-fence.ts'
import { bindPanelPreferences, panelPreferenceUpdateIssues } from './storage/panel-preferences.ts'
import { activatePrivateStore, type Assemble, type StoreAssembly } from './storage/private-store.ts'
import { STORE_OPEN } from './storage/profile-store-lock.ts'
import { attemptProfileStore } from './storage/profile-store-startup.ts'
import { createRecordWriter, isRecordPutSettled } from './storage/record-writer.ts'
import type { CourseChangeEligibility } from './storage/startup-recovery.ts'
import { storageUnavailable, StoreError } from './storage/store-error.ts'
import { STORE_READINESS, StoreReadiness } from './storage/store-readiness.ts'
import { isUnknownWriteFailure } from './storage/store-write-errors.ts'
import { openCourseFile } from './storage/stream-course-file.ts'
import type {
  FileLink,
  GetResumeTargetRequest,
  GetSourceRequest,
  GetStepRequest,
  SourceChip,
} from './types.ts'

type Context = Parameters<typeof applySqlite>[0]
// The optional public rc.4 WebServer registration port; no runtime WebServer dependency.
type WebServer = {
  register(route: {
    kind: 'prefix'
    path: string
    auth: 'required'
    resource(request: Request, peer?: PeerScope): Promise<Response>
  }): () => void
}
type ReadyStore = AuthoredCoursePort &
  Pick<ReturnType<typeof createChoiceSubmissions>, 'submitAnswer' | 'resolveSubmission'> &
  ReturnType<typeof bindPublishedReads> &
  ReturnType<ReturnType<typeof createReading>['bindDraftCommands']> &
  ReturnType<typeof bindCourseSnapshots> & {
    readProgramSnapshot: ReturnType<typeof bindProgramSnapshot>
    replace: ReturnType<typeof createReading>['replace']
    markStudied: ReturnType<ReturnType<typeof createReading>['bindMarkStudied']>
    saveLastPlace: ReturnType<ReturnType<typeof createReading>['bindSaveLastPlace']>
    getPanelPreferences: (
      signal?: AbortSignal,
    ) => ReturnType<ReturnType<typeof bindPanelPreferences>['get']>
    savePanelPreferences: (
      request: Parameters<ReturnType<typeof bindPanelPreferences>['save']>[0],
      signal?: AbortSignal,
    ) => ReturnType<ReturnType<typeof bindPanelPreferences>['save']>
    agent: CourseOperations
    indexCleanup: ReturnType<typeof bindCourseIndexCleanup>
    material: MaterialOperations
  }
export const name = 'dsh-learn'

// In-process Cordis observers only; this is not a Remote stream or a journal.
const coursePublicationConfirmed = Symbol.for('dsh-learn/course-publication-confirmed')

function bindFileOpener(
  directory: StoreAssembly['scope']['directory'],
  queue: StoreAssembly['scope']['queue'],
) {
  return (file: Parameters<typeof openCourseFile>[2], signal: AbortSignal) => {
    const active = AbortSignal.any([queue.signal, signal])
    const open = async () => {
      const body = await openCourseFile(directory, file.courseId, file, active)
      if (active.aborted) {
        await body.dispose()
        active.throwIfAborted()
      }
      void queue.trackRead(body.closed)
      return body
    }
    return queue.trackRead(open())
  }
}

/**
 * Link issuance and download share file access rules, but download rechecks current confirmed use
 * in the store opening that serves it. A closing opening cannot return a successful step or source
 * read to its caller.
 * @param store Opening that owns the confirmed content records.
 * @param report Metadata-only diagnostics for broken dependent records.
 * @param readers Owners of the plan and composition record formats.
 * @param readText Reads stored text within that opening.
 * @param scope The directory and read queue of the same opening.
 * @param scope.directory Proof of the private directory's identity.
 * @param scope.queue Bounds reads and file reopening to the current lifetime.
 * @param readPending Acknowledged deletion state that can override readable content.
 * @param variants Existing exercise storage for recorded conditions, under the same queue.
 * @returns Step, source and file reads bound to one store lifetime.
 */
function bindPublishedReads(
  store: StoreAssembly['store'],
  report: Parameters<typeof bindStepSnapshot>[1],
  readers: Parameters<typeof bindStepSnapshot>[2],
  readText: ReturnType<typeof createStoredText>['read'],
  { directory, queue }: StoreAssembly['scope'],
  readPending: NonNullable<Parameters<typeof bindStepSnapshot>[4]>,
  variants: NonNullable<Parameters<typeof bindStepSnapshot>[5]>,
) {
  const steps = bindStepSnapshot(store, report, readers, readText, readPending, variants)
  const materials = bindSourceSnapshot(store, report, directory)
  const files = bindCourseFileAccess(
    store,
    report,
    directory,
    bindFileOpener(directory, queue),
    (file) =>
      file.role === 'step-media'
        ? steps.readStructuredImageUse(file.courseId, file.fileId)
        : materials.readMaterialFileUse(file),
    readPending,
  )
  const sources = createSourceService({
    ...materials,
    findPublishedSource: steps.findPublishedSource,
    readCopyFile: (basis, fileId, signal) => files.readCopy(basis.courseId, fileId, signal),
  })
  const reading = createStepService<SourceChip, FileLink>({
    read: steps.readStep,
    projectFile: (courseId, fileId) => files.projectImage(courseId, fileId),
    projectSource: (...args) => sources.projectSourceChip(...args),
  })
  async function within<T>(
    courseId: string,
    operation: (signal: AbortSignal) => Promise<T>,
    signal?: AbortSignal,
  ) {
    try {
      const value = await queue.within(courseId, operation, signal)
      signal?.throwIfAborted()
      queue.signal.throwIfAborted()
      assert(value !== undefined, 'Active course read did not return an outcome')
      return value
    } catch (error) {
      signal?.throwIfAborted()
      if (queue.signal.aborted) return { kind: 'storage-unavailable', reason: 'not-open' } as const
      return readingWriteFailure(error)
    }
  }
  return {
    courseFiles: {
      kind: 'ready' as const,
      opening: queue.signal,
      readCourse(courseId: string) {
        if (queue.signal.aborted) throw storageUnavailable('not-open', 'Course opening closed')
        return files.readCourse(courseId)
      },
    },
    getStep: (request: GetStepRequest, signal?: AbortSignal) =>
      within(request.courseId, (active) => reading.getStep(request, active), signal),
    getResumeTarget: (request: GetResumeTargetRequest, signal?: AbortSignal) =>
      within(request.courseId, (active) => steps.readResumeTarget(request, active), signal),
    getSource: (request: GetSourceRequest, signal?: AbortSignal) =>
      within(request.courseId, (active) => sources.getSource(request, active), signal),
    readStudiedSubject: steps.readStudiedSubject,
    readDraftSubject: steps.readDraftSubject,
    readChoiceSubject: steps.readChoiceSubject,
  }
}

const courseDeletionEffects = (
  archiveConversation: ArchiveCourseConversation,
  clearLastSelectionIf: ReturnType<typeof bindPanelPreferences>['clearLastSelectionIf'] = () =>
    Promise.resolve(),
) => ({
  // The legacy inventory has no local build attempts or persisted panel selection.
  stopCourseWork: () => Promise.resolve(),
  clearLastSelectionIf,
  archiveConversation,
})

/**
 * Share deletion status and the opening's queue between agent reads, writes and recovery.
 * Expose pending decisions to readers before they can treat a still-present row as available.
 * @param ctx - Native context for conversation facts and live-agent lookup.
 * @param changes - Publisher for confirmed library invalidation.
 * @param afterReply - Handoff for cleanup that must follow the tool reply.
 * @param opening - Native opening-message and execution-turn correlation.
 * @param store - Records of the same private opening used by recovery.
 * @param generation - Fence for writes in this opening.
 * @param report - Sink for bounded record diagnostics.
 * @param scope - Managed placement and lifetime of the private opening.
 * @param scope.directory - Course-file placement used by deletion proof and removal.
 * @param scope.queue - Course ordering and cancellation shared by the composed operations.
 * @returns Deletion status, recovery and an agent facade bound after admission is known.
 */
function composeCourseAgent(
  ctx: Context,
  changes: LibraryChanges,
  afterReply: CourseDeletionReplies,
  opening: ReturnType<typeof registerCourseOpeningMessages>,
  store: StoreAssembly['store'],
  generation: StoreAssembly['generation'],
  report: Parameters<typeof bindCourseSnapshots>[1],
  { directory, queue }: StoreAssembly['scope'],
) {
  const native = bindNativeCourseConversations(ctx)
  const capture = bindCourseDeletionFiles(directory)
  const remove = bindCourseDeletionFileRemoval(directory)
  const { readPinnedFragments } = bindSourceSnapshot(store, report, directory)
  const vectorStore = qdrantVectorStore()
  const indexCleanup: ReturnType<typeof bindCourseIndexCleanup> = bindCourseIndexCleanup({
    vectorStore,
    scope: (id) => cleanup.indexScope(id),
    change: (...args) => cleanup.changeIndexRetirement(...args),
    readPoint: (target, signal) => readIndexPoint(target, signal),
    resume: (id) => finish.recover(queue.signal, id),
  })
  const cleanup = bindCourseDeletionCleanup(store, queue, capture, remove)
  const status = bindCourseDeletionStatus(cleanup)
  const fence = createGenerationFence(generation)
  const preferences = bindPanelPreferences(store, fence, queue, report, () => {
    changes.publish({ topic: 'preferences' })
  })
  const writer = createRecordWriter(
    store,
    fence,
    (courseId) => inspectPublicationInventory(store).course(courseId).scope,
  )
  // Before the ready facade exists, this publication owns only technical recovery.
  let materialEligibility: CourseChangeEligibility | undefined
  const canChangeMaterial = (id: string) => materialEligibility?.canChangeCourse(id) === true
  const materialPublication = bindMaterialPublication(
    store,
    writer,
    directory,
    queue,
    canChangeMaterial,
  )
  const { requireSettled: requireTranscriptSettled } = materialPublication.transcripts
  const buildRecords = bindKnowledgeBaseRecords(store, writer, {
    pending: status.readPending,
    canChange: canChangeMaterial,
  })
  const buildPorts = { ...buildRecords, within: queue.within.bind(queue) }
  const execution = bindBuildExecutors(buildPorts, requireTranscriptSettled, queue.signal)
  const readIndexPoint = bindCourseIndexProvenance(
    buildRecords.read,
    readPinnedFragments,
    execution.deletionQuiescent,
  )
  const buildReads = scopeKnowledgeBaseOperationReads(buildRecords, {
    generation,
    executionReadable: execution.readable,
    requireTranscriptSettled,
  })
  const materialList = bindMaterialListSnapshot(store, (opening, id) => {
    requireTranscriptSettled(id)
    return readConfirmedMaterialGapDecisions(opening, id)
  })
  const learnerContext = bindLearnerContext(store, fence, report)
  learnerContext.read()
  const choice = bindPracticeChoice(store, fence, report)
  choice.read()
  const practice = createPracticeChoice(choice, queue.withinProfile, () => {
    changes.publish({ topic: 'practice' })
  })
  const { readLinks, hasCourseLink, otherCourseTitles } = bindCourseLinkFacts(
    store,
    report,
    status.readPending,
  )
  const finish = finishCourseDeletion(cleanup, {
    ...courseDeletionEffects(native.archive, preferences.clearLastSelectionIf),
    stopCourseWork(id) {
      execution.retireDeletingCourse(id)
      return Promise.resolve()
    },
  })
  const deciding = bindCourseDeletionDecision(
    store,
    capture,
    queue,
    writer,
    status.noteUnknownDecision,
  )
  const decide = decideCourseDeletion(
    { ...deciding, read: status.read },
    describeCourseDeletion(native, otherCourseTitles, (id) =>
      activeCourseIndexWork(buildRecords.read, id),
    ),
  )
  // Storage outlives tool registration and does not require the Agent registry.
  const isLive = (agent: CourseToolCaller['agent']) =>
    ctx.get('agents')?.get(agent.session.id) === agent
  const discard = bindCourseDiscard({
    decide,
    finish: (ack) => finish.live(ack),
    afterReply,
    checkLive: isLive,
    confirmed: changes.courseRemoved,
    prepareIndex: indexCleanup.prepare,
    signal: queue.signal,
  })
  return {
    status,
    writer,
    preferences,
    indexCleanup,
    recover: finish.recover,
    recoverMaterial: materialPublication.transcripts.recover,
    recoverBuilds: bindInterruptedKnowledgeBases(buildPorts, requireTranscriptSettled),
    /**
     * @param eligibility The write admission settled for this same opening.
     * @returns The operations using the opening's shared transcript and decision gates.
     */
    material: (eligibility: CourseChangeEligibility) => {
      materialEligibility = eligibility
      const { readGaps, text } = bindMaterialChatSnapshots(
        store,
        queue,
        readPinnedFragments,
        requireTranscriptSettled,
      )
      const search = bindMaterialSearchSnapshot(
        store,
        queue,
        readPinnedFragments,
        requireTranscriptSettled,
        status.readPending,
      )
      return bindMaterialOperations({
        vectorStore,
        publication: materialPublication,
        update: bindMaterialUpdate(writer, queue, canChangeMaterial, materialPublication),
        list: materialList,
        text,
        search,
        build: { ...buildPorts, eligible: search.inScope },
        previewHistory: (id) => buildReads.admitRead(id)(),
        captureTurn: opening.captureTurn,
        execution,
        localSearchObservation: () =>
          ctx.get(LOCAL_SEARCH_OBSERVATION) as LocalSearchObservationSource | undefined,
        requireTranscriptSettled,
        gaps: (callId) =>
          bindMaterialGapPublication(store, writer, queue, {
            callId,
            canChangeCourse: canChangeMaterial,
            requireTranscriptSettled,
            read: readGaps,
          }),
        isLive,
        lifetime: queue.signal,
      })
    },
    /**
     * Reuse one opening's conversation gate for reads, link changes and tool restoration;
     * otherwise a visible but unacknowledged draft could restore tool access too soon.
     * @param eligibility Course-write permissions settled by startup recovery.
     * @param materials The same opening's material read and build facts.
     * @returns The agent operations for this ready store opening.
     */
    operations: (
      eligibility: CourseChangeEligibility,
      materials: ReturnType<typeof bindMaterialOperations>,
    ) => {
      const metadata = bindCourseUpdate(writer, directory, eligibility, queue, status.readPending)
      const links = bindCourseConversationLinks(store, writer, queue, {
        readPending: status.readPending,
        canChangeCourse: (id) => eligibility.canChangeCourse(id),
      })
      const listReaders = {
        plan: readPlanVersion,
        composition: readModuleComposition,
        agentRecords: bindCourseAgentRecords,
        pendingDeletionCourseIds: () =>
          new Set([...status.capturePendingIds(), ...links.captureUnconfirmedCourseIds()]),
      }
      const list = bindAgentCourseListSnapshot(store, report, {
        ...listReaders,
        readProgress: bindPublishedProgress(store),
        learnerContextDiagnostic: () => learnerContext.diagnostic(),
      })
      const context = createLearnerContext(
        learnerContext,
        queue.withinProfile,
        bindSavedCoursePreferences(store, report, listReaders, {
          pendingIds: listReaders.pendingDeletionCourseIds,
          courseSettled: (id) => isRecordPutSettled(store, 'courses', id),
          draftPreferences: (id) => {
            if (isRecordPutSettled(store, 'learner_profiles', id))
              return readSavedDraftPreferences(writer, id)
          },
        }),
      )
      const learner = createCourseLearnerProfile(
        bindCourseLearnerRecords(
          store,
          writer,
          status.readPending,
          (id) => eligibility.canChangeCourse(id),
          (course) => metadata.prepareCourse(course),
        ),
        queue,
        context,
        {
          admit: (id, number) => {
            metadata.admit(id, number)
          },
          confirmed: changes.courseUpdated,
        },
      )
      const update = updateCourse(metadata, queue, learner.readSharedDetail)
      const detail = bindAgentCourseReader(
        {
          readSnapshot: bindAgentCourseSnapshot(store, {
            readLinks,
            readPendingDeletion: status.readPending,
            captureUnconfirmedCourseIds: links.captureUnconfirmedCourseIds,
            readDraftFacts: bindDraftLearnerFacts(
              { get: (id) => writer.read('learner_profiles', id) },
              () => learnerContext.read('draft-learner-facts'),
            ),
            readDraftMaterials: (id) => {
              const snapshot = materialList(id)
              return snapshot.kind === 'storage-unavailable'
                ? { kind: 'unreadable', reason: 'record-damaged' }
                : snapshot
            },
          }),
          readConversations: native.read,
        },
        async (...args) => {
          try {
            return await materials.courseBuilds(...args)
          } catch (error) {
            if (!(error instanceof StoreError)) throw error
            return 'unreadable'
          }
        },
        queue,
      )
      const link = linkCourseConversation(links, native.read)
      const readDiagnosticSnapshot = bindDiagnosticHistorySnapshot(
        store,
        report,
        status.readPending,
      )
      const diagnosticWrites = bindDiagnosticWrites({
        store,
        writer,
        queue,
        readPending: status.readPending,
        readMaterials: materialList,
        report,
      })
      return bindCourseToolOperations({
        startDiagnostic: startDiagnostic(diagnosticWrites),
        updateDiagnostic: updateDiagnostic(diagnosticWrites),
        list,
        detail,
        diagnostic: (courseId) => readDiagnosticHistory(readDiagnosticSnapshot, courseId),
        buildOperations: bindReadBuildOperations(buildReads),
        stopBuild: bindStopKnowledgeBase(buildPorts, requireTranscriptSettled, execution.retire),
        create: createCourseDraft(bindCourseDraftWrites(store, writer, links, status)),
        readOpening: opening.read,
        readConversations: native.read,
        update: bindCourseUpdateTool(
          update,
          (request, agent, signal) => detail(request, agent, signal, true),
          changes.courseUpdated,
        ),
        link: bindCourseLinkTool(link),
        discard,
        practice,
        learnerContext: learner,
        hasCourseLink: (id) => hasCourseLink(id, links.captureUnconfirmedCourseIds),
        isLive,
        lifetime: queue.signal,
      })
    },
  }
}

/**
 * Feed the same deletion status into publication recovery and leftover capture. Otherwise
 * a pending deletion could be mistaken for an ordinary publication or leftover cleanup candidate.
 * @param ctx - Native context used by the assembled service.
 * @param changes - Publisher for confirmed library changes.
 * @param afterReply - Deferred deletion handoff shared with the tools.
 * @param opening - Native opening-message and execution-turn correlation.
 * @returns An assembler whose recovery and ready service describe one private opening.
 */
const assembleStore =
  (
    ctx: Context,
    changes: LibraryChanges,
    afterReply: CourseDeletionReplies,
    opening: ReturnType<typeof registerCourseOpeningMessages>,
  ): Assemble =>
  (store, generation, logger, scope) => {
    const { directory, queue } = scope
    const readingStorage: ReadingStorage = {
      store,
      bindCourseInventory: (diagnose) => [...bindPublicationCourseRecords(store, diagnose)],
    }
    const authored = bindAuthoredPublication(store, generation, directory)
    const report: Parameters<typeof bindCourseSnapshots>[1] = ({ table, problem }) => {
      logger.warn('Private store %o', { table, problem })
    }
    const {
      status,
      writer,
      preferences,
      indexCleanup,
      recover,
      recoverMaterial,
      recoverBuilds,
      operations,
      material,
    } = composeCourseAgent(ctx, changes, afterReply, opening, store, generation, report, scope)
    const { readPending, allowChanges } = status
    const publication = authored.steps.recoverNumberedPublications
    const captureLeftovers = bindCourseLeftovers({ ...readingStorage, scope })
    let unresolvedChoices: PendingChoiceSubmission[] = []
    return {
      steps: {
        resumeDeletions: recover,
        recoverNumberedPublications: {
          ...publication,
          courses: status.bindRecoveryCourses(publication.courses),
        },
        finishTechnicalWrites: recoverMaterial,
        stopInterruptedOperations: recoverBuilds,
        captureUnresolvedSubmissions(signal) {
          signal.throwIfAborted()
          unresolvedChoices = readChoiceSubmissions(store).flatMap((record) =>
            record.kind === 'readable' && isPendingChoice(record.data) ? [record.data] : [],
          )
          return Promise.resolve()
        },
        captureLeftovers: (eligibility, signal) =>
          captureLeftovers(allowChanges(eligibility), signal),
      },
      /**
       * Bind the write services only after recovery supplies eligibility for this opening.
       * @param eligibility Recovered per-course readiness, further fenced by deletion state.
       * @returns The ready facade, with publication observers outside the deciding write.
       */
      service(eligibility) {
        const reading = createReading({ ...readingStorage, generation, logger })
        const readers = {
          plan: readPlanVersion,
          composition: readModuleComposition,
          readProgress: bindPublishedProgress(store),
        }
        const courses = bindCourseSnapshots(store, report, readers, {
          listPendingCourseIds: status.capturePendingIds,
          readPendingCourseDeletion: readPending,
        })
        const readPanelCourse = bindPanelCourseAdmission(store, report, readers, readPending)
        const readProgramSnapshot = bindProgramSnapshot(store, report, readers, readPending)
        const available = () => !queue.signal.aborted
        const guarded = allowChanges(eligibility)
        const { admission, commit, readAuthoredCourse, readStoredText } = authored.ready(
          guarded,
          available,
        )
        const variants = reading.bindChoiceVariants(guarded)
        const published = bindPublishedReads(
          store,
          report,
          readers,
          readStoredText,
          scope,
          readPending,
          variants,
        )
        const studiedProgram = createProgramService(readProgramSnapshot)
        const submission = createChoiceSubmissions(queue, {
          // Choice writes do not activate numbered changes; the subject checks deletion in queue.
          repository: bindChoiceSubmissionAccess(store, writer),
          subject: published.readChoiceSubject,
          now: () => new Date().toISOString(),
          lifetime: queue.signal,
          publish: (event) => {
            changes.publish(event)
          },
          canRetryWrite: (error) =>
            error instanceof StoreError && error.outcome.kind === 'write-failed',
          onBackgroundFailure: () => {
            logger.warn('Choice check did not reach an acknowledged terminal state')
          },
        })
        submission.recover(unresolvedChoices)
        const markStudied = reading.bindMarkStudied(queue, guarded, {
          subject: published.readStudiedSubject,
          program: (request) => studiedProgram.getProgram(request),
          publish: (courseId, stepId) => {
            changes.publish({ topic: 'progress', courseId, stepId })
          },
          now: () => new Date().toISOString(),
        })
        const publish = publishCourseContent(
          admission,
          queue,
          commit,
          (courseId, changeNumber, invalidation) => {
            changes.publish(invalidation)
            return ctx.parallel(
              coursePublicationConfirmed,
              Object.freeze({ courseId, changeNumber }),
            )
          },
        )
        const materials = material(guarded)
        return Object.assign(reading, guarded, {
          publishCourseContent: publish,
          readAuthoredCourse: status.bindAuthoredReadback(readAuthoredCourse),
          replace: status.bindLastPlaceReplacement(reading.replace),
          ...courses,
          ...published,
          markStudied,
          submitAnswer: submission.submitAnswer,
          resolveSubmission: submission.resolveSubmission,
          getPanelPreferences: (signal) => preferences.get(readPanelCourse, signal),
          savePanelPreferences: (request, signal) =>
            preferences.save(request, readPanelCourse, signal),
          saveLastPlace: reading.bindSaveLastPlace(queue, guarded, {
            subject: published.readStudiedSubject,
            now: () => new Date().toISOString(),
          }),
          ...reading.bindDraftCommands(queue, guarded, {
            subject: published.readDraftSubject,
            variants,
            publish: (courseId, stepId, revision) => {
              changes.publish({ topic: 'draft', courseId, stepId, revision })
            },
            now: () => new Date().toISOString(),
          }),
          readProgramSnapshot,
          agent: operations(eligibility, materials),
          indexCleanup,
          material: materials,
        } satisfies ReadyStore)
      },
    }
  }

/** @param ctx - owning Host context; private storage is optional. */
export async function apply(ctx: Context): Promise<void> {
  const readiness = new StoreReadiness()
  const changes = new LibraryChanges()
  const sidebarAvailability = () =>
    readSidebarAvailability(ctx.get('pluginManager') as BundleInventory | undefined)
  const useStore = <T>(use: (store: ReadyStore) => Promise<T>) =>
    readiness.useReady(() => ctx.get(STORE_OPEN) as ReadyStore | undefined, use)
  const replies = registerCourseDeletionReplies(ctx)
  const opening = registerCourseOpeningMessages(ctx)
  const readReady = async <T>(
    signal: AbortSignal | undefined,
    read: (store: ReadyStore) => Promise<T>,
  ) => {
    const snapshot = await useStore((store) => {
      signal?.throwIfAborted()
      return read(store)
    })
    return snapshot.kind === 'ready' ? snapshot.value : snapshot
  }
  const library = createLibraryService(
    (signal) => readReady(signal, (store) => store.readCourseListSnapshot()),
    (courseId, signal) => readReady(signal, (store) => store.readCourseSnapshot(courseId)),
  )
  const program = createProgramService((courseId, signal) =>
    readReady(signal, (store) => store.readProgramSnapshot(courseId)),
  )
  const courseFile = createCourseFileHandler(
    (signal) => readReady(signal, (store) => Promise.resolve(store.courseFiles)),
    fileAccessFailure,
  )
  ctx.inject(['webServer'], (scope) => {
    const web = scope.get('webServer') as WebServer
    const lifetime = new AbortController()
    const unregister = web.register({
      kind: 'prefix',
      path: COURSE_FILE_PREFIX,
      auth: 'required',
      resource(request, peer) {
        const signals = peer
          ? [request.signal, lifetime.signal, peer.signal]
          : [request.signal, lifetime.signal]
        return courseFile(new Request(request, { signal: AbortSignal.any(signals) }), peer)
      },
    })
    return () => {
      unregister()
      lifetime.abort()
    }
  })
  ctx.plugin(DshLearnService, {
    changes,
    library,
    program,
    preferences: {
      get: (signal) => readReady(signal, (store) => store.getPanelPreferences(signal)),
      async save(request, signal) {
        const issues = panelPreferenceUpdateIssues(request)
        if (issues.length) return { kind: 'invalid-input', issues }
        return readReady(signal, (store) => store.savePanelPreferences(request, signal))
      },
    },
    practice: {
      async submitAnswer(request, signal) {
        signal?.throwIfAborted()
        const issues = resolveSubmissionIssues(request)
        if (issues.length) return { kind: 'invalid-input', issues }
        return readReady(signal, (store) => store.submitAnswer(request, signal)).catch(
          readingWriteFailure,
        )
      },
      async resolveSubmission(request, signal) {
        signal?.throwIfAborted()
        const issues = resolveSubmissionIssues(request)
        if (issues.length) return { kind: 'invalid-input', issues }
        return readReady(signal, (store) => store.resolveSubmission(request, signal)).catch(
          readingWriteFailure,
        )
      },
    },
    reading: {
      getResumeTarget: (request, signal) =>
        readReady(signal, (store) => store.getResumeTarget(request, signal)),
      async getStep(request, signal) {
        signal?.throwIfAborted()
        const issues = stepRequestIssues(request)
        if (issues.length) return { kind: 'invalid-input', issues }
        return readReady(signal, (store) => store.getStep(request, signal))
      },
      async getSource(request, signal) {
        signal?.throwIfAborted()
        const issues = publishedStepAddressIssues(request)
        if (issues.length) return { kind: 'invalid-input', issues }
        return readReady(signal, (store) => store.getSource(request, signal))
      },
      async markStudied(request, signal) {
        signal?.throwIfAborted()
        const issues = stepRequestIssues(request)
        if (issues.length) return { kind: 'invalid-input', issues }
        return readReady(signal, (store) => store.markStudied(request, signal))
      },
      async saveLastPlace(request, signal) {
        signal?.throwIfAborted()
        const issues = publishedStepAddressIssues(request)
        if (issues.length) return { kind: 'invalid-input', issues }
        return readReady(signal, (store) => store.saveLastPlace(request, signal))
      },
      async saveDraft(request, signal) {
        signal?.throwIfAborted()
        const issues = saveDraftIssues(request)
        if (issues.length) return { kind: 'invalid-input', issues }
        return readReady(signal, (store) => store.saveDraft(request, signal))
      },
      async resetDraft(request, signal) {
        signal?.throwIfAborted()
        const issues = resetDraftIssues(request)
        if (issues.length) return { kind: 'invalid-input', issues }
        return readReady(signal, (store) => store.resetDraft(request, signal))
      },
    },
    readSidebarAvailability: sidebarAvailability,
    useStore: async (use) => {
      const result = await useStore(use)
      return result.kind === 'ready' ? result.value : undefined
    },
  })
  ctx.provide(LIBRARY_CHANGES, changes)
  ctx.provide(STORE_READINESS, readiness)
  activatePrivateStore(
    ctx,
    readiness,
    assembleStore(ctx, changes, replies.reserve, opening),
    (store, { directory, queue }, prior) =>
      finishPreMaterialDeletions(
        bindPriorDeletions(
          store,
          queue,
          bindCourseDeletionFiles(directory),
          bindCourseDeletionFileRemoval(directory),
          prior,
        ),
        courseDeletionEffects(bindNativeCourseConversations(ctx).archive),
      ),
  )
  function agentFailure(error: unknown): never {
    if (isUnknownWriteFailure(error)) throw new CourseToolError({ kind: 'TOOL_OUTCOME_UNKNOWN' })
    if (error instanceof StoreError || error instanceof CourseOperationFailure)
      throw new CourseToolError(error.outcome)
    throw error
  }
  async function agentCall<T>(use: (store: ReadyStore) => T | Promise<T>): Promise<T> {
    try {
      const result = await useStore(async (store) => use(store))
      if (result.kind === 'ready') return result.value
      throw new CourseToolError(result)
    } catch (error) {
      agentFailure(error)
    }
  }
  async function agentRelease<T>(use: (store: ReadyStore) => (() => T) | Promise<() => T>) {
    const release = await agentCall(use)
    return () => {
      try {
        return release()
      } catch (error) {
        agentFailure(error)
      }
    }
  }
  ctx.inject(['tools', 'skills', 'systemPrompt', 'agents'], (scope) => {
    registerLocalSearchCommands(scope, async (call, command) => {
      // Unrelated Bash can revoke an existing arm, but does not open a Learn store.
      if (!command && !ctx.get(STORE_OPEN)) return
      return agentCall(async ({ material, indexCleanup }) => {
        const caller = { ...call, parent: call.parent, toolStep: call.toolStep }
        const { session } = call.agent
        if (indexCleanup.addresses(session, command)) {
          const lease = await material.qualifiedLocalStore(caller)
          const retirement = indexCleanup.capture(session, command, lease)
          if (retirement) return retirement
          if (command) {
            const denied = indexCleanup.recordedDelete(session, command, lease)
            if (denied) return denied
          }
        }
        if (command) return material.captureLocalCommand(caller, command)
      })
    })
    return registerCourseTools(scope, {
      list: (...args) => agentCall(({ agent }) => agent.list(...args)),
      course: (...args) => agentCall(({ agent }) => agent.course(...args)),
      checkCourse: (...args) => agentRelease(({ agent }) => agent.checkCourse(...args)),
      diagnostic: (...args) => agentCall(({ agent }) => agent.diagnostic(...args)),
      readDiagnosticPage: (caller, render) =>
        agentCall(({ agent }) => agent.readDiagnosticPage(caller, render)),
      readOperations: (...args) => agentRelease(({ agent }) => agent.readOperations(...args)),
      checkOperations: (...args) => agentRelease(({ agent }) => agent.checkOperations(...args)),
      stopBuild: (...args) => agentCall(({ agent }) => agent.stopBuild(...args)),
      create: (...args) => agentCall(({ agent }) => agent.create(...args)),
      update: (...args) => agentCall(({ agent }) => agent.update(...args)),
      link: (...args) => agentCall(({ agent }) => agent.link(...args)),
      discard: (request, caller, retain) =>
        agentCall(async ({ agent, material }) => {
          const lease = retain ? await material.qualifiedLocalStore(caller) : undefined
          return agent.discard(request, caller, retain, lease)
        }),
      profileRead: (...args) => agentCall(({ agent }) => agent.profileRead(...args)),
      learnerWrite: (...args) => agentCall(({ agent }) => agent.learnerWrite(...args)),
      hasCourseLink: (...args) => agentCall(({ agent }) => agent.hasCourseLink(...args)),
      material: {
        add: (...args) => agentCall(({ material }) => material.add(...args)),
        update: (...args) => agentCall(({ material }) => material.update(...args)),
        list: (...args) => agentCall(({ material }) => material.list(...args)),
        text: (...args) => agentCall(({ material }) => material.text(...args)),
        search: (...args) => agentCall(({ material }) => material.search(...args)),
        preview: (...args) => agentCall(({ material }) => material.preview(...args)),
        start: (...args) => agentCall(({ material }) => material.start(...args)),
        more: (...args) => agentCall(({ material }) => material.more(...args)),
        decide: (...args) => agentCall(({ material }) => material.decide(...args)),
      },
      readSidebarAvailability: sidebarAvailability,
      onStoreReady: readiness.onReady,
      prepareReplyStep(session, step) {
        replies.prepareStep(session, step)
        opening.prepare(session, step)
      },
    })
  })
  let startup: Promise<void> | undefined
  ctx.effect(() => async () => {
    changes.dispose()
    readiness.close()
    await startup
  })
  readiness.attempt = () => void (startup = attemptProfileStore(ctx, readiness))
  readiness.attempt()
  // Let Loader settle after the lock attempt, not after the storage route opens.
  await startup
}
