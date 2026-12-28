type SearchPart = 'vector-store' | 'search-model'

type PinIdentity = Readonly<{
  version: string
  license: Readonly<{ id: string; url: string }>
  byteLength: number | null
}>

export type SearchBytePin = PinIdentity &
  Readonly<{
    url: string
    /** Lowercase SHA-256 hex of the downloaded bytes, without the `sha256:` prefix. */
    sha256: string
  }>

export type SearchNativePin = SearchBytePin &
  Readonly<{ target: Readonly<{ os: string; arch: string; label: string }> }>

export type SearchImagePin = PinIdentity &
  Readonly<{
    /** Immutable OCI reference containing the platform manifest's `@sha256:` digest. */
    reference: string
    target: string
  }>

export type LocalSearchPins = Readonly<{
  native: Readonly<Record<SearchPart, readonly SearchNativePin[]>>
  weights: SearchBytePin
  vectorStoreImages: readonly SearchImagePin[]
  searchModelImages?: readonly SearchImagePin[]
  vectorStoreImageIndex: string
}>

type OperatingSystemVersion = Readonly<{
  kind: 'kernel' | 'product'
  value: readonly [number, number, number]
}>

export type ProcessingMachineFacts = Readonly<{
  os?: string | undefined
  arch?: string | undefined
  abi?: string | undefined
  osVersion?: OperatingSystemVersion | undefined
  instructions?: Readonly<Record<string, boolean | undefined>> | undefined
  totalMemoryBytes?: number | undefined
  freeDiskBytes?: number | undefined
  /** A qualified engine is distinct from a CLI on PATH. Null means known unavailable. */
  engine?: Readonly<{ target?: string | undefined }> | null | undefined
}>

type RouteRequirement =
  | Readonly<{ fact: 'os' | 'arch' | 'abi'; equals: string }>
  | Readonly<{ fact: 'osVersion'; atLeast: OperatingSystemVersion }>
  | Readonly<{ fact: 'instruction'; instruction: string }>
  | Readonly<{ fact: 'totalMemoryBytes' | 'freeDiskBytes'; atLeast: number }>

type Route = (
  | Readonly<{ installation: 'native'; pin: SearchNativePin }>
  | Readonly<{ installation: 'container'; pin: SearchImagePin }>
) &
  Readonly<{ requirements: readonly RouteRequirement[] }>

/** A verified association, not a combination inferred from two standalone candidate lists. */
export type ProcessingPairPlan = Readonly<{
  vectorStore: Route
  searchModel: Route & Readonly<{ weights: SearchBytePin }>
  minimumTotalMemoryBytes: number
  minimumFreeDiskBytes: number
}>

type ReasonCode =
  | 'artifact-unavailable'
  | 'unsupported-route'
  | 'unmet-requirement'
  | 'unknown-required-fact'
  | 'no-approved-fallback'

type ReasonScope = Readonly<{ route: 'native' | 'fallback'; part: SearchPart | 'pair' }>

type RequirementDetail =
  | RouteRequirement['fact']
  | 'engine'
  | 'engineTarget'
  | 'pairing'
  | 'pair-selection'
  | 'platform-requirements'
  | 'abi-requirements'
  | 'instruction-requirements'
  | 'total-memory-requirements'
  | 'free-disk-requirements'

type EligibilityReason = ReasonScope &
  Readonly<{
    code: ReasonCode
    requirement?: RequirementDetail
    instruction?: string
    hint?: 'virtual-machine-may-hide-instruction'
    target?: Readonly<{ os: string; arch: string }>
  }>

export type ProcessingEligibility = Readonly<{
  state: 'not-installed'
  installation: ProcessingPairPlan | null
  /** One pair refusal: project this same list onto both parts, not a partial offer. */
  missingRequirements: readonly EligibilityReason[]
}>

function checkValue(
  scope: ReasonScope,
  requirement: RequirementDetail,
  satisfied: boolean | undefined,
  mismatch: ReasonCode = 'unmet-requirement',
): EligibilityReason[] {
  if (satisfied === undefined) return [{ ...scope, code: 'unknown-required-fact', requirement }]
  if (!satisfied) return [{ ...scope, code: mismatch, requirement }]
  return []
}

function meetsVersion(
  facts: ProcessingMachineFacts,
  minimum: OperatingSystemVersion,
): boolean | undefined {
  const actual = facts.osVersion
  if (!actual || actual.kind !== minimum.kind) return undefined
  for (const index of [0, 1, 2] as const) {
    if (actual.value[index] !== minimum.value[index])
      return actual.value[index] > minimum.value[index]
  }
  return true
}

function checkInstruction(
  facts: ProcessingMachineFacts,
  instruction: string,
  scope: ReasonScope,
): EligibilityReason[] {
  const present = facts.instructions?.[instruction]
  const reasons = checkValue(scope, 'instruction', present)
  return reasons.map((reason) => {
    if (present === undefined) return { ...reason, instruction }
    return { ...reason, instruction, hint: 'virtual-machine-may-hide-instruction' }
  })
}

/**
 * Keep platform exclusions distinct from unmet resources and from unobserved evidence.
 * @param facts - Observation snapshot used for every comparison in this decision.
 * @param requirement - A condition explicitly established for the exact route.
 * @param scope - Pair or part to which a failure is attributed.
 * @returns Reasons preventing the requirement from being satisfied.
 */
function checkRequirement(
  facts: ProcessingMachineFacts,
  requirement: RouteRequirement,
  scope: ReasonScope,
): EligibilityReason[] {
  switch (requirement.fact) {
    case 'os':
    case 'arch':
    case 'abi': {
      const actual = facts[requirement.fact]
      const matches = actual === undefined ? undefined : actual === requirement.equals
      return checkValue(scope, requirement.fact, matches, 'unsupported-route')
    }
    case 'osVersion':
      return checkValue(scope, 'osVersion', meetsVersion(facts, requirement.atLeast))
    case 'instruction':
      return checkInstruction(facts, requirement.instruction, scope)
    case 'totalMemoryBytes':
    case 'freeDiskBytes': {
      const actual = facts[requirement.fact]
      const enough = actual === undefined ? undefined : actual >= requirement.atLeast
      return checkValue(scope, requirement.fact, enough)
    }
  }
}

function checkEngine(
  facts: ProcessingMachineFacts,
  target: string,
  scope: ReasonScope,
): EligibilityReason[] {
  const engine = facts.engine
  if (engine === undefined) return checkValue(scope, 'engine', undefined)
  if (engine === null) return checkValue(scope, 'engine', false)
  const matches = engine.target === undefined ? undefined : engine.target === target
  return checkValue(scope, 'engineTarget', matches)
}

function checkRoute(
  facts: ProcessingMachineFacts,
  route: Route,
  scope: ReasonScope,
): EligibilityReason[] {
  const selected =
    route.installation === 'native'
      ? [
          ...checkRequirement(facts, { fact: 'os', equals: route.pin.target.os }, scope),
          ...checkRequirement(facts, { fact: 'arch', equals: route.pin.target.arch }, scope),
        ]
      : checkEngine(facts, route.pin.target, scope)
  return [
    ...selected,
    ...route.requirements.flatMap((rule) => checkRequirement(facts, rule, scope)),
  ]
}

/**
 * Refuse an association absent from the pinned inventory before applying its requirements.
 * @param facts Observed machine requirements for this decision.
 * @param pins The canonical artifact inventory.
 * @param pair The supplied approval for the two exact routes.
 * @param route Whether this is a native or fallback decision.
 * @returns Why the approved candidate cannot be offered, or no failures.
 */
function checkPair(
  facts: ProcessingMachineFacts,
  pins: LocalSearchPins,
  pair: ProcessingPairPlan,
  route: ReasonScope['route'],
): EligibilityReason[] {
  const scope: ReasonScope = { route, part: 'pair' }
  const vector: ReasonScope = { route, part: 'vector-store' }
  const model: ReasonScope = { route, part: 'search-model' }
  const missing: EligibilityReason[] = []
  if (!hasRoutePin(pins, 'vector-store', pair.vectorStore))
    missing.push({ ...vector, code: 'artifact-unavailable' })
  const hasModel = hasRoutePin(pins, 'search-model', pair.searchModel)
  if (!hasModel || !sameBytePin(pair.searchModel.weights, pins.weights))
    missing.push({ ...model, code: 'artifact-unavailable' })
  if (missing.length) return missing
  return [
    ...checkRoute(facts, pair.vectorStore, vector),
    ...checkRoute(facts, pair.searchModel, model),
    ...checkRequirement(
      facts,
      { fact: 'totalMemoryBytes', atLeast: pair.minimumTotalMemoryBytes },
      scope,
    ),
    ...checkRequirement(
      facts,
      { fact: 'freeDiskBytes', atLeast: pair.minimumFreeDiskBytes },
      scope,
    ),
  ]
}

function samePinMetadata(a: PinIdentity, b: PinIdentity): boolean {
  return (
    a.version === b.version &&
    a.byteLength === b.byteLength &&
    a.license.id === b.license.id &&
    a.license.url === b.license.url
  )
}

function sameBytePin(a: SearchBytePin, b: SearchBytePin): boolean {
  return a.url === b.url && a.sha256 === b.sha256 && samePinMetadata(a, b)
}

function hasRoutePin(pins: LocalSearchPins, part: SearchPart, route: Route): boolean {
  if (route.installation === 'native') {
    const { pin } = route
    return pins.native[part].some(
      (candidate) =>
        sameBytePin(candidate, pin) &&
        candidate.target.os === pin.target.os &&
        candidate.target.arch === pin.target.arch &&
        candidate.target.label === pin.target.label,
    )
  }
  const images = part === 'vector-store' ? pins.vectorStoreImages : pins.searchModelImages
  const { pin } = route
  return (
    images?.some(
      (candidate) =>
        candidate.reference === pin.reference &&
        candidate.target === pin.target &&
        samePinMetadata(candidate, pin),
    ) ?? false
  )
}

function nativeCandidateReasons(
  facts: ProcessingMachineFacts,
  pins: LocalSearchPins,
  part: SearchPart,
): EligibilityReason[] {
  const scope: ReasonScope = { route: 'native', part }
  const { os, arch } = facts
  if (!os) return checkValue(scope, 'os', undefined)
  if (!arch) return checkValue(scope, 'arch', undefined)
  const exists = pins.native[part].some((pin) => pin.target.os === os && pin.target.arch === arch)
  if (!exists) return [{ ...scope, code: 'artifact-unavailable', target: { os, arch } }]
  // The release metadata proves candidates, not these mandatory runtime requirements.
  const unknown = [
    'platform-requirements',
    'abi-requirements',
    'instruction-requirements',
    'total-memory-requirements',
    'free-disk-requirements',
  ] as const
  return unknown.flatMap((fact) => checkValue(scope, fact, undefined))
}

function isNative(pair: ProcessingPairPlan): boolean {
  return pair.vectorStore.installation === 'native' && pair.searchModel.installation === 'native'
}

function selectPair(
  facts: ProcessingMachineFacts,
  pins: LocalSearchPins,
  pairs: readonly ProcessingPairPlan[],
  route: ReasonScope['route'],
): { pair: ProcessingPairPlan | null; reasons: EligibilityReason[] } {
  const eligible: ProcessingPairPlan[] = []
  const reasons: EligibilityReason[] = []
  for (const candidate of pairs) {
    const failed = checkPair(facts, pins, candidate, route)
    if (failed.length === 0) eligible.push(candidate)
    else reasons.push(...failed)
  }
  if (eligible.length > 1) {
    // List order is not authority to prefer an exact pin over a different eligible pin.
    return { pair: null, reasons: checkValue({ route, part: 'pair' }, 'pair-selection', undefined) }
  }
  return { pair: eligible[0] ?? null, reasons }
}

/**
 * Admission only: matched native pins win; images cannot qualify without an approved association.
 * Unknown production requirements cannot be supplied by archive metadata or a historical trial.
 * @param facts - Machine observations, including any independently qualified engine.
 * @param pins - Canonical artifact candidates; an approval does not override this inventory.
 * @param approvedPairs - Exact associations with all applicable requirements established.
 * @returns One eligible association or the reasons both search parts must remain not installed.
 */
export function planProcessingEligibility(
  facts: ProcessingMachineFacts,
  pins: LocalSearchPins,
  approvedPairs: readonly ProcessingPairPlan[] = [],
): ProcessingEligibility {
  const native = selectPair(facts, pins, approvedPairs.filter(isNative), 'native')
  if (native.pair)
    return { state: 'not-installed', installation: native.pair, missingRequirements: [] }

  const reasons = native.reasons.length
    ? native.reasons
    : [
        ...nativeCandidateReasons(facts, pins, 'vector-store'),
        ...nativeCandidateReasons(facts, pins, 'search-model'),
        ...checkValue({ route: 'native', part: 'pair' }, 'pairing', undefined),
      ]
  const fallbacks = approvedPairs.filter((pair) => !isNative(pair))
  const selected = selectPair(facts, pins, fallbacks, 'fallback')
  if (selected.pair)
    return { state: 'not-installed', installation: selected.pair, missingRequirements: [] }
  const fallbackReasons: EligibilityReason[] = fallbacks.length
    ? selected.reasons
    : [{ route: 'fallback', part: 'pair', code: 'no-approved-fallback' }]
  return {
    state: 'not-installed',
    installation: null,
    missingRequirements: [...reasons, ...fallbackReasons],
  }
}
