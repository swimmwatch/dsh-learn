import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

import {
  type KnowledgeBaseCheckCode,
  knowledgeBaseChecks,
} from '../../../shared/knowledge-base-checks.ts'
import { MAX_PORTION_FRAGMENTS, SEARCH_DATA, type SearchModel } from '../model/knowledge-base.ts'
import type { ReconciliationPlan } from './reconcile-knowledge-base.ts'
import type { EligibleMaterialSnapshot } from './search-materials.ts'

const LOCAL_SEARCH = {
  processorId: 'qwen-embedding',
  location: 'local',
  modelName: 'Qwen3-Embedding-4B-Q4_K_M/1',
} as const

const PREVIEW_LIFETIME_MS = 60 * 60 * 1_000
const MAX_SAMPLE_SECONDS = 30
type Source = EligibleMaterialSnapshot['sources'][number]
type BasisScope = {
  courseId: string
  generation: number
}
export type KnowledgeBaseBasis = BasisScope & {
  model: SearchModel | null
  sources: readonly Pick<Source, 'version' | 'resultNumber' | 'fragmentCount'>[]
}
type Saved = {
  id: string
  basis: KnowledgeBaseBasis
  failedChecks: Readonly<ReturnType<typeof knowledgeBaseChecks>>
  scope: string
  shown: string
  remainderKey: string | undefined
  reconciliation: ReconciliationPlan | undefined
  workspace: string | undefined
  expiresAt: number
}
// Facts must already be qualified for this execution scope and exact local model. None of this
// is native request data; an unverified/default selection alone supplies no observations.
type LocalFacts = {
  selected: boolean
  modelVerified: boolean
  storeVerified: boolean
  measurement?: { fragments: number; seconds: number } | undefined
}
const UNOBSERVED: LocalFacts = { selected: true, modelVerified: false, storeVerified: false }

export class KnowledgeBasePreviews {
  // One latest display per live Session in this store opening; no text or runtime handles retained.
  readonly #latest = new WeakMap<object, Saved>()
  readonly #owner = new Map<string, WeakRef<object>>()
  readonly #now: () => number

  constructor(now: () => number = () => performance.now()) {
    this.#now = now
  }

  /**
   * Retain the single latest display, not source content, per live Session in this opening.
   * @param conversation The live native Session.
   * @param display The complete bounded display and the pins it was derived from.
   * @param workspace Local workspace corroborated by the observation, if present.
   */
  remember(
    conversation: object,
    display: ReturnType<typeof projectKnowledgeBasePreview>,
    workspace?: string,
  ) {
    const { answer, basis, remainderKey, reconciliation } = display
    const now = this.#now()
    // The reverse lookup distinguishes a foreign current ID without retaining Sessions.
    for (const [id, ref] of this.#owner) {
      const session = ref.deref()
      const prior = session && this.#latest.get(session)
      if (!prior || prior.expiresAt <= now || session === conversation) this.#owner.delete(id)
    }
    this.#owner.set(answer.previewId, new WeakRef(conversation))
    this.#latest.set(conversation, {
      id: answer.previewId,
      basis: structuredClone(basis),
      failedChecks: answer.failedChecks,
      scope: answer.scope,
      shown: answer.shown,
      remainderKey,
      reconciliation,
      workspace,
      expiresAt: now + PREVIEW_LIFETIME_MS,
    })
  }

  /**
   * @param conversation The live native Session.
   * @param id The presented display identifier.
   * @param basis The newly verified, settled material and model basis.
   * @returns The exact retained display or its current refusal.
   */
  match(conversation: object, id: string, basis: KnowledgeBaseBasis) {
    const lookup = this.lookup(conversation, id, basis.courseId)
    if (lookup.kind !== 'retained') return lookup
    if (isDeepStrictEqual(lookup.value.basis, basis)) return lookup
    // An observed change cannot be undone by restoring an earlier selection or version.
    this.#latest.delete(conversation)
    this.#owner.delete(id)
    return { kind: 'preview-outdated', previewId: id, reason: 'basis-changed' } as const
  }

  /**
   * @param conversation The live native Session.
   * @param id The requested display identifier.
   * @param courseId The addressed course.
   * @returns Scoped display metadata before any material lookup or observation.
   */
  lookup(conversation: object, id: string, courseId: string) {
    const missing = { kind: 'preview-outdated', previewId: id, reason: 'missing' } as const
    const owner = this.#owner.get(id)?.deref()
    const saved = owner && this.#latest.get(owner)
    if (!saved || saved.basis.courseId !== courseId) return missing
    if (saved.expiresAt <= this.#now()) {
      this.#owner.delete(id)
      return missing
    }
    return owner === conversation
      ? ({ kind: 'retained', value: saved } as const)
      : ({ ...missing, reason: 'other-conversation' } as const)
  }
}

type Remainder = { count: number; materials: readonly Source['version'][]; key: string }
type ReconciliationPreview = { plan?: ReconciliationPlan; blocked?: true }

function displayedWork(
  sources: EligibleMaterialSnapshot['sources'],
  remainder: Remainder | undefined,
) {
  if (remainder) return { ...remainder, prefix: 'Продолжение построения.' }
  return {
    count: sources.reduce((sum, source) => sum + source.fragmentCount, 0),
    materials: sources.map((source) => source.version),
    prefix: 'Первое построение.',
  }
}

function estimateSeconds(count: number, measurement: LocalFacts['measurement']) {
  if (!measurement) return null
  const { fragments, seconds } = measurement
  if (!Number.isSafeInteger(fragments) || fragments < 1 || fragments > MAX_PORTION_FRAGMENTS)
    return null
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds > MAX_SAMPLE_SECONDS) return null
  return (count * seconds) / fragments
}

function learnerSummary(
  scope: string,
  model: KnowledgeBaseBasis['model'],
  ready: boolean,
  seconds: number | null,
) {
  const lines = [scope, model ? `Модель: ${model.modelName}.` : 'Поиск по смыслу отключён.']
  if (!ready) lines.push('Локальная пара не подтверждена.')
  lines.push(
    seconds === null ? 'Оценка времени недоступна.' : `Оценка времени: ${String(seconds)} с.`,
  )
  return lines.join(' ')
}

function previewChecks(local: LocalFacts, ready: boolean, noWork: boolean) {
  const checkCodes = new Set<KnowledgeBaseCheckCode>()
  if (noWork) checkCodes.add('nothing-to-process')
  if (!ready) checkCodes.add('processor-not-ready')
  if (!local.selected) checkCodes.add('processor-not-selected')
  return knowledgeBaseChecks(checkCodes)
}

/**
 * Use no guessed count while the same-base index is still unobserved.
 * @param sources The confirmed current eligible saved sources.
 * @param local The scoped readiness facts, not tool claims in chat.
 * @param remainder The existing first build's unfinished ranges, if any.
 * @param reconciliation Observed repair work or an unresolved check.
 * @returns The exact display text and start gates for this preview.
 */
function previewWork(
  sources: EligibleMaterialSnapshot['sources'],
  local: LocalFacts,
  remainder: Remainder | undefined,
  reconciliation: ReconciliationPreview | undefined,
) {
  const { blocked, plan } = reconciliation ?? {}
  if (blocked)
    return {
      scope: 'Сначала нужно сверить остаток с локальной базой.',
      ready: false,
      materials: [],
      failedChecks: previewChecks(local, false, false),
      expectedSeconds: null,
    }
  const { count, materials, prefix } = displayedWork(sources, plan ?? remainder)
  const scope = `${prefix} Фрагментов для построения: ${String(count)}.`
  const ready = local.modelVerified && local.storeVerified
  const noWork = count === 0 && !plan?.finish
  const failedChecks = previewChecks(local, ready, noWork)
  return {
    scope,
    ready,
    materials,
    failedChecks,
    expectedSeconds: failedChecks.length ? null : estimateSeconds(count, local.measurement),
  }
}

/**
 * @param scope The addressed course and revision captured with the material snapshot.
 * @param snapshot The verified eligible read-material snapshot, not historical text.
 * @returns Compact pins for observation matching and retention, excluding material contents.
 */
export function knowledgeBaseBasis(
  scope: BasisScope,
  snapshot: EligibleMaterialSnapshot,
): KnowledgeBaseBasis & { model: SearchModel }
export function knowledgeBaseBasis(
  scope: BasisScope,
  snapshot: EligibleMaterialSnapshot,
  selected: boolean,
): KnowledgeBaseBasis
export function knowledgeBaseBasis(
  scope: BasisScope,
  snapshot: EligibleMaterialSnapshot,
  selected = true,
): KnowledgeBaseBasis {
  return {
    ...scope,
    model: selected ? LOCAL_SEARCH : null,
    sources: snapshot.sources.map(({ version, resultNumber, fragmentCount }) => ({
      version,
      resultNumber,
      fragmentCount,
    })),
  }
}

/**
 * Project only confirmed eligible work and exclude already acknowledged portions from the display.
 * @param basisScope The addressed course and revision captured with the material snapshot.
 * @param snapshot The settled eligible read-material snapshot, not historical text.
 * @param chatModelProvider Informational native provider label, never a gate.
 * @param local Verified local facts; absence leaves the default route unqualified.
 * @param remainder Acknowledged remaining work, when it exactly matches the current source basis.
 * @param reconciliation Exact observed same-base remainder, or a missing/unknown observation.
 * @returns A new local preview, with timing only when measured for the verified pair.
 */
export function projectKnowledgeBasePreview(
  basisScope: BasisScope,
  snapshot: EligibleMaterialSnapshot,
  chatModelProvider: string | null,
  local = UNOBSERVED,
  remainder?: Remainder,
  reconciliation?: ReconciliationPreview,
) {
  const { sources } = snapshot
  const { scope, materials, ready, failedChecks, expectedSeconds } = previewWork(
    sources,
    local,
    remainder,
    reconciliation,
  )
  const basis = knowledgeBaseBasis(basisScope, snapshot, local.selected)
  const { model } = basis
  const answer = {
    previewId: randomUUID(),
    courseId: basis.courseId,
    materials,
    recipients: model
      ? [
          {
            processingKind: SEARCH_DATA,
            processorId: model.processorId,
            location: model.location,
          },
        ]
      : [],
    chatModelProvider,
    scope,
    estimate: { known: true, amount: '0', currency: null, note: 'Локальная обработка бесплатна' },
    expectedSeconds,
    activeParts: [],
    unknownParts: [],
    confirmationRequired: false,
    shown: learnerSummary(scope, model, ready, expectedSeconds),
    failedChecks,
  }
  return { answer, basis, remainderKey: remainder?.key, reconciliation: reconciliation?.plan }
}
