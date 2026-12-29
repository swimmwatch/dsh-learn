import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

import { MAX_PORTION_FRAGMENTS, SEARCH_DATA, type SearchModel } from '../model/knowledge-base.ts'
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
type FailedCode = 'nothing-to-process' | 'processor-not-ready' | 'processor-not-selected'
type FailedCheck = ReturnType<typeof failed>
type Saved = {
  id: string
  basis: KnowledgeBaseBasis
  failedChecks: readonly FailedCheck[]
  scope: string
  shown: string
  remainderKey: string | undefined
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

const failed = (code: FailedCode, detail: string) => ({ code, detail, moduleIds: [], stepIds: [] })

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
    const { answer, basis, remainderKey } = display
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
      workspace,
      expiresAt: now + PREVIEW_LIFETIME_MS,
    })
  }

  /**
   * @param conversation The live native Session, never an address supplied by the caller.
   * @param id The preview identifier to compare in this opening.
   * @param basis The newly verified, settled material and model basis.
   * @returns Retained conditions for the same display; this does not admit any work.
   */
  read(conversation: object, id: string, basis: KnowledgeBaseBasis) {
    const retained = this.match(conversation, id, basis)
    return retained.kind === 'retained'
      ? retained.value.failedChecks.map(({ code }) => code)
      : undefined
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
 * @returns A new local preview, with timing only when measured for the verified pair.
 */
export function projectKnowledgeBasePreview(
  basisScope: BasisScope,
  snapshot: EligibleMaterialSnapshot,
  chatModelProvider: string | null,
  local = UNOBSERVED,
  remainder?: Remainder,
) {
  const { sources } = snapshot
  const { count, materials, prefix } = displayedWork(sources, remainder)
  const scope = `${prefix} Фрагментов для построения: ${String(count)}.`
  const { modelVerified, storeVerified, selected, measurement } = local
  const ready = modelVerified && storeVerified
  const failedChecks = []
  if (count === 0)
    failedChecks.push(failed('nothing-to-process', 'There are no read fragments to build.'))
  if (!ready)
    failedChecks.push(
      failed(
        'processor-not-ready',
        'The local embedding model and vector store have not both been verified.',
      ),
    )
  if (!selected)
    failedChecks.push(failed('processor-not-selected', 'Semantic search is turned off.'))
  const expectedSeconds = failedChecks.length ? null : estimateSeconds(count, measurement)
  const basis = knowledgeBaseBasis(basisScope, snapshot, selected)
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
  return { answer, basis, remainderKey: remainder?.key }
}
