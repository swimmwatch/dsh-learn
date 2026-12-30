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
  requireSettledKnowledgeBase,
} from '../../storage/record-writer.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import type { StoreGeneration } from '../../storage/store-state.ts'
import { readConfirmed } from '../../storage/store-write-errors.ts'
import type {
  BuildAdmission,
  BuildHistory,
  BuildOperation,
  BuildPart,
  KnowledgeBase,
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
const source = z
  .strictObject({
    version: formats.materialVersionRef,
    resultNumber: positive,
    fragmentCount: positive,
    indexedCount: count,
  })
  .refine(({ fragmentCount, indexedCount }) => indexedCount <= fragmentCount)
const base = z.strictObject({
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
}) satisfies z.ZodType<KnowledgeBase>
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

const baseKey = ({ courseId, baseNumber }: KnowledgeBase) => `${courseId}/${String(baseNumber)}`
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
  return {
    reader(store: PublishedCourseStore, report: RecordDiagnosticSink) {
      return createRecordReader(table, store.table(table), contract, report, (key) =>
        validKey(table, key),
      )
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

function operationBase(value: BuildOperation, allBases: KnowledgeBase[]) {
  const { operationId, baseNumber, subject } = value
  const linked = allBases.filter((candidate) => candidate.operationId === operationId)
  const [target] = linked
  if (linked.length !== 1 || target?.baseNumber !== baseNumber) throw unavailable()
  if (!isDeepStrictEqual(target.model, subject.model)) throw unavailable()
  if (
    !isDeepStrictEqual(
      target.sources.map(({ version }) => version),
      subject.materials,
    )
  )
    throw unavailable()
  return target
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

function join(
  value: BuildOperation,
  allBases: KnowledgeBase[],
  partRows: ReturnType<typeof parts.reader>,
) {
  const target = operationBase(value, allBases)
  const rows = operationParts(value, partRows)
  indexedSources(rows, target)
  if (rows.length !== value.processingCounts.total) throw unavailable()
  const counts = countBuildParts(rows)
  if (counts.ready < value.processingCounts.ready) throw unavailable()
  return { operation: publishedOperation(value, target, counts), base: target, parts: rows }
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
    finishedAt: target.completedAt,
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
        const [operationRows, baseRows, partRows] = inspectKnowledgeBaseInventory(
          store,
          ignoreDiagnostic,
        )
        const ownBases = ownedRows(baseRows, courseId)
        ownedRows(partRows, courseId)
        const builds = ownedRows(operationRows, courseId).map((value) =>
          join(value, ownBases, partRows),
        )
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
        return { builds, lastBaseNumber }
      })
  }
  function read(courseId: string) {
    const readHistory = admitRead(courseId)
    return readHistory()
  }
  async function decide(operation: BuildOperation, signal: AbortSignal) {
    signal.throwIfAborted()
    await operations.write(writer, operation, signal)
  }
  return {
    readTitle,
    read,
    decide,
    async recordPart(value: BuildPart, signal: AbortSignal) {
      await parts.write(writer, value, signal)
    },
    async recordProgress(
      target: KnowledgeBase,
      rows: BuildPart[],
      updatedAt: string,
      signal: AbortSignal,
    ) {
      const sources = indexedSources(rows, target)
      const complete = sources.every(
        ({ indexedCount, fragmentCount }) => indexedCount === fragmentCount,
      )
      const completedAt = complete ? updatedAt : null
      if (completedAt === null && isDeepStrictEqual(sources, target.sources)) return target
      const next = { ...target, sources, completedAt, updatedAt }
      await bases.write(writer, next, signal)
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
