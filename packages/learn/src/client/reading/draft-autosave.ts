import type { ChoiceForm, ExerciseView, NativeDraftView, NativeStepView } from 'dsh-learn/types'

import type { ChoiceRemote, DraftRemote } from '../host-types.ts'
import { resetChoice, saveDraft } from './api.ts'
import type { StepReadState } from './step-read.ts'

const PAUSE_MS = 1_000
const CADENCE_MS = 5_000
type SaveDraftRequest = Parameters<DraftRemote['saveDraft']>[0]
type Address = Pick<SaveDraftRequest, 'courseId' | 'stepId' | 'stepVersion'>
type ReadRefusal = 'version' | 'removed'
type ReadyStep = Extract<StepReadState, { kind: 'ready' }>
type Fence = ReadRefusal | 'record-newer' | 'blocked' | 'edition'
type Notice = Fence | 'unreadable' | 'retry' | 'input'
type StepQueue = {
  writing: boolean
  changes: number
  editions: Map<number, Entry>
  minimumVersion?: number
}
type Entry = {
  address: Address
  queue: StepQueue
  value: Answer
  confirmed: Answer | undefined
  confirmedVariantId: NativeDraftView['variantId']
  form: ExerciseView['spec']['form']
  variantId: NativeDraftView['variantId']
  presentationRevision?: number | undefined
  revision: number
  updatedAt: string | undefined
  notice: Notice | undefined
  conflict?: NativeDraftView | undefined
  conflictBasis?: ChoiceBasis | undefined
  unconfirmed: SaveDraftRequest | undefined
  since: number | undefined
  due: number | undefined
  timer: ReturnType<typeof setTimeout> | undefined
}

type Answer = NativeDraftView['answer']
type ChoiceAnswer = Exclude<Answer, { kind: 'text' }>
type EarlierInput = { answer: Answer; form: ExerciseView['spec']['form'] }
export type DraftSurface = Readonly<{
  value: string
  notice: Notice | undefined
  edit: ((value: string) => void) | undefined
  retry: (() => void) | undefined
  conflict?: Readonly<{ saved: string; choose: (own: boolean) => void }> | undefined
  copyLocal?: boolean
  earlierInput?: readonly (readonly [version: number, value: string])[]
}>

export type ChoiceBasis = Readonly<{
  form: ChoiceForm
  variantId: string | null
  presentationRevision?: number | undefined
}>

export type ChoiceDraftSurface = ChoiceBasis &
  Readonly<{
    answer: ChoiceAnswer
    updatedAt: string | undefined
    localInput: boolean
    notice: Notice | undefined
    edit: ((itemIds: readonly string[], basis?: ChoiceBasis) => void) | undefined
    retry: (() => void) | undefined
    supersede: (minimum: number) => void
    conflict:
      | Readonly<{
          saved: ChoiceAnswer
          form: ChoiceForm | undefined
          choose: (own: boolean) => void
        }>
      | undefined
    earlierInput: readonly (readonly [version: number, input: EarlierInput])[]
  }>

const stepKey = ({ courseId, stepId }: Pick<Address, 'courseId' | 'stepId'>) =>
  JSON.stringify([courseId, stepId])
const matchesEdition = (left: Address, right: Address) =>
  left.stepVersion === right.stepVersion && stepKey(left) === stepKey(right)
/**
 * @param left Current input.
 * @param right Confirmed draft or submitted snapshot.
 * @returns Whether the choices are semantically unchanged regardless of click order.
 */
export function sameChoice(left: ChoiceAnswer, right: ChoiceAnswer): boolean {
  if (left.kind !== right.kind || left.optionIds.length !== right.optionIds.length) return false
  return left.optionIds.every((id) => right.optionIds.includes(id))
}

function sameAnswer(left: Answer, right: Answer | undefined): boolean {
  if (left === right) return true
  if (!right) return false
  if (left.kind === 'text') return right.kind === 'text' && left.value === right.value
  return right.kind !== 'text' && sameChoice(left, right)
}

function basisForConflict(
  form: ExerciseView['spec']['form'],
  { answer, variantId }: NativeDraftView,
  presentationRevision: number | undefined,
): ChoiceBasis | undefined {
  if (form.kind === 'text' || answer.kind !== form.kind) return
  const knownOptions = new Set(form.options.map(({ itemId }) => itemId))
  if (answer.optionIds.every((id) => knownOptions.has(id)))
    return { form, variantId, presentationRevision }
}

function sameDraftRecord(draft: NativeDraftView, current: NativeDraftView): boolean {
  return (
    draft.stepVersion === current.stepVersion &&
    draft.revision === current.revision &&
    draft.variantId === current.variantId &&
    draft.updatedAt === current.updatedAt &&
    sameAnswer(draft.answer, current.answer)
  )
}

const dirty = (entry: Entry) =>
  entry.unconfirmed !== undefined ||
  !sameAnswer(entry.value, entry.confirmed) ||
  entry.variantId !== entry.confirmedVariantId
const blocked = (entry: Entry) =>
  entry.notice === 'record-newer' ||
  entry.notice === 'blocked' ||
  entry.notice === 'edition' ||
  entry.notice === 'version' ||
  entry.notice === 'removed'
const clean = (entry: Entry) =>
  !entry.queue.writing && !entry.conflict && !dirty(entry) && !blocked(entry)
const emptyAnswer = (kind: Answer['kind']): Answer =>
  kind === 'text' ? { kind, value: '' } : { kind, optionIds: [] }

function saveFence(notice: Extract<StepReadState, { kind: 'ready' }>['notice'], removed: boolean) {
  if (notice === 'record-newer') return notice
  if (removed || notice === 'removed') return 'removed'
  if (notice === 'version') return 'edition'
}

/** A window owns input per edition and admission per stable step, even with multiple copies. */
export class DraftAutosave {
  readonly #steps = new Map<string, StepQueue>()
  readonly #remote: DraftRemote['saveDraft']
  readonly #ready: () => boolean
  readonly #notify: () => void
  readonly #onRefusal: (step: StepReadState, refusal: ReadRefusal) => void
  readonly #refreshChoice: (address: Pick<Address, 'courseId' | 'stepId'>) => void
  readonly #earlierInput = new Map<number, EarlierInput>()
  #selectedStep: string | undefined
  #replacement: { step: StepReadState; offered: number } | undefined
  #presented: { step: ReadyStep; entry: Entry } | undefined
  #closed = false

  constructor(
    remote: DraftRemote['saveDraft'],
    ready: () => boolean,
    notify: () => void,
    onRefusal: (step: StepReadState, refusal: ReadRefusal) => void,
    refreshChoice: (address: Pick<Address, 'courseId' | 'stepId'>) => void,
  ) {
    this.#remote = remote
    this.#ready = ready
    this.#notify = notify
    this.#onRefusal = onRefusal
    this.#refreshChoice = refreshChoice
  }

  get #active(): Entry | undefined {
    return this.#presented?.entry
  }

  /**
   * @param step The confirmed view, never a pending target or a draft reply.
   * @param removed Whether current program proof has already withdrawn the step.
   */
  select(step: StepReadState | null, removed: boolean): void {
    const key = step ? stepKey(step.address) : undefined
    if (key !== this.#selectedStep) this.#earlierInput.clear()
    this.#selectedStep = key
    this.#replacement = this.#openingReplacement(step, key)
    const previous = this.#active
    this.#presented = this.#currentEntry(step, removed)
    if (previous && previous !== this.#active) this.#flush(previous)
  }

  #openingReplacement(step: StepReadState | null, key: string | undefined) {
    if (step?.kind !== 'loading') return
    const previous = step.previous
    if (previous?.notice !== 'version' || stepKey(previous.address) !== key) return
    return { step, offered: previous.publishedNavigation.stepVersion }
  }

  #currentEntry(step: StepReadState | null, removed: boolean) {
    if (step?.kind !== 'ready' || step.view.kind !== 'exercise' || !step.view.isCurrentVersion)
      return
    const entry = this.#entry(step.view)
    const fence = saveFence(step.notice, removed)
    if (fence === 'edition') {
      this.#retainEditionInput(entry)
      if (entry.notice === 'version') return { step, entry }
    }
    if (fence) this.#block(entry, fence)
    else if (step.notice === undefined) this.#fencePriorEditions(entry)
    return { step, entry }
  }

  #fencePriorEditions(current: Entry): void {
    // A confirmed new edition can arrive after navigation, with no retained-version notice.
    // Fence older inputs before their queued wakeups or a late reply can dispatch another write.
    for (const [version, entry] of current.queue.editions) {
      if (version < current.address.stepVersion && !blocked(entry)) {
        if (entry.value.kind !== 'text') this.#retainEditionInput(entry)
        this.#block(entry, 'edition')
      }
    }
  }

  /** @returns Whether the selected exercise can accept a new storage read. */
  canRefresh(): boolean {
    const entry = this.#active
    return entry !== undefined && (clean(entry) || this.#canPreviewConflict(entry))
  }

  /**
   * @param address An exact edition proved by a foreground reply, not yet displayed.
   * @returns Whether there is no local input or pending write to preserve over a fresh read.
   */
  canRefreshOpening(address: Address): boolean {
    const queue = this.#steps.get(stepKey(address))
    if (queue?.writing) return false
    const entry = queue?.editions.get(address.stepVersion)
    return !entry || clean(entry)
  }

  /**
   * @param address The stable step whose save may have proved a newer edition.
   * @returns The minimum current edition proved by a save refusal for this step.
   */
  minimumVersion(address: Pick<Address, 'courseId' | 'stepId'>): number | undefined {
    return this.#steps.get(stepKey(address))?.minimumVersion
  }

  /**
   * Capture when a read began: an edit or write can supersede even a reply with a higher revision.
   * @param address Stable step being read; its edition may not be known yet.
   * @returns A settlement callback taking the displayed edition and the separately accepted reply.
   */
  trackRead(address: Pick<Address, 'courseId' | 'stepId'>) {
    const queue = this.#steps.get(stepKey(address))
    if (!queue || queue.writing) return
    const { changes } = queue
    return (
      step: StepReadState,
      view: Extract<NativeStepView, { kind: 'exercise' }>,
      removed: boolean,
      freshBasis: boolean,
    ) => {
      if (queue.changes !== changes || step.kind !== 'ready') return
      // Both views have passed the same addressed load; presentation may still retain older data.
      const shown = step.view
      const fence = saveFence(step.notice, removed)
      if (!shown.isCurrentVersion || shown.stepVersion !== view.stepVersion || fence) return
      const entry = queue.editions.get(view.stepVersion)
      if (!entry) return
      if (clean(entry)) this.#adoptSlot(entry, view.exercise, freshBasis, view.presentationRevision)
      else if (this.#canPreviewConflict(entry)) this.#previewConflict(entry, view)
      else return
      return true
    }
  }

  /**
   * @param entry The draft lane whose current version was proved.
   * @param exercise The read holding the matching draft and form order.
   * @param freshBasis Whether a scoped invalidation supersedes revision ordering.
   * @param presentationRevision The same material response's pin, absent in a reset reply.
   */
  #adoptSlot(
    entry: Entry,
    exercise: ExerciseView,
    freshBasis: boolean,
    presentationRevision?: number,
  ): void {
    const {
      draft: slot,
      spec: { form },
      variant,
    } = exercise
    if (slot.state === 'failed') {
      const answer = emptyAnswer(form.kind)
      Object.assign(entry, {
        form,
        revision: 0,
        updatedAt: undefined,
        variantId: variant?.variantId ?? null,
        confirmedVariantId: variant?.variantId ?? null,
        presentationRevision,
        value: answer,
        confirmed: answer,
        notice: 'unreadable',
      })
    } else if (slot.state === 'loaded' && (freshBasis || slot.draft.revision > entry.revision)) {
      const { revision, variantId, updatedAt, answer: value } = slot.draft
      Object.assign(entry, {
        form,
        revision,
        updatedAt,
        variantId,
        confirmedVariantId: variantId,
        presentationRevision,
        value,
        confirmed: value,
        notice: undefined,
      })
    }
  }

  #canPreviewConflict(entry: Entry): boolean {
    return Boolean(entry.conflict) && !entry.conflictBasis && entry.form.kind !== 'text'
  }

  #previewConflict(
    entry: Entry,
    {
      exercise: { draft, spec, variant },
      presentationRevision,
    }: Extract<NativeStepView, { kind: 'exercise' }>,
  ): void {
    const current = entry.conflict
    if (!current || draft.state !== 'loaded') return
    if (!sameDraftRecord(draft.draft, current)) return
    if (draft.draft.variantId !== (variant?.variantId ?? null)) return
    entry.conflictBasis = basisForConflict(spec.form, current, presentationRevision)
  }

  #reportConflict(entry: Entry, current: NativeDraftView): void {
    entry.conflict = current
    entry.notice = undefined
    entry.conflictBasis =
      current.variantId === entry.variantId
        ? basisForConflict(entry.form, current, entry.presentationRevision)
        : undefined
    if (this.#canPreviewConflict(entry)) this.#refreshChoice(entry.address)
  }

  /**
   * @param step The addressed material, including the pin of its ordered form.
   * @returns Retained input, never a stale read applied over work in progress.
   */
  #entry(step: Extract<NativeStepView, { kind: 'exercise' }>): Entry {
    const { courseId, stepId, stepVersion, presentationRevision, exercise } = step
    const address = { courseId, stepId, stepVersion }
    const key = stepKey(address)
    const queue = this.#steps.get(key) ?? {
      writing: false,
      changes: 0,
      editions: new Map<number, Entry>(),
    }
    this.#steps.set(key, queue)
    const entry = queue.editions.get(address.stepVersion)
    if (entry) return entry
    const {
      draft: slot,
      spec: { form },
      variant,
    } = exercise
    const {
      revision,
      variantId,
      updatedAt,
      answer: value,
    } = slot.state === 'loaded'
      ? slot.draft
      : {
          revision: 0,
          updatedAt: undefined,
          variantId: variant?.variantId ?? null,
          answer: emptyAnswer(form.kind),
        }
    const created: Entry = {
      address,
      queue,
      revision,
      updatedAt,
      variantId,
      form,
      presentationRevision,
      value,
      confirmed: value,
      confirmedVariantId: variantId,
      unconfirmed: undefined,
      notice: slot.state === 'failed' ? 'unreadable' : undefined,
      since: undefined,
      due: undefined,
      timer: undefined,
    }
    queue.editions.set(address.stepVersion, created)
    return created
  }

  /** @returns The active edition's text and safe actions, shared by mounted copies. */
  get surface(): DraftSurface | undefined {
    const entry = this.#active
    if (!entry || entry.value.kind !== 'text') return
    const conflict = entry.conflict
    return {
      value: entry.value.value,
      notice: entry.notice,
      edit:
        blocked(entry) || conflict
          ? undefined
          : (value) => {
              this.#edit(entry, { kind: 'text', value })
            },
      retry:
        entry.notice === 'retry'
          ? () => {
              this.#flush(entry)
            }
          : undefined,
      conflict:
        conflict?.answer.kind === 'text'
          ? {
              saved: conflict.answer.value,
              choose: (own) => {
                this.#choose(entry, conflict, own)
              },
            }
          : undefined,
      copyLocal:
        entry.notice === 'version' || entry.notice === 'removed' || entry.notice === 'record-newer',
      earlierInput: [...this.#earlierInput].flatMap(([version, { answer }]) =>
        version < entry.address.stepVersion && answer.kind === 'text'
          ? [[version, answer.value] as const]
          : [],
      ),
    }
  }

  /** @returns The choice and exact variant owned by the shared draft lane. */
  get choice(): ChoiceDraftSurface | undefined {
    const entry = this.#active
    if (!entry || entry.form.kind === 'text' || entry.value.kind === 'text') return
    const {
      form,
      value: answer,
      notice,
      updatedAt,
      variantId,
      presentationRevision,
      conflict,
    } = entry
    return {
      form,
      answer,
      notice,
      updatedAt,
      variantId,
      presentationRevision,
      localInput: dirty(entry),
      edit: this.#choiceEditor(entry, answer.kind),
      retry:
        notice === 'retry'
          ? () => {
              this.#flush(entry)
            }
          : undefined,
      supersede: (minimum) => {
        if (entry.address.stepVersion < minimum) this.#refuseVersion(entry, minimum)
      },
      conflict:
        conflict && conflict.answer.kind !== 'text'
          ? {
              saved: conflict.answer,
              form: entry.conflictBasis?.form,
              choose: (own) => {
                this.#choose(entry, conflict, own)
              },
            }
          : undefined,
      earlierInput: [...this.#earlierInput].filter(
        ([version]) => version < entry.address.stepVersion,
      ),
    }
  }

  #choiceEditor(entry: Entry, kind: ChoiceAnswer['kind']): ChoiceDraftSurface['edit'] {
    if (blocked(entry) || entry.conflict || entry.presentationRevision === undefined) return
    return (optionIds, basis) => {
      if (entry !== this.#active) return
      // Restoring a submitted basis is an explicit edit, never an automatic draft rebase.
      if (basis) this.#restoreChoiceBasis(entry, basis)
      this.#edit(entry, { kind, optionIds: [...optionIds] })
    }
  }

  #restoreChoiceBasis(entry: Entry, basis: ChoiceBasis): void {
    const { variantId, form, presentationRevision } = basis
    Object.assign(entry, { variantId, form, presentationRevision })
  }

  /**
   * Apply reset through the same revision lane so stale reads cannot restore the old variant.
   * @param address Exact edition where the learner pressed Start over.
   * @param remote Native revision-scoped reset.
   * @param signal Window lifetime.
   * @returns The scoped reset outcome to display or reconcile.
   */
  async resetChoice(address: Address, remote: ChoiceRemote['resetDraft'], signal: AbortSignal) {
    const entry = this.#active
    if (!entry || !matchesEdition(entry.address, address)) return
    if (entry.queue.writing || entry.conflict || blocked(entry)) return
    const { queue, revision, value, address: exactAddress } = entry
    queue.writing = true
    queue.changes += 1
    const reply = await resetChoice(remote, { ...exactAddress, revision }, value.kind, signal)
    queue.writing = false
    if (this.#closed || blocked(entry)) return
    this.#settleReset(entry, reply)
    this.#changed(entry)
    return reply
  }

  #settleReset(entry: Entry, reply: Awaited<ReturnType<typeof resetChoice>>): void {
    if (reply.kind === 'reset') {
      entry.unconfirmed = undefined
      this.#adoptSlot(entry, reply.exercise, true)
      // Reset acknowledges an empty draft and its variant, but only getStep pins its presentation.
      this.#refreshChoice(entry.address)
    } else if (reply.kind === 'conflict') this.#reportConflict(entry, reply.current)
    else if (reply.kind === 'version') this.#refuseVersion(entry, reply.version)
    else if (reply.kind === 'removed') this.#refuseRemoval(entry)
    else if (reply.kind === 'record-newer') this.#block(entry, reply.kind)
  }

  /**
   * Resolve only the conflict presented at the explicit press; any write uses its current revision.
   * @param entry The exact local draft edition.
   * @param current The native conflict record that the learner was shown.
   * @param own Whether to keep the local answer rather than adopt the proved saved variant.
   */
  #choose(entry: Entry, current: NativeDraftView, own: boolean): void {
    if (entry !== this.#active || current !== entry.conflict) return
    const { conflictBasis } = entry
    if (!own && current.answer.kind !== 'text' && !conflictBasis) return
    entry.queue.changes += 1
    entry.conflict = undefined
    entry.conflictBasis = undefined
    entry.revision = current.revision
    entry.updatedAt = current.updatedAt
    entry.confirmedVariantId = current.variantId
    if (own) {
      // The confirmed basis is now the conflict reply; preserve our condition and send explicitly.
      entry.confirmed = undefined
      this.#flush(entry)
    } else {
      const { variantId, answer: value } = current
      if (conflictBasis) this.#restoreChoiceBasis(entry, conflictBasis)
      Object.assign(entry, {
        variantId,
        value,
        confirmed: value,
        due: undefined,
        since: undefined,
      })
    }
    this.#changed(entry)
  }

  flush(): void {
    if (this.#active) this.#flush(this.#active)
  }

  reopen(): void {
    for (const { editions } of this.#steps.values()) {
      for (const entry of editions.values()) this.#schedule(entry)
    }
  }

  close(): void {
    this.flush()
    this.#closed = true
    this.#presented = undefined
    for (const { editions } of this.#steps.values()) {
      for (const entry of editions.values()) clearTimeout(entry.timer)
    }
  }

  #edit(entry: Entry, value: Answer): void {
    entry.queue.changes += 1
    entry.value = value
    const now = performance.now()
    entry.since ??= now
    const urgent = entry.notice === 'retry' || entry.queue.writing
    if (entry.notice === 'input') entry.notice = undefined
    entry.due = urgent ? now : Math.min(now + PAUSE_MS, entry.since + CADENCE_MS)
    this.#changed(entry)
    this.#schedule(entry)
  }

  #flush(entry: Entry): void {
    if (entry.notice === 'input') return
    entry.due = performance.now()
    this.#schedule(entry)
  }

  #block(entry: Entry, notice: Fence): void {
    entry.notice = notice
    entry.conflict = undefined
    clearTimeout(entry.timer)
  }

  #retainEditionInput(entry: Entry): void {
    const { stepVersion } = entry.address
    // A nominally clean old entry may still match the cache from before an uncertain commit.
    // Only the write settlement or leaving the step can retire an already captured copy.
    if (dirty(entry)) this.#earlierInput.set(stepVersion, { answer: entry.value, form: entry.form })
  }

  #changed(entry: Entry): void {
    if (entry === this.#active) this.#notify()
  }

  #schedule(entry: Entry): void {
    clearTimeout(entry.timer)
    if (this.#closed || blocked(entry) || entry.conflict || entry.due === undefined) return
    if (entry.queue.writing || !this.#ready()) return
    if (!dirty(entry)) {
      entry.since = undefined
      entry.due = undefined
      return
    }
    const delay = entry.due - performance.now()
    if (delay > 0)
      entry.timer = setTimeout(() => {
        this.#schedule(entry)
      }, delay)
    else void this.#send(entry)
  }

  /**
   * Own the step lane until the reply; an unknown outcome keeps its exact request for retry.
   * @param entry The edition whose eligible attempt acquired the lane.
   */
  async #send(entry: Entry): Promise<void> {
    const { value, revision, queue, address } = entry
    queue.writing = true
    queue.changes += 1
    entry.since = undefined
    entry.due = undefined
    // Unknown delivery must be resolved by replaying the immutable request, not the current text.
    const replay = entry.unconfirmed
    const request: SaveDraftRequest = replay ?? {
      ...address,
      revision,
      variantId: entry.variantId,
      answer: value,
    }
    entry.unconfirmed = request
    const result = await saveDraft(this.#remote, request, new AbortController().signal)
    queue.writing = false
    if (this.#closed) return
    this.#receive(entry, request, replay, result)
    this.#changed(entry)
    for (const candidate of queue.editions.values()) this.#schedule(candidate)
  }

  /**
   * Settle authority before retiring the exact unresolved packet or waking a newer edition.
   * @param entry The original edition, even if the learner has since replaced it.
   * @param request The packet whose response just arrived.
   * @param replay The earlier unresolved packet, if this was its exact retry.
   * @param result The addressed Host outcome or missing acknowledgement.
   */
  #receive(
    entry: Entry,
    request: SaveDraftRequest,
    replay: SaveDraftRequest | undefined,
    result: Awaited<ReturnType<typeof saveDraft>>,
  ): void {
    const superseded = entry.notice === 'edition'
    if (!superseded && blocked(entry)) return
    entry.unconfirmed = result.kind === 'unconfirmed' ? request : undefined
    if (result.kind === 'version') {
      // A refused replay did not settle whether the earlier delivery committed. Even the
      // cached confirmed text may now be different from the latest stored answer.
      entry.unconfirmed = replay
      this.#refuseVersion(entry, result.version)
      this.#retireEarlierInput(entry)
      entry.unconfirmed = undefined
    } else if (!superseded) this.#settle(entry, request, result)
    else if (result.kind === 'saved') {
      entry.confirmed = request.answer
      entry.confirmedVariantId = request.variantId
      this.#retireEarlierInput(entry)
    }
  }

  #retireEarlierInput(entry: Entry): void {
    // A reply may retire a provisional copy, but it does not create one after departure.
    if (dirty(entry) || stepKey(entry.address) !== this.#selectedStep) return
    if (this.#earlierInput.delete(entry.address.stepVersion)) this.#notify()
  }

  /**
   * @param entry The edition that actually dispatched the write.
   * @param sent Captured input and variant, never the draft edited during the invocation.
   * @param result Acknowledgement or classified refusal from the adapter.
   */
  #settle(
    entry: Entry,
    sent: SaveDraftRequest,
    result: Exclude<Awaited<ReturnType<typeof saveDraft>>, { kind: 'version' }>,
  ): void {
    switch (result.kind) {
      case 'saved':
        this.#acknowledge(entry, sent, result)
        return
      case 'unconfirmed':
      case 'retry':
        this.#retryAfterFailure(entry)
        return
      case 'input':
        this.#refuseInput(entry, sent)
        return
      case 'conflict':
        this.#reportConflict(entry, result.current)
        return
      case 'removed':
        this.#refuseRemoval(entry)
        return
      case 'record-newer':
      case 'blocked':
        this.#block(entry, result.kind)
    }
  }

  #acknowledge(
    entry: Entry,
    { answer: confirmed, variantId: confirmedVariantId }: SaveDraftRequest,
    { revision, updatedAt }: Pick<NativeDraftView, 'revision' | 'updatedAt'>,
  ): void {
    Object.assign(entry, { revision, updatedAt, confirmed, confirmedVariantId, notice: undefined })
    // A replay may have consumed the wakeup for a different queued value.
    entry.due ??= performance.now()
  }

  #refuseInput(entry: Entry, sent: SaveDraftRequest): void {
    if (entry.variantId === sent.variantId && sameAnswer(entry.value, sent.answer)) {
      entry.notice = 'input'
      entry.due = undefined
    } else entry.due ??= performance.now()
  }

  #refuseVersion(entry: Entry, version: number): void {
    this.#block(entry, 'version')
    const minimum = Math.max(entry.queue.minimumVersion ?? version, version)
    entry.queue.minimumVersion = minimum
    const active = this.#presented
    if (active?.entry.queue !== entry.queue) {
      this.#supersedeReplacement(entry, minimum)
      return
    }
    if (active.entry.address.stepVersion >= minimum) return
    if (active.entry.notice === 'record-newer' || active.entry.notice === 'removed') return
    // A manual read may already have admitted an intermediate edition in this same lane.
    this.#retainEditionInput(active.entry)
    this.#block(active.entry, 'version')
    this.#onRefusal(active.step, 'version')
  }

  #supersedeReplacement(entry: Entry, minimum: number): void {
    const replacement = this.#replacement
    if (!replacement || stepKey(entry.address) !== this.#selectedStep) return
    if (minimum > replacement.offered) this.#onRefusal(replacement.step, 'version')
  }

  #refuseRemoval(entry: Entry): void {
    this.#block(entry, 'removed')
    if (this.#presented?.entry === entry) this.#onRefusal(this.#presented.step, 'removed')
  }

  #retryAfterFailure(entry: Entry): void {
    entry.notice = dirty(entry) ? 'retry' : undefined
    entry.due ??= performance.now() + CADENCE_MS
  }
}
