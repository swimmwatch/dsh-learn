import type { DraftSlot, SaveDraftRequest, StepView } from 'dsh-learn/types'

import type { DraftRemote } from '../host-types.ts'
import { saveDraft } from './api.ts'
import type { StepReadState } from './step-read.ts'

const PAUSE_MS = 1_000
const CADENCE_MS = 5_000
type Address = Pick<SaveDraftRequest, 'courseId' | 'stepId' | 'stepVersion'>
type Notice = 'unreadable' | 'retry' | 'input' | 'blocked' | 'record-newer'
type StepQueue = { writing: boolean; dispatches: number; editions: Map<number, Entry> }
type Entry = {
  address: Address
  queue: StepQueue
  value: string
  confirmed: string
  revision: number
  notice: Notice | undefined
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
}>

const stepKey = ({ courseId, stepId }: Pick<Address, 'courseId' | 'stepId'>) =>
  JSON.stringify([courseId, stepId])
const dirty = (entry: Entry) => entry.unconfirmed !== undefined || entry.value !== entry.confirmed
const blocked = (entry: Entry) => entry.notice === 'record-newer' || entry.notice === 'blocked'

function saveFence(notice: Extract<StepReadState, { kind: 'ready' }>['notice'], removed: boolean) {
  if (notice === 'record-newer') return notice
  if (removed || notice === 'removed' || notice === 'version') return 'blocked'
}

/** A window owns input per edition and admission per stable step, even with multiple copies. */
export class DraftAutosave {
  readonly #steps = new Map<string, StepQueue>()
  readonly #remote: DraftRemote['saveDraft']
  readonly #ready: () => boolean
  readonly #notify: () => void
  #active: Entry | undefined
  #closed = false

  constructor(remote: DraftRemote['saveDraft'], ready: () => boolean, notify: () => void) {
    this.#remote = remote
    this.#ready = ready
    this.#notify = notify
  }

  /**
   * @param step The confirmed view, never a pending target or a draft reply.
   * @param removed Whether current program proof has already withdrawn the step.
   */
  select(step: StepReadState | null, removed: boolean): void {
    const previous = this.#active
    this.#active = undefined
    if (step?.kind === 'ready' && step.view.kind === 'exercise' && step.view.isCurrentVersion) {
      const { courseId, stepId, stepVersion } = step.view
      const entry = this.#entry(
        { courseId, stepId, stepVersion },
        step.view.exercise.draft,
        step.notice === 'presentation',
      )
      const fence = saveFence(step.notice, removed)
      if (fence) this.#block(entry, fence)
      else if (step.notice === undefined) this.#fencePriorEditions(entry)
      this.#active = entry
    }
    if (previous && previous !== this.#active) this.#flush(previous)
  }

  #fencePriorEditions(current: Entry): void {
    // A confirmed new edition can arrive after navigation, with no retained-version notice.
    // Fence older inputs before their queued wakeups or a late reply can dispatch another write.
    for (const [version, entry] of current.queue.editions) {
      if (version < current.address.stepVersion && !blocked(entry)) this.#block(entry, 'blocked')
    }
  }

  /**
   * Capture when a read began: a failed slot has no revision to order against a save.
   * @param address Stable step being read; its edition may not be known yet.
   * @returns A settlement callback taking the displayed edition and the separately accepted reply.
   */
  trackRead(address: Pick<Address, 'courseId' | 'stepId'>) {
    const queue = this.#steps.get(stepKey(address))
    if (!queue || queue.writing) return
    const { dispatches } = queue
    return (step: StepReadState, view: StepView, removed: boolean) => {
      if (queue.dispatches !== dispatches || step.kind !== 'ready') return
      // Both views have passed the same addressed load; presentation may still retain older data.
      const shown = step.view
      const fence = saveFence(step.notice, removed)
      if (!shown.isCurrentVersion || shown.stepVersion !== view.stepVersion || fence) return
      this.#adoptUnreadable(queue, view)
    }
  }

  #adoptUnreadable(queue: StepQueue, view: StepView): void {
    if (
      view.kind !== 'exercise' ||
      !view.isCurrentVersion ||
      view.exercise.draft.state !== 'failed'
    )
      return
    const entry = queue.editions.get(view.stepVersion)
    if (entry && !dirty(entry) && !blocked(entry)) {
      Object.assign(entry, { revision: 0, value: '', confirmed: '', notice: 'unreadable' })
    }
  }

  /**
   * @param address Stable step and exact semantic edition, not the presentation revision.
   * @param slot Current authoritative readback.
   * @param retained Whether the slot is cached with the old presentation, not a new readback.
   * @returns Retained input, never a stale read applied over work in progress.
   */
  #entry(address: Address, slot: DraftSlot, retained: boolean): Entry {
    const key = stepKey(address)
    const queue = this.#steps.get(key) ?? {
      writing: false,
      dispatches: 0,
      editions: new Map<number, Entry>(),
    }
    this.#steps.set(key, queue)
    const draft = slot.state === 'loaded' ? slot.draft : undefined
    const value = draft?.answer.value ?? ''
    const revision = draft?.revision ?? 0
    const entry = queue.editions.get(address.stepVersion)
    if (entry) {
      // The old material's slot cannot resurrect an answer just confirmed unreadable.
      if (!retained) this.#adoptRead(entry, revision, value)
      return entry
    }
    const created: Entry = {
      address,
      queue,
      revision,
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

  #adoptRead(entry: Entry, revision: number, value: string): void {
    if (revision <= entry.revision || dirty(entry) || blocked(entry) || entry.queue.writing) return
    Object.assign(entry, { revision, value, confirmed: value, notice: undefined })
  }

  get surface(): DraftSurface | undefined {
    const entry = this.#active
    if (!entry) return
    return {
      value: entry.value,
      notice: entry.notice,
      edit: blocked(entry)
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
    }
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
    this.#active = undefined
    for (const { editions } of this.#steps.values()) {
      for (const entry of editions.values()) clearTimeout(entry.timer)
    }
  }

  #edit(entry: Entry, value: string): void {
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

  #block(entry: Entry, notice: 'record-newer' | 'blocked'): void {
    entry.notice = notice
    clearTimeout(entry.timer)
  }

  #changed(entry: Entry): void {
    if (entry === this.#active) this.#notify()
  }

  #schedule(entry: Entry): void {
    clearTimeout(entry.timer)
    if (this.#closed || blocked(entry) || entry.due === undefined) return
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
    queue.dispatches += 1
    entry.since = undefined
    entry.due = undefined
    // Unknown delivery must be resolved by replaying the immutable request, not the current text.
    const request: SaveDraftRequest = entry.unconfirmed ?? {
      ...address,
      revision,
      variantId: null,
      answer: { kind: 'text', value },
    }
    const result = await saveDraft(this.#remote, request, new AbortController().signal)
    queue.writing = false
    if (this.#closed) return
    // An edition or compatibility refusal keeps local text even if an earlier write now replies.
    if (!blocked(entry)) {
      entry.unconfirmed = result.kind === 'unconfirmed' ? request : undefined
      this.#settle(entry, request.answer.value, result)
    }
    this.#changed(entry)
    for (const candidate of queue.editions.values()) this.#schedule(candidate)
  }

  /**
   * @param entry The edition that actually dispatched the write.
   * @param value Captured input, never the text edited during the invocation.
   * @param result Acknowledgement or classified refusal from the adapter.
   */
  #settle(entry: Entry, value: string, result: Awaited<ReturnType<typeof saveDraft>>): void {
    switch (result.kind) {
      case 'saved':
        Object.assign(entry, {
          revision: result.revision,
          confirmed: value,
          notice: undefined,
        })
        // A replay may have consumed the wakeup for a different queued value.
        entry.due ??= performance.now()
        return
      case 'unconfirmed':
      case 'retry':
        this.#retryAfterFailure(entry)
        return
      case 'input':
        if (entry.value === value) {
          entry.notice = 'input'
          entry.due = undefined
        } else entry.due ??= performance.now()
        return
      case 'record-newer':
      case 'blocked':
        this.#block(entry, result.kind)
    }
  }

  #retryAfterFailure(entry: Entry): void {
    entry.notice = dirty(entry) ? 'retry' : undefined
    entry.due ??= performance.now() + CADENCE_MS
  }
}
