import { isDeepStrictEqual } from 'node:util'

import { PROCESSING_CHANGE } from '../../../shared/processing-change.ts'
import type { CourseWriteQueue } from '../../storage/course-write-queue.ts'
import { StoreError } from '../../storage/store-error.ts'
import type { ProcessingConfirmation } from '../model/processing-change.ts'
import type {
  bindProcessingFileRetirement,
  bindProcessingUpdateRetirement,
} from '../service/processing-environment.ts'
import {
  type bindProcessingEnvironmentRecord,
  parseProcessingEnvironmentRecord,
} from './processing-environment-record.ts'

type ProcessingRecord = NonNullable<ReturnType<typeof parseProcessingEnvironmentRecord>>
type ProcessingDecidingChange = NonNullable<ProcessingRecord['pendingChange']>
type Install = Extract<ProcessingDecidingChange, { kind: 'install' }>
type Restore = Extract<ProcessingDecidingChange, { kind: 'restore' }>
type Removal = Extract<ProcessingDecidingChange, { kind: 'remove' }>
type Update = Extract<ProcessingDecidingChange, { kind: 'update' }>
type SwitchReceipt = NonNullable<ProcessingRecord['switchedUpdate']>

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

function installNeedsRetirement(record: ProcessingRecord, change: Install) {
  const assets = { ...record.ownedPlacement?.assets, ...change.assets }
  // Install writes the stage before launch, but acknowledges a failed check only after retirement.
  // A ready check is retained. Neither acknowledged outcome needs another cancellation here.
  return (['vector-store', 'search-model'] as const).some(
    (name) =>
      assets[name] !== undefined &&
      !record.parts.some(
        ({ part, state }) => part === name && (state === 'ready' || state === 'failed'),
      ),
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
  retirement.processSlots.length === 0 && retirement.images.length === 0

interface RecoveryPorts {
  repository: ReturnType<typeof bindProcessingEnvironmentRecord>
  readApproval: (confirmationId: string) => ProcessingConfirmation | undefined
  queue: Pick<CourseWriteQueue, 'withinProfile'>
  retireFiles: ReturnType<typeof bindProcessingFileRetirement>
  retireUpdate?: ReturnType<typeof bindProcessingUpdateRetirement> | undefined
  fence: { requireProfileMutation(): void }
}

/**
 * Reconcile the deciding record before readiness. Never dispatch installation from startup.
 * @param ports The native singleton, receipt binder and ordering scope of the held opening.
 * @param ports.repository Exact environment read and native acknowledged write.
 * @param ports.readApproval Strictly decoded immutable profile confirmation lookup.
 * @param ports.queue The existing shared profile write order.
 * @param ports.retireFiles Conditional removal of the exact approved inventory.
 * @param ports.retireUpdate Conditional cleanup of the exact obsolete placement.
 * @param ports.fence The common generation guard for profile effects.
 * @returns Pre-ready recovery for the existing generation-controlled startup sequence.
 */
export function bindProcessingRecovery({
  repository,
  readApproval,
  queue,
  retireFiles,
  retireUpdate,
  fence,
}: RecoveryPorts) {
  function reconcileRemoval(record: ProcessingRecord, change: Removal, verify: () => void) {
    // Unknown process journals and container ownership are not the same as empty inventories.
    if (!qualifiesRemoval(change)) return
    if (retireFiles(removalInventory(change), verify)) return completeRemoval(record)
  }

  function hasConsent(confirmationId: string, kind: ProcessingDecidingChange['kind']) {
    const consent = readApproval(confirmationId)
    if (consent?.subject.change.kind !== kind) return false
    return consent.answers[0].approved
  }

  async function recoverUpdate(
    record: ProcessingRecord,
    update: Update | SwitchReceipt,
    verify: () => void,
  ): Promise<ProcessingRecord | undefined> {
    if (!retireUpdate) return
    const { previous, nextSlot } = update
    if ('kind' in update) {
      // Do not retire a stage if the old aggregate and its checks cannot be written back.
      const restored = parseProcessingEnvironmentRecord.recordSchema.safeParse({
        ...record,
        state: update.previous.state,
        pendingChange: null,
      }).data
      if (!restored) return
      if (await retireUpdate(previous, nextSlot, previous.slot, verify)) return restored
      return
    }
    if (await retireUpdate(previous, previous.slot, nextSlot, verify))
      return { ...record, switchedUpdate: undefined }
  }

  function settleConfirmed(record: ProcessingRecord, verify: () => void) {
    const { pendingChange, switchedUpdate } = record
    if (pendingChange && hasConsent(pendingChange.confirmationId, pendingChange.kind))
      return settle(record, pendingChange, verify)
    if (switchedUpdate && hasConsent(switchedUpdate.confirmationId, PROCESSING_CHANGE.update))
      return recoverUpdate(record, switchedUpdate, verify)
  }

  function settle(record: ProcessingRecord, change: ProcessingDecidingChange, verify: () => void) {
    switch (change.kind) {
      case PROCESSING_CHANGE.install:
        return installNeedsRetirement(record, change) ? undefined : stopInstall(record, change)
      case PROCESSING_CHANGE.restore:
        // Restore's acknowledged part checkpoints follow checks, not launch preparation.
        // Keep the prior aggregate and completed observations; do not touch the runtime or data.
        return stopRestore(record, change)
      case PROCESSING_CHANGE.remove:
        return reconcileRemoval(record, change, verify)
      case PROCESSING_CHANGE.update:
        return recoverUpdate(record, change, verify)
    }
  }

  return async (signal: AbortSignal, only?: ProcessingDecidingChange['kind']) => {
    try {
      await queue.withinProfile(async (active) => {
        fence.requireProfileMutation()
        const current = repository.read()
        if (current.kind !== 'readable') return
        if (active.aborted) return
        if (only !== undefined && current.data.pendingChange?.kind !== only) return
        function verify() {
          active.throwIfAborted()
          fence.requireProfileMutation()
          if (!isDeepStrictEqual(repository.read(), current))
            throw new StoreError(
              { kind: 'storage-unavailable', reason: 'read-failed' },
              'Processing decision changed',
            )
        }
        const next = await settleConfirmed(current.data, verify)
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
