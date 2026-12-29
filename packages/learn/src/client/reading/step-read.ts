import type { StepView } from 'dsh-learn/types'

import type { StepRemote } from '../host-types.ts'
import { loadStep, type StepAddress, type StepFailure, type StepResult } from './api.ts'

type PublishedNavigation = Pick<StepView, 'stepVersion' | 'presentationRevision' | 'next'>
type ReadyStep = {
  readonly kind: 'ready'
  readonly address: StepAddress
  readonly view: StepView
} & (
  | { readonly notice?: 'presentation' | 'removed'; readonly publishedNavigation?: undefined }
  | {
      readonly notice: 'version'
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
 * Compare against the newest accepted navigation, not just the material on screen, so a late
 * reread cannot roll back an offer. Accept newer navigation without silently replacing material.
 * @param shown - Displayed material and any newer navigation already accepted.
 * @param view - Reply for the same step from the current reread.
 * @returns The retained or refreshed state and any offer to replace its edition.
 */
function reconcileStep(shown: ReadyStep, view: StepView): ReadyStep {
  const previous = shown.view
  const { stepVersion, presentationRevision, next } = view
  const published = shown.publishedNavigation ?? previous
  if (stepVersion < published.stepVersion) return shown
  if (
    stepVersion === published.stepVersion &&
    presentationRevision < published.presentationRevision
  )
    return shown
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
    view: { ...previous, courseTitle, lesson, position, next, completed },
    notice: 'presentation',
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
 * @returns The next material state, retaining the shown edition on a background read.
 */
export function settleStep(
  shown: StepReadState,
  result: Exclude<StepResult, { kind: 'gone' }>,
): StepReadState {
  const { address } = shown
  if (result.kind === 'ready') {
    return shown.kind === 'ready' ? reconcileStep(shown, result.view) : { address, ...result }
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
