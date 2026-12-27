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
import type { GetStepRequest as StepRequest } from '../../types.ts'
import type { CourseFileUse } from '../model/file-link.ts'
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
import { stepContentKey } from './step-content-record.ts'
import type { createStoredText } from './stored-text.ts'

const contents = courseContract('step_contents')
type Store = Parameters<typeof readPublishedChanges>[0]
type Place = ReturnType<typeof locateStep>
type Pair = NonNullable<Place>['step']
type Content = NonNullable<ReturnType<typeof contents.parse>>
type Ref = Content['blocks'][number]['sources'][number]
type MatchSource = (candidate: Ref) => boolean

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

  function* historyCompositions(course: ActiveCourse) {
    const { courseId, changeNumber, currentPlanVersion, currentCompositions } = course
    const visited = new Set(
      currentCompositions.map(({ moduleId, compositionNumber }) =>
        compositionKey(courseId, moduleId, compositionNumber),
      ),
    )
    for (const { table, key, record: row } of readPublishedChanges(store, courseId, changeNumber)) {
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

  return {
    historyCompositions,
    published,
    readCourse,
    publication(courseId: string, stepId: string) {
      const state = readCourse(courseId)
      const gate = courseGate(opening, courseId, report, state)
      if (gate.kind !== 'active') return gate
      const authority = published(gate.course)
      if (!('modules' in authority)) {
        report(authority)
        throw unavailable('course', courseId, recordReadReason(authority.problem))
      }
      const current = locateStep(authority.modules, stepId)
      return {
        kind: 'published',
        ...authority,
        course: gate.course,
        current,
        previous: () => history(gate.course, stepId),
      } as const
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
        const blocks = await readBlocks(content, text, signal)
        return {
          kind: 'snapshot',
          authority: { courseId, changeNumber: course.changeNumber },
          courseTitle: course.title,
          current,
          stepVersion: pair.stepVersion,
          presentationRevision: pair.presentationRevision,
          blocks,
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
