import type { NativeStepView as StepView } from 'dsh-learn/types'

import type { StepRemote } from '../host-types.ts'
import { loadStep, type StepAddress, type StepFailure, type StepResult } from './api.ts'

type PublishedNavigation = Pick<StepView, 'stepVersion' | 'presentationRevision' | 'next'>
type ReadyStep = {
  readonly kind: 'ready'
  readonly address: StepAddress
  readonly view: StepView
} & (
  | { readonly notice?: 'removed'; readonly publishedNavigation?: undefined }
  | {
      readonly notice: 'version' | 'presentation'
      readonly publishedNavigation: PublishedNavigation
    }
  | {
      readonly notice: 'record-newer'
      readonly publishedNavigation?: PublishedNavigation | undefined
    }
)
type Foreground = { readonly previous?: ReadyStep | undefined }
export type StepReadState =
  | ReadyStep
  | ({ readonly address: StepAddress } & Foreground &
      ({ readonly kind: 'loading' } | { readonly kind: 'failed'; readonly reason: StepFailure }))

/**
 * Diagnostic, preparation and compatibility refusals cannot be retried as a step request.
 * @param reason - Failure of the addressed material read.
 * @returns Whether to offer manual retry and accept the corresponding intent.
 */
export function canRetryStep(reason: StepFailure): boolean {
  return reason !== 'diagnostic-required' && reason !== 'not-prepared' && reason !== 'record-newer'
}

/**
 * @param shown - Displayed material and accepted navigation for this step, if it is still shown.
 * @param view - Candidate from an addressed reread or status check.
 * @returns Whether this reply can update the material's authority and its study facts.
 */
export function acceptsStepEdition(shown: ReadyStep | undefined, view: StepView): boolean {
  if (!shown) return true
  const published = shown.publishedNavigation ?? shown.view
  if (view.stepVersion !== published.stepVersion) return view.stepVersion > published.stepVersion
  return view.presentationRevision >= published.presentationRevision
}

function retainChoicePresentation(previous: StepView, current: StepView): StepView {
  if (previous.kind !== 'exercise' || current.kind !== 'exercise') return previous
  const { spec, variant, draft, previousAnswer } = previous.exercise
  if (spec.form.kind === 'text') return previous
  // The new presentation's learning facts belong to this version, not its form or draft pins.
  return {
    ...previous,
    exercise: { ...current.exercise, spec, variant, draft, previousAnswer },
  }
}

/**
 * @param shown - Displayed material and any newer navigation already accepted.
 * @param view - Reply for the same step from the current reread.
 * @returns The retained or refreshed state and any offer to replace its edition.
 */
function reconcileStep(shown: ReadyStep, view: StepView): ReadyStep {
  if (!acceptsStepEdition(shown, view)) return shown
  const previous = shown.view
  const { stepVersion, presentationRevision, next } = view
  if (stepVersion > previous.stepVersion) {
    return {
      ...shown,
      notice: 'version',
      publishedNavigation: { stepVersion, presentationRevision, next },
    }
  }
  if (presentationRevision === previous.presentationRevision) {
    // Reading the same edition again does not prove that the profile can write to it.
    if (shown.notice === 'record-newer') return { ...shown, view }
    return { kind: 'ready', address: shown.address, view }
  }
  const { courseTitle, lesson, position, completed } = view
  return {
    kind: 'ready',
    address: shown.address,
    view: {
      ...retainChoicePresentation(previous, view),
      courseTitle,
      lesson,
      position,
      next,
      completed,
    },
    notice: 'presentation',
    publishedNavigation: { stepVersion, presentationRevision, next },
  }
}

/**
 * @param state - Material on screen or a foreground attempt to replace it.
 * @returns The last readable material, if any, for recovery when the target disappears.
 */
export function retainedStep(state: StepReadState | null): ReadyStep | undefined {
  return state?.kind === 'ready' ? state : state?.previous
}

/**
 * @param shown - State at dispatch, including any readable edition to preserve on removal.
 * @param result - The current request's reply for the addressed step.
 * @param minimum - The current semantic edition proved by a scoped draft refusal, if any.
 * @returns The next material state, retaining the shown edition on a background read.
 */
export function settleStep(
  shown: StepReadState,
  result: Exclude<StepResult, { kind: 'gone' }>,
  minimum?: number,
): StepReadState {
  const { address } = shown
  if (result.kind === 'ready') {
    const { view } = result
    if (shown.kind !== 'ready') return { address, ...result }
    if (minimum === undefined || shown.view.stepVersion >= minimum)
      return reconcileStep(shown, view)
    // Only the addressed version refusal authorizes direct replacement. It cannot revoke a
    // compatibility/removal fence or undo newer navigation already proved by an ordinary read.
    if (shown.notice === 'record-newer' || shown.notice === 'removed') return shown
    return acceptsStepEdition(shown, view) ? { kind: 'ready', address, view } : shown
  }
  return retainAfterRefusal(shown, result)
}

function retainAfterRefusal(
  shown: StepReadState,
  result: Extract<StepResult, { kind: 'failed' }>,
): StepReadState {
  const { address } = shown
  const previous = retainedStep(shown)
  if (previous && result.reason === 'removed') {
    return previous.address.stepId === address.stepId
      ? { kind: 'ready', view: previous.view, address, notice: 'removed' }
      : previous
  }
  if (result.reason === 'record-newer' && previous?.address.stepId === address.stepId) {
    return { ...previous, address, notice: 'record-newer' }
  }
  const suppressMaterial = result.reason === 'diagnostic-required'
  if (shown.kind === 'ready' && !suppressMaterial) return shown
  return {
    address,
    ...result,
    previous: suppressMaterial ? undefined : previous,
  }
}

/** Owns the sole in-flight material request, not the LibraryWindow route. */
export class StepRead {
  #active: AbortController | undefined
  readonly #getStep: StepRemote['getStep']

  constructor(getStep: StepRemote['getStep']) {
    this.#getStep = getStep
  }

  cancel(): void {
    const active = this.#active
    this.#active = undefined
    active?.abort()
  }

  async load(address: StepAddress, accept: (result: StepResult) => void): Promise<void> {
    this.cancel()
    const active = new AbortController()
    this.#active = active
    const result = await loadStep(this.#getStep, address, active.signal)
    if (this.#active !== active) return
    this.#active = undefined
    accept(result)
  }
}
