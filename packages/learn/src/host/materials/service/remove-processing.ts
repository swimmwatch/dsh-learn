import type { ProcessingInteraction } from '../model/processing-change.ts'
import type { projectProcessorsView } from '../model/processors-view.ts'
import {
  createProcessingAdmission,
  type ProcessingAdmissionPorts,
} from './admit-processing-change.ts'
import type { ProcessingProfileDirectory } from './processing-asset-layout.ts'
import type { ProcessingProcess } from './processing-process.ts'
import { inspectRemovalFiles, type RemovalEntry } from './remove-processing-assets.ts'

const ACTION = 'remove-processing'
const IMAGE_DIGEST = /^sha256:[a-f0-9]{64}$/u
const completeRemoval = { state: 'not-installed', pendingChange: null } as const
const unknown = { kind: 'TOOL_OUTCOME_UNKNOWN' } as const
const interrupted = { kind: 'interrupted' } as const

type View = ReturnType<typeof projectProcessorsView>
type Image = Readonly<{ id: string; digest: string }>
type Process = Pick<ProcessingProcess, 'stop' | 'retireOrphan'>
type Plan = Readonly<{
  profile: ProcessingProfileDirectory
  files: readonly RemovalEntry[]
  processes: readonly Process[]
  images: readonly Image[]
}>
type Candidate = Readonly<{ plan: Plan; resume: boolean }>
type Authority = Readonly<{
  // Reprove the exact deciding record and compatible generation in this held opening.
  verify(): void
}>
type Admission = ProcessingAdmissionPorts<Candidate, View['environment'], Authority>
type Busy = {
  kind: 'environment-busy'
  environment: 'processing'
  pendingChange: { kind: 'install' | 'restore' | 'update' | 'remove' }
}
type StorageFailure = Exclude<Awaited<ReturnType<Admission['readEnvironment']>>, { kind: 'view' }>
export type ProcessingRemovalRefusal =
  | { kind: 'content-unavailable'; reason: 'altered' | 'record-damaged' }
  | { kind: 'content-unavailable'; reason: 'record-newer'; pluginVersion?: string | undefined }
type Snapshot =
  | { kind: 'absent' }
  | (({ kind: 'new' } | { kind: 'resume' }) & {
      plan: Plan
      basis: string
      freeableBytes: number | null
    })
  | Busy
  | StorageFailure
  | ProcessingRemovalRefusal

type Completion = Exclude<
  Awaited<ReturnType<Admission['writeConfirmation']>>,
  { kind: 'duplicate-call' }
>
type Finish = Completion | typeof unknown | typeof interrupted

/** Profile-backed removal ports; none of them may fall back to another profile or installation. */
export type ProcessingRemovalPorts = Omit<
  Admission,
  'inspect' | 'declineInstall' | 'dispatch' | 'readEnvironment'
> & {
  // Return new/resume only with compatible generation and the complete owner inventory. Resume
  // means the exact approved plan remains in the deciding record, never only a confirmation row.
  readRemoval(signal: AbortSignal): Promise<Snapshot>
  readEnvironment(): Promise<{ kind: 'view'; view: View } | StorageFailure>
  imageEngine?: {
    inspect(image: Image): Promise<'owned' | 'absent' | 'unproved'>
    // Conditional on current exact profile ownership and identity; no force, tags or pruning.
    remove(image: Image): Promise<'removed' | 'absent' | 'unproved'>
  }
  dispatch(work: (lifetime: AbortSignal) => Promise<Finish>): void
  // Update only the removed local environment, preserving choice and cloud selections/consents.
  complete(
    authority: Authority,
    outcome: typeof completeRemoval,
    signal: AbortSignal,
  ): Promise<Completion>
}

class RemovalBlocked extends Error {
  readonly outcome: ProcessingRemovalRefusal

  constructor(outcome: ProcessingRemovalRefusal) {
    super(outcome.reason)
    this.outcome = outcome
  }
}

const unproved = () => new RemovalBlocked({ kind: 'content-unavailable', reason: 'altered' })

function removalDetail(freeableBytes: number | null) {
  const space = freeableBytes === null ? 'неизвестно' : `${String(freeableBytes)} байт`
  return [
    `Освобождаемое место: ${space}.`,
    'Затронутые курсы: список пуст.',
    'Локальные обработчики остановятся. Программы, модели, образы, незавершённые загрузки и данные Qdrant этой среды будут удалены.',
    'Останутся готовый текст и поиск по словам. Без отдельного облачного обработчика сканы, речь и кадры останутся непрочитанными.',
    'Материалы, результаты обработки, уроки, среда выполнения кода, Docker и облачные настройки с согласиями не изменятся.',
    'После новой установки базы можно построить заново; за использование облачной модели придётся заплатить снова.',
  ].join('\n')
}

async function checkImages(ports: ProcessingRemovalPorts, candidate: Candidate) {
  const { images } = candidate.plan
  const ids = new Set<string>()
  const present: Image[] = []
  const imageEngine = ports.imageEngine
  for (const image of images) {
    if (!imageEngine || !IMAGE_DIGEST.test(image.digest) || !image.id.trim() || ids.has(image.id))
      throw unproved()
    ids.add(image.id)
    const state = await imageEngine.inspect(image)
    if (state === 'owned') present.push(image)
    else if (!(candidate.resume && state === 'absent')) throw unproved()
  }
  return present
}

async function checkAssets(ports: ProcessingRemovalPorts, candidate: Candidate) {
  try {
    const images = await checkImages(ports, candidate)
    const { profile, files } = candidate.plan
    return { files: inspectRemovalFiles(profile, files, candidate.resume), images }
  } catch {
    throw unproved()
  }
}

async function inspect(ports: ProcessingRemovalPorts, signal: AbortSignal) {
  const current = await ports.readRemoval(signal)
  if (current.kind === 'content-unavailable') throw new RemovalBlocked(current)
  if (current.kind === 'absent') return { kind: 'already-applied' } as const
  if (current.kind !== 'new' && current.kind !== 'resume') return current
  const plan = { plan: current.plan, resume: current.kind === 'resume' }
  const { files, images } = await checkAssets(ports, plan)
  const basis = JSON.stringify([current.basis, files.basis, images])
  if (current.kind === 'resume') return { kind: 'resume', basis, plan } as const
  return { kind: 'new', basis, plan, detail: removalDetail(current.freeableBytes) } as const
}

async function retireProcesses(processes: readonly Process[], verify: () => void) {
  for (const process of processes) {
    verify()
    // stop handles a live runner; reopen may instead have left a journaled orphan.
    if ((await process.stop()).kind !== 'ok') throw unproved()
    verify()
    if ((await process.retireOrphan()).kind !== 'ok') throw unproved()
  }
}

async function removeImages(
  ports: ProcessingRemovalPorts,
  images: readonly Image[],
  verify: () => void,
) {
  for (const image of images) {
    verify()
    const status = await ports.imageEngine?.remove(image)
    if (status !== 'removed' && status !== 'absent') throw unproved()
  }
}

/**
 * Complete only the acknowledged removal. Reentry uses the same inventory, and each awaited
 * effect must confirm, not merely request, retirement before dependent assets can be removed.
 * @param ports The held profile, completion and conditional image effects.
 * @param candidate The exact rechecked plan accepted by admission.
 * @param authority The deciding acknowledgement for that plan, valid only in its opening.
 * @param lifetime The profile operation lifetime, never the chat or the stop request signal.
 * @returns Confirmed completion, interruption, or a fenced, unknown write outcome.
 */
async function finish(
  ports: ProcessingRemovalPorts,
  candidate: Candidate,
  authority: Authority,
  lifetime: AbortSignal,
): Promise<Finish> {
  const verify = () => {
    lifetime.throwIfAborted()
    authority.verify()
  }
  try {
    verify()
    await checkAssets(ports, candidate)
    await retireProcesses(candidate.plan.processes, verify)
    const { files, images } = await checkAssets(ports, candidate)
    await removeImages(ports, images, verify)
    files.remove(verify)
    verify()
  } catch {
    return interrupted
  }
  const saved = await ports.complete(authority, completeRemoval, lifetime)
  if (saved.kind !== 'unknown') return saved
  const reopened = await ports.readAfterReopen(ACTION)
  return reopened.kind === 'read' ? unknown : reopened
}

/**
 * Compose removal with the common processing question, permission and admission path.
 * @param ports The profile's ordered admission and owned asset lifecycle, not a chat lifetime.
 * @returns The remove operation; Stop independently reads the profile view through its own owner.
 */
export function createProcessingRemoval(ports: ProcessingRemovalPorts) {
  const admit = createProcessingAdmission<
    Candidate,
    View['environment'],
    (signal: AbortSignal) => Promise<Finish>
  >({
    ...ports,
    inspect: (_change, signal) => inspect(ports, signal),
    async readEnvironment() {
      const current = await ports.readEnvironment()
      return current.kind === 'view' ? { kind: 'view', view: current.view.environment } : current
    },
    declineInstall: () => Promise.resolve({ kind: 'ABORTED' }),
    async decide(intent, signal) {
      const acknowledgement = await ports.decide(intent, signal)
      if (acknowledgement.kind !== 'confirmed') return acknowledgement
      return {
        kind: 'confirmed',
        effect: (lifetime) => finish(ports, intent.plan, acknowledgement.effect, lifetime),
      }
    },
    dispatch(work) {
      ports.dispatch(work)
    },
  })
  return {
    async remove(interaction: ProcessingInteraction, signal: AbortSignal) {
      try {
        return await admit(ACTION, interaction, signal)
      } catch (error) {
        if (error instanceof RemovalBlocked) return error.outcome
        throw error
      }
    },
  }
}
