import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

import { PROCESSING_CHANGE } from '../../../shared/processing-change.ts'
import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import { StoreError } from '../../storage/store-error.ts'
import type { ProcessingConfirmation } from '../model/processing-change.ts'
import type { bindProcessingFileRetirement } from '../service/processing-environment.ts'
import type {
  bindProcessingEnvironmentRecord,
  parseProcessingEnvironmentRecord,
} from './processing-environment-record.ts'

type ProcessingRecord = NonNullable<ReturnType<typeof parseProcessingEnvironmentRecord>>
type ProcessingDecidingChange = NonNullable<ProcessingRecord['pendingChange']>
type Install = Extract<ProcessingDecidingChange, { kind: 'install' }>
type Restore = Extract<ProcessingDecidingChange, { kind: 'restore' }>
type Removal = Extract<ProcessingDecidingChange, { kind: 'remove' }>
type Recoverable = Install | Restore | Removal

function versionBasis(versions: Install['versions']) {
  return [versions.vectorStore, versions.searchModel, versions.weights]
}

function partBasis(part: ProcessingRecord['parts'][number]) {
  return [
    part.part,
    part.installation,
    part.state,
    part.version,
    part.modelName,
    part.sizeBytes,
    part.downloadedBytes,
    part.speed.map(({ unit, seconds }) => [unit, seconds]),
    part.missingRequirements,
    part.reason,
  ]
}

function planBasis(change: Recoverable) {
  if (change.kind === 'remove') {
    const { files, processSlots, images } = change.retirement
    const entries = files.map(({ segments, kind, identity }) => [
      segments,
      kind,
      identity.device,
      identity.inode,
      identity.birthtimeNs,
    ])
    return [change.kind, entries, processSlots, images.map(({ id, digest }) => [id, digest])]
  }
  const placement = [change.kind, change.slot, change.installation, versionBasis(change.versions)]
  return change.kind === 'restore'
    ? [...placement, change.previousState, change.previousParts.map(partBasis)]
    : placement
}

/**
 * Bind the actual immutable consent and the operation's stable authority, never a key alone.
 * @param consent The strictly decoded profile confirmation from this opening.
 * @param change The deciding record with stable plan fields and separately mutable progress.
 * @returns The exact persisted basis checksum for this consent and plan.
 */
function processingDecisionBasis(consent: ProcessingConfirmation, change: Recoverable) {
  const { confirmationId, subject, shown, sessionId, callId, answeredAt } = consent
  const basis = [
    'dsh-learn:processing-decision:v1',
    confirmationId,
    subject.change.kind,
    shown,
    sessionId,
    callId,
    answeredAt,
    change.operationId,
    planBasis(change),
  ]
  return `sha256:${createHash('sha256').update(JSON.stringify(basis)).digest('hex')}`
}

function stopInstall(record: ProcessingRecord, change: Install): ProcessingRecord {
  const { basisChecksum, confirmationId, operationId, installation, slot, versions } = change
  const installAuthorization = {
    basisChecksum,
    confirmationId,
    operationId,
    installation,
    slot,
    versions,
  }
  const parts = record.parts.map((part) =>
    part.state === 'installing' ? { ...part, state: 'missing' as const } : part,
  )
  return {
    ...record,
    state: 'stopped',
    parts,
    pendingChange: null,
    installAuthorization,
    ownedPlacement: retainPlacement(record, change),
  }
}

function retainPlacement(record: ProcessingRecord, change: Install | Restore) {
  const { installation, versions, slot, assets } = change
  const newAssets = { ...record.ownedPlacement?.assets, ...assets }
  if (Object.keys(newAssets).length === 0) return record.ownedPlacement
  return { installation, versions, slot, assets: newAssets }
}

function hasUnsettledPlacement(record: ProcessingRecord, change: Install | Restore) {
  const assets = { ...record.ownedPlacement?.assets, ...change.assets }
  const ready = (name: string) =>
    record.parts.some(({ part, state }) => part === name && state === 'ready')
  // The installer acknowledges its program placement before launch. Without a runtime owner,
  // a program for any not-yet-checked part might still have an unacknowledged runner.
  return (
    (assets['vector-store'] !== undefined && !ready('vector-store')) ||
    (assets['search-model'] !== undefined && !ready('search-model'))
  )
}

/**
 * @param record The latest checked part checkpoints.
 * @param change The admitted repair, with its exact prior recorded state.
 * @returns The interrupted repair settlement or no write when it cannot represent both facts.
 */
function stopRestore(record: ProcessingRecord, change: Restore): ProcessingRecord | undefined {
  const owned = record.ownedPlacement
  if (
    owned &&
    (owned.installation !== change.installation ||
      !isDeepStrictEqual(owned.versions, change.versions))
  )
    return
  const parts = change.previousParts.map((prior) => {
    const checked = record.parts.find(({ part }) => part === prior.part)
    return checked?.state === 'ready' ? checked : prior
  })
  const ready = parts.filter(({ state }) => state === 'ready').length
  const supplied = parts.filter(({ state }) => state !== 'not-supplied').length
  // The persisted schema forbids a partially-ready aggregate with every part ready. In that case
  // keep the exact repair and all checkpoints rather than fabricate an incomplete check.
  if (change.previousState === 'partially-ready' && (ready === 0 || ready === supplied)) return
  if (change.previousState === 'ready' && (ready === 0 || ready !== supplied)) return
  return {
    ...record,
    parts,
    state: change.previousState,
    pendingChange: null,
    ownedPlacement: retainPlacement(record, change),
  }
}

function removalInventory(change: Removal) {
  return change.retirement.files.map(({ segments, kind, identity }) => ({
    name: segments.join('/'),
    kind,
    identity: {
      dev: BigInt(identity.device),
      ino: BigInt(identity.inode),
      birthtimeNs: BigInt(identity.birthtimeNs),
    },
  }))
}

function completeRemoval(record: ProcessingRecord): ProcessingRecord {
  const parts = record.parts.map(({ part, state }) => ({
    part,
    state: state === 'not-supplied' ? ('not-supplied' as const) : ('missing' as const),
    installation: null,
    version: null,
    modelName: null,
    sizeBytes: null,
    downloadedBytes: null,
    speed: [],
    missingRequirements: [],
    reason: null,
  }))
  return {
    state: 'not-installed',
    choice: record.choice,
    parts,
    pendingChange: null,
    checkedAt: record.checkedAt,
  }
}

const qualifiesRemoval = ({ retirement }: Removal) =>
  retirement.processSlots.length === 0 &&
  retirement.images.length === 0 &&
  retirement.files.some(({ kind }) => kind !== 'parent')

interface RecoveryPorts {
  repository: ReturnType<typeof bindProcessingEnvironmentRecord>
  readApproval: (confirmationId: string) => ProcessingConfirmation | undefined
  queue: Pick<CourseWriteQueue, 'withinProfile'>
  retireFiles: ReturnType<typeof bindProcessingFileRetirement>
  fence: { requireProfileMutation(): void }
}

/**
 * Reconcile the deciding record before readiness. Never dispatch installation from startup.
 * @param ports The native singleton, receipt binder and ordering scope of the held opening.
 * @param ports.repository Exact environment read and native acknowledged write.
 * @param ports.readApproval Strictly decoded immutable profile confirmation lookup.
 * @param ports.queue The existing shared profile write order.
 * @param ports.retireFiles Conditional removal of the exact approved inventory.
 * @param ports.fence The common generation guard for profile effects.
 * @returns Pre-ready recovery for the existing generation-controlled startup sequence.
 */
export function bindProcessingRecovery({
  repository,
  readApproval,
  queue,
  retireFiles,
  fence,
}: RecoveryPorts) {
  function reconcileRemoval(record: ProcessingRecord, change: Removal, verify: () => void) {
    // Unknown process journals and container ownership are not the same as empty inventories.
    if (!qualifiesRemoval(change)) return
    if (retireFiles(removalInventory(change), verify)) return completeRemoval(record)
  }

  function hasConsent(change: Recoverable) {
    const consent = readApproval(change.confirmationId)
    if (!consent || consent.subject.change.kind !== change.kind) return false
    if (!consent.answers[0].approved) return false
    return processingDecisionBasis(consent, change) === change.basisChecksum
  }

  function settle(record: ProcessingRecord, change: Recoverable, verify: () => void) {
    if (change.kind === 'remove') return reconcileRemoval(record, change, verify)
    if (hasUnsettledPlacement(record, change)) return
    return change.kind === 'restore' ? stopRestore(record, change) : stopInstall(record, change)
  }

  return async (signal: AbortSignal, only?: ProcessingDecidingChange['kind']) => {
    try {
      await queue.withinProfile(async (active) => {
        fence.requireProfileMutation()
        const current = repository.read()
        if (current.kind !== 'readable') return
        const change = current.data.pendingChange
        if (!change || change.kind === PROCESSING_CHANGE.update) return
        if (only !== undefined && change.kind !== only) return
        if (!hasConsent(change) || active.aborted) return
        function verify() {
          active.throwIfAborted()
          fence.requireProfileMutation()
          if (!isDeepStrictEqual(repository.read(), current))
            throw new StoreError(
              { kind: 'storage-unavailable', reason: 'read-failed' },
              'Processing decision changed',
            )
        }
        const next = settle(current.data, change, verify)
        if (!next) return
        verify()
        await repository.write(next, { signal: active })
      }, signal)
    } catch (error) {
      // The write port fences unknown acknowledgements; do not make a local retry at readiness.
      if (error instanceof StoreError || signal.aborted) return
      throw error
    }
  }
}
