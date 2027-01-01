import assert from 'node:assert/strict'

import { RECORD_READ_REASON, type RecordReadReason } from '../../../shared/course-read-errors.ts'
import { readPublishedChanges } from '../../authoring/index.ts'
import {
  type PublishedCourseStore,
  type PublishedModuleReaders,
  readPublishedModules,
} from '../../library/index.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { recordReadReason } from '../../storage/record-read-errors.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type { GetResumeTargetRequest, GetStepRequest as StepRequest } from '../../types.ts'
import type { CourseFileUse } from '../model/file-link.ts'
import { resolveResumeTarget } from '../model/resume-target.ts'
import { locateStep, type PublishedModules } from '../model/step-navigation.ts'
import type { ReadBlock, SnapshotFailure, StepRead } from '../service/step.ts'
import { compositionKey } from './composition-record.ts'
import { compositionRecordContract, courseContract } from './course-inventory.ts'
import {
  type ActiveCourse,
  confirmedCourseTables,
  readCourseDiagnostic,
  readCourseState,
  type ReadPendingCourseDeletion,
} from './course-read-facts.ts'
import { lastPlaceContract } from './last-place-repository.ts'
import { stepContentKey } from './step-content-record.ts'
import type { createStoredText } from './stored-text.ts'
import { readStudiedMark, studiedMarkKey } from './studied-mark-record.ts'

const contents = courseContract('step_contents')
type Store = Parameters<typeof readPublishedChanges>[0]
type Place = ReturnType<typeof locateStep>
type Pair = NonNullable<Place>['step']
type Content = NonNullable<ReturnType<typeof contents.parse>>
type Ref = Content['blocks'][number]['sources'][number]
type MatchSource = (candidate: Ref) => boolean
type SavedResume = Extract<
  Parameters<typeof resolveResumeTarget>[0],
  { awaitingDiagnostic: false }
>['saved']

class StepUnavailable extends Error {
  readonly outcome: Extract<SnapshotFailure, { kind: 'content-unavailable' }>
  constructor(outcome: StepUnavailable['outcome']) {
    super('Published content unavailable')
    this.outcome = outcome
  }
}

function unavailable(entity: 'course' | 'step-version', id: string, reason: RecordReadReason) {
  return new StepUnavailable({ kind: 'content-unavailable', entity, id, reason })
}

const stepMissing = (id: string) => ({ kind: 'entity-not-found', entity: 'step', id }) as const
const revisionId = (stepId: string, version: number) => `${stepId}/${String(version)}`

function readStepMark(store: Store, courseId: string, pair: Pair, report: RecordDiagnosticSink) {
  const { stepId, stepVersion } = pair
  const mark = readStudiedMark(store, courseId, stepId)
  if (mark.kind === 'missing') return null
  if (mark.kind === 'readable') {
    const { stepVersion, studiedAt } = mark.data
    return { stepVersion, studiedAt }
  }
  const { problem } = mark
  report({ table: 'studied_marks', key: studiedMarkKey(courseId, stepId), problem })
  // Damage can be repaired by an explicit new mark; a newer record cannot be interpreted here.
  if (problem === 'newer-version')
    throw unavailable('step-version', revisionId(stepId, stepVersion), recordReadReason(problem))
  return null
}

function courseGate(
  opening: PublishedCourseStore,
  courseId: string,
  report: RecordDiagnosticSink,
  state: ReturnType<typeof readCourseState>,
) {
  if (state.kind === 'course-unreadable') throw unavailable('course', courseId, state.reason)
  if (state.kind !== 'active') return state
  const diagnostic = readCourseDiagnostic(opening, state.course, report)
  if (typeof diagnostic !== 'boolean') throw unavailable('course', courseId, diagnostic)
  return diagnostic ? ({ kind: 'diagnostic-required', courseId } as const) : state
}

/**
 * Keep published evidence separate from preparation records. An unpublished composition can
 * explain why a known step cannot open, but cannot supply its content or source proof.
 * @param store Opening that owns the confirmed metadata and change history.
 * @param report Receives classified failures without their stored contents.
 * @param readers Owners of plan and composition classification.
 * @param readPending Separately acknowledged deletion state, before following any pointers.
 * @returns Synchronous evidence readers bound to one opening, before any text I/O.
 */
function takeSnapshot(
  store: Store,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  readPending?: ReadPendingCourseDeletion,
) {
  const opening = confirmedCourseTables(store)
  const read = (table: Parameters<PublishedCourseStore['table']>[0], key: string) =>
    opening.table(table).get(key)
  const readCourse = (courseId: string) => readCourseState(opening, courseId, report, readPending)
  const published = (course: ActiveCourse) => readPublishedModules(opening, course, readers)

  /**
   * Follow only pointers covered by the course's published change number and plan, not occupied slots.
   * @param course Active authority supplying the historical read limits.
   * @param contiguous Whether every predecessor is evidence for the requested ancestry.
   * @yields {NonNullable<ReturnType<typeof compositionRecordContract.parse>> | StepUnavailable}
   * A usable composition or a classified proof failure.
   */
  function* historyCompositions(course: ActiveCourse, contiguous = false) {
    const { courseId, changeNumber, currentPlanVersion, currentCompositions } = course
    const visited = new Set(
      currentCompositions.map(({ moduleId, compositionNumber }) =>
        compositionKey(courseId, moduleId, compositionNumber),
      ),
    )
    for (const { table, key, record: row } of readPublishedChanges(
      store,
      courseId,
      changeNumber,
      contiguous,
    )) {
      if (row.kind === 'unreadable') {
        report({ table, key, problem: row.problem })
        yield unavailable('course', courseId, recordReadReason(row.problem))
        continue
      }
      const limit = row.data.planVersion ?? currentPlanVersion
      for (const pointer of row.data.compositions) {
        const address = compositionKey(courseId, pointer.moduleId, pointer.compositionNumber)
        if (visited.has(address)) continue
        const { table, key, record } = readers.composition(read, courseId, pointer)
        const problem = record.kind === 'unreadable' ? record.problem : 'damaged'
        if (
          record.kind === 'unreadable' ||
          record.data.planVersion > Math.min(limit, currentPlanVersion)
        ) {
          report({ table, key, problem })
          yield unavailable('course', courseId, recordReadReason(problem))
          continue
        }
        visited.add(address)
        yield record.data
      }
    }
  }

  function* history(course: ActiveCourse, stepId: string) {
    for (const composition of historyCompositions(course)) {
      if (composition instanceof StepUnavailable) yield composition
      else {
        const pair = composition.lessons
          .flatMap(({ steps }) => steps)
          .find((step) => step.stepId === stepId)
        if (pair) yield pair
      }
    }
  }

  function publishedAuthority(course: ActiveCourse) {
    const { courseId } = course
    const authority = published(course)
    if (!('modules' in authority)) {
      report(authority)
      throw unavailable('course', courseId, recordReadReason(authority.problem))
    }
    return authority
  }

  function publishedSubject(course: ActiveCourse, stepId: string) {
    const authority = publishedAuthority(course)
    return {
      kind: 'published',
      ...authority,
      course,
      current: locateStep(authority.modules, stepId),
      previous: () => history(course, stepId),
      diagnostic: () => readCourseDiagnostic(opening, course, report),
    } as const
  }

  function lastPublishedAncestors(course: ActiveCourse, stepId: string) {
    for (const composition of historyCompositions(course, true)) {
      // A broken newer pointer could conceal the last placement; never guess with an older one.
      if (composition instanceof StepUnavailable) return composition
      const lesson = composition.lessons.find(({ steps }) =>
        steps.some((step) => step.stepId === stepId),
      )
      if (lesson) return { moduleId: composition.moduleId, lessonId: lesson.lessonId }
    }
  }

  function resolvePlace(course: ActiveCourse, modules: PublishedModules, stepId?: string) {
    let saved: SavedResume
    if (stepId !== undefined) {
      if (locateStep(modules, stepId)) saved = { kind: 'current', stepId }
      else {
        const ancestors = lastPublishedAncestors(course, stepId)
        if (ancestors instanceof StepUnavailable) return ancestors
        saved = { kind: 'removed', ancestors }
      }
    }
    return resolveResumeTarget({
      awaitingDiagnostic: false,
      courseId: course.courseId,
      modules,
      saved,
    })
  }

  return {
    historyCompositions,
    published,
    readCourse,
    publishedSubject,
    resolvePlace,
    resumeTarget(courseId: string) {
      const state = courseGate(opening, courseId, report, readCourse(courseId))
      if (state.kind === 'diagnostic-required')
        return resolveResumeTarget({ awaitingDiagnostic: true })
      if (state.kind !== 'active') return state
      const { course } = state
      const { modules } = publishedAuthority(course)
      const saved = readPublishedPlace(store, courseId, report)
      const target = resolvePlace(course, modules, saved?.stepId)
      return target instanceof StepUnavailable ? target.outcome : target
    },
    publication(courseId: string, stepId: string) {
      const state = readCourse(courseId)
      const gate = courseGate(opening, courseId, report, state)
      if (gate.kind !== 'active') return gate
      return publishedSubject(gate.course, stepId)
    },
    content(courseId: string, pair: Pair): Content | StepUnavailable {
      const { stepId, stepVersion, presentationRevision, checkVersion } = pair
      const id = revisionId(stepId, stepVersion)
      if (checkVersion !== null) return unavailable('step-version', id, RECORD_READ_REASON.damaged)
      const table = 'step_contents'
      const key = stepContentKey(courseId, stepId, stepVersion, presentationRevision)
      const record = classifyRecord(key, read(table, key), contents)
      if (record.kind === 'readable') return record.data
      report({ table, key, problem: record.problem })
      return unavailable('step-version', id, recordReadReason(record.problem))
    },
    unprepared(course: ActiveCourse, modules: PublishedModules, stepId: string) {
      const unprepared = new Set(
        modules.filter(({ lessons }) => lessons === null).map(({ moduleId }) => moduleId),
      )
      if (!unprepared.size) return undefined
      const table = 'compositions'
      for (const [key, value] of opening.table(table).entries()) {
        if (!key.startsWith(`${course.courseId}/`)) continue
        const row = classifyRecord(key, value, compositionRecordContract)
        if (row.kind !== 'readable') continue
        const { moduleId, reason, planVersion, lessons } = row.data
        const preparing =
          reason === 'first-preparation' && planVersion === course.currentPlanVersion
        if (!preparing || !unprepared.has(moduleId)) continue
        if (lessons.some(({ steps }) => steps.some((item) => item.stepId === stepId)))
          return moduleId
      }
      return undefined
    },
  }
}

function readPublishedPlace(store: Store, courseId: string, report: RecordDiagnosticSink) {
  const table = 'last_places'
  // The native opening exposes the new row only after durability, and refuses reads on unknown state.
  const raw = readConfirmed(() => store.table(table).get(courseId))
  if (raw === undefined) return
  const saved = classifyRecord(courseId, raw, lastPlaceContract)
  if (saved.kind === 'unreadable') {
    report({ table, key: courseId, problem: saved.problem })
    return
  }
  return saved.data
}

/**
 * @param store The original confirmed opening, shared with the publisher and mark reader.
 * @param course Already-classified course authority, including its committed history bound.
 * @param modules Already-captured ordered publication; do not reread it for the caption.
 * @param awaitingDiagnostic The same capture's diagnostic gate.
 * @param report Metadata-only diagnostics for broken place/history records.
 * @param readers Feature owners of plan and composition classification.
 * @returns The recorded opening time and, only when proved, the current Continue step's lesson.
 */
export function readPublishedActivity(
  store: Store,
  course: ActiveCourse,
  modules: PublishedModules,
  awaitingDiagnostic: boolean,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
): { lastActivityAt: string | null; lesson?: NonNullable<Place>['lesson'] } {
  const saved = readPublishedPlace(store, course.courseId, report)
  if (!saved) return { lastActivityAt: null }
  const activity = { lastActivityAt: saved.openedAt }
  if (awaitingDiagnostic) return activity
  const target = takeSnapshot(store, report, readers).resolvePlace(course, modules, saved.stepId)
  // Broken ancestry prevents a caption, not the known activity or readable course row.
  if (target instanceof StepUnavailable || target.kind !== 'step') return activity
  const place = locateStep(modules, target.stepId)
  // Every step target is located in these same captured modules: either the current step was
  // already found, or the resolver took a first step directly from a prepared lesson.
  assert.ok(place, 'Resume target belongs to the captured publication')
  return { ...activity, lesson: place.lesson }
}

type Publication = Extract<
  ReturnType<ReturnType<typeof takeSnapshot>['publication']>,
  { kind: 'published' }
>
function select({ stepVersion, presentationRevision }: StepRequest, publication: Publication) {
  const current = publication.current?.step
  const matches = (pair: Pair) =>
    pair.stepVersion === stepVersion &&
    (presentationRevision === undefined || pair.presentationRevision === presentationRevision)
  if (current && (stepVersion === undefined || matches(current)))
    return { pair: current, known: true }
  let known = current !== undefined
  for (const pair of publication.previous()) {
    if (pair instanceof StepUnavailable) throw pair
    if (stepVersion === undefined) return { pair: undefined, known: true }
    if (matches(pair)) return { pair, known: true }
    known = true
  }
  return { pair: undefined, known }
}

function* candidates(publication: Publication) {
  if (publication.current) yield publication.current.step
  yield* publication.previous()
}

function matchContent({ blocks }: Content, matches: MatchSource) {
  for (const block of blocks) {
    const ref = block.sources.find(matches)
    if (ref) return ref
  }
  return undefined
}

type ContentReader = Pick<ReturnType<typeof takeSnapshot>, 'content'>

function* publishedPairs(
  snapshot: ReturnType<typeof takeSnapshot>,
  course: ActiveCourse,
  modules: PublishedModules,
) {
  for (const module of modules) {
    for (const lesson of module.lessons ?? []) yield* lesson.steps
  }
  for (const composition of snapshot.historyCompositions(course)) {
    if (composition instanceof StepUnavailable) continue
    for (const lesson of composition.lessons) yield* lesson.steps
  }
}

function usesImage(
  snapshot: ReturnType<typeof takeSnapshot>,
  course: ActiveCourse,
  modules: PublishedModules,
  fileId: string,
) {
  const { courseId } = course
  const visited = new Set<string>()
  for (const pair of publishedPairs(snapshot, course, modules)) {
    const key = stepContentKey(courseId, pair.stepId, pair.stepVersion, pair.presentationRevision)
    if (visited.has(key)) continue
    visited.add(key)
    const content = snapshot.content(courseId, pair)
    if (content instanceof StepUnavailable) continue
    if (content.blocks.some((block) => block.kind === 'image' && block.fileId === fileId))
      return true
  }
  return false
}

/**
 * A valid match can stand despite unrelated damaged history; without a match, damage prevents
 * claiming the source was never published.
 * @param publication The current and past pointers proved by one course authority.
 * @param snapshot Exact content reader for those pointers in the same opening.
 * @param matches Tests the supplied reference against a stored candidate.
 * @returns Proved source identity, a definitive mismatch, or absence of readable candidates.
 */
function proveSource(publication: Publication, snapshot: ContentReader, matches: MatchSource) {
  const { courseId, changeNumber } = publication.course
  const visited = new Set<string>()
  let firstFailure: StepUnavailable | undefined
  for (const candidate of candidates(publication)) {
    if (candidate instanceof StepUnavailable) {
      firstFailure ??= candidate
      continue
    }
    const { stepId, stepVersion, presentationRevision } = candidate
    const key = stepContentKey(courseId, stepId, stepVersion, presentationRevision)
    if (visited.has(key)) continue
    const content = snapshot.content(courseId, candidate)
    if (content instanceof StepUnavailable) {
      firstFailure ??= content
      continue
    }
    visited.add(key)
    const ref = matchContent(content, matches)
    if (ref) return { kind: 'published', courseId, changeNumber, ref } as const
  }
  if (firstFailure) throw firstFailure
  return visited.size ? ({ kind: 'unmatched' } as const) : undefined
}

async function capture<T>(
  signal: AbortSignal | undefined,
  operation: () => T | Promise<T>,
): Promise<T | SnapshotFailure> {
  signal?.throwIfAborted()
  try {
    const outcome = await operation()
    signal?.throwIfAborted()
    return outcome
  } catch (error) {
    signal?.throwIfAborted()
    if (error instanceof StepUnavailable) return error.outcome
    if (error instanceof StoreError && error.outcome.kind === 'storage-unavailable')
      return error.outcome
    throw error
  }
}

/**
 * Attribute a broken stored text dependency to the opened step revision, not the private blob.
 * @param content The classified published presentation whose block order is retained.
 * @param text The same opening's verified text reader.
 * @param signal Cancellation checked before beginning each block read.
 * @returns Renderable blocks with text expanded and image references still unprojected.
 */
async function readBlocks(
  content: Content,
  text: ReturnType<typeof createStoredText>['read'],
  signal?: AbortSignal,
): Promise<ReadBlock[]> {
  const { courseId, stepId, stepVersion } = content
  try {
    const blocks: ReadBlock[] = []
    for (const block of content.blocks) {
      signal?.throwIfAborted()
      if (block.kind === 'image') blocks.push(block)
      else {
        const { text: stored, ...metadata } = block
        blocks.push({ ...metadata, markdown: await text(courseId, stored) })
      }
    }
    return blocks
  } catch (error) {
    if (!(error instanceof StoreError) || error.outcome.kind !== 'content-unavailable') throw error
    throw new StepUnavailable({
      ...error.outcome,
      entity: 'step-version',
      id: revisionId(stepId, stepVersion),
    })
  }
}

/**
 * @param store The ready native profile opening, held by Host composition during the read.
 * @param report The private record diagnostic sink.
 * @param readers The existing ordered metadata readers.
 * @param text The existing full StoredText reader for the same opening.
 * @param readPending The same opening's authoritative deletion status.
 * @returns Step and source reads that capture their deciding facts synchronously before any await.
 */
export function bindStepSnapshot(
  store: Store,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  text: ReturnType<typeof createStoredText>['read'],
  readPending?: ReadPendingCourseDeletion,
) {
  const snapshot = takeSnapshot(store, report, readers, readPending)
  return {
    readResumeTarget: ({ courseId }: GetResumeTargetRequest, signal?: AbortSignal) =>
      capture(signal, () => snapshot.resumeTarget(courseId)),
    /**
     * The mark action needs current placement, but a repeat must not run the diagnostic gate.
     * @param request The exact course and stable step addresses.
     * @param request.courseId The owning course address.
     * @param request.stepId The stable requested step address.
     * @param signal Bounds the decision facts to this operation's lifetime.
     * @returns Publication-only evidence and the deferred diagnostic check for a first mark.
     */
    readStudiedSubject: (
      { courseId, stepId }: Pick<StepRequest, 'courseId' | 'stepId'>,
      signal: AbortSignal,
    ) => {
      return capture(signal, () => {
        const state = snapshot.readCourse(courseId)
        if (state.kind === 'course-unreadable') throw unavailable('course', courseId, state.reason)
        if (state.kind !== 'active') return state
        const publication = snapshot.publishedSubject(state.course, stepId)
        const { current, course, modules, diagnostic } = publication
        if (!current) {
          // A removed step is not restored by an unpublished preparation or its old mark.
          const { known } = select({ courseId, stepId }, publication)
          const moduleId = known ? undefined : snapshot.unprepared(course, modules, stepId)
          return moduleId
            ? ({ kind: 'module-not-prepared', courseId, moduleId } as const)
            : stepMissing(stepId)
        }
        const { step, lesson } = current
        return {
          kind: 'current',
          moduleId: lesson.moduleId,
          lessonId: lesson.lessonId,
          stepVersion: step.stepVersion,
          stepKind: step.checkVersion === null ? 'text' : 'exercise',
          diagnostic,
        } as const
      })
    },
    readStructuredImageUse(courseId: string, fileId: string): CourseFileUse | undefined {
      // The file's UUID identifies bytes, not a step; inspect the proved compositions.
      const state = snapshot.readCourse(courseId)
      if (state.kind !== 'active') return undefined
      const publication = snapshot.published(state.course)
      if (
        'modules' in publication &&
        usesImage(snapshot, state.course, publication.modules, fileId)
      )
        return { kind: 'structured-image', courseId, fileId }
      return undefined
    },
    /**
     * Resolve the precise current or historical pointer before awaiting text. Only a wholly unknown
     * step can use preparation evidence to explain why it is not published yet.
     * @param request The validated address and optional historical version selection.
     * @param signal Lifetime that bounds the evidence capture and the result of text I/O.
     * @returns Reading facts with the exact opened revision, or the boundary's refusal.
     */
    readStep: (request: StepRequest, signal?: AbortSignal): Promise<StepRead> => {
      return capture(signal, async () => {
        const { courseId, stepId, stepVersion } = request
        const publication = snapshot.publication(courseId, stepId)
        if (publication.kind !== 'published') return publication
        const { course, current, modules } = publication
        const { pair, known } = select(request, publication)
        if (!pair) {
          if (known && stepVersion !== undefined)
            return {
              kind: 'entity-not-found',
              entity: 'step-version',
              id: revisionId(stepId, stepVersion),
            } as const
          const moduleId = known ? undefined : snapshot.unprepared(course, modules, stepId)
          return moduleId
            ? ({ kind: 'module-not-prepared', courseId, moduleId } as const)
            : stepMissing(stepId)
        }
        const content = snapshot.content(courseId, pair)
        if (content instanceof StepUnavailable) return content.outcome
        // Only the exact effective presentation shows a mark; history does not depend on its slot.
        const studied = pair === current?.step ? readStepMark(store, courseId, pair, report) : null
        const blocks = await readBlocks(content, text, signal)
        return {
          kind: 'snapshot',
          authority: { courseId, changeNumber: course.changeNumber },
          courseTitle: course.title,
          current,
          stepVersion: pair.stepVersion,
          presentationRevision: pair.presentationRevision,
          blocks,
          studied,
        } as const
      })
    },
    findPublishedSource: (
      courseId: string,
      stepId: string,
      matches: MatchSource,
      signal?: AbortSignal,
    ) => {
      return capture(signal, () => {
        const publication = snapshot.publication(courseId, stepId)
        if (publication.kind !== 'published') return publication
        return proveSource(publication, snapshot, matches) ?? stepMissing(stepId)
      })
    },
  }
}
