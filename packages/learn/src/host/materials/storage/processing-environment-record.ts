import { isDeepStrictEqual } from 'node:util'

import { z } from 'zod'

import { PROCESSING_CHANGE } from '../../../shared/processing-change.ts'
import type { createGenerationFence } from '../../storage/generation-fence.ts'
import {
  bindProcessingProfileSlot,
  type ProfileRecordStore,
} from '../../storage/profile-record-write.ts'
import {
  profileKey,
  recordChecksum,
  recordCounter,
  recordId,
  recordTimestamp,
} from '../../storage/record-formats.ts'
import type { RecordDiagnosticSink } from '../../storage/record-reader.ts'

const processingPartNames = ['documents', 'speech', 'search-model', 'vector-store'] as const
const processingSpeed = z.strictObject({
  unit: z.enum(['scanned-page', 'text-page', 'media-second', 'search-text']),
  seconds: z.number().nonnegative(),
})
const processingPart = z.strictObject({
  part: z.enum(processingPartNames),
  installation: z.enum(['native', 'container']).nullable(),
  state: z.enum(['not-supplied', 'missing', 'installing', 'ready', 'failed', 'unavailable']),
  version: z.string().min(1).nullable(),
  modelName: z.string().min(1).nullable(),
  sizeBytes: recordCounter.nullable(),
  downloadedBytes: recordCounter.nullable(),
  speed: z.array(processingSpeed),
  missingRequirements: z.array(z.string().min(1)),
  reason: z.string().min(1).nullable(),
})
const processingParts = z.array(processingPart).refine((parts) => {
  const expected = processingPartNames.length
  const distinct = new Set(parts.map(({ part }) => part))
  return parts.length === expected && distinct.size === expected
})
const operationAuthority = {
  operationId: recordId,
  confirmationId: recordId,
  basisChecksum: recordChecksum,
}
// Names are relative to the already-proved placement, never absolute paths or archive traversal.
const placementName = z
  .string()
  .regex(/^[\w.+-]*[\w+-]$/u)
  .refine((name) => !/^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/iu.test(name))
const unsignedDecimal = z.string().regex(/^(?:0|[1-9]\d*)$/u)
const fileIdentity = z.strictObject({
  device: unsignedDecimal,
  inode: z.string().regex(/^[1-9]\d*$/u),
  birthtimeNs: unsignedDecimal,
})
const ownedAsset = z.strictObject({
  name: placementName,
  identity: fileIdentity,
  // Digest of the bytes or the complete canonical member/identity/content manifest, not just a pin.
  checksum: recordChecksum,
})
const assetProofs = z.strictObject({
  'vector-store': ownedAsset.optional(),
  'search-model': ownedAsset.optional(),
  'search-weights': ownedAsset.optional(),
})
const versions = z.strictObject({
  vectorStore: placementName,
  searchModel: placementName,
  weights: placementName,
})
const retiredSlot = z.strictObject({ slot: placementName, dataIdentity: fileIdentity })
const serving = z.strictObject({
  ...retiredSlot.shape,
  state: z.enum(['ready', 'partially-ready']),
  versions,
})
const placementPlan = {
  installation: z.enum(['native', 'container']),
  versions,
}
const placement = {
  ...placementPlan,
  assets: assetProofs,
}
const installAuthorization = z.strictObject({
  ...operationAuthority,
  ...placementPlan,
  slot: placementName,
})
const pendingInstall = z.strictObject({
  ...installAuthorization.shape,
  assets: assetProofs,
  kind: z.literal(PROCESSING_CHANGE.install),
})
const pendingUpdate = z
  .strictObject({
    ...operationAuthority,
    ...placement,
    kind: z.literal(PROCESSING_CHANGE.update),
    previous: serving,
    nextSlot: placementName,
  })
  .refine(({ previous, nextSlot }) => previous.slot.toLowerCase() !== nextSlot.toLowerCase())
const retirement = z.strictObject({
  // The paths are relative to an owned processing root. Reopen must verify every identity again.
  files: z.array(
    z.strictObject({
      segments: z.array(placementName).min(1),
      kind: z.enum(['file', 'directory', 'parent']),
      identity: fileIdentity,
    }),
  ),
  // These are exact journal slots, not live process identities/handles or Docker tags.
  processSlots: z.array(placementName),
  images: z.array(z.strictObject({ id: recordChecksum, digest: recordChecksum })),
})
const pendingProcessingChange = z.union([
  pendingInstall,
  z.strictObject({
    ...operationAuthority,
    ...placement,
    kind: z.literal(PROCESSING_CHANGE.restore),
    slot: placementName,
    previousState: z.enum(['ready', 'partially-ready', 'unavailable']),
    previousParts: processingParts,
  }),
  pendingUpdate,
  z.strictObject({ ...operationAuthority, kind: z.literal(PROCESSING_CHANGE.remove), retirement }),
])
const ownedPlacement = z.strictObject({
  ...placement,
  slot: placementName,
})
const switchedUpdate = z.strictObject({
  ...operationAuthority,
  previous: retiredSlot,
  nextSlot: placementName,
})
const environmentShape = z.strictObject({
  state: z.enum([
    'not-installed',
    'installing',
    'stopped',
    'ready',
    'partially-ready',
    'unavailable',
    'updating',
    'removing',
  ]),
  choice: z.enum(['undecided', 'accepted', 'declined']),
  parts: processingParts,
  pendingChange: pendingProcessingChange.nullable(),
  checkedAt: recordTimestamp,
  // A published release retains its exact placement even after the deciding operation clears.
  ownedPlacement: ownedPlacement.optional(),
  switchedUpdate: switchedUpdate.optional(),
  installAuthorization: installAuthorization.optional(),
})

type Environment = z.infer<typeof environmentShape>

const activeStates = new Set<Environment['state']>(['installing', 'updating', 'removing'])

function matchesSlot(current: Environment['ownedPlacement'], slot: string) {
  return current === undefined || current.slot === slot
}

function matchesInstallPlan(
  current: Environment['ownedPlacement'],
  plan: z.infer<typeof installAuthorization>,
) {
  if (!current) return true
  if (current.slot !== plan.slot || current.installation !== plan.installation) return false
  return isDeepStrictEqual(current.versions, plan.versions)
}

/**
 * Validate that a pending operation has the matching lifecycle state and enough persisted evidence.
 * @param state The aggregate state in the same record.
 * @param pending The recognized pending variant.
 * @param current The settled or staged placement named by the same record, if present.
 * @returns Whether this variant can be retained as pending in this record.
 */
function validPending(
  state: Environment['state'],
  pending: NonNullable<Environment['pendingChange']>,
  current: Environment['ownedPlacement'],
) {
  switch (pending.kind) {
    case PROCESSING_CHANGE.install:
      return state === 'installing' && matchesInstallPlan(current, pending)
    case PROCESSING_CHANGE.update:
      return state === 'updating' && matchesSlot(current, pending.previous.slot)
    case PROCESSING_CHANGE.remove: {
      const { files, processSlots, images } = pending.retirement
      return state === 'removing' && files.length + processSlots.length + images.length > 0
    }
    case PROCESSING_CHANGE.restore:
      // Part acknowledgements do not change the repair's prior aggregate before settlement.
      return state === pending.previousState && matchesSlot(current, pending.slot)
  }
}

function settledReadiness(state: Environment['state'], parts: Environment['parts']) {
  if (state !== 'ready' && state !== 'partially-ready') return true
  const ready = parts.filter((part) => part.state === 'ready').length
  const supplied = parts.filter((part) => part.state !== 'not-supplied').length
  if (ready === 0) return false
  return state === 'ready' ? ready === supplied : ready < supplied
}

function validLifecycle({ state, choice, pendingChange, ownedPlacement, parts }: Environment) {
  if (pendingChange)
    return choice === 'accepted' && validPending(state, pendingChange, ownedPlacement)
  if (activeStates.has(state)) return false
  if (state !== 'not-installed') return choice === 'accepted' && settledReadiness(state, parts)
  if (ownedPlacement) return false
  return parts.every(({ state }) => state === 'missing' || state === 'not-supplied')
}

function checkedSuccessor(parts: Environment['parts'], placement: z.infer<typeof ownedPlacement>) {
  const pins = {
    'search-model': placement.versions.searchModel,
    'vector-store': placement.versions.vectorStore,
  }
  return parts.every((part) => {
    if (part.part !== 'search-model' && part.part !== 'vector-store') return true
    return part.state === 'ready' && part.version === pins[part.part] && part.installation !== null
  })
}

function validSwitchReceipt(environment: Environment) {
  const { state, ownedPlacement, pendingChange, parts, switchedUpdate: receipt } = environment
  if (!receipt) return true
  if (pendingChange !== null || ownedPlacement?.slot !== receipt.nextSlot) return false
  if (state !== 'ready' && state !== 'partially-ready' && state !== 'unavailable') return false
  const distinctSlots = receipt.previous.slot.toLowerCase() !== receipt.nextSlot.toLowerCase()
  return distinctSlots && checkedSuccessor(parts, ownedPlacement)
}

function mayRetainInstall({ state, pendingChange }: Environment) {
  if (state === 'stopped') return pendingChange === null
  if (state !== 'partially-ready' && state !== 'unavailable') return false
  return pendingChange === null || pendingChange.kind === PROCESSING_CHANGE.restore
}

function validInstallAuthorization(environment: Environment) {
  const {
    state,
    ownedPlacement,
    pendingChange,
    switchedUpdate,
    installAuthorization: authority,
  } = environment
  if (!authority) return state !== 'stopped'
  if (switchedUpdate || !matchesInstallPlan(ownedPlacement, authority)) return false
  if (pendingChange?.kind !== PROCESSING_CHANGE.update) return mayRetainInstall(environment)
  const { previous } = pendingChange
  // While updating the old installation still serves; the authority belongs to it, not to the stage.
  if (previous.state !== 'partially-ready' || previous.slot !== authority.slot) return false
  return isDeepStrictEqual(previous.versions, authority.versions)
}

const processingEnvironment = environmentShape
  .refine(validLifecycle)
  .refine(validSwitchReceipt)
  .refine(validInstallAuthorization)

function exactSwitchReceipt(change: z.infer<typeof pendingUpdate>) {
  const { operationId, confirmationId, basisChecksum, previous, nextSlot } = change
  return {
    operationId,
    confirmationId,
    basisChecksum,
    previous: { slot: previous.slot, dataIdentity: previous.dataIdentity },
    nextSlot,
  }
}

function exactSwitch(
  candidate: z.infer<typeof ownedPlacement>,
  change: z.infer<typeof pendingUpdate>,
  receipt: Environment['switchedUpdate'],
) {
  if (candidate.installation !== change.installation) return false
  if (!isDeepStrictEqual(candidate.versions, change.versions)) return false
  return isDeepStrictEqual(receipt, exactSwitchReceipt(change))
}

function settlesUpdate(
  previous: Environment,
  active: z.infer<typeof pendingUpdate>,
  next: Environment,
) {
  const { ownedPlacement: candidate, switchedUpdate: receipt, state, installAuthorization } = next
  // The deciding write publishes the successor and its exact retirement receipt together.
  if (candidate?.slot === active.nextSlot) {
    if (state !== 'ready' && state !== 'partially-ready') return false
    if (installAuthorization) return false
    return exactSwitch(candidate, active, receipt)
  }
  // Rollback restores the old serving aggregate and its authority without claiming the switch.
  if (receipt || state !== active.previous.state) return false
  if (!isDeepStrictEqual(candidate, previous.ownedPlacement)) return false
  return isDeepStrictEqual(installAuthorization, previous.installAuthorization)
}

function preservesAssets(
  required: z.infer<typeof assetProofs>,
  candidate: z.infer<typeof assetProofs> | undefined,
) {
  return Object.entries(required).every(([asset, proof]) => {
    if (proof === undefined) return true
    const retained = Object.entries(candidate ?? {}).find(([name]) => name === asset)
    return isDeepStrictEqual(retained?.[1], proof)
  })
}

function settlesInstall(
  active: z.infer<typeof pendingInstall>,
  current: Environment['ownedPlacement'],
  next: Environment,
) {
  const { installAuthorization: authority, ownedPlacement: candidate } = next
  if (!preservesAssets(active.assets, candidate?.assets)) return false
  if (!preservesAssets(current?.assets ?? {}, candidate?.assets)) return false
  // An unavailable status alone need not represent an interrupted install or grant a resume.
  if (!authority) return next.state === 'unavailable'
  const { operationId, confirmationId, basisChecksum, installation, versions, slot } = active
  const approvedPlan = { operationId, confirmationId, basisChecksum, installation, versions, slot }
  return isDeepStrictEqual(authority, approvedPlan)
}

function retainsServingAuthorization(previous: Environment | undefined, next: Environment) {
  const prior = previous?.installAuthorization
  if (!isDeepStrictEqual(next.installAuthorization, prior)) return false
  if (!prior) return true
  const serving = previous.state === 'partially-ready' || previous.state === 'updating'
  return serving && isDeepStrictEqual(next.ownedPlacement, previous.ownedPlacement)
}

function retainsInstallAuthorization(previous: Environment | undefined, next: Environment) {
  if (next.pendingChange?.kind === PROCESSING_CHANGE.update)
    return retainsServingAuthorization(previous, next)
  if (!mayRetainInstall(next)) return true
  const active = previous?.pendingChange
  if (active?.kind === PROCESSING_CHANGE.install)
    return settlesInstall(active, previous?.ownedPlacement, next)
  return isDeepStrictEqual(next.installAuthorization, previous?.installAuthorization)
}

/**
 * Check durable evidence against the current operation before dispatching a settlement.
 * @param previous The last readable record under the held native write scope.
 * @param next The complete proposed deciding record.
 * @returns Whether this write may record or retain evidence of a switched or resumable operation.
 */
function acceptsReplacement(previous: Environment | undefined, next: Environment) {
  if (previous?.pendingChange?.kind === PROCESSING_CHANGE.update && next.pendingChange === null)
    return settlesUpdate(previous, previous.pendingChange, next)
  if (!retainsInstallAuthorization(previous, next)) return false
  const { ownedPlacement: current, switchedUpdate: retained } = previous ?? {}
  const { ownedPlacement: candidate, switchedUpdate: receipt } = next
  // Neither absence of pending work nor a standalone receipt proves a different operation switched.
  if (!receipt) return true
  return isDeepStrictEqual(receipt, retained) && isDeepStrictEqual(candidate, current)
}

/**
 * @param key The occupied native record address.
 * @param value Untrusted persisted data.
 * @returns The exact profile record; projections and runtime handles are not persisted.
 */
export function parseProcessingEnvironmentRecord(key: string, value: unknown) {
  const parsed = processingEnvironment.safeParse(value).data
  if (key === profileKey) return parsed
}

parseProcessingEnvironmentRecord.recordSchema = processingEnvironment

/**
 * @param store The admitted native opening under the existing profile lock.
 * @param fence The established generation of that opening.
 * @param report Metadata-only storage diagnostics.
 * @returns Classified reads and acknowledgement-aware writes of the deciding singleton.
 */
export function bindProcessingEnvironmentRecord(
  store: ProfileRecordStore<'processing_environment'>,
  fence: ReturnType<typeof createGenerationFence>,
  report: RecordDiagnosticSink,
) {
  return bindProcessingProfileSlot(store, fence, report, {
    parse: parseProcessingEnvironmentRecord,
    acceptsReplacement,
  })
}
