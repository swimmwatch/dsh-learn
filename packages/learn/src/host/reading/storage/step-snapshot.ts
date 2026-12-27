import { bindCourseChanges } from '../../authoring/index.ts'
import {
  applyRecipientDiagnostic,
  courseRecordContract,
  type PublishedCourseStore,
  type PublishedModuleReaders,
  readPublishedModules,
  readRecipientDiagnostics,
} from '../../library/index.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import type { RecordDiagnostic, RecordDiagnosticSink } from '../../storage/record-reader.ts'
import { StoreError } from '../../storage/store-error.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import { locateStep, type PublishedModules } from '../model/step-navigation.ts'
import type { ReadBlock, SnapshotFailure, StepRead, StepRequest } from '../service/step.ts'
import { compositionKey } from './composition-record.ts'
import { compositionRecordContract, courseContract } from './course-inventory.ts'
import type { createStoredText } from './stored-text.ts'

const contents = courseContract('step_contents')
type Store = Parameters<typeof bindCourseChanges>[0]
type ActiveCourse = Extract<
  NonNullable<ReturnType<typeof courseRecordContract.parse>>,
  { state: 'active' }
>
type Place = ReturnType<typeof locateStep>
type Pair = NonNullable<Place>['step']
type Content = NonNullable<ReturnType<typeof contents.parse>>
type Ref = Content['blocks'][number]['sources'][number]

class StepUnavailable extends Error {
  readonly outcome: Extract<SnapshotFailure, { kind: 'content-unavailable' }>
  constructor(outcome: StepUnavailable['outcome']) {
    super('Published content unavailable')
    this.outcome = outcome
  }
}

function unavailable(
  entity: 'course' | 'step-version',
  id: string,
  problem: RecordDiagnostic['problem'],
) {
  return new StepUnavailable({
    kind: 'content-unavailable',
    entity,
    id,
    reason: problem === 'damaged' ? 'record-damaged' : 'record-newer',
  })
}

const stepMissing = (id: string) => ({ kind: 'entity-not-found', entity: 'step', id }) as const
const revisionId = (stepId: string, version: number) => `${stepId}/${String(version)}`

function courseGate(opening: PublishedCourseStore, courseId: string, report: RecordDiagnosticSink) {
  const table = 'courses'
  const raw = opening.table(table).get(courseId)
  if (raw === undefined) return { kind: 'course-not-found', courseId } as const
  const record = classifyRecord(courseId, raw, courseRecordContract)
  if (record.kind === 'unreadable') {
    report({ table, key: courseId, problem: record.problem })
    throw unavailable('course', courseId, record.problem)
  }
  const course = record.data
  if (course.state === 'draft') return { kind: 'course-not-found', courseId } as const
  if (course.state === 'deleting')
    return {
      kind: 'course-deleting',
      courseId,
      cleanupFailed: course.deletion.lastFailure !== null,
    } as const
  const origin = course.origin.kind
  const diagnostics =
    origin === 'package' ? readRecipientDiagnostics(opening, report).get(courseId) : undefined
  const diagnosed = applyRecipientDiagnostic({ courseId, title: course.title, origin }, diagnostics)
  if ('problem' in diagnosed) throw unavailable('course', courseId, diagnosed.problem)
  if (diagnosed.awaitingDiagnostic) return { kind: 'diagnostic-required', courseId } as const
  return { kind: 'admitted', course } as const
}

function takeSnapshot(store: Store, report: RecordDiagnosticSink, readers: PublishedModuleReaders) {
  const opening: PublishedCourseStore = {
    table: (name) => ({
      get: (key) => readConfirmed(() => store.table(name).get(key)),
      entries: () => readConfirmed(() => Array.from(store.table(name).entries())),
    }),
  }
  const read = (table: Parameters<PublishedCourseStore['table']>[0], key: string) =>
    opening.table(table).get(key)

  function* history(course: ActiveCourse, stepId: string): Iterable<Pair> {
    const { courseId, changeNumber, currentPlanVersion, currentCompositions } = course
    const changes = readConfirmed(() => bindCourseChanges(store, () => {}).course(courseId))
    const numbered = changes.records
      .map(([key, row]) => ({ key, row, number: Number(key.split('/')[1]) }))
      .filter(({ number }) => number <= changeNumber)
      .sort((a, b) => b.number - a.number)
    const visited = new Set(
      currentCompositions.map(({ moduleId, compositionNumber }) =>
        compositionKey(courseId, moduleId, compositionNumber),
      ),
    )
    for (const { key, row } of numbered) {
      if (row.kind === 'unreadable') {
        report({ table: changes.table, key, problem: row.problem })
        throw unavailable('course', courseId, row.problem)
      }
      const limit = row.data.planVersion ?? currentPlanVersion
      for (const pointer of row.data.compositions) {
        const address = compositionKey(courseId, pointer.moduleId, pointer.compositionNumber)
        if (visited.has(address)) continue
        visited.add(address)
        const { table, key, record } = readers.composition(read, courseId, pointer)
        const problem = record.kind === 'unreadable' ? record.problem : 'damaged'
        if (
          record.kind === 'unreadable' ||
          record.data.planVersion > Math.min(limit, currentPlanVersion)
        ) {
          report({ table, key, problem })
          throw unavailable('course', courseId, problem)
        }
        const pair = record.data.lessons
          .flatMap(({ steps }) => steps)
          .find((step) => step.stepId === stepId)
        if (pair) yield pair
      }
    }
  }

  return {
    publication(courseId: string, stepId: string) {
      const gate = courseGate(opening, courseId, report)
      if (gate.kind !== 'admitted') return gate
      const authority = readPublishedModules(opening, gate.course, readers)
      if (!('modules' in authority)) {
        report(authority)
        throw unavailable('course', courseId, authority.problem)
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
    content(courseId: string, pair: Pair): Content {
      const { stepId, stepVersion, presentationRevision, checkVersion } = pair
      const id = revisionId(stepId, stepVersion)
      if (checkVersion !== null) throw unavailable('step-version', id, 'damaged')
      const table = 'step_contents'
      const key = `${courseId}/${id}/${String(presentationRevision)}`
      const record = classifyRecord(key, read(table, key), contents)
      if (record.kind === 'readable') return record.data
      report({ table, key, problem: record.problem })
      throw unavailable('step-version', id, record.problem)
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
    if (stepVersion === undefined) return { pair: undefined, known: true }
    if (matches(pair)) return { pair, known: true }
    known = true
  }
  return { pair: undefined, known }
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
): Promise<ReadBlock[]> {
  const { courseId, stepId, stepVersion } = content
  try {
    return await Promise.all(
      content.blocks.map(async (block) => {
        if (block.kind === 'image') return block
        const { text: stored, ...metadata } = block
        return { ...metadata, markdown: await text(courseId, stored) }
      }),
    )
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
 * @returns Step and source reads that capture their deciding facts synchronously before any await.
 */
export function bindStepSnapshot(
  store: Store,
  report: RecordDiagnosticSink,
  readers: PublishedModuleReaders,
  text: ReturnType<typeof createStoredText>['read'],
) {
  const snapshot = takeSnapshot(store, report, readers)
  return {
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
        const blocks = await readBlocks(content, text)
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
    readPublishedSources: (courseId: string, stepId: string, signal?: AbortSignal) => {
      return capture(signal, () => {
        const publication = snapshot.publication(courseId, stepId)
        if (publication.kind !== 'published') return publication
        const pairs = new Map<string, Pair>()
        const add = (pair: Pair) =>
          pairs.set(`${String(pair.stepVersion)}/${String(pair.presentationRevision)}`, pair)
        if (publication.current) add(publication.current.step)
        for (const pair of publication.previous()) add(pair)
        if (!pairs.size) return stepMissing(stepId)
        const refs: Ref[] = []
        for (const pair of pairs.values()) {
          const { blocks } = snapshot.content(courseId, pair)
          for (const block of blocks) refs.push(...block.sources)
        }
        return {
          kind: 'published',
          courseId,
          changeNumber: publication.course.changeNumber,
          refs,
        } as const
      })
    },
  }
}
