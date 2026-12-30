import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

import { COURSE_CLEANUP_FAILURE } from '../../../shared/course-read-errors.ts'
import { courseRecordContract } from '../../library/index.ts'
import { inspectKnowledgeBaseInventory } from '../../materials/index.ts'
import {
  deletionEvidenceChecksum,
  type IndexRetirementEvidence,
  indexRetirementEvidence,
} from '../../storage/deletion-scope-evidence.ts'
import {
  baseRetirementGeneration,
  indexRetirementGeneration,
  preMaterialGeneration,
  storeGeneration,
} from '../../storage/generation-history.ts'
import { nativeDomain, type openNativeDomain } from '../../storage/native-domain.ts'
import { classifyRecord } from '../../storage/record-envelope.ts'
import { conversationLinkKey, courseAtNativeKey, profileKey } from '../../storage/record-formats.ts'
import { storageUnavailable } from '../../storage/store-error.ts'
import { readStoreGeneration } from '../../storage/store-state.ts'
import {
  isUnknownWriteFailure,
  readConfirmed,
  writeConfirmed,
} from '../../storage/store-write-errors.ts'
import type {
  ApprovedIndexTarget,
  DeletionCleanupRepository,
  IndexRetirementAttempt,
  IndexRetirementChange,
  WriteIndexRetirement,
} from '../service/finish-course-deletion.ts'
import type { CourseDeletionScope } from '../service/preview-course-deletion.ts'
import { confirmationContract } from './course-agent-records.ts'
import { bindPendingCourseDeletion, readableDeletionChecksum } from './course-deletion-decision.ts'
import {
  bindCourseDeletionInventory,
  isRemainingDeletionScope,
} from './course-deletion-inventory.ts'

type Store = Pick<Awaited<ReturnType<typeof openNativeDomain>>, 'table'>
type Inventory = ReturnType<typeof bindCourseDeletionInventory>
type PendingReader = ReturnType<typeof bindPendingCourseDeletion>
type Pending = NonNullable<ReturnType<PendingReader['readPending']>>
type CaptureFiles = Parameters<typeof bindCourseDeletionInventory>[1]
type PriorInventory = Parameters<typeof bindCourseDeletionInventory>[2]
type RemoveFiles = (
  courseId: string,
  rows: ReadonlyMap<string, unknown>,
  expected: CourseDeletionScope['inventory']['files'],
) => boolean
type Attempt = IndexRetirementAttempt
type Cleanup = Extract<ReturnType<DeletionCleanupRepository['prove']>, { kind: 'verified' }> & {
  targets: readonly ApprovedIndexTarget[]
  receipts: readonly IndexRetirementEvidence[]
  changeReceipt(attempt: Attempt, change: IndexRetirementChange): Promise<boolean>
}
type Failure = Parameters<Cleanup['reportFailure']>[0]
type Slot = { table: 'courses' | 'confirmations'; key: string }
const unverified = { kind: 'unverified' } as const
const scopeFailure = COURSE_CLEANUP_FAILURE.scope
const unknownOutcome = COURSE_CLEANUP_FAILURE.storage
const rereadRequired = { kind: 'storage-unavailable', reason: 'read-failed' } as const

function withIndexRetirement<T extends { indexRetirement?: IndexRetirementEvidence[] | undefined }>(
  data: T,
  receipts: IndexRetirementEvidence[],
) {
  const updated = { ...data }
  if (receipts.length) updated.indexRetirement = receipts
  else delete updated.indexRetirement
  return updated
}

/**
 * A readable course decides in its own row; a damaged course cannot and needs a separate answer.
 * @param store The same opening that classified the deletion candidate.
 * @param pending Candidate proof, not permission to act without a fresh read.
 * @returns The exact authority row and a failure update that preserves its proof.
 */
function exactAuthority(store: Store, pending: Pending) {
  const { courseId } = pending
  if (pending.basis === 'damaged') {
    const slot = { table: 'confirmations', key: pending.confirmationId } as const
    const raw = readConfirmed(() => store.table(slot.table).get(slot.key))
    const row = classifyRecord(slot.key, raw, confirmationContract)
    assert(row.kind === 'readable')
    const { data } = row
    const { subject } = data
    assert(subject.kind === 'delete-damaged-course')
    assert(isDeepStrictEqual(subject.basis, pending.scope))
    return {
      slot,
      raw,
      expected: pending.scope,
      confirmationId: slot.key,
      callingSessionId: pending.callingSessionId,
      receipts: subject.indexRetirement ?? [],
      withIndex: (receipts: IndexRetirementEvidence[]) => ({
        v: confirmationContract.version,
        owner: row.owner,
        data: { ...data, subject: withIndexRetirement(subject, receipts) },
      }),
      withFailure: (lastFailure: Failure, receipts: IndexRetirementEvidence[]) => ({
        v: confirmationContract.version,
        owner: row.owner,
        data: { ...data, subject: withIndexRetirement({ ...subject, lastFailure }, receipts) },
      }),
    }
  }
  const { proof } = pending
  if (!proof) return
  const slot = { table: 'courses', key: courseId } as const
  const raw = readConfirmed(() => store.table(slot.table).get(slot.key))
  const course = classifyRecord(courseId, raw, courseRecordContract)
  assert(course.kind === 'readable')
  const { data } = course
  assert(data.state === 'deleting')
  assert(isDeepStrictEqual(data.deletion.proof, proof))
  if (readableDeletionChecksum(data, proof) !== proof.scope.authorityChecksum) return
  return {
    slot,
    raw,
    expected: proof.scope,
    confirmationId: proof.confirmationId,
    callingSessionId: proof.callingSessionId,
    receipts: data.deletion.indexRetirement ?? [],
    withIndex: (receipts: IndexRetirementEvidence[]) => ({
      v: courseRecordContract.version,
      owner: course.owner,
      data: { ...data, deletion: withIndexRetirement(data.deletion, receipts) },
    }),
    withFailure: (lastFailure: Failure, receipts: IndexRetirementEvidence[]) => ({
      v: courseRecordContract.version,
      owner: course.owner,
      data: { ...data, deletion: withIndexRetirement({ ...data.deletion, lastFailure }, receipts) },
    }),
  }
}

function remainingScope(inventory: Inventory, slot: Slot, expected: CourseDeletionScope) {
  const current = inventory.capture(expected.courseId)
  if ('kind' in current) return
  const rows = current.inventory.rows.filter(
    ({ table, key }) => table !== slot.table || key !== slot.key,
  )
  const remaining = {
    ...current,
    // The ordinary deciding row was verified above, with the self-reference stripped.
    authorityChecksum:
      slot.table === 'courses' ? expected.authorityChecksum : current.authorityChecksum,
    inventory: { ...current.inventory, rows },
  }
  if (isRemainingDeletionScope(expected, remaining)) return remaining
}

function approvedIndexTargets(expected: CourseDeletionScope, confirmationId: string) {
  const { courseId } = expected
  const targets: ApprovedIndexTarget[] = []
  // Use the acknowledged decision, not a scan of the live store or a shrinking set of rows.
  for (const { table, key, checksum } of expected.inventory.rows) {
    if (table !== 'knowledge_bases') continue
    if (courseAtNativeKey(table, key) !== courseId) return
    const baseNumber = Number(key.slice(courseId.length + 1))
    targets.push({ courseId, baseNumber, checksum, confirmationId })
  }
  return targets
}

function nextReceipts(
  receipts: readonly IndexRetirementEvidence[],
  attempt: Attempt,
  change: IndexRetirementChange,
) {
  const prior = receipts.find(({ key }) => key === attempt.key)
  if (change === 'begin') return prior ? undefined : [...receipts, attempt]
  if (!isDeepStrictEqual(prior, attempt)) return
  const others = receipts.filter(({ key }) => key !== attempt.key)
  return change === 'no-launch' ? others : [...others, { ...attempt, phase: 'absent' as const }]
}

const matchesIndex = (target: ApprovedIndexTarget, receipt: IndexRetirementEvidence) =>
  target.confirmationId === receipt.confirmationId &&
  receipt.key === `${target.courseId}/${String(target.baseNumber)}` &&
  target.checksum === receipt.checksum

type KnowledgeInventory = ReturnType<typeof inspectKnowledgeBaseInventory>
type BaseRow = Extract<ReturnType<KnowledgeInventory[1]['read']>, { kind: 'readable' }>

function exactSuccessor(
  [operations, bases]: KnowledgeInventory,
  old: BaseRow,
  retirement: NonNullable<BaseRow['data']['retirement']>,
) {
  const { courseId, model } = old.data
  const next = bases.read(`${courseId}/${String(retirement.replacementBaseNumber)}`)
  if (next.kind !== 'readable' || next.owner !== courseId || !next.data.completedAt) return false
  if (isDeepStrictEqual(next.data.model, model)) return false
  if (next.data.operationId === retirement.replacementOperationId) return true
  // A later same-base reconciliation can move the published pointer, not the original decision.
  const original = operations.read(retirement.replacementOperationId)
  if (original.kind !== 'readable' || original.owner !== courseId) return false
  const { state, baseNumber, subject } = original.data
  return (
    state === 'done' &&
    baseNumber === next.data.baseNumber &&
    isDeepStrictEqual(subject.model, next.data.model)
  )
}

/**
 * A superseded attempt cannot supply a new DELETE, even when its absence is unproved.
 * @param store Opening holding the exact approved inventory.
 * @param targets Native collection targets in the existing course decision.
 * @param generation Generation of those approved targets, not the code's current default.
 * @returns Retained effects tied to the exact approved old row and its confirmed successor.
 */
function inheritedRetirements(
  store: Store,
  targets: readonly ApprovedIndexTarget[],
  generation: number,
) {
  const inherited = new Map<number, IndexRetirementEvidence>()
  if (!targets.length || generation < baseRetirementGeneration) return inherited
  const inventory = inspectKnowledgeBaseInventory(store, () => {})
  const [, bases] = inventory
  const native = store.table('knowledge_bases')
  for (const { courseId, baseNumber, checksum, confirmationId } of targets) {
    const key = `${courseId}/${String(baseNumber)}`
    const row = bases.read(key)
    if (row.kind !== 'readable' || row.owner !== courseId) continue
    const receipt = row.data.retirement
    if (!receipt) continue
    const raw = native.get(key)
    if (deletionEvidenceChecksum(raw) !== checksum) continue
    const { pointId, pointChecksum } = receipt
    const phase = exactSuccessor(inventory, row, receipt) ? receipt.phase : 'attempted'
    inherited.set(baseNumber, { phase, pointId, pointChecksum, key, checksum, confirmationId })
  }
  return inherited
}

/**
 * An earlier proof is not a lease on the remaining data: recheck it before subsequent effects.
 * @param store Opening that holds the deciding row and owned records.
 * @param inventory Independent evidence of remaining rows and bytes.
 * @param candidate Pending facts locating the authority to recheck.
 * @param removeFiles Removes only placements backed by the current proof.
 * @param signal Bounds further effects after an acknowledged step.
 * @param remember Retains a failure even if its durable report cannot be written.
 * @param selectedGeneration The inventory generation required at each record removal.
 * @returns Revalidating effects, or a refusal before any cleanup starts.
 */
function boundCleanup(
  store: Store,
  inventory: Inventory,
  candidate: Pending,
  removeFiles: RemoveFiles,
  signal: AbortSignal,
  remember: (reason: Failure | undefined) => void,
  selectedGeneration: NonNullable<PriorInventory>['generation'],
): Cleanup | typeof unverified {
  const { courseId } = candidate
  // Ordinary deciding rows did not retain an authorization proof before generation 7.
  if (candidate.basis === 'readable' && selectedGeneration < preMaterialGeneration.generation)
    return unverified
  const authority = exactAuthority(store, candidate)
  if (!authority) return unverified
  const { slot, expected, confirmationId, callingSessionId, receipts, withIndex, withFailure } =
    authority
  let raw = authority.raw
  if (expected.generation !== selectedGeneration) return unverified
  const indexTargets = approvedIndexTargets(expected, confirmationId)
  if (!indexTargets) return unverified
  const table = store.table(slot.table)
  function verify() {
    try {
      const live = table.get(slot.key)
      assert(isDeepStrictEqual(live, raw), 'Deciding record changed during cleanup')
      return remainingScope(inventory, slot, expected)
    } catch {
      // An unreadable deciding record does not grant further effects.
    }
  }
  if (!verify()) return unverified
  const inherited = inheritedRetirements(store, indexTargets, selectedGeneration)
  const newTargets = indexTargets.filter(({ baseNumber }) => !inherited.has(baseNumber))

  function canChangeReceipt(attempt: Attempt) {
    if (!newTargets.some((target) => matchesIndex(target, attempt))) return false
    const remaining = verify()
    return (
      remaining?.inventory.rows.some(
        ({ table, key }) => table === 'knowledge_bases' && key === attempt.key,
      ) === true
    )
  }
  async function changeReceipt(attempt: Attempt, change: IndexRetirementChange) {
    if (signal.aborted || selectedGeneration < indexRetirementGeneration) return false
    const checked = indexRetirementEvidence.safeParse([attempt])
    if (!checked.success || !canChangeReceipt(attempt)) return false
    const next = nextReceipts(receipts, attempt, change)
    if (!next) return false
    try {
      await writeConfirmed(() => table.put(slot.key, withIndex(next)))
      return true
    } catch (error) {
      if (isUnknownWriteFailure(error)) remember(unknownOutcome)
      return false
    }
  }

  async function observeDurability(
    task: () => Promise<Awaited<ReturnType<Cleanup['removeRecords']>>>,
  ) {
    try {
      return await task()
    } catch (error) {
      if (!isUnknownWriteFailure(error)) throw error
      remember(unknownOutcome)
      return unknownOutcome
    }
  }

  async function adoptAbsence() {
    if (!indexTargets) return false
    const adopted: IndexRetirementEvidence[] = []
    for (const target of indexTargets) {
      if (receipts.some((receipt) => receipt.phase === 'absent' && matchesIndex(target, receipt)))
        continue
      const prior = inherited.get(target.baseNumber)
      if (prior?.phase !== 'absent') return false
      adopted.push(prior)
    }
    if (!adopted.length) return true
    if (signal.aborted || !verify()) return false
    // Keep the earlier proof in the deciding row before deleting its original base record.
    const update = withIndex([...receipts, ...adopted])
    await writeConfirmed(() => table.put(slot.key, update))
    receipts.push(...adopted)
    raw = update
    return true
  }

  return {
    kind: 'verified',
    targets: newTargets,
    receipts,
    changeReceipt,
    confirmationId,
    callingSessionId,
    archiveSessionIds: candidate.archiveSessionIds,
    stillVerified: () => verify() !== undefined,
    hasVerifiedArchiveLink(sessionId) {
      const current = verify()
      const linkKey = conversationLinkKey(courseId, sessionId)
      return (
        current?.inventory.rows.some(
          ({ table, key }) => table === 'conversation_links' && key === linkKey,
        ) === true
      )
    },
    removeFiles: () =>
      observeDurability(async () => {
        if (!verify()) return scopeFailure
        // Retain original point provenance, including the verified source bytes, until readback.
        if (!(await adoptAbsence())) return COURSE_CLEANUP_FAILURE.record
        const current = verify()
        if (!current) return scopeFailure
        const { rows, files } = current.inventory
        const records = store.table('course_files')
        const metadata = new Map(
          rows
            .filter(({ table }) => table === 'course_files')
            .map(({ key }) => [key, records.get(key)]),
        )
        return removeFiles(courseId, metadata, files) ? undefined : scopeFailure
      }),
    removeRecords: () =>
      observeDurability(async () => {
        const current = verify()
        if (!current || current.inventory.files.length) return scopeFailure
        for (const { table, key, checksum } of current.inventory.rows) {
          if (signal.aborted) return 'interrupted'
          assert(isTable(table), 'Unknown classified cleanup table')
          const records = store.table(table)
          const raw = records.get(key)
          assert(raw !== undefined, 'Verified row disappeared during cleanup')
          const stamp = store.table('store_state').get(profileKey)
          const generation = readStoreGeneration(stamp, selectedGeneration)
          assert(generation.kind === 'current', 'Store generation changed during cleanup')
          assert(deletionEvidenceChecksum(raw) === checksum, 'Verified row changed during cleanup')
          await writeConfirmed(() => records.delete(key))
        }
      }),
    /**
     * Retire the deciding row last so interruption leaves a proof for the next recovery.
     * @returns A failure or interruption if the remaining scope cannot safely be retired.
     */
    removeAuthority: () =>
      observeDurability(async () => {
        const current = verify()
        assert(current, 'Deletion authority no longer has an exact proof')
        assert(
          !current.inventory.rows.length,
          'Owned rows must be absent before retiring authority',
        )
        assert(
          !current.inventory.files.length,
          'Owned files must be absent before retiring authority',
        )
        if (slot.table === 'confirmations' && current.authorityChecksum !== null) {
          await writeConfirmed(() => store.table('courses').delete(courseId))
          if (signal.aborted) return 'interrupted'
          const remaining = verify()
          if (!remaining) return scopeFailure
          assert(remaining.authorityChecksum === null, 'Damaged course row must already be absent')
          assert(!remaining.inventory.rows.length, 'Owned rows reappeared during damaged cleanup')
          assert(!remaining.inventory.files.length, 'Owned files reappeared during damaged cleanup')
        }
        await writeConfirmed(() => table.delete(slot.key))
        remember(undefined)
      }),
    async reportFailure(reason) {
      remember(reason)
      if (reason === unknownOutcome || signal.aborted) return
      try {
        if (!verify()) return
        await writeConfirmed(() => table.put(slot.key, withFailure(reason, receipts)))
      } catch (error) {
        // A known rejection retains the original reason, but a lost ACK requires a reopen.
        if (isUnknownWriteFailure(error)) {
          remember(unknownOutcome)
          return unknownOutcome
        }
      }
    },
  }
}

const isTable = (table: string): table is keyof typeof nativeDomain.tables =>
  Object.hasOwn(nativeDomain.tables, table)

/**
 * @param store The locked domain already opened by Task 60.
 * @param queue The existing per-course queue of this store lifetime.
 * @param captureFiles Exact Reading-owned managed file evidence.
 * @param removeFiles The matching Reading-owned placement remover, never a path from the caller.
 * @param prior The original stamped inventory, supplied only for locked promotion.
 * @returns Cleanup ports and pending reads with safe failure diagnostics.
 */
export function bindCourseDeletionCleanup(
  store: Store,
  queue: Pick<DeletionCleanupRepository, 'within' | 'signal'>,
  captureFiles: CaptureFiles,
  removeFiles: RemoveFiles,
  prior?: PriorInventory,
): DeletionCleanupRepository & {
  read: Inventory['previewEvidence']
  readPending: PendingReader['readPending']
  possibleDamagedDecisionIds: PendingReader['possibleDamagedDecisionIds']
  uncertainCourseIds(): Iterable<string>
  indexScope(
    courseId: string,
  ): Pick<Cleanup, 'targets' | 'callingSessionId' | 'stillVerified' | 'receipts'> | undefined
  changeIndexRetirement: WriteIndexRetirement
} {
  const generation = prior?.generation ?? storeGeneration
  const inventory = bindCourseDeletionInventory(store, captureFiles, prior)
  const pending = bindPendingCourseDeletion(store, inventory)
  const fallback = new Map<string, { confirmedAt: string; reason: Failure }>()
  const needsReopen = (courseId: string) => fallback.get(courseId)?.reason === unknownOutcome
  function readPending(courseId: string) {
    const recorded = pending.readPending(courseId)
    const memory = fallback.get(courseId)
    if (needsReopen(courseId)) {
      if (recorded) return { ...recorded, lastFailure: unknownOutcome }
      throw storageUnavailable(rereadRequired.reason, 'Хранилище недоступно.')
    }
    if (recorded && memory?.confirmedAt === recorded.confirmedAt)
      return { ...recorded, lastFailure: memory.reason }
    return recorded
  }

  /**
   * Resume only a pending decision; a failure from the old confirmation cannot bind a new one.
   * @param courseId Exact owning course in this opening.
   * @param signal Active cleanup queue or observation lifetime.
   * @returns Retained proof or a refusal before any cleanup starts.
   */
  function prove(courseId: string, signal: AbortSignal) {
    // An unknown native write is not settled by retrying inside the same store lifetime.
    if (needsReopen(courseId)) return unverified
    try {
      const candidate = pending.readPending(courseId)
      if (!candidate) return
      const remember = (reason: Failure | undefined) => {
        if (reason) fallback.set(courseId, { confirmedAt: candidate.confirmedAt, reason })
        else fallback.delete(courseId)
      }
      const proof = boundCleanup(
        store,
        inventory,
        candidate,
        removeFiles,
        signal,
        remember,
        generation,
      )
      if (proof.kind === 'unverified') remember(scopeFailure)
      return proof
    } catch {
      return unverified
    }
  }

  return {
    signal: queue.signal,
    within: queue.within.bind(queue),
    pendingCourseIds: () => pending.pendingCourseIds(),
    indexScope(courseId) {
      if (queue.signal.aborted) return
      const scope = prove(courseId, queue.signal)
      if (scope?.kind === 'verified') return scope
    },
    async changeIndexRetirement(courseId, attempt, change, signal, current) {
      const result = await queue.within(
        courseId,
        (active) => {
          if (current?.() === false) return Promise.resolve(false)
          const scope = prove(courseId, active)
          if (scope?.kind !== 'verified') return Promise.resolve(false)
          return scope.changeReceipt(attempt, change)
        },
        signal,
      )
      return result === true
    },
    possibleDamagedDecisionIds: () => readConfirmed(pending.possibleDamagedDecisionIds),
    *uncertainCourseIds() {
      for (const [id] of fallback) if (needsReopen(id)) yield id
    },
    readPending,
    read(courseId: string) {
      const course = inventory.previewEvidence(courseId)
      if (needsReopen(courseId))
        return course.kind === 'course-deleting'
          ? { ...course, lastFailure: unknownOutcome }
          : rereadRequired
      if (course.kind === 'course-deleting' && fallback.has(courseId)) {
        const lastFailure = readPending(courseId)?.lastFailure ?? course.lastFailure
        return { ...course, lastFailure }
      }
      return course
    },
    prove,
  }
}
