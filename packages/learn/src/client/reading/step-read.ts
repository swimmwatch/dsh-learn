import type { GetStepRequest, StepView } from 'dsh-learn/types'

import { COURSE_READ_ERROR } from '../../shared/course-read-errors.ts'
import type { StepRemote } from '../host-types.ts'

type StepAddress = Readonly<Pick<GetStepRequest, 'courseId' | 'stepId'>>
type StepFailure =
  'unavailable' | 'content-unavailable' | 'diagnostic-required' | 'not-prepared' | 'removed'
type ReadyStep = {
  readonly kind: 'ready'
  readonly address: StepAddress
  readonly view: StepView
} & (
  | { readonly notice?: 'presentation' | 'removed'; readonly publishedNavigation?: undefined }
  | {
      readonly notice: 'version'
      readonly publishedNavigation: Pick<StepView, 'stepVersion' | 'presentationRevision' | 'next'>
    }
)
type Foreground = { readonly previous?: ReadyStep | undefined }
export type StepReadState =
  | ReadyStep
  | ({ readonly address: StepAddress } & Foreground &
      ({ readonly kind: 'loading' } | { readonly kind: 'failed'; readonly reason: StepFailure }))
type StepResult =
  | { readonly kind: 'ready'; readonly view: StepView }
  | { readonly kind: 'failed'; readonly reason: StepFailure }
  | { readonly kind: 'gone'; readonly reason: 'not-found' | 'deleting' }

const unavailable = { kind: 'failed', reason: 'unavailable' } as const

function refusal(code: string): StepResult {
  switch (code) {
    case COURSE_READ_ERROR.missing:
      return { kind: 'gone', reason: 'not-found' }
    case COURSE_READ_ERROR.deleting:
      return { kind: 'gone', reason: 'deleting' }
    case COURSE_READ_ERROR.unreadable:
      return { kind: 'failed', reason: 'content-unavailable' }
    case 'dsh-learn/diagnostic-required':
      return { kind: 'failed', reason: 'diagnostic-required' }
    case 'dsh-learn/module-not-prepared':
      return { kind: 'failed', reason: 'not-prepared' }
    case 'dsh-learn/entity-not-found':
      return { kind: 'failed', reason: 'removed' }
    default:
      return unavailable
  }
}

// Preserve the material edition in view while accepting compatible navigation facts.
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
  const previous = retainedStep(shown)
  if (previous && result.reason === 'removed') {
    return previous.address.stepId === address.stepId
      ? { kind: 'ready', view: previous.view, address, notice: 'removed' }
      : previous
  }
  if (shown.kind === 'ready' && result.reason !== 'diagnostic-required') return shown
  return {
    address,
    ...result,
    previous: result.reason === 'diagnostic-required' ? undefined : previous,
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
    const result = await this.#read(address, active.signal)
    if (this.#active !== active) return
    this.#active = undefined
    accept(result)
  }

  async #read(address: StepAddress, signal: AbortSignal): Promise<StepResult> {
    try {
      const reply = await this.#getStep(address, signal)
      if (!reply.ok) return refusal(reply.error.code)
      const view = reply.value
      if (view.courseId === address.courseId && view.stepId === address.stepId) {
        return { kind: 'ready', view }
      }
    } catch {
      // Rejected calls do not expose Remote diagnostics to the panel.
    }
    return unavailable
  }
}
