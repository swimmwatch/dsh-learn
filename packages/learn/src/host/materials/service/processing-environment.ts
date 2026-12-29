import type { ProcessingChangeKind as PendingKind } from '../../../shared/processing-change.ts'
import type { ProcessingChangeKind, ProcessingInteraction } from '../model/processing-change.ts'
import type { ProcessingEligibility } from '../model/processing-eligibility.ts'
import { projectProcessorsView } from '../model/processors-view.ts'
import type { ProcessingProfileDirectory } from './processing-asset-layout.ts'
import { planPinnedProcessing, readProcessingMachineFacts } from './processing-machine-facts.ts'
import { retireUpdatePlacement, type UpdateStagingPorts } from './processing-update-staging.ts'
import { inspectRemovalFiles, type RemovalEntry } from './remove-processing-assets.ts'

const aborted = { kind: 'ABORTED' } as const
const readFailed = { kind: 'storage-unavailable', reason: 'read-failed' } as const
const notOpen = { kind: 'storage-unavailable', reason: 'not-open' } as const
const unknown = { kind: 'TOOL_OUTCOME_UNKNOWN' } as const
const runtimeUnproved = 'Не подтверждены владение компонентами и безопасное выполнение изменения.'

const refusal = (detail: string) => ({
  kind: 'precondition-failed' as const,
  failedChecks: [{ code: 'environment-not-ready', detail, moduleIds: [], stepIds: [] }] as const,
})

const eligibilityReasons = {
  'artifact-unavailable': 'Нет закреплённого артефакта для этой платформы',
  'unsupported-route': 'Способ установки не поддерживает эту платформу',
  'unmet-requirement': 'Не выполнено обязательное требование',
  'unknown-required-fact': 'Не подтверждено обязательное условие',
  'no-approved-fallback': 'Резервная пара не утверждена',
} as const

const requirementNames = {
  os: 'операционная система',
  arch: 'архитектура',
  abi: 'двоичный интерфейс',
  osVersion: 'версия ОС',
  instruction: 'инструкции процессора',
  totalMemoryBytes: 'объём памяти',
  freeDiskBytes: 'свободное место',
  engine: 'движок контейнеров',
  engineTarget: 'платформа движка',
  pairing: 'сочетание закреплений',
  'pair-selection': 'выбор пары',
  'platform-requirements': 'требования к платформе',
  'abi-requirements': 'требования к двоичному интерфейсу',
  'instruction-requirements': 'требования к инструкциям процессора',
  'total-memory-requirements': 'требования к памяти',
  'free-disk-requirements': 'требования к диску',
} satisfies Record<
  NonNullable<ProcessingEligibility['missingRequirements'][number]['requirement']>,
  string
>

/**
 * @param eligibility The exact paired planner output for this physical installation volume.
 * @returns Only public route descriptions and bounded requirements, never pins or host paths.
 */
function viewEligibility(
  eligibility: ProcessingEligibility,
): Parameters<typeof projectProcessorsView>[0]['eligibility'] {
  const plan = eligibility.installation
  if (plan)
    return {
      kind: 'eligible',
      parts: {
        'vector-store': {
          installation: plan.vectorStore.installation,
          version: plan.vectorStore.pin.version,
          sizeBytes: null,
          modelName: null,
        },
        'search-model': {
          installation: plan.searchModel.installation,
          version: plan.searchModel.pin.version,
          sizeBytes: plan.searchModel.weights.byteLength,
          modelName: 'Qwen3-Embedding-4B',
        },
      },
    }
  const reasons = eligibility.missingRequirements.map(({ code, requirement }) => {
    const text = eligibilityReasons[code]
    return requirement === undefined ? text : `${text}: ${requirementNames[requirement]}`
  })
  const [first, ...rest] = [...new Set(reasons)]
  return { kind: 'ineligible', missingRequirements: [first ?? 'Нет подтверждённой пары', ...rest] }
}

type LastCheck = NonNullable<Parameters<typeof projectProcessorsView>[0]['lastCheck']>
type Snapshot = { kind: 'readable'; data: LastCheck } | { kind: 'missing' } | typeof readFailed
type EnvironmentPorts = {
  readRecord: () => Snapshot
  resumeRemoval: (signal: AbortSignal) => Promise<void>
  directory: ProcessingProfileDirectory
  opening: AbortSignal
  canMutate: () => boolean
}

/**
 * @param profile The already locked profile retaining its on-disk identity.
 * @returns An adapter that re-proves the full, exact removal inventory before unlinking anything.
 */
export function bindProcessingFileRetirement(profile: ProcessingProfileDirectory) {
  return (entries: readonly RemovalEntry[], verify: () => void) => {
    try {
      const inspected = inspectRemovalFiles(profile, entries, true)
      inspected.remove(verify)
      return true
    } catch {
      // Stopping after a partial effect leaves the original deciding row for exact reinspection.
      return false
    }
  }
}

type PreviousPlacement = {
  slot: string
  dataIdentity: { device: string; inode: string; birthtimeNs: string }
}

/**
 * @param staging The current opening's exact slot owner; native data identities use device:inode:birthtimeNs.
 * @returns Retirement using the acknowledged physical identity and held profile authority.
 */
export function bindProcessingUpdateRetirement(staging: UpdateStagingPorts) {
  return (
    previous: PreviousPlacement,
    retiredSlot: string,
    currentSlot: string,
    verify: () => void,
  ) => {
    const { device, inode, birthtimeNs } = previous.dataIdentity
    const previousIdentity = `${device}:${inode}:${birthtimeNs}`
    return retireUpdatePlacement(
      {
        ...staging,
        async locate(slot) {
          verify()
          const observed = await staging.locate(slot)
          verify()
          if (slot !== previous.slot || observed.kind !== 'owned') return observed
          return observed.placement.dataIdentity === previousIdentity
            ? observed
            : { kind: 'unproved' }
        },
        stop(placement) {
          verify()
          return staging.stop(placement)
        },
        remove(placement, current) {
          verify()
          return staging.remove(placement, current)
        },
      },
      retiredSlot,
      currentSlot,
    )
  }
}

/**
 * Expose ready profile operations without acquiring a new store or borrowing course authority.
 * @param ports The native record and lifetime of the locked opening that completed recovery.
 * @param ports.readRecord Reads only acknowledged environment state.
 * @param ports.resumeRemoval Reconciles only the existing removal decision, if proved.
 * @param ports.directory The retained private root on the intended installation volume.
 * @param ports.opening The opening lifetime, not a chat session.
 * @param ports.canMutate Reuses the native generation fence before considering any effect.
 * @returns The profile-only read/change/stop facade consumed by the native tool adapter.
 */
export function bindProcessingEnvironment({
  readRecord,
  resumeRemoval,
  directory,
  opening,
  canMutate,
}: EnvironmentPorts) {
  const stopped = (signal: AbortSignal) => signal.aborted || opening.aborted

  async function eligibility() {
    directory.verify()
    const facts = await readProcessingMachineFacts(directory.path)
    directory.verify()
    return planPinnedProcessing(facts)
  }

  async function read(signal: AbortSignal) {
    if (stopped(signal)) return aborted
    const current = readRecord()
    if (current.kind === 'storage-unavailable') return current
    const planned = await eligibility()
    if (stopped(signal)) return aborted
    const latest = readRecord()
    if (latest.kind === 'storage-unavailable') return latest
    return {
      kind: 'view' as const,
      view: projectProcessorsView({
        lastCheck: latest.kind === 'readable' ? latest.data : null,
        eligibility: viewEligibility(planned),
        cloudOptions: [],
        selections: [],
        consents: [],
      }),
    }
  }

  async function stop(signal: AbortSignal) {
    if (stopped(signal)) return aborted
    const current = readRecord()
    if (current.kind === 'storage-unavailable') return current
    const pending = current.kind === 'readable' ? current.data.pendingChange : null
    if (pending && pending.kind !== 'remove') return { kind: 'stop-unconfirmed' } as const
    return read(signal)
  }

  async function answerRemoval(result: 'applied' | 'already-applied', signal: AbortSignal) {
    const observed = await read(signal)
    if (observed.kind !== 'view') return readFailed
    return {
      kind: 'answer' as const,
      answer: {
        result,
        confirmationId: null,
        approvedParts: [],
        learnerText: null,
        processingEnvironment: observed.view.environment,
      },
    }
  }

  async function remove(state: LastCheck | null, signal: AbortSignal) {
    if (!state || state.state === 'not-installed') return answerRemoval('already-applied', signal)
    if (state.pendingChange?.kind !== 'remove') return refusal(runtimeUnproved)
    await resumeRemoval(signal)
    const checked = readRecord()
    if (checked.kind === 'storage-unavailable') return unknown
    if (checked.kind === 'readable' && checked.data.state === 'not-installed')
      return answerRemoval('applied', opening)
    if (stopped(signal)) return aborted
    return { kind: 'content-unavailable', reason: 'altered' } as const
  }

  const busy = (kind: PendingKind) =>
    ({
      kind: 'environment-busy',
      environment: 'processing',
      pendingChange: { kind },
    }) as const

  async function refuseFresh(kind: ProcessingChangeKind, signal: AbortSignal) {
    if (kind === 'install-processing' || kind === 'update-processing') {
      const planned = viewEligibility(await eligibility())
      if (stopped(signal)) return aborted
      if (planned.kind === 'ineligible') return refusal(planned.missingRequirements.join('; '))
    }
    return refusal(runtimeUnproved)
  }

  function dispatchCurrent(
    kind: ProcessingChangeKind,
    state: LastCheck | null,
    signal: AbortSignal,
  ) {
    const pending = state?.pendingChange?.kind
    if (pending === 'remove' && kind === 'remove-processing') return remove(state, signal)
    if (pending) return busy(pending)
    if (kind === 'remove-processing') return remove(state, signal)
    return refuseFresh(kind, signal)
  }

  /**
   * Resume only proved file retirement; a fresh operation requires its missing owned runtime port.
   * @param kind The exact native change selector.
   * @param _interaction No question or permission request may be dispatched on an unproved plan.
   * @param signal The invoking tool lifetime before work is accepted.
   * @returns A sanitized refusal, or readback of an exact already decided removal.
   */
  async function change(
    kind: ProcessingChangeKind,
    _interaction: ProcessingInteraction,
    signal: AbortSignal,
  ) {
    if (stopped(signal)) return aborted
    if (!canMutate()) return notOpen
    const current = readRecord()
    if (current.kind === 'storage-unavailable') return current
    const state = current.kind === 'readable' ? current.data : null
    return dispatchCurrent(kind, state, signal)
  }

  return { read, change, stop }
}
