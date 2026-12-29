import type { PROCESSING_CHANGE } from '../../../shared/processing-change.ts'

type SupplementalPart = 'documents' | 'speech'
type SearchPart = 'search-model' | 'vector-store'
type PartName = SupplementalPart | SearchPart
type Installation = 'native' | 'container'
type EnvironmentState =
  | 'not-installed'
  | 'installing'
  | 'stopped'
  | 'ready'
  | 'partially-ready'
  | 'unavailable'
  | 'updating'
  | 'removing'
type Choice = 'undecided' | 'accepted' | 'declined'
type PendingChange = { kind: keyof typeof PROCESSING_CHANGE }
type ProcessingSpeed = {
  unit: 'scanned-page' | 'text-page' | 'media-second' | 'search-text'
  seconds: number
}
type Part = {
  part: PartName
  installation: Installation | null
  state: 'not-supplied' | 'missing' | 'installing' | 'ready' | 'failed' | 'unavailable'
  version: string | null
  modelName: string | null
  sizeBytes: number | null
  downloadedBytes: number | null
  speed: readonly ProcessingSpeed[]
  missingRequirements: readonly string[]
  reason: string | null
}
type LastCheck = {
  state: EnvironmentState
  choice: Choice
  parts: readonly Part[]
  pendingChange: PendingChange | null
  checkedAt: string
}
type ProcessingKind = 'documents' | 'speech' | 'search-data' | 'image-description'
type Selection = { processingKind: ProcessingKind; processorId: string | null }
type Consent = {
  consentId: string
  purpose: 'material-processing' | 'open-work-review'
  recipient: string
  processingKind: ProcessingKind | null
  data: string
  grantedAt: string
  revokedAt: string | null
}
type ProcessorOption = {
  processorId: string
  processingKind: ProcessingKind
  location: 'local' | 'cloud'
  modelName: string | null
  languages: string | null
  paid: boolean
  dataSent: string
  ready: boolean
  reason: string | null
}
type PlannedPart = Pick<Part, 'modelName' | 'sizeBytes'> & {
  installation: Installation
  version: string
}
type Eligibility =
  | { kind: 'eligible'; parts: Readonly<Record<SearchPart, PlannedPart>> }
  | { kind: 'ineligible'; missingRequirements: readonly [string, ...string[]] }

type ProcessorsObservation = {
  lastCheck: LastCheck | null
  eligibility: Eligibility
  suppliedParts?: readonly SupplementalPart[]
  cloudOptions: readonly (ProcessorOption & { location: 'cloud' })[]
  selections: readonly Selection[]
  consents: readonly Consent[]
  freeableBytes?: number | null
  updateAvailable?: boolean
}
type ProcessorsView = {
  available: ProcessorOption[]
  selections: (Selection & { location: ProcessorOption['location'] | null })[]
  consents: Consent[]
  environment: {
    state: EnvironmentState
    choice: Choice
    parts: Part[]
    pendingChange: PendingChange | null
    freeableBytes: number | null
    affectedCourses: { courseId: string; title: string }[]
    updateAvailable: boolean
  }
}

const NOT_INSTALLED = 'Компонент не установлен'
const NOT_SUPPLIED = 'В этой версии обработчик не поставляется'
const LOCAL_DATA = 'Ничего: обработка идёт на этом компьютере'
const LOCAL_SEARCH_DATA = 'Фрагменты и поисковые запросы обрабатываются на этом компьютере'

function emptyPart(part: PartName, state: 'not-supplied' | 'missing', reason: string): Part {
  return {
    part,
    state,
    installation: null,
    version: null,
    modelName: null,
    sizeBytes: null,
    downloadedBytes: null,
    speed: [],
    missingRequirements: [],
    reason,
  }
}

function missingSearchPart(part: SearchPart, eligibility: Eligibility): Part {
  const missing = emptyPart(part, 'missing', NOT_INSTALLED)
  if (eligibility.kind === 'ineligible') {
    return {
      ...missing,
      missingRequirements: [...eligibility.missingRequirements],
      reason: eligibility.missingRequirements.join('; '),
    }
  }
  const { installation, version, modelName, sizeBytes } = eligibility.parts[part]
  return { ...missing, installation, version, modelName, sizeBytes }
}

function checkedPart(part: Part): Part {
  return {
    part: part.part,
    installation: part.installation,
    state: part.state,
    version: part.version,
    modelName: part.modelName,
    sizeBytes: part.sizeBytes,
    downloadedBytes: part.downloadedBytes,
    speed: part.speed.map(({ unit, seconds }) => ({ unit, seconds })),
    missingRequirements: [...part.missingRequirements],
    reason: part.reason,
  }
}

function searchPart(part: SearchPart, { lastCheck, eligibility }: ProcessorsObservation): Part {
  // A new plan can describe missing work, but cannot replace the last installed route or check.
  if (lastCheck && lastCheck.state !== 'not-installed') {
    const checked = lastCheck.parts.find((entry) => entry.part === part)
    if (checked && checked.state !== 'missing') return checkedPart(checked)
  }
  return missingSearchPart(part, eligibility)
}

function supplementalPart(
  part: SupplementalPart,
  { suppliedParts, lastCheck }: ProcessorsObservation,
): Part {
  if (!suppliedParts?.includes(part)) return emptyPart(part, 'not-supplied', NOT_SUPPLIED)
  const checked = lastCheck?.parts.find((entry) => entry.part === part)
  if (checked && checked.state !== 'not-supplied') return checkedPart(checked)
  return emptyPart(part, 'missing', NOT_INSTALLED)
}

function environmentState(lastState: EnvironmentState, parts: readonly Part[]): EnvironmentState {
  if (lastState !== 'ready') return lastState
  // A newly delivered part invalidates aggregate readiness, not the other parts' checks.
  const missingDeliveredPart = parts.some(
    ({ state }) => state !== 'ready' && state !== 'not-supplied',
  )
  return missingDeliveredPart ? 'partially-ready' : 'ready'
}

function localReason(part: Part, state: EnvironmentState): string | null {
  if (state === 'removing' && part.state !== 'not-supplied') return 'Среда обработки удаляется'
  if (part.state === 'ready') return null
  return part.reason ?? 'Компонент не прошёл проверку готовности'
}

function localOption(
  processingKind: 'documents' | 'speech' | 'search-data',
  processorId: string,
  part: Part,
  reason: string | null,
): ProcessorOption {
  return {
    processorId,
    processingKind,
    location: 'local',
    modelName: processingKind === 'search-data' ? part.modelName : null,
    languages: null,
    paid: false,
    dataSent: processingKind === 'search-data' ? LOCAL_SEARCH_DATA : LOCAL_DATA,
    ready: reason === null,
    reason,
  }
}

function compareText(left: string, right: string): number {
  if (left === right) return 0
  return left < right ? -1 : 1
}

function compareProcessors(left: ProcessorOption, right: ProcessorOption): number {
  const kindOrder = compareText(left.processingKind, right.processingKind)
  return kindOrder || compareText(left.processorId, right.processorId)
}

function cloudOption(option: ProcessorOption): ProcessorOption {
  const { processorId, processingKind, paid, dataSent, ready, reason } = option
  const search = processingKind === 'search-data'
  return {
    processorId,
    processingKind,
    location: 'cloud',
    modelName: search ? option.modelName : null,
    languages: search ? option.languages : null,
    paid,
    dataSent,
    ready,
    reason,
  }
}

function projectSelection(selection: Selection, available: readonly ProcessorOption[]) {
  const { processingKind, processorId } = selection
  const selected = available.find(
    (option) => option.processingKind === processingKind && option.processorId === processorId,
  )
  return { processingKind, processorId, location: selected?.location ?? null }
}

function projectConsent(consent: Consent): Consent {
  const { consentId, purpose, recipient, processingKind, data, grantedAt, revokedAt } = consent
  return { consentId, purpose, recipient, processingKind, data, grantedAt, revokedAt }
}

function projectEnvironment(
  observation: ProcessorsObservation,
  parts: Part[],
): ProcessorsView['environment'] {
  const { lastCheck } = observation
  const pendingChange = lastCheck?.pendingChange
  return {
    state: lastCheck ? environmentState(lastCheck.state, parts) : 'not-installed',
    choice: lastCheck ? lastCheck.choice : 'undecided',
    parts,
    pendingChange: pendingChange ? { kind: pendingChange.kind } : null,
    freeableBytes: lastCheck ? (observation.freeableBytes ?? null) : null,
    // DSL-47 owns knowledge bases; this slice has no course lookup.
    affectedCourses: [],
    updateAvailable: lastCheck ? (observation.updateAvailable ?? false) : false,
  }
}

/**
 * Project one classified profile snapshot without checking or changing the environment.
 * @param observation Confirmed observations; display names and reasons must already be safe text.
 * @returns The profile-wide processors reply, not the persisted record or installation plan.
 */
export function projectProcessorsView(observation: ProcessorsObservation): ProcessorsView {
  const documents = supplementalPart('documents', observation)
  const speech = supplementalPart('speech', observation)
  const model = searchPart('search-model', observation)
  const store = searchPart('vector-store', observation)
  const environment = projectEnvironment(observation, [documents, speech, model, store])
  // Semantic search needs both checks, even when the embedding model works by itself.
  const searchBlocker = model.state === 'ready' ? store : model
  const available = [
    localOption('documents', 'mineru', documents, localReason(documents, environment.state)),
    localOption(
      'search-data',
      'qwen-embedding',
      model,
      localReason(searchBlocker, environment.state),
    ),
    localOption('speech', 'faster-whisper', speech, localReason(speech, environment.state)),
    ...observation.cloudOptions.map(cloudOption),
  ].sort(compareProcessors)
  return {
    available,
    selections: observation.selections.map((selection) => projectSelection(selection, available)),
    consents: observation.consents
      .map(projectConsent)
      .sort((left, right) => compareText(right.grantedAt, left.grantedAt)),
    environment,
  }
}
