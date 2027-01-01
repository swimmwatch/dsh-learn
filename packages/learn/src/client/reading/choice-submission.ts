import type {
  ExerciseView,
  NativeStepView,
  ResolveSubmissionRequest,
  SubmissionView,
} from 'dsh-learn/types'

import type { ChoiceRemote } from '../host-types.ts'
import { resolveChoice, sendChoice } from './api.ts'
import { type ChoiceDraftSurface, type DraftAutosave, sameChoice } from './draft-autosave.ts'

type Step = Extract<NativeStepView, { kind: 'exercise' }>
type Answer = ChoiceDraftSurface['answer']
type Lane = {
  version: number
  busy: boolean
  activity?: Activity | undefined
  outcome?: SubmissionView | undefined
  reopened?: string | undefined
  ignored?: string | undefined
  issue?: 'invalid-id' | 'record-newer' | 'unreadable' | 'gone' | 'storage' | 'reset' | undefined
  format?: 'answer-empty' | 'answer-format' | undefined
}
type RecoveryIssue = Extract<Awaited<ReturnType<typeof resolveChoice>>, string>
type Activity = {
  request: ResolveSubmissionRequest
  phase: 'sending' | 'pending' | 'unknown'
  reading: boolean
  wake: boolean
  dialog: boolean
}

export type ChoiceSubmissionSurface = {
  readonly pending: boolean
  readonly busy: boolean
  readonly unknown: boolean
  readonly dialog: boolean
  readonly readingStatus: boolean
  readonly issue: Lane['issue']
  readonly format: Lane['format']
  readonly fenced: boolean
  readonly last: SubmissionView | null
  readonly effective: ExerciseView['effective']
  readonly selected: readonly string[]
  readonly send: () => void
  readonly edit: () => void
  readonly select: (ids: readonly string[]) => void
  readonly reset: (() => void) | undefined
  readonly recheck: () => void
  readonly statusDialog: (open: boolean) => void
}

const storageKey = ({ courseId, stepId }: Pick<Step, 'courseId' | 'stepId'>) =>
  `dsh-learn:choice-submission:${JSON.stringify([courseId, stepId])}`

function active(
  view: SubmissionView | null | undefined,
): view is SubmissionView & { status: 'accepted' | 'checking' } {
  return view?.status === 'accepted' || view?.status === 'checking'
}

function selection(outcome: SubmissionView | null, draft: ChoiceDraftSurface) {
  const previous = outcome?.answer
  if (!previous || (previous.variant?.variantId ?? null) !== draft.variantId)
    return { matches: false, ids: draft.answer.optionIds }
  if (draft.revision === 0 && draft.confirmed && draft.notice !== 'unreadable')
    return { matches: true, ids: previous.answer.optionIds }
  return { matches: sameChoice(previous.answer, draft.answer), ids: draft.answer.optionIds }
}

function preventsSend(
  latest: SubmissionView | null,
  shown: SubmissionView | null,
  reopened: string | undefined,
  matches: boolean,
) {
  return (
    latest?.status === 'graded' && latest.submissionId !== reopened && (matches || latest !== shown)
  )
}

function spinState(lane: Lane) {
  const activity = lane.activity
  const unknown = activity?.phase === 'unknown'
  return {
    pending: activity !== undefined && !unknown,
    busy: lane.busy && !unknown,
    unknown,
    dialog: unknown && activity.dialog,
    readingStatus: activity?.reading ?? false,
  }
}

function mayReset(last: SubmissionView | null) {
  if (last?.status === 'failed') return true
  return Boolean(last?.attempt && last.attempt.verdict !== 'correct')
}

function retainedOutcome(local: SubmissionView | undefined, server: SubmissionView | null) {
  if (!local) return server
  if (!server) return local
  if (server.submissionId === local.submissionId) return active(server) ? local : server
  return (server.acceptedAt ?? '') > (local.acceptedAt ?? '') ? server : local
}

/** @returns An RFC 9562 v4 ID even when DSH is served over ordinary HTTP. */
function submissionId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const view = new DataView(bytes.buffer)
  view.setUint8(6, (view.getUint8(6) & 0x0f) | 0x40)
  view.setUint8(8, (view.getUint8(8) & 0x3f) | 0x80)
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-')
}

type Dependencies = {
  remote: ChoiceRemote
  browser: Window | null
  drafts: DraftAutosave
  notify: () => void
  refresh: (request: Pick<ResolveSubmissionRequest, 'courseId' | 'stepId'>) => void
}

/** Owns tab submission identities and confirmed results; LibraryWindow still owns reads and routing. */
export class ChoiceSubmissions {
  readonly #lanes = new Map<string, Lane>()
  readonly #lifetime = new AbortController()

  readonly #deps: Dependencies

  constructor(deps: Dependencies) {
    this.#deps = deps
  }

  close(): void {
    this.#lifetime.abort()
  }

  /**
   * @param step Confirmed material of the selected step.
   * @param draft The choice and exact variant owned by the shared draft lane.
   * @returns The visible response and exact-copy actions for this edition.
   */
  present(step: Step, draft: ChoiceDraftSurface): ChoiceSubmissionSurface {
    const lane = this.#getLane(step)
    const { lastSubmission: reported, effective } = step.exercise
    const lastSubmission = reported?.submissionId === lane.ignored ? null : reported
    const outcome = retainedOutcome(lane.outcome, lastSubmission)
    this.#trackRead(lane, step, outcome)
    const { ids: selected, matches } = selection(outcome, draft)
    const last = matches && lane.reopened !== outcome?.submissionId ? outcome : null
    return {
      ...spinState(lane),
      issue: lane.issue,
      format: lane.format,
      fenced: this.#fenced(lane),
      last,
      effective: outcome?.effective ?? effective,
      selected,
      send: () => {
        if (!draft.edit || this.#locked(lane)) return
        // Check the synchronized outcome, not only the DOM closure from the first press.
        const latest = retainedOutcome(lane.outcome, lastSubmission)
        if (preventsSend(latest, outcome, lane.reopened, matches)) return
        if (selected !== draft.answer.optionIds) draft.edit(selected)
        void this.#send(
          lane,
          step,
          { kind: draft.answer.kind, optionIds: selected },
          draft.variantId,
        )
      },
      edit: () => {
        if (!outcome || !draft.edit || this.#locked(lane)) return
        lane.reopened = outcome.submissionId
        if (selected !== draft.answer.optionIds) draft.edit(selected)
        else this.#deps.notify()
      },
      select: (ids) => {
        if (this.#locked(lane)) return
        lane.format = undefined
        draft.edit?.(ids)
      },
      reset: this.#resetAction(draft, last, lane, step),
      recheck: () => {
        if (lane.activity?.phase === 'unknown') void this.#recheck(lane, lane.activity)
      },
      statusDialog: (open) => {
        if (lane.activity?.phase !== 'unknown') return
        lane.activity.dialog = open
        this.#deps.notify()
      },
    }
  }

  #trackRead(lane: Lane, step: Step, outcome: SubmissionView | null): void {
    if (!lane.activity && active(outcome)) this.#track(lane, step, outcome.submissionId, 'pending')
  }

  #resetAction(draft: ChoiceDraftSurface, last: SubmissionView | null, lane: Lane, step: Step) {
    if (draft.edit && mayReset(last))
      return () => {
        void this.#reset(lane, step)
      }
  }

  #getLane(step: Step): Lane {
    const key = storageKey(step)
    const lane = this.#lanes.get(key)
    if (!lane) {
      const created = { version: step.stepVersion, busy: false }
      this.#lanes.set(key, created)
      this.#restore(key, created, step)
      return created
    }
    if (lane.version !== step.stepVersion) {
      lane.version = step.stepVersion
      lane.outcome = undefined
      lane.reopened = undefined
      lane.issue = undefined
      lane.format = undefined
    }
    return lane
  }

  /** @param request The exact step and ID named by the existing stream. */
  invalidated(request: ResolveSubmissionRequest): void {
    const lane = this.#lanes.get(storageKey(request))
    const activity = lane?.activity
    if (!lane || activity?.request.submissionId !== request.submissionId) return
    this.#wake(lane, activity)
  }

  /** Lose certainty without losing the ID; force at most one read on the next accepted opening. */
  disconnected(): void {
    for (const [lane, activity] of this.#activities()) {
      if (activity.phase === 'unknown') continue
      this.#unknown(activity)
      void this.#recheck(lane, activity)
    }
  }

  opened(): void {
    for (const [lane, activity] of this.#activities()) this.#wake(lane, activity)
  }

  *#activities() {
    for (const lane of this.#lanes.values()) {
      if (lane.activity) yield [lane, lane.activity] as const
    }
  }

  #wake(lane: Lane, activity: Activity): void {
    if (activity.reading || activity.phase === 'sending') activity.wake = true
    else void this.#recheck(lane, activity)
  }

  #current(lane: Lane, activity: Activity): boolean {
    return !this.#lifetime.signal.aborted && lane.activity === activity
  }

  #restore(key: string, lane: Lane, step: Step): void {
    let held: string | null | undefined
    try {
      held = this.#deps.browser?.sessionStorage.getItem(key)
    } catch {
      lane.issue = 'storage'
    }
    if (held !== null && held !== undefined) {
      const activity = this.#track(lane, step, held, 'unknown')
      // Initial projection must finish before the status change can publish to its subscribers.
      queueMicrotask(() => {
        void this.#recheck(lane, activity)
      })
    }
  }

  #track(
    lane: Lane,
    { courseId, stepId }: Pick<Step, 'courseId' | 'stepId'>,
    submissionId: string,
    phase: Activity['phase'],
  ): Activity {
    const activity = {
      request: { courseId, stepId, submissionId },
      phase,
      reading: false,
      wake: false,
      dialog: phase === 'unknown',
    }
    lane.activity = activity
    return activity
  }

  #unknown(activity: Activity): void {
    if (activity.phase !== 'unknown') activity.dialog = true
    activity.phase = 'unknown'
  }

  /**
   * An invalidation during a read earns one trailing read, not a polling loop.
   * @param lane The stable step whose submission is still being followed.
   * @param activity Identity and lifetime of this status check.
   */
  async #recheck(lane: Lane, activity: Activity): Promise<void> {
    const { signal } = this.#lifetime
    if (!this.#current(lane, activity) || activity.reading) return
    activity.reading = true
    activity.wake = false
    this.#deps.notify()
    const known = await resolveChoice(this.#deps.remote.resolveSubmission, activity.request, signal)
    if (!this.#current(lane, activity)) return
    activity.reading = false
    if (known === undefined) this.#unknown(activity)
    else if (typeof known === 'string') this.#endRecovery(lane, activity, known)
    else this.#accept(lane, activity, known)
    this.#deps.notify()
    this.#readTrailing(lane, activity)
  }

  #readTrailing(lane: Lane, activity: Activity): void {
    if (activity.wake && this.#current(lane, activity)) void this.#recheck(lane, activity)
  }

  #endRecovery(lane: Lane, activity: Activity, issue: RecoveryIssue): void {
    this.#clear(activity)
    lane.activity = undefined
    lane.issue = issue
    lane.ignored = activity.request.submissionId
    if (active(lane.outcome)) lane.outcome = undefined
    this.#deps.refresh(activity.request)
  }

  #accept(lane: Lane, activity: Activity, outcome: SubmissionView): void {
    this.#clear(activity)
    if (outcome.rejection) {
      lane.activity = undefined
      lane.ignored = activity.request.submissionId
      if (lane.outcome?.submissionId === lane.ignored) lane.outcome = undefined
      this.#refusal(lane, activity.request, outcome.rejection)
      return
    }
    if (active(outcome)) {
      activity.phase = 'pending'
      activity.dialog = false
    } else lane.activity = undefined
    if (outcome.stepVersion === lane.version) {
      lane.outcome = outcome
      lane.reopened = undefined
    }
  }

  #clear({ request }: Activity): void {
    try {
      const key = storageKey(request)
      const storage = this.#deps.browser?.sessionStorage
      if (storage?.getItem(key) === request.submissionId) storage.removeItem(key)
    } catch {
      // Keep the unresolved marker if storage refuses removal. A later restore will re-read it.
    }
  }

  #fenced(lane: Lane): boolean {
    return lane.issue === 'record-newer' || lane.issue === 'gone'
  }

  #locked(lane: Lane): boolean {
    return lane.busy || lane.activity !== undefined || this.#fenced(lane)
  }

  /**
   * Map final delivery refusals to recovery without projecting an attempt from a refusal.
   * @param lane Stable step's state, never another panel copy's.
   * @param request Address and ID proving the refusal.
   * @param refusal The closed native reason, not an attempt.
   */
  #refusal(
    lane: Lane,
    request: ResolveSubmissionRequest,
    refusal: NonNullable<SubmissionView['rejection']>,
  ): void {
    switch (refusal.reason) {
      case 'answer-empty':
      case 'answer-format':
        lane.format = refusal.reason
        return
      case 'already-checking':
        if (refusal.activeSubmissionId) this.#follow(lane, request, refusal.activeSubmissionId)
        return
      case 'step-version-outdated':
        if (refusal.currentStepVersion)
          this.#deps.drafts.supersedeChoice(request, refusal.currentStepVersion)
        return
      case 'variant-unknown':
        this.#deps.refresh(request)
        return
      case 'not-found':
        return
    }
  }

  #follow(lane: Lane, request: ResolveSubmissionRequest | Step, id: string): void {
    const activity = this.#track(lane, request, id, 'pending')
    void this.#recheck(lane, activity)
  }

  async #reset(lane: Lane, step: Step): Promise<void> {
    if (this.#locked(lane)) return
    lane.busy = true
    lane.issue = undefined
    this.#deps.notify()
    const { signal } = this.#lifetime
    const reply = await this.#deps.drafts.resetChoice(this.#deps.remote.resetDraft, signal)
    lane.busy = false
    if (signal.aborted) return
    if (reply?.kind === 'checking') this.#follow(lane, step, reply.id)
    else if (reply?.kind === 'reset') {
      lane.outcome = reply.exercise.lastSubmission ?? lane.outcome
      lane.reopened = retainedOutcome(lane.outcome, step.exercise.lastSubmission)?.submissionId
      lane.format = undefined
    } else lane.issue = 'reset'
    this.#deps.notify()
  }

  /**
   * Persist before dispatch and hold the lane before the first await.
   * @param lane Exact step's admission lane.
   * @param step The edition and presentation actually shown at the press.
   * @param answer Selection captured before waiting for persistence.
   * @param variantId The displayed condition, not any later read's condition.
   */
  async #send(lane: Lane, step: Step, answer: Answer, variantId: string | null): Promise<void> {
    lane.busy = true
    lane.issue = undefined
    lane.format = undefined
    this.#deps.notify()
    const confirmed = await this.#deps.drafts.confirmChoice(answer, variantId)
    const { signal } = this.#lifetime
    lane.busy = false
    if (signal.aborted) return
    if (!confirmed) {
      this.#deps.notify()
      return
    }
    const identifier = this.#hold(storageKey(step))
    if (!identifier) {
      lane.issue = 'storage'
      this.#deps.notify()
      return
    }
    const activity = this.#track(lane, step, identifier, 'sending')
    this.#deps.notify()
    const { stepVersion, presentationRevision } = step
    const outcome = await sendChoice(
      this.#deps.remote.submitAnswer,
      {
        ...activity.request,
        stepVersion,
        presentationRevision,
        answer,
        variantId,
      },
      signal,
    )
    if (!this.#current(lane, activity) || activity.phase !== 'sending') return
    if (outcome) {
      this.#accept(lane, activity, outcome)
      if (this.#current(lane, activity) && activity.wake) this.#wake(lane, activity)
      this.#deps.notify()
    } else {
      this.#unknown(activity)
      void this.#recheck(lane, activity)
    }
  }

  #hold(key: string): string | undefined {
    try {
      const storage = this.#deps.browser?.sessionStorage
      if (!storage || storage.getItem(key) !== null) return
      const id = submissionId()
      storage.setItem(key, id)
      return id
    } catch {
      // Do not dispatch a submission which cannot be reconciled after reload.
    }
  }
}
