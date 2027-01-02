import type { ModuleView, ProgramView } from 'dsh-learn/types'

import type { ProgramLoadResult, ProgramRefreshFailure } from './api.ts'

export {
  loadPanelPreferences,
  loadProgram,
  loadResumeTarget,
  loadStep,
  savePanelPreferences,
  savePlace,
  saveStudied,
  type StepAddress,
  type StepResult,
} from './api.ts'
export { ChoiceSubmissions, type ChoiceSubmissionSurface } from './choice-submission.ts'
export { type ChoiceDraftSurface, DraftAutosave, type DraftSurface } from './draft-autosave.ts'
export { SafeMarkdown } from './safe-markdown.tsx'
export {
  acceptsStepEdition,
  canRetryStep,
  retainedStep,
  settleStep,
  StepRead,
  type StepReadState,
} from './step-read.ts'

export type CourseSummary = Pick<ProgramView, 'courseId' | 'title'> & {
  metrics?: ProgramView['metrics'] | undefined
}

export type ProgramNotice =
  | 'missing'
  | 'deleting'
  | 'target-unavailable'
  | 'not-prepared'
  | 'awaiting-diagnostic'
  | 'step-removed'
  | 'lesson-removed'
  | 'module-removed'

export interface ProgramRoute {
  readonly course: Omit<CourseSummary, 'courseId'>
  readonly result: ProgramLoadResult | { readonly kind: 'loading' }
  readonly pending: boolean
  readonly acceptedChangeNumber?: number
  readonly refreshFailure?: ProgramRefreshFailure
  readonly target: {
    readonly moduleId: string
    readonly lesson: ModuleView['lessons'][number]
    readonly stepId: string
    /** Retained for the reading frame, but absent from the accepted program. */
    readonly removed?: true
  } | null
}
