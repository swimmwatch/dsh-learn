import type { ModuleView, ProgramView } from 'dsh-learn/types'

import type { ProgramLoadResult } from './api.ts'

export { loadProgram } from './api.ts'

export type CourseSummary = Pick<ProgramView, 'courseId' | 'title' | 'metrics'>

export interface ProgramRoute {
  readonly course: CourseSummary
  readonly result: ProgramLoadResult | { readonly kind: 'loading' }
  readonly target: {
    readonly moduleId: string
    readonly lesson: ModuleView['lessons'][number]
    readonly stepId: string
  } | null
  readonly explainDiagnostic: boolean
}
