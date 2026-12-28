import type { LEARN_INVALID_INPUT_CODE } from '../shared/input-limits.ts'

export type CourseId = string
export type ModuleId = string

export type LibrarySection = 'in-progress' | 'completed'

export interface GetCourseRequest {
  courseId: CourseId
}

export interface ListCoursesRequest {
  section?: LibrarySection
  hasActivity?: boolean
  search?: string
  sort?: 'library' | '-lastActivityAt'
  offset?: number
  limit?: number
}

export interface GetProgramRequest {
  courseId: CourseId
}

export interface GetStepRequest {
  courseId: CourseId
  stepId: string
  stepVersion?: number
  presentationRevision?: number
}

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

export interface GetSourceRequest {
  courseId: CourseId
  stepId: string
  ref: SourceRef
}

export interface FileLink {
  fileId: string
  url: string
  fileName: string
  mediaType: string
  byteSize: number
  downloadable: boolean
}

export interface SourceChip {
  ref: SourceRef
  title: string
  olderVersion: boolean
  available: boolean
}

export interface SourceView {
  ref: SourceRef
  title: string
  olderVersion: boolean
  availability: 'copy' | 'original-only' | 'unavailable'
  files: FileLink[]
  excerpt: string | null
  originalUrl: string | null
  readAt: string
  noCopyReason: string | null
}

type MaterialId = SourceRef['materialId']
type MaterialKind = 'file' | 'link' | 'chat-text' | 'source-course'
type MaterialAddedBy = 'learner' | 'agent' | 'package-author'
type MaterialPurpose = 'basis' | 'fact-check'
type MaterialState = 'candidate' | 'approved' | 'recorded' | 'excluded'
type Completeness = 'full' | 'partial' | 'none'
type MaterialVersionRef = Pick<SourceRef, 'materialId' | 'materialVersion'>

export interface MaterialSourceInput {
  kind: MaterialKind
  location?: string
  text?: string
}

export type MaterialUnavailableReason =
  | 'not-found'
  | 'not-a-file'
  | 'access-denied'
  | 'scheme-not-allowed'
  | 'address-not-allowed'
  | 'too-large'
  | 'changed-while-reading'
  | 'unreachable'

export interface LearnMaterialWriteAddRequest {
  kind: 'add'
  courseId: CourseId
  source: MaterialSourceInput
  title?: string
  purpose: MaterialPurpose
  addedBy: Exclude<MaterialAddedBy, 'package-author'>
  transcriptOf?: MaterialId
}

export interface LearnMaterialWriteUpdateRequest {
  kind: 'update'
  courseId: CourseId
  materialId: MaterialId
  title?: string
  purpose?: MaterialPurpose
  excluded?: boolean
  packageTransfer?: 'allowed' | 'forbidden'
  transcriptOf?: MaterialId
}

export interface LearnMaterialReadListRequest {
  view: 'list'
  courseId: CourseId
  state?: MaterialState
  completeness?: Completeness
  addedBy?: MaterialAddedBy
  offset?: number
  limit?: number
}

export interface LearnMaterialReadTextRequest {
  view: 'text'
  courseId: CourseId
  materialId: MaterialId
  materialVersion?: number
  offset?: number
  limit?: number
}

export type GapChoice = 'continue' | 'replace' | 'postpone'
export type GapRef = MaterialVersionRef & { resultNumber: number; gapId: string }

export interface LearnMaterialDecideGapsRequest {
  kind: 'gaps'
  courseId: CourseId
  gaps?: GapRef[]
  materialIds?: MaterialId[]
}

export interface MaterialGapView {
  ref: GapRef
  locator: SourceLocator
  reason:
    | 'no-recognition'
    | 'no-access'
    | 'format-unsupported'
    | 'file-damaged'
    | 'blank-or-damaged'
    | 'image-not-analysed'
    | 'speech-not-analysed'
    | 'scope-exceeded'
    | 'no-transfer-consent'
    | 'processor-failed'
    | 'processing-stopped'
    | 'outcome-unknown'
    | 'not-in-package'
    | 'source-checks-missing'
  remedy: string | null
  decision: GapChoice | null
}

interface MaterialVersionView {
  materialVersion: number
  state: 'received' | 'proposed' | 'current' | 'previous' | 'closed' | 'declined' | 'erased'
  origin: { address: string; readAt: string }
  copyState: 'full' | 'partial' | 'none'
  noCopyReason: string | null
  volume: { pages: number | null; durationSeconds: number | null; byteSize: number | null } | null
  completeness: Completeness
}

export interface MaterialView {
  materialId: MaterialId
  title: string
  kind: MaterialKind
  addedBy: MaterialAddedBy
  purpose: MaterialPurpose
  state: MaterialState
  completeness: Completeness
  gaps: MaterialGapView[]
  checkOriginalPlaces: SourceLocator[]
  gapsDecided: boolean
  currentVersion: number | null
  versions: MaterialVersionView[]
  packageTransfer: NonNullable<LearnMaterialWriteUpdateRequest['packageTransfer']> | 'undecided'
  packagedState: 'included' | 'external' | 'provided-by-recipient' | null
  transcriptOf: MaterialVersionRef | null
  addedAt: string
}

export type NextTarget =
  { kind: 'step'; stepId: string; skippedModuleTitles: string[] } | { kind: 'program' }

interface TextBlockView {
  kind: 'text'
  blockId: string
  markdown: string
  modelSupplement: boolean
  sources: SourceChip[]
}

interface ImageBlockView {
  kind: 'image'
  blockId: string
  file: FileLink | null
  fileUnavailable?: true
  altText: string
  caption: string | null
  modelSupplement: boolean
  sources: SourceChip[]
}

export type ContentBlock = TextBlockView | ImageBlockView

export interface StepView {
  courseId: CourseId
  courseTitle: string
  stepId: string
  lesson: { moduleId: ModuleId; lessonId: string; number: string; title: string } | null
  position: number | null
  kind: 'text'
  stepVersion: number
  presentationRevision: number
  isCurrentVersion: boolean
  blocks: ContentBlock[]
  completed: boolean
  video: null
  studied: null
  exercise: null
  next: NextTarget
}

export interface CourseMetrics {
  score: number
  maxScore: number
  preparedMaxScore: number
  passThreshold: number
  progressPercent: number
  passed: boolean
  thresholdReachable: boolean
}

export type StepKind = 'text' | 'video' | 'exercise'
export type ExerciseType =
  | 'single-choice'
  | 'multiple-choice'
  | 'numeric'
  | 'matching'
  | 'sorting'
  | 'table'
  | 'gaps'
  | 'formula'
  | 'text'
  | 'parsons'
  | 'open-work'
  | 'code'
  | 'sql'
  | 'data'
  | 'web'

interface StepMarker {
  stepId: string
  position: number
  kind: StepKind
  exerciseType: ExerciseType | null
  completed: boolean
}

interface LessonView {
  lessonId: string
  number: string
  title: string
  completedSteps: number
  totalSteps: number
  score: number
  maxPoints: number
  completed: boolean
  steps: StepMarker[]
}

export interface ModuleView {
  moduleId: ModuleId
  number: string
  title: string
  readiness: 'prepared' | 'not-prepared'
  caption: ModuleCaption
  weightPercent: number
  maxPoints: number
  progressPercent: number
  score: number
  completed: boolean
  lessons: LessonView[]
}

export interface ProgramView {
  courseId: CourseId
  title: string
  metrics: CourseMetrics
  modules: ModuleView[]
  awaitingDiagnostic: boolean
  changeNumber: number
}

interface CourseSummary {
  courseId: CourseId
  title: string
  shortDescription: string | null
  icon: FileLink | null
  section: LibrarySection
  metrics: CourseMetrics
  counts: {
    modules: number
    preparedModules: number
    preparedLessons: number
    preparedSteps: number
  }
  canContinue: boolean
  awaitingDiagnostic: boolean
}

interface CourseListItem extends CourseSummary {
  currentLesson: {
    lesson: { moduleId: ModuleId; lessonId: string; number: string; title: string }
    completedSteps: number
    totalSteps: number
    nextLessonTitle: string | null
  } | null
  lastActivityAt: string | null
  createdAt: string
}

export interface CourseListPage {
  items: CourseListItem[]
  total: number
  offset: number
  limit: number
  hasMore: boolean
  unreadable: { courseId: CourseId; title: string | null; problem: 'damaged' | 'newer-version' }[]
}

export interface CourseView extends CourseSummary {
  description: {
    about: string
    outcomes: string
    audience: string
    prerequisites: string
    learningFlow: string
  } | null
  rules: { passThreshold: number; attemptLimit: number | null; countingRule: 'best' | 'last' }
  topics: {
    moduleId: ModuleId
    title: string
    readiness: 'prepared' | 'not-prepared'
    caption: ModuleCaption
  }[]
  changeNumber: number
}

export interface ChangeCursor {
  readonly epoch: string
  readonly sequence: number
}

export interface WatchChangesRequest {
  after: ChangeCursor | null
}

type ModuleCaption =
  'not-prepared' | 'preparing' | 'preparation-stopped' | 'preparation-failed' | 'none'
type SubmissionStatus = 'rejected' | 'accepted' | 'checking' | 'graded' | 'failed' | 'stopped'
type TrialRunState =
  | 'running'
  | 'finished'
  | 'compile-error'
  | 'runtime-error'
  | 'time-limit'
  | 'memory-limit'
  | 'not-started'

export type Invalidation =
  | { topic: 'library' }
  | { topic: 'course'; courseId: CourseId; changeNumber: number }
  | { topic: 'course-removed'; courseId: CourseId }
  | { topic: 'lessons-opened'; courseId: CourseId }
  | { topic: 'preparation'; courseId: CourseId; moduleId: ModuleId; caption: ModuleCaption }
  | { topic: 'progress'; courseId: CourseId; stepId: string }
  | {
      topic: 'submission'
      courseId: CourseId
      stepId: string
      submissionId: string
      status: SubmissionStatus
    }
  | { topic: 'draft'; courseId: CourseId; stepId: string; revision: number }
  | { topic: 'trial-run'; courseId: CourseId; stepId: string; runId: string; state: TrialRunState }
  | { topic: 'preferences' }
  | { topic: 'practice' }
  | { topic: 'sources'; courseId: CourseId }

export type ChangeEvent =
  | Readonly<Invalidation & { cursor: ChangeCursor }>
  | Readonly<{ topic: 'opened'; cursor: ChangeCursor; resumed: boolean }>

export type ValidationReason =
  | 'required'
  | 'empty'
  | 'too-long'
  | 'too-small'
  | 'too-large'
  | 'not-integer'
  | 'format'
  | 'unknown-value'
  | 'duplicate'
  | 'not-allowed-together'

export interface ValidationIssue {
  path: string
  reason: ValidationReason
  limit: number | null
}

export type StorageUnavailableReason = 'route-missing' | 'not-open' | 'read-failed'

export type EntityKind =
  | 'course'
  | 'module'
  | 'lesson'
  | 'step'
  | 'step-version'
  | 'plan-version'
  | 'composition'
  | 'material'
  | 'material-version'
  | 'file'
  | 'attachment'
  | 'submission'
  | 'trial-run'
  | 'diagnostic'
  | 'proposal'
  | 'operation'
  | 'operation-part'
  | 'conversation'
  | 'processor'
  | 'language-profile'
  | 'package'
  | 'variant'
  | 'step-draft'
  | 'preview'
  | 'premise'
  | 'question'
  | 'consent'
  | 'practice-choice'
  | 'learner-context'
  | 'finding'
  | 'answer-page'

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    [LEARN_INVALID_INPUT_CODE]: { issues: ValidationIssue[] }
    'dsh-learn/course-not-found': { courseId: CourseId }
    'dsh-learn/course-deleting': { courseId: CourseId; lastFailure: string | null }
    'dsh-learn/entity-not-found': { entity: EntityKind; id: string }
    'dsh-learn/module-not-prepared': { courseId: CourseId; moduleId: ModuleId }
    'dsh-learn/diagnostic-required': { courseId: CourseId }
    'dsh-learn/content-unavailable': {
      entity: EntityKind
      id: string
      reason: 'missing' | 'altered' | 'unreadable' | 'erased' | 'record-damaged' | 'record-newer'
    }
    'dsh-learn/storage-unavailable': { reason: StorageUnavailableReason }
    'dsh-learn/write-failed': { reason: 'disk-full' | 'backend-error' }
  }
}
