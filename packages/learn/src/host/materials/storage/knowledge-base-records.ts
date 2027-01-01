import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import { numberedPartId } from '../../../shared/processing-part-id.ts'
import { sourceRef } from '../../authoring/index.ts'
import { type PublishedCourseStore } from '../../library/index.ts'
import { nativeDomain } from '../../storage/native-domain.ts'
import type { RecordContract } from '../../storage/record-envelope.ts'
import * as formats from '../../storage/record-formats.ts'
import { createRecordReader, type RecordDiagnosticSink } from '../../storage/record-reader.ts'
import {
  type createRecordWriter,
  isRecordPutSettled,
  requireSettledKnowledgeBase,
} from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import type { StoreGeneration } from '../../storage/store-state.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type {
  BaseRetirement,
  BuildAdmission,
  BuildHistory,
  BuildOperation,
  BuildPart,
  KnowledgeBase,
  KnowledgeBaseBuild,
} from '../model/knowledge-base.ts'
import {
  countBuildParts,
  KNOWLEDGE_BASE,
  MAX_PORTION_FRAGMENTS,
  SEARCH_DATA,
} from '../model/knowledge-base.ts'
import { readMaterialCourse } from './material-list-snapshot.ts'

const positive = formats.recordVersion
const count = formats.recordCounter
const id = formats.recordId
const time = formats.recordTimestamp
const model = z.strictObject({
  processorId: z.string().min(1),
  location: z.literal('local'),
  modelName: z.string().min(1),
})
const unique = (values: readonly string[]) => new Set(values).size === values.length
const sourcePin = z.strictObject({
  version: formats.materialVersionRef,
  resultNumber: positive,
  fragmentCount: positive,
})
const source = z
  .strictObject({
    version: formats.materialVersionRef,
    resultNumber: positive,
    fragmentCount: positive,
    indexedCount: count,
  })
  .refine(({ fragmentCount, indexedCount }) => indexedCount <= fragmentCount)
const base = z
  .strictObject({
    courseId: id,
    baseNumber: positive,
    model,
    sources: z
      .array(source)
      .min(1)
      .refine((sources) => unique(sources.map(({ version }) => version.materialId))),
    operationId: id,
    completedAt: time.nullable(),
    updatedAt: time,
    retirement: z
      .strictObject({
        replacementBaseNumber: positive,
        replacementOperationId: id,
        pointId: id,
        pointChecksum: formats.recordChecksum,
        phase: z.enum(['attempted', 'absent']),
      })
      .optional(),
  })
  .refine(
    ({ baseNumber, operationId, retirement }) =>
      !retirement ||
      (retirement.replacementBaseNumber > baseNumber &&
        retirement.replacementOperationId !== operationId),
  ) satisfies z.ZodType<KnowledgeBase>
const start = z.strictObject({
  sessionId: formats.recordSessionId,
  previewId: id,
  requestedAt: time,
  planVersion: z.null(),
  shown: z.string().min(1),
  estimate: z.null(),
})
const partCounts = z
  .strictObject({ ready: count, unfinished: count, outcomeUnknown: z.literal(0), total: positive })
  .refine(({ ready, unfinished, total }) => ready + unfinished === total)
const operation = z
  .strictObject({
    kind: z.literal(KNOWLEDGE_BASE),
    operationId: id,
    courseId: id,
    baseNumber: positive,
    reconciliationSources: z
      .array(sourcePin)
      .min(1)
      .refine((sources) => unique(sources.map(({ version }) => version.materialId)))
      .optional(),
    subject: z.strictObject({
      kind: z.literal(KNOWLEDGE_BASE),
      model,
      materials: z
        .array(formats.materialVersionRef)
        .min(1)
        .refine((versions) => unique(versions.map(({ materialId }) => materialId))),
      scope: z.string().min(1),
    }),
    starts: z
      .array(start)
      .min(1)
      .refine((starts) => unique(starts.map(({ previewId }) => previewId))),
    state: z.enum(['running', 'stopped', 'failed', 'done']),
    stopReason: z
      .enum([
        'learner',
        'host-restarted',
        'plugin-disabled',
        'executor-lost',
        'environment-removed',
      ])
      .nullable(),
    failure: z
      .strictObject({
        reason: z.enum(['storage-error', 'processor-unavailable', 'source-file-missing']),
        detail: z.string(),
        stepIds: z.tuple([]),
      })
      .nullable(),
    executorSessionId: z.null(),
    lessons: z.tuple([]),
    processingCounts: partCounts,
    repairs: z.tuple([]),
    actualCost: z.null(),
    outcome: z.strictObject({ kind: z.literal(KNOWLEDGE_BASE) }).nullable(),
    closure: z.strictObject({ reason: z.literal('restarted'), at: time }).nullable(),
    createdAt: time,
    updatedAt: time,
    finishedAt: time.nullable(),
  })
  .refine(({ state, stopReason, failure, outcome, finishedAt, closure }) =>
    [
      (state === 'stopped') === (stopReason !== null),
      (state === 'failed') === (failure !== null),
      (state === 'done') === (outcome !== null),
      (state === 'done') === (finishedAt !== null),
      closure === null || state !== 'running',
    ].every(Boolean),
  ) satisfies z.ZodType<BuildOperation>
const part = z.strictObject({
  operationId: id,
  partId: formats.recordPartId,
  courseId: id,
  version: formats.materialVersionRef,
  locator: sourceRef.shape.locator,
  fragmentRange: z
    .strictObject({ resultNumber: positive, first: count, last: count })
    .refine(({ first, last }) => last >= first && last - first < MAX_PORTION_FRAGMENTS),
  processingKind: z.literal(SEARCH_DATA),
  processorId: z.string().min(1),
  state: z.enum(['not-started', 'processing', 'read']),
  unreadReason: z.null(),
  sends: z.tuple([]),
  repeatConfirmationId: z.null(),
  contentFileId: z.null(),
  imageFileIds: z.tuple([]),
  innerGaps: z.tuple([]),
  cost: z.null(),
  updatedAt: time,
}) satisfies z.ZodType<BuildPart>

const baseKey = ({ courseId, baseNumber }: Pick<KnowledgeBase, 'courseId' | 'baseNumber'>) =>
  `${courseId}/${String(baseNumber)}`
const operationKey = ({ operationId }: BuildOperation) => operationId
const partKey = ({ operationId, partId }: BuildPart) => `${operationId}/${partId}`

/**
 * @param key The exact numbered course slot.
 * @param value Original native payload.
 * @returns Strict data only at its matching base address.
 */
export function parseKnowledgeBaseRecord(key: string, value: unknown) {
  const { data } = base.safeParse(value)
  return data && key === baseKey(data) ? data : undefined
}
parseKnowledgeBaseRecord.recordSchema = base

/**
 * @param key The global operation slot.
 * @param value Original native payload.
 * @returns Only a strict local knowledge-base operation matching its slot.
 */
export function parseKnowledgeBaseOperationRecord(key: string, value: unknown) {
  const { data } = operation.safeParse(value)
  return data && key === operationKey(data) ? data : undefined
}
parseKnowledgeBaseOperationRecord.recordSchema = operation

/**
 * @param key The exact operation and numbered part slot.
 * @param value Original native payload.
 * @returns The strict numbered search-data portion, without any send or output payload.
 */
export function parseKnowledgeBasePartRecord(key: string, value: unknown) {
  const { data } = part.safeParse(value)
  return data && key === partKey(data) ? data : undefined
}
parseKnowledgeBasePartRecord.recordSchema = part

type Table = formats.KnowledgeBaseTable
const ownField = (raw: unknown, key: string): unknown =>
  Object.getOwnPropertyDescriptor(Object(raw), key)?.value
const validKey = (table: Table, key: string) =>
  formats.isNativeRowKey(nativeDomain.tables, table, key)

/**
 * Bind one table family to the same reader and writer ownership contract.
 * @param table The native family carrying the local records.
 * @param parse Its strict, address-aware decoder.
 * @param keyOf The exact occupied slot for a validated insertion.
 * @returns Classification and acknowledged writes under one ownership contract.
 */
function records<T extends { courseId: string }>(
  table: Table,
  parse: RecordContract<T>['parse'],
  keyOf: (value: T) => string,
) {
  const contract: RecordContract<T> = {
    version: nativeDomain.tables[table].recordVersion,
    parse,
    ownerOf: (value) => value.courseId,
    verifyOwner(key, raw) {
      const courseId = id.safeParse(ownField(ownField(raw, 'data'), 'courseId')).data
      if (!courseId || courseId !== ownField(raw, 'owner')) return false
      const addressed = formats.courseAtNativeKey(table, key)
      return addressed === undefined || addressed === courseId
    },
  }
  const classify = (rows: Parameters<typeof createRecordReader>[1], report: RecordDiagnosticSink) =>
    createRecordReader(table, rows, contract, report, (key) => validKey(table, key))
  const snapshot = (store: PublishedCourseStore) => [...store.table(table).entries()]
  return {
    reader(store: PublishedCourseStore, report: RecordDiagnosticSink) {
      return classify(store.table(table), report)
    },
    snapshot,
    classifySnapshot(rows: ReturnType<typeof snapshot>) {
      return classify({ entries: () => rows }, ignoreDiagnostic)
    },
    write(writer: ReturnType<typeof createRecordWriter>, value: T, signal: AbortSignal) {
      const { courseId } = value
      const envelope = { v: contract.version, owner: courseId, data: value }
      return writer.write({ table, key: keyOf(value), courseId, value: envelope, contract, signal })
    },
  }
}
const operations = records('operations', parseKnowledgeBaseOperationRecord, operationKey)
const bases = records('knowledge_bases', parseKnowledgeBaseRecord, baseKey)
const parts = records('processing_parts', parseKnowledgeBasePartRecord, partKey)
const unavailable = () => storageUnavailable('read-failed', 'Хранилище недоступно.')
const ignoreDiagnostic = () => {}

/**
 * @param store The ready native domain.
 * @param report Metadata-only diagnostics for its occupied slots.
 * @returns All live build families for the ordinary publication and deletion inventories.
 */
export function inspectKnowledgeBaseInventory(
  store: PublishedCourseStore,
  report: RecordDiagnosticSink,
) {
  return [
    operations.reader(store, report),
    bases.reader(store, report),
    parts.reader(store, report),
  ] as const
}

function ownedRows<T>(read: ReturnType<typeof createRecordReader<T>>, courseId: string) {
  const scope = read.course(courseId)
  if (scope.unreadableProfileRecords.length) throw unavailable()
  return scope.records.map(([, row]) => {
    if (row.kind !== 'readable') throw unavailable()
    return row.data
  })
}

function matchesPlannedPart(
  row: BuildPart,
  source: KnowledgeBase['sources'][number],
  processorId: string,
  ordinal: number,
) {
  return (
    row.partId === numberedPartId(ordinal + 1) &&
    isDeepStrictEqual(row.version, source.version) &&
    row.processorId === processorId &&
    row.fragmentRange.resultNumber === source.resultNumber
  )
}

/**
 * A base is usable as start evidence only when its portions cover each exact source once.
 * @param rows Readable parts in exact ordinal order.
 * @param target The base whose pins and counts must match.
 * @returns Exact source counts from acknowledged parts, if their plan and stored counts agree.
 */
function indexedSources(rows: BuildPart[], target: KnowledgeBase) {
  let ordinal = 0
  const sources: KnowledgeBase['sources'] = []
  for (const source of target.sources) {
    const { fragmentCount, indexedCount } = source
    let next = 0
    let ready = 0
    while (next < fragmentCount) {
      const row = rows[ordinal]
      if (!row || !matchesPlannedPart(row, source, target.model.processorId, ordinal))
        throw unavailable()
      const { first, last } = row.fragmentRange
      if (first !== next || last >= fragmentCount) throw unavailable()
      if (row.state === 'read') ready += last - first + 1
      next = last + 1
      ordinal++
    }
    // The part is authoritative; the base's separate counts can lag an acknowledged part.
    if (indexedCount > ready) throw unavailable()
    sources.push({ ...source, indexedCount: ready })
  }
  if (ordinal !== rows.length) throw unavailable()
  return sources
}

function operationParts(value: BuildOperation, partRows: ReturnType<typeof parts.reader>) {
  const { courseId, operationId } = value
  // The slot includes only the global operation ID. A well-formed foreign row using that ID
  // must refuse the join, rather than disappear in a course-filtered scan.
  const rows = [...partRows.entries()].flatMap(([key, row]) => {
    if (!key.startsWith(`${operationId}/`)) return []
    if (row.kind !== 'readable' || row.data.courseId !== courseId) throw unavailable()
    return [row.data]
  })
  rows.sort((a, b) => Number(a.partId.slice(1)) - Number(b.partId.slice(1)))
  return rows
}

function joinInitial(
  value: BuildOperation,
  target: KnowledgeBase,
  partRows: ReturnType<typeof parts.reader>,
) {
  const versions = target.sources.map(({ version }) => version)
  if (!isDeepStrictEqual(versions, value.subject.materials)) throw unavailable()
  const rows = operationParts(value, partRows)
  indexedSources(rows, target)
  if (rows.length !== value.processingCounts.total) throw unavailable()
  const counts = countBuildParts(rows)
  if (counts.ready < value.processingCounts.ready) throw unavailable()
  return { operation: publishedOperation(value, target, counts), base: target, parts: rows }
}

/**
 * Read the predecessor's immutable dense plan from its settled rows, not from the reused base slot.
 * @param operation The original operation, which never persisted a separate pin list.
 * @param rows The exact operation-owned parts in ordinal order.
 * @returns The original dense source pins; a failed/empty join grants no coverage.
 */
function predecessorPins(operation: BuildOperation, rows: BuildPart[]) {
  return operation.subject.materials.map((version) => {
    const planned = rows.filter((part) => isDeepStrictEqual(part.version, version))
    const first = planned[0]
    const last = planned.at(-1)
    if (!first || !last) throw unavailable()
    return {
      version,
      resultNumber: first.fragmentRange.resultNumber,
      fragmentCount: last.fragmentRange.last + 1,
      indexedCount: 0,
    }
  })
}

function samePartSource(part: BuildPart, source: KnowledgeBase['sources'][number]) {
  return (
    isDeepStrictEqual(part.version, source.version) &&
    part.fragmentRange.resultNumber === source.resultNumber
  )
}

/**
 * Each gap in a sparse plan must be covered by an earlier acknowledged portion of that same pin.
 * @param source The candidate's frozen numbered source result.
 * @param rows The candidate's strictly ordered sparse parts.
 * @param retained Known read portions from same-base predecessor operations only.
 * @returns A joined count; no unknown or unstarted row supplies inherited authority.
 */
function reconciledCount(
  source: KnowledgeBase['sources'][number],
  rows: BuildPart[],
  retained: BuildPart[],
) {
  const positions = new Set<number>()
  const mark = ({ fragmentRange: { first, last } }: BuildPart) => {
    for (let position = first; position <= last; position++) positions.add(position)
  }
  retained.filter((row) => samePartSource(row, source)).forEach(mark)
  let end = -1
  for (const row of rows) {
    const {
      state,
      fragmentRange: { first, last },
    } = row
    if (first <= end || last >= source.fragmentCount) throw unavailable()
    end = last
    if (state === 'read') mark(row)
    else for (let position = first; position <= last; position++) positions.delete(position)
  }
  const pending = rows.reduce((count, row) => {
    const { first, last } = row.fragmentRange
    return row.state === 'read' ? count : count + last - first + 1
  }, 0)
  if (positions.size + pending !== source.fragmentCount) throw unavailable()
  return positions.size
}

/**
 * Use only exact earlier read ranges to account for gaps in this sparse plan.
 * @param base The candidate and its frozen full source set.
 * @param rows The exact owned rows of this operation.
 * @param older Earlier joined operations for the same base with the same model.
 * @returns Strict acknowledged per-source fragment counts for the candidate.
 */
function reconciliationCounts(base: KnowledgeBase, rows: BuildPart[], older: KnowledgeBaseBuild[]) {
  if (!older.length) throw unavailable()
  const retained = older.flatMap(({ parts }) => parts.filter(({ state }) => state === 'read'))
  const sources = base.sources.map((source) => {
    const selected = rows.filter((row) => samePartSource(row, source))
    return { ...source, indexedCount: reconciledCount(source, selected, retained) }
  })
  for (const [ordinal, row] of rows.entries()) {
    const source = sources.find((source) => samePartSource(row, source))
    if (!source || !matchesPlannedPart(row, source, base.model.processorId, ordinal))
      throw unavailable()
  }
  return sources
}

/**
 * One base slot is reused only after the new deciding operation has acknowledged complete work.
 * @param value Settled operation and its frozen scope.
 * @param target The one durable, currently published course/base slot.
 * @param rows This operation's exact own portion rows.
 * @param older Earlier joined operations for this same course and base number only.
 * @returns The exact candidate or archive; only the durable pointer can publish it.
 */
function joinReconciliation(
  value: BuildOperation,
  target: KnowledgeBase,
  rows: BuildPart[],
  older: KnowledgeBaseBuild[],
): KnowledgeBaseBuild {
  const { reconciliationSources, operationId, subject } = value
  const linked = target.operationId === operationId
  const pins = reconciliationSources ?? predecessorPins(value, rows)
  if (
    !isDeepStrictEqual(
      pins.map(({ version }) => version),
      subject.materials,
    )
  )
    throw unavailable()
  const counts = countBuildParts(rows)
  if (rows.length !== value.processingCounts.total || counts.ready < value.processingCounts.ready)
    throw unavailable()
  if (value.state === 'done' && counts.unfinished) throw unavailable()
  const base = {
    ...target,
    operationId,
    sources: pins.map((pin) => ({ ...pin, indexedCount: 0 })),
    completedAt: null,
  }
  const sources = reconciliationSources
    ? reconciliationCounts(base, rows, older)
    : indexedSources(rows, base)
  if (!linked)
    return {
      operation: value,
      base: { ...base, sources, completedAt: value.finishedAt },
      parts: rows,
      published: false,
    }
  if (!isDeepStrictEqual(target.sources, sources)) throw unavailable()
  return { operation: publishedOperation(value, target, counts), base: target, parts: rows }
}

function operationSlot(bases: KnowledgeBase[], value: BuildOperation) {
  const target = bases.find(({ baseNumber }) => baseNumber === value.baseNumber)
  if (!target || !isDeepStrictEqual(target.model, value.subject.model)) throw unavailable()
  if (bases.some((base) => base.operationId === value.operationId && base !== target))
    throw unavailable()
  return target
}

function assertArchive(
  value: BuildOperation,
  target: KnowledgeBase,
  operations: BuildOperation[],
  older: KnowledgeBaseBuild[],
) {
  if (value.reconciliationSources && value.state !== 'done') return
  const owner = operations.find(({ operationId }) => operationId === target.operationId)
  if (!owner?.reconciliationSources || owner.createdAt <= value.createdAt) throw unavailable()
  if (!value.reconciliationSources && (older.length || value.state === 'running'))
    throw unavailable()
}

/**
 * @param operations Exact strict course operations; stray prerequisite rows never decide a start.
 * @param bases The occupied course slots, including possible unwritten start prerequisites.
 * @param partRows Reader used to fence mismatched owner, duplicate and unreadable part slots.
 * @returns Joined current and archived operations in reservation order.
 */
function joinBuildHistory(
  operations: BuildOperation[],
  bases: KnowledgeBase[],
  partRows: ReturnType<typeof parts.reader>,
) {
  const builds: KnowledgeBaseBuild[] = []
  operations.sort((left, right) => left.createdAt.localeCompare(right.createdAt))
  for (const value of operations) {
    const target = operationSlot(bases, value)
    const linked = target.operationId === value.operationId
    const older = builds.filter(({ base }) => base.baseNumber === value.baseNumber)
    if (older.some(({ operation }) => operation.createdAt === value.createdAt)) throw unavailable()
    if (linked && !value.reconciliationSources) {
      // An earlier same-slot operation cannot pass archive validation against this initial pointer.
      builds.push(joinInitial(value, target, partRows))
      continue
    }
    if (!linked) assertArchive(value, target, operations, older)
    builds.push(joinReconciliation(value, target, operationParts(value, partRows), older))
  }
  return builds
}

/**
 * Prove the original successor and its current published slot with the ordinary strict build join.
 * The slot may now point to a completed same-base reconciliation, not to an unrelated build.
 * @param inventory Readers for the deleting course's exact approved storage scope.
 * @param old The retired collection's exact base.
 * @param receipt The receipt to verify without treating a pointer alone as proof.
 * @returns Whether this receipt can independently supply absent authority.
 */
export function hasCompletedRetirementSuccessor(
  inventory: ReturnType<typeof inspectKnowledgeBaseInventory>,
  old: KnowledgeBase,
  receipt: BaseRetirement,
) {
  try {
    const [operationRows, bases, partRows] = inventory
    const { courseId } = old
    const { replacementBaseNumber: baseNumber, replacementOperationId } = receipt
    const slot = bases.read(baseKey({ courseId, baseNumber }))
    if (slot.kind !== 'readable' || slot.owner !== courseId) return false
    if (isDeepStrictEqual(slot.data.model, old.model)) return false
    const operations = ownedRows(operationRows, courseId).filter(
      (row) => row.baseNumber === baseNumber,
    )
    const builds = joinBuildHistory(operations, [slot.data], partRows)
    const published = builds.find(({ published }) => published !== false)
    const original = builds.find(
      ({ operation }) => operation.operationId === replacementOperationId,
    )
    return completedAuthority(published) && completedAuthority(original)
  } catch {
    return false
  }
}

const completedAuthority = (build: KnowledgeBaseBuild | undefined) =>
  build?.operation.state === 'done' &&
  build.base.completedAt !== null &&
  build.base.sources.every(({ indexedCount, fragmentCount }) => indexedCount === fragmentCount)

function assertRetirements(bases: KnowledgeBase[], builds: KnowledgeBaseBuild[]) {
  for (const slot of bases) {
    const receipt = slot.retirement
    if (!receipt) continue
    const owner = builds.find(({ operation }) => operation.operationId === slot.operationId)
    const switchTo = builds.find(
      ({ operation }) => operation.operationId === receipt.replacementOperationId,
    )
    if (!owner || !switchTo || !completedAuthority(switchTo)) throw unavailable()
    if (switchTo.base.baseNumber !== receipt.replacementBaseNumber) throw unavailable()
    if (isDeepStrictEqual(slot.model, switchTo.base.model)) throw unavailable()
  }
}

function writableRetirement(history: BuildHistory, target: KnowledgeBase, receipt: BaseRetirement) {
  const owner = history.builds.find(({ base }) => base.operationId === target.operationId)
  const replacement = history.builds.find(
    ({ operation }) => operation.operationId === receipt.replacementOperationId,
  )
  if (!owner || !replacement || replacement.published === false || owner.published === false) return
  if (
    !completedAuthority(replacement) ||
    replacement.base.baseNumber !== receipt.replacementBaseNumber
  )
    return
  if (
    owner.operation.state === 'running' ||
    isDeepStrictEqual(owner.base.model, replacement.base.model)
  )
    return
  return owner.base
}

function publishedOperation(
  value: BuildOperation,
  target: KnowledgeBase,
  counts: BuildOperation['processingCounts'],
): BuildOperation {
  if (target.completedAt === null) {
    if (value.state === 'done') throw unavailable()
    return value
  }
  if (counts.unfinished) throw unavailable()
  if (value.state === 'done') return value
  if (value.state !== 'running') throw unavailable()
  // The separately acknowledged base decides publication before the technical operation mark.
  return {
    ...value,
    state: 'done',
    outcome: { kind: KNOWLEDGE_BASE },
    processingCounts: counts,
    updatedAt: target.updatedAt,
    finishedAt: value.reconciliationSources ? target.updatedAt : target.completedAt,
  }
}

type CourseCheck = {
  pending(courseId: string): { lastFailure: string | null } | undefined
  canChange(courseId: string): boolean
}

/**
 * @param store The ready native domain.
 * @param writer The opening's observed-record writer.
 * @param check The ordinary deletion and course mutation gates.
 * @returns Confirmed reads and ordered writes; the service supplies the course scope and decision.
 */
export function bindKnowledgeBaseRecords(
  store: PublishedCourseStore,
  writer: ReturnType<typeof createRecordWriter>,
  check: CourseCheck,
) {
  const unprovedInterruption = new Set<string>()
  const answeringWhileUnsettled = new Map<string, BuildHistory>()
  const historyRows = () =>
    [operations.snapshot(store), bases.snapshot(store), parts.snapshot(store)] as const
  let last:
    { courseId: string; rows: ReturnType<typeof historyRows>; history: BuildHistory } | undefined
  function readTitle(courseId: string) {
    const pending = check.pending(courseId)
    if (pending)
      return { kind: 'course-deleting', courseId, lastFailure: pending.lastFailure } as const
    const course = readMaterialCourse(store, courseId)
    if (!course) return { kind: 'course-not-found', courseId } as const
    return { kind: 'admitted', title: course.title } as const
  }
  /**
   * Refuse unsettled slots even if the native table already exposes provisional bytes.
   * @param courseId The addressed owner under its course queue or synchronous release.
   * @returns A same-turn history read, left unused when releasing a retained answer.
   */
  function admitRead(courseId: string): () => BuildHistory {
    if (unprovedInterruption.has(courseId)) throw unavailable()
    requireSettledKnowledgeBase(store, courseId)
    return () =>
      readConfirmed(() => {
        const rows = historyRows()
        // A settled-slot check and an exact fresh inventory still precede every reuse.
        // Foreign unreadable rows also affect admission; never compare just this course's rows.
        if (last?.courseId === courseId && isDeepStrictEqual(rows, last.rows)) return last.history
        const operationRows = operations.classifySnapshot(rows[0])
        const baseRows = bases.classifySnapshot(rows[1])
        const partRows = parts.classifySnapshot(rows[2])
        const ownBases = ownedRows(baseRows, courseId)
        ownedRows(partRows, courseId)
        const builds = joinBuildHistory(ownedRows(operationRows, courseId), ownBases, partRows)
        assertRetirements(ownBases, builds)
        if (builds.filter(({ operation }) => operation.state === 'running').length > 1)
          throw unavailable()
        if (
          !unique(
            builds.flatMap(({ operation }) => operation.starts.map(({ previewId }) => previewId)),
          )
        )
          throw unavailable()
        const lastBaseNumber = ownBases.reduce(
          (last, { baseNumber }) => Math.max(last, baseNumber),
          0,
        )
        const history = { builds, lastBaseNumber }
        last = { courseId, rows: structuredClone(rows), history }
        return history
      })
  }
  function read(courseId: string) {
    const readHistory = admitRead(courseId)
    return readHistory()
  }
  /**
   * Let search use only preceding confirmed facts while one exact build write is unsettled.
   * Management reads and effects still require all slots to settle or an authoritative reopen.
   * @param courseId The owner of the queued write.
   * @param table The observed family.
   * @param key The exact slot being written.
   * @param write The existing native acknowledgement path.
   * @returns The write's actual outcome, with no retry on unknown acknowledgement.
   */
  async function observeAnswering<T>(
    courseId: string,
    table: Table,
    key: string,
    write: () => Promise<T>,
  ) {
    let history: BuildHistory | undefined
    try {
      history = read(courseId)
    } catch {
      // Prerequisites need not form a joined build yet. That cannot grant search authority.
    }
    const first = history?.builds[0]
    if (!history || !first) return write()
    const mayAnswer = history.builds.some(
      ({ base }) => base.completedAt !== null || !isDeepStrictEqual(base.model, first.base.model),
    )
    if (!mayAnswer) return write()
    answeringWhileUnsettled.set(courseId, history)
    try {
      return await write()
    } finally {
      if (isRecordPutSettled(store, table, key)) answeringWhileUnsettled.delete(courseId)
    }
  }
  async function decide(operation: BuildOperation, signal: AbortSignal) {
    signal.throwIfAborted()
    await observeAnswering(operation.courseId, 'operations', operationKey(operation), () =>
      operations.write(writer, operation, signal),
    )
  }
  async function settlePublishedOwner(target: KnowledgeBase, signal: AbortSignal) {
    const saved = bases.reader(store, ignoreDiagnostic).read(baseKey(target))
    if (saved.kind !== 'readable') throw unavailable()
    const { courseId, operationId, completedAt } = saved.data
    if (completedAt === null) return
    const raw = operations.reader(store, ignoreDiagnostic).read(operationId)
    if (raw.kind !== 'readable') throw unavailable()
    if (raw.data.state === 'done') return
    const owner = read(courseId).builds.find(
      ({ operation }) => operation.operationId === operationId,
    )
    if (owner?.operation.state !== 'done') throw unavailable()
    // The base proves the terminal outcome only while it still points at this exact operation.
    await decide(owner.operation, signal)
  }
  return {
    readTitle,
    read,
    readUnsettledAnswering: (courseId: string) => answeringWhileUnsettled.get(courseId),
    hasRetirement(address: Pick<KnowledgeBase, 'courseId' | 'baseNumber'>) {
      // This exact slot can deny replay even when joined history cannot authorize effects.
      const saved = bases.reader(store, ignoreDiagnostic).read(baseKey(address))
      return saved.kind === 'readable' && saved.data.retirement !== undefined
    },
    decide,
    async recordRetirement(target: KnowledgeBase, receipt: BaseRetirement, signal: AbortSignal) {
      if (readTitle(target.courseId).kind !== 'admitted') return false
      const owner = writableRetirement(read(target.courseId), target, receipt)
      if (!owner) return false
      const { retirement, ...pinned } = owner
      if (!isDeepStrictEqual(pinned, target)) return false
      const previous = receipt.phase === 'absent' ? { ...receipt, phase: 'attempted' } : undefined
      if (!isDeepStrictEqual(previous, retirement)) return false
      await observeAnswering(pinned.courseId, 'knowledge_bases', baseKey(pinned), () =>
        bases.write(writer, { ...pinned, retirement: receipt }, signal),
      )
      return true
    },
    async recordPart(value: BuildPart, signal: AbortSignal) {
      await observeAnswering(value.courseId, 'processing_parts', partKey(value), () =>
        parts.write(writer, value, signal),
      )
    },
    /**
     * A same-base rebuild leaves the previous pointer in place until the complete deciding write.
     * @param target The candidate selected by the acknowledged operation.
     * @param rows The exact settled own portions of this operation.
     * @param updatedAt Timestamp of this publication attempt.
     * @param signal The current ordered native write scope.
     * @param operation The deciding operation (legacy first-build paths may omit it).
     * @param requireCurrent Recheck publication authority after settling a previous pointer owner.
     * @returns The acknowledged progress or the unmodified candidate until complete.
     */
    async recordProgress(
      target: KnowledgeBase,
      rows: BuildPart[],
      updatedAt: string,
      signal: AbortSignal,
      operation?: BuildOperation,
      requireCurrent?: () => void,
    ) {
      if (operation?.reconciliationSources) {
        if (rows.some(({ state }) => state !== 'read')) return target
        await settlePublishedOwner(target, signal)
        const saved = bases.reader(store, ignoreDiagnostic).read(baseKey(target))
        if (saved.kind !== 'readable') throw unavailable()
        const sources = target.sources.map((source) => ({
          ...source,
          indexedCount: source.fragmentCount,
        }))
        const completedAt = saved.data.completedAt ?? updatedAt
        const next = { ...target, sources, completedAt, updatedAt }
        requireCurrent?.()
        await observeAnswering(next.courseId, 'knowledge_bases', baseKey(next), () =>
          bases.write(writer, next, signal),
        )
        return next
      }
      const sources = indexedSources(rows, target)
      const complete = sources.every(
        ({ indexedCount, fragmentCount }) => indexedCount === fragmentCount,
      )
      const completedAt = complete ? updatedAt : null
      if (completedAt === null && isDeepStrictEqual(sources, target.sources)) return target
      const next = { ...target, sources, completedAt, updatedAt }
      await observeAnswering(next.courseId, 'knowledge_bases', baseKey(next), () =>
        bases.write(writer, next, signal),
      )
      return next
    },
    readForRecovery(courseId: string, requireTranscriptSettled: (id: string) => void) {
      try {
        if (readTitle(courseId).kind !== 'admitted') return
        requireTranscriptSettled(courseId)
        const history = read(courseId)
        // A published base can already settle a lagging operation without a stop write.
        const needsStop = history.builds.some(({ operation }) => operation.state === 'running')
        if (needsStop) writer.requireCourseMutation(courseId)
        return history
      } catch {
        // Keep this opening's unproved interruption from looking live, without changing its bytes.
        unprovedInterruption.add(courseId)
      }
    },
    *interrupted() {
      // Candidates do not grant writes. Recovery rejoins acknowledged records in course order.
      for (const [, row] of operations.reader(store, ignoreDiagnostic).entries()) {
        if (row.kind !== 'readable' || row.data.state !== 'running') continue
        yield row.data
      }
    },
    title(courseId: string) {
      const course = readTitle(courseId)
      if (course.kind === 'admitted' && !check.canChange(courseId)) throw unavailable()
      return course
    },
    admitRead,
    async prepare(admission: BuildAdmission, signal: AbortSignal) {
      if (admission.kind === 'resume') {
        const { base, parts, operation } = admission
        if (operation.reconciliationSources) return
        const sources = indexedSources(parts, base)
        if (isDeepStrictEqual(sources, base.sources)) return
        // The parts already have ACKs; only the lagging base projection needs a write.
        await bases.write(writer, { ...base, sources, updatedAt: operation.updatedAt }, signal)
        return
      }
      for (const row of admission.parts) {
        signal.throwIfAborted()
        await parts.write(writer, row, signal)
      }
      if (admission.operation.reconciliationSources) return
      signal.throwIfAborted()
      await bases.write(writer, admission.base, signal)
    },
  }
}

/**
 * Keep a durable starting decision separate from visibility as a live build.
 * @param records The strict native history and course facts of this opening.
 * @param guards The opening's observed inputs to read and retained-frame admission.
 * @param guards.generation The classified generation of this opening.
 * @param guards.executionReadable Whether executor loss has left an unconfirmed stop.
 * @param guards.requireTranscriptSettled Source authority, checked before build history.
 * @returns Scoped history access, without taking a replacement snapshot to release a frame.
 */
export function scopeKnowledgeBaseOperationReads(
  records: Pick<ReturnType<typeof bindKnowledgeBaseRecords>, 'readTitle' | 'admitRead'>,
  guards: {
    generation: StoreGeneration
    executionReadable(courseId: string): boolean
    requireTranscriptSettled(courseId: string): void
  },
) {
  return {
    readTitle: records.readTitle,
    admitRead(courseId: string) {
      guards.requireTranscriptSettled(courseId)
      if (guards.generation.kind !== 'current' || !guards.executionReadable(courseId))
        throw unavailable()
      return records.admitRead(courseId)
    },
  }
}
