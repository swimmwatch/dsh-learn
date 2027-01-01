import type { DraftSlot, DraftView, SaveDraftRequest, StepView } from 'dsh-learn/types'

import type { DraftRemote } from '../host-types.ts'
import { saveDraft } from './api.ts'
import type { StepReadState } from './step-read.ts'

const PAUSE_MS = 1_000
const CADENCE_MS = 5_000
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
  value: string
  confirmed: string | undefined
  variantId: DraftView['variantId']
  revision: number
  notice: Notice | undefined
  conflict?: DraftView | undefined
  unconfirmed: SaveDraftRequest | undefined
  since: number | undefined
  due: number | undefined
  timer: ReturnType<typeof setTimeout> | undefined
}

export type DraftSurface = Readonly<{
  value: string
  notice: Notice | undefined
  edit: ((value: string) => void) | undefined
  retry: (() => void) | undefined
  conflict?: Readonly<{ saved: string; choose: (own: boolean) => void }> | undefined
  copyLocal?: boolean
  earlierInput?: readonly (readonly [version: number, value: string])[]
}>

const stepKey = ({ courseId, stepId }: Pick<Address, 'courseId' | 'stepId'>) =>
  JSON.stringify([courseId, stepId])
const dirty = (entry: Entry) => entry.unconfirmed !== undefined || entry.value !== entry.confirmed
const blocked = (entry: Entry) =>
  entry.notice === 'record-newer' ||
  entry.notice === 'blocked' ||
  entry.notice === 'edition' ||
  entry.notice === 'version' ||
  entry.notice === 'removed'
const clean = (entry: Entry) =>
  !entry.queue.writing && !entry.conflict && !dirty(entry) && !blocked(entry)
const emptyDraft = { answer: { value: '' }, revision: 0, variantId: null }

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
  readonly #earlierInput = new Map<number, string>()
  #selectedStep: string | undefined
  #replacement: { step: StepReadState; offered: number } | undefined
  #presented: { step: ReadyStep; entry: Entry } | undefined
  #closed = false

  constructor(
    remote: DraftRemote['saveDraft'],
    ready: () => boolean,
    notify: () => void,
    onRefusal: (step: StepReadState, refusal: ReadRefusal) => void,
  ) {
    this.#remote = remote
    this.#ready = ready
    this.#notify = notify
    this.#onRefusal = onRefusal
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
    const { courseId, stepId, stepVersion, exercise } = step.view
    const entry = this.#entry({ courseId, stepId, stepVersion }, exercise.draft)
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
      if (version < current.address.stepVersion && !blocked(entry)) this.#block(entry, 'edition')
    }
  }

  /** @returns Whether the selected exercise can accept a new storage read. */
  canRefresh(): boolean {
    const entry = this.#active
    return entry !== undefined && clean(entry)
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
      view: Extract<StepView, { kind: 'exercise' }>,
      removed: boolean,
      freshBasis: boolean,
    ) => {
      if (queue.changes !== changes || step.kind !== 'ready') return
      // Both views have passed the same addressed load; presentation may still retain older data.
      const shown = step.view
      const fence = saveFence(step.notice, removed)
      if (!shown.isCurrentVersion || shown.stepVersion !== view.stepVersion || fence) return
      const entry = queue.editions.get(view.stepVersion)
      if (!entry || !clean(entry)) return
      this.#adoptSlot(entry, view.exercise.draft, freshBasis)
      return true
    }
  }

  #adoptSlot(entry: Entry, slot: DraftSlot, freshBasis: boolean): void {
    if (slot.state === 'failed') {
      Object.assign(entry, {
        revision: 0,
        variantId: null,
        value: '',
        confirmed: '',
        notice: 'unreadable',
      })
    } else if (slot.state === 'loaded' && (freshBasis || slot.draft.revision > entry.revision)) {
      const {
        revision,
        variantId,
        answer: { value },
      } = slot.draft
      Object.assign(entry, { revision, variantId, value, confirmed: value, notice: undefined })
    }
  }

  /**
   * @param address Stable step and exact semantic edition, not the presentation revision.
   * @param slot The draft slot supplied with the displayed material.
   * @returns Retained input, never a stale read applied over work in progress.
   */
  #entry(address: Address, slot: DraftSlot): Entry {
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
      revision,
      variantId,
      answer: { value },
    } = slot.state === 'loaded' ? slot.draft : emptyDraft
    const created: Entry = {
      address,
      queue,
      revision,
      variantId,
      value,
      confirmed: value,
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
    if (!entry) return
    const conflict = entry.conflict
    return {
      value: entry.value,
      notice: entry.notice,
      edit:
        blocked(entry) || conflict
          ? undefined
          : (value) => {
              this.#edit(entry, value)
            },
      retry:
        entry.notice === 'retry'
          ? () => {
              this.#flush(entry)
            }
          : undefined,
      conflict: this.#conflictChoice(entry, conflict),
      copyLocal:
        entry.notice === 'version' || entry.notice === 'removed' || entry.notice === 'record-newer',
      earlierInput: [...this.#earlierInput].filter(
        ([version]) => version < entry.address.stepVersion,
      ),
    }
  }

  #conflictChoice(entry: Entry, current: DraftView | undefined): DraftSurface['conflict'] {
    if (!current) return
    return {
      saved: current.answer.value,
      choose: (own) => {
        this.#choose(entry, current, own)
      },
    }
  }

  #choose(entry: Entry, current: DraftView, own: boolean): void {
    if (entry !== this.#active || current !== entry.conflict) return
    entry.queue.changes += 1
    entry.conflict = undefined
    entry.revision = current.revision
    if (own) {
      // The confirmed basis is now the conflict reply; preserve our condition and send explicitly.
      entry.confirmed = undefined
      this.#flush(entry)
    } else {
      const {
        variantId,
        answer: { value },
      } = current
      Object.assign(entry, { variantId, value, confirmed: value, due: undefined, since: undefined })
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

  #edit(entry: Entry, value: string): void {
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
    if (dirty(entry)) this.#earlierInput.set(stepVersion, entry.value)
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
      answer: { kind: 'text', value },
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
    } else if (!superseded) this.#settle(entry, request.answer.value, result)
    else if (result.kind === 'saved') {
      entry.confirmed = request.answer.value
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
   * @param value Captured input, never the text edited during the invocation.
   * @param result Acknowledgement or classified refusal from the adapter.
   */
  #settle(
    entry: Entry,
    value: string,
    result: Exclude<Awaited<ReturnType<typeof saveDraft>>, { kind: 'version' }>,
  ): void {
    switch (result.kind) {
      case 'saved':
        this.#acknowledge(entry, value, result.revision)
        return
      case 'unconfirmed':
      case 'retry':
        this.#retryAfterFailure(entry)
        return
      case 'input':
        this.#refuseInput(entry, value)
        return
      case 'conflict':
        entry.conflict = result.current
        entry.notice = undefined
        return
      case 'removed':
        this.#refuseRemoval(entry)
        return
      case 'record-newer':
      case 'blocked':
        this.#block(entry, result.kind)
    }
  }

  #acknowledge(entry: Entry, confirmed: string, revision: number): void {
    Object.assign(entry, { revision, confirmed, notice: undefined })
    // A replay may have consumed the wakeup for a different queued value.
    entry.due ??= performance.now()
  }

  #refuseInput(entry: Entry, sent: string): void {
    if (entry.value === sent) {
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
