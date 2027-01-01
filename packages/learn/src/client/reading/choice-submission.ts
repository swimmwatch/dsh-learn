import type {
  ExerciseView,
  NativeStepView,
  ResolveSubmissionRequest,
  SubmissionView,
  SubmitAnswerRequest,
} from 'dsh-learn/types'

import type { ChoiceRemote } from '../host-types.ts'
import { resolveChoice, sendChoice } from './api.ts'
import {
  type ChoiceBasis,
  type ChoiceDraftSurface,
  type DraftAutosave,
  sameChoice,
} from './draft-autosave.ts'

type Step = Extract<NativeStepView, { kind: 'exercise' }>
type StepAddress = Pick<Step, 'courseId' | 'stepId'>
type Answer = ChoiceDraftSurface['answer']
const MAX_READ_INVALIDATIONS = 32
type Lane = {
  version: number
  supersede: ChoiceDraftSurface['supersede']
  busy: boolean
  activity?: Activity | undefined
  outcome?: SubmissionView | undefined
  reopened?: string | undefined
  competing?: string | undefined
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
  readonly form: ChoiceBasis['form'] | undefined
  readonly unprovedSelection: boolean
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

function selection(
  outcome: SubmissionView | null,
  draft: ChoiceDraftSurface,
  lane: Lane,
  retainForm: boolean,
) {
  const previous = outcome?.answer
  const local = { matches: false, ids: draft.answer.optionIds, basis: draft }
  if (!previous || lane.reopened === outcome.submissionId) return local
  if (preferNewerDraft(outcome, previous, draft, lane)) return local
  // Show a settled result without replacing the old form; a changed newer draft still wins.
  if (retainForm) return { ...local, matches: true }
  const basis = submissionBasis(previous, draft, outcome.presentationRevision)
  return { matches: true, ids: basis ? previous.answer.optionIds : [], basis }
}

function submissionBasis(
  { shownForm, variant, answer }: NonNullable<SubmissionView['answer']>,
  draft: ChoiceDraftSurface,
  presentationRevision: SubmissionView['presentationRevision'],
): ChoiceBasis | undefined {
  if (typeof presentationRevision !== 'number') return
  const variantId = variant?.variantId ?? null
  if (shownForm) {
    if (formContains(shownForm, answer)) return { form: shownForm, variantId, presentationRevision }
    return
  }
  // Without a retained form, only the draft with the exact native pins can supply its labels.
  if (draft.variantId !== variantId || draft.presentationRevision !== presentationRevision) return
  if (formContains(draft.form, answer)) return draft
}

function formContains(form: ChoiceBasis['form'], answer: Answer): boolean {
  if (form.kind !== answer.kind) return false
  const options = new Set(form.options.map(({ itemId }) => itemId))
  return answer.optionIds.every((id) => options.has(id))
}

function preferNewerDraft(
  outcome: SubmissionView,
  { answer, variant }: NonNullable<SubmissionView['answer']>,
  draft: ChoiceDraftSurface,
  lane: Lane,
): boolean {
  // Keep the accepted snapshot for display only. The draft lane may still observe another save.
  if (active(outcome)) return false
  const sameVariant = (variant?.variantId ?? null) === draft.variantId
  if (sameVariant && sameChoice(answer, draft.answer)) return false
  if (draft.localInput || lane.competing === outcome.submissionId) return true
  if (!draft.updatedAt || !outcome.acceptedAt) return false
  return Date.parse(draft.updatedAt) > Date.parse(outcome.acceptedAt)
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

function mayReset(last: SubmissionView) {
  if (last.status === 'failed') return true
  return Boolean(last.attempt && last.attempt.verdict !== 'correct')
}

function displayOutcome(lane: Lane, reported: SubmissionView | null) {
  if (lane.outcome && lane.outcome.submissionId !== lane.ignored) return lane.outcome
  if (reported?.submissionId === lane.ignored) return null
  return reported
}

function gradeFromOtherPresentation(
  outcome: SubmissionView | null,
  shown: Step,
  draft: ChoiceBasis,
) {
  // A scoped draft update can explicitly supply a newer form. Only separate facts from the old one
  // while that old form still governs input. Technical failures still require their exact retry pin.
  return (
    outcome?.status === 'graded' &&
    draft.presentationRevision === shown.presentationRevision &&
    outcome.presentationRevision !== draft.presentationRevision
  )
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
  #stepRead: { key: string; invalidations: Set<string> } | undefined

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
   * @param retainsPresentation Whether the step has offered but not displayed a newer revision.
   * @returns The visible response and exact-copy actions for this edition.
   */
  present(
    step: Step,
    draft: ChoiceDraftSurface,
    retainsPresentation: boolean,
  ): ChoiceSubmissionSurface {
    const lane = this.#getLane(step, draft.supersede)
    const { lastSubmission: reported, effective } = step.exercise
    const outcome = displayOutcome(lane, reported)
    this.#followRead(lane, step, outcome)
    const retainForm = retainsPresentation && gradeFromOtherPresentation(outcome, step, draft)
    const { ids: selected, matches, basis } = selection(outcome, draft, lane, retainForm)
    const last = matches ? outcome : null
    return {
      ...spinState(lane),
      issue: lane.issue,
      format: lane.format,
      fenced: this.#fenced(lane),
      last,
      effective: outcome?.effective ?? effective,
      selected,
      form: basis?.form,
      unprovedSelection: basis === undefined,
      send: () => {
        if (!basis || basis.presentationRevision === undefined || !draft.edit || this.#locked(lane))
          return
        // Check the synchronized outcome, not only the DOM closure from the first press.
        const latest = displayOutcome(lane, reported)
        if (preventsSend(latest, outcome, lane.reopened, last !== null)) return
        const answer = { kind: basis.form.kind, optionIds: selected }
        const { variantId, presentationRevision } = basis
        void this.#send(lane, step, answer, { variantId, presentationRevision })
      },
      edit: () => {
        if (!basis || !outcome || !draft.edit || this.#locked(lane)) return
        lane.reopened = outcome.submissionId
        const answer = { kind: basis.form.kind, optionIds: selected }
        if (basis !== draft || !sameChoice(answer, draft.answer)) draft.edit(selected, basis)
        else this.#deps.notify()
      },
      select: (ids) => {
        if (!basis || this.#locked(lane)) return
        lane.format = undefined
        draft.edit?.(ids, basis)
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

  #followRead(lane: Lane, step: Step, outcome: SubmissionView | null): void {
    if (!lane.activity && active(outcome)) this.#track(lane, step, outcome.submissionId, 'pending')
  }

  /**
   * Capture invalidations only for the existing material read, not unrelated activities.
   * @param address The window's addressed read.
   * @returns A settlement callback called only for admitted material.
   */
  trackRead(address: StepAddress): (step: Step) => void {
    const read = { key: storageKey(address), invalidations: new Set<string>() }
    const captured = this.#lanes.get(read.key)?.outcome
    this.#stepRead = read
    return (step) => {
      // Only the window's still-current foreground or resume read can call this callback.
      this.#stepRead = undefined
      const { lastSubmission } = step.exercise
      this.#acceptMaterial(step, captured)
      if (!active(lastSubmission)) return
      const { invalidations } = read
      const { submissionId } = lastSubmission
      if (!invalidations.has(submissionId) && invalidations.size < MAX_READ_INVALIDATIONS) return
      // The material and its active identity must be published before the native status read.
      queueMicrotask(() => {
        this.invalidated({ ...address, submissionId })
      })
    }
  }

  #acceptMaterial(step: Step, captured: SubmissionView | undefined): void {
    const lane = this.#lanes.get(storageKey(step))
    if (!lane || lane.version !== step.stepVersion || lane.outcome !== captured) return
    const { lastSubmission } = step.exercise
    // The Host owns submission ordering. Only material dispatched after the cached receipt may
    // replace it, regardless of ties or rollback in the Host's clock.
    lane.outcome = lastSubmission ?? undefined
  }

  #resetAction(draft: ChoiceDraftSurface, last: SubmissionView | null, lane: Lane, step: Step) {
    if (last && draft.edit && mayReset(last))
      return () => {
        void this.#reset(lane, step, last.submissionId)
      }
  }

  #getLane(step: Step, supersede: Lane['supersede']): Lane {
    const key = storageKey(step)
    const lane = this.#lanes.get(key)
    if (!lane) {
      const created = { version: step.stepVersion, busy: false, supersede }
      this.#lanes.set(key, created)
      this.#restore(key, created, step)
      return created
    }
    lane.supersede = supersede
    if (lane.version !== step.stepVersion) {
      lane.version = step.stepVersion
      lane.outcome = undefined
      lane.reopened = undefined
      lane.competing = undefined
      lane.issue = undefined
      lane.format = undefined
    }
    return lane
  }

  /** @param request The exact step and ID named by the existing stream. */
  invalidated(request: ResolveSubmissionRequest): void {
    const key = storageKey(request)
    const lane = this.#lanes.get(key)
    const activity = lane?.activity
    if (lane && activity?.request.submissionId === request.submissionId) {
      this.#wake(lane, activity)
      return
    }
    const read = this.#stepRead
    if (read?.key === key && read.invalidations.size < MAX_READ_INVALIDATIONS)
      read.invalidations.add(request.submissionId)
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
    this.#deps.refresh(activity.request)
  }

  #accept(lane: Lane, activity: Activity, outcome: SubmissionView): void {
    this.#clear(activity)
    if (outcome.rejection) {
      lane.activity = undefined
      lane.ignored = activity.request.submissionId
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
        if (refusal.activeSubmissionId) {
          lane.competing = refusal.activeSubmissionId
          this.#follow(lane, request, refusal.activeSubmissionId)
        }
        return
      case 'step-version-outdated':
        if (refusal.currentStepVersion) lane.supersede(refusal.currentStepVersion)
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

  async #reset(lane: Lane, step: Step, previousId: string): Promise<void> {
    if (this.#locked(lane)) return
    lane.busy = true
    lane.issue = undefined
    this.#deps.notify()
    const { signal } = this.#lifetime
    const reply = await this.#deps.drafts.resetChoice(step, this.#deps.remote.resetDraft, signal)
    lane.busy = false
    if (signal.aborted) return
    if (lane.version === step.stepVersion) this.#acceptReset(lane, step, previousId, reply)
    this.#deps.notify()
  }

  #acceptReset(
    lane: Lane,
    step: Step,
    previousId: string,
    reply: Awaited<ReturnType<DraftAutosave['resetChoice']>>,
  ): void {
    if (reply?.kind === 'checking') this.#follow(lane, step, reply.id)
    else if (reply?.kind === 'reset') {
      lane.outcome = reply.exercise.lastSubmission ?? lane.outcome
      lane.reopened = reply.exercise.lastSubmission?.submissionId ?? previousId
      lane.format = undefined
    } else lane.issue = 'reset'
  }

  /**
   * Persist the submission ID before dispatch, independently of draft autosave.
   * @param lane Exact step's admission lane.
   * @param step The edition and presentation actually shown at the press.
   * @param answer The selection captured at the press.
   * @param basis The displayed form and its condition, not any later read's proof.
   */
  async #send(
    lane: Lane,
    step: Step,
    answer: Answer,
    basis: Pick<SubmitAnswerRequest, 'variantId' | 'presentationRevision'>,
  ): Promise<void> {
    const { signal } = this.#lifetime
    if (signal.aborted) return
    lane.issue = undefined
    lane.format = undefined
    const identifier = this.#hold(storageKey(step))
    if (!identifier) {
      lane.issue = 'storage'
      this.#deps.notify()
      return
    }
    const activity = this.#track(lane, step, identifier, 'sending')
    this.#deps.notify()
    const { stepVersion } = step
    const outcome = await sendChoice(
      this.#deps.remote.submitAnswer,
      {
        ...activity.request,
        stepVersion,
        presentationRevision: basis.presentationRevision,
        answer,
        variantId: basis.variantId,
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
