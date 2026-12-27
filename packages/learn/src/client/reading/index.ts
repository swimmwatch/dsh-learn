import type { ModuleView, ProgramView } from 'dsh-learn/types'

import type { ProgramLoadResult } from './api.ts'

export { loadProgram } from './api.ts'
export { SafeMarkdown } from './safe-markdown.tsx'
export { retainedStep, settleStep, StepRead, type StepReadState } from './step-read.ts'

export type CourseSummary = Pick<ProgramView, 'courseId' | 'title'> & {
  metrics?: ProgramView['metrics'] | undefined
}

export type OutlineRead = 'retryable' | 'unreadable' | 'failed'
export type ProgramNotice = 'missing' | 'deleting' | 'target-unavailable'

export interface ProgramRoute {
  readonly course: Omit<CourseSummary, 'courseId'>
  readonly result: ProgramLoadResult | { readonly kind: 'loading' }
  readonly pending: boolean
  readonly acceptedChangeNumber?: number
  readonly outlineRead?: OutlineRead
  readonly target: {
    readonly moduleId: string
    readonly lesson: ModuleView['lessons'][number]
    readonly stepId: string
    /** Retained for the reading frame, but absent from the accepted program. */
    readonly removed?: true
  } | null
}
