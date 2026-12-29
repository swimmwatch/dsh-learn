export type CourseId = string

export type SourceLocator = { label: string } & (
  | { kind: 'page' | 'section' | 'step'; start: number; end: number }
  | { kind: 'time'; start: number; end: number }
  | { kind: 'whole' | 'unknown'; start: null; end: null }
)

export interface SourceRef {
  materialId: string
  materialVersion: number
  resultNumber: number | null
  locator: SourceLocator
  fragmentKind: 'verbatim' | 'derived'
}
