import type { LEARN_INVALID_INPUT_CODE } from '../shared/input-limits.ts'
import type { CourseId, SourceRef } from './types/references.ts'

export type {
  GapChoice,
  GapRef,
  LearnMaterialDecideGapsRequest,
  LearnMaterialReadListRequest,
  LearnMaterialReadTextRequest,
  LearnMaterialWriteAddRequest,
  LearnMaterialWriteUpdateRequest,
  MaterialGapView,
  MaterialSourceInput,
  MaterialUnavailableReason,
  MaterialView,
} from './types/material-contracts.ts'
export type { CourseId, SourceLocator, SourceRef } from './types/references.ts'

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

export interface GetResumeTargetRequest {
  courseId: CourseId
}

export type ResumeTarget =
  | {
      kind: 'step'
      stepId: string
      reason: 'first-step' | 'last-place' | 'step-removed' | 'lesson-removed'
    }
  | { kind: 'program'; reason: 'awaiting-diagnostic' | 'nothing-prepared' | 'module-removed' }

export interface GetStepRequest {
  courseId: CourseId
  stepId: string
  stepVersion?: number
  presentationRevision?: number
}

export interface SaveLastPlaceRequest {
  courseId: CourseId
  stepId: string
}

export interface LastPlaceView extends SaveLastPlaceRequest {
  openedAt: string
}

export interface PanelPreferencesView {
  lastCourseId: CourseId | null
  outlineVisible: boolean
}

export interface SavePanelPreferencesRequest {
  lastCourseId?: CourseId
  outlineVisible?: boolean
}

export interface MarkStudiedRequest {
  courseId: CourseId
  stepId: string
  stepVersion: number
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

export interface StudiedView {
  stepVersion: number
  studiedAt: string
}

export interface SaveDraftRequest {
  courseId: CourseId
  stepId: string
  stepVersion: number
  variantId: string | null
  answer: { kind: string; value: string }
  revision: number
}

export interface DraftView {
  stepVersion: number
  answer: { kind: 'text'; value: string }
  variantId: string | null
  revision: number
  updatedAt: string
}

export type ChoiceKind = 'single-choice' | 'multiple-choice'

export interface ChoiceAnswer {
  kind: ChoiceKind
  optionIds: string[]
}

export interface ResolveSubmissionRequest {
  courseId: CourseId
  stepId: string
  submissionId: string
}

export interface SubmitAnswerRequest extends ResolveSubmissionRequest {
  stepVersion: number
  presentationRevision: number
  variantId: string | null
  answer: { kind: string; optionIds: string[] }
}

export interface SubmissionRejection {
  reason:
    | 'not-found'
    | 'variant-unknown'
    | 'step-version-outdated'
    | 'answer-empty'
    | 'answer-format'
    | 'already-checking'
  issues: ValidationIssue[]
  currentStepVersion: number | null
  activeSubmissionId: string | null
  practiceReason: null
}

export interface AttemptBudget {
  limit: number | null
  used: number
  reserved: number
  remaining: number | null
}

export interface EffectiveResult {
  points: number
  maxPoints: number
  completed: boolean
  bestAttemptNumber: number | null
  lastAttemptNumber: number | null
  lastPoints: number | null
  completedByAttemptNumber: number | null
}

export interface ChoiceCheckResult {
  points: number
  success: boolean
  checkVersion: number
  message: string
  comment: string | null
  assessedBy: 'formal'
  correctParts: { correct: number; total: number } | null
  wrongGapIds: null
  criteria: []
  code: null
}

export interface SubmissionAnswerView {
  answer: ChoiceAnswer
  runLanguageProfileId: null
  file: null
  variant: ChoiceVariantView | null
  shownForm: ChoiceForm | null
}

export interface AttemptView {
  attemptNumber: number
  submissionId: string
  stepVersion: number
  presentationRevision: number
  answer: SubmissionAnswerView
  submittedAt: string
  gradedAt: string
  maxPoints: number
  result: ChoiceCheckResult
  verdict: 'correct' | 'partial' | 'incorrect'
  reviewedBy: null
  originalResult: null
  regrades: []
  isBest: boolean
  isLast: boolean
  isCurrentVersion: boolean
  contentLost: false
}

export interface SubmissionView {
  submissionId: string
  stepId: string
  status: Exclude<SubmissionStatus, 'stopped'>
  rejection: SubmissionRejection | null
  stepVersion: number | null
  presentationRevision: number | null
  acceptedAt: string | null
  answer: SubmissionAnswerView | null
  failureReason: 'checker-error' | 'result-out-of-range' | 'host-restarted' | 'interrupted' | null
  checkRound: number | null
  canRetryCheck: false
  reviewedBy: null
  attempt: AttemptView | null
  effective: EffectiveResult | null
  budget: AttemptBudget | null
  warnBeforeSubmit: boolean | null
  metrics: CourseMetrics | null
}

// The mounted text fixture keeps its existing narrower types until it handles choice.
export interface NativeSaveDraftRequest extends Omit<SaveDraftRequest, 'answer'> {
  answer: SaveDraftRequest['answer'] | ChoiceAnswer
}

export interface NativeDraftView extends Omit<DraftView, 'answer'> {
  answer: DraftView['answer'] | ChoiceAnswer
}

export interface ResetDraftRequest {
  courseId: CourseId
  stepId: string
  stepVersion: number
  revision: number
  languageProfileId?: string
}

export type DraftSlot = { state: 'none' | 'failed' } | { state: 'loaded'; draft: DraftView }

interface PreviousAnswer {
  stepVersion: number
  shownForm: FixtureExerciseView['spec']['form']
  variant: FixtureExerciseView['variant']
  answer: DraftView['answer']
  updatedAt: string
}

export interface FixtureExerciseView {
  spec: {
    form: { kind: 'text' }
    maxPoints: number
    grading: { kind: 'exact' }
    scoringText: string
    successText: string
    hasVariants: false
    origin: {
      origin: 'transferred' | 'adapted' | 'created'
      source: SourceRef | null
      changes: string | null
      checkIsOwn: boolean
      licence: string | null
    }
  }
  checkVersion: number
  openTests: []
  dataset: null
  variant: null
  countingRule: CourseView['rules']['countingRule']
  budget: { limit: number | null; used: 0; reserved: 0; remaining: number | null }
  effective: {
    points: 0
    maxPoints: number
    completed: false
    bestAttemptNumber: null
    lastAttemptNumber: null
    lastPoints: null
    completedByAttemptNumber: null
  }
  warnBeforeSubmit: boolean
  draft: DraftSlot
  previousAnswer: PreviousAnswer | null
  lastSubmission: null
  unreadableCount: 0
  practice: null
  review: null
}

export interface ChoiceForm {
  kind: ChoiceKind
  options: { itemId: string; markdown: string }[]
  shuffled: boolean
  shownCount: number | null
}

export interface ChoiceSpec extends Omit<
  FixtureExerciseView['spec'],
  'form' | 'grading' | 'hasVariants'
> {
  form: ChoiceForm
  grading: { kind: 'exact' } | { kind: 'per-part'; pointsPerPart: number }
  hasVariants: boolean
}

export interface ChoiceVariantView {
  variantId: string
  values: []
  orders: [{ list: 'options'; gapId: null; itemIds: string[] }]
}

export type NativeDraftSlot =
  Exclude<DraftSlot, { state: 'loaded' }> | { state: 'loaded'; draft: NativeDraftView }

export interface ExerciseView extends Omit<
  FixtureExerciseView,
  | 'spec'
  | 'variant'
  | 'draft'
  | 'previousAnswer'
  | 'budget'
  | 'effective'
  | 'lastSubmission'
  | 'unreadableCount'
> {
  spec: FixtureExerciseView['spec'] | ChoiceSpec
  variant: ChoiceVariantView | null
  draft: NativeDraftSlot
  budget: AttemptBudget
  effective: EffectiveResult
  lastSubmission: SubmissionView | null
  unreadableCount: number
  previousAnswer:
    | (Omit<PreviousAnswer, 'shownForm' | 'variant' | 'answer'> & {
        shownForm: ExerciseView['spec']['form']
        variant: ExerciseView['variant']
        answer: NativeDraftView['answer']
      })
    | null
}

interface StepMaterialView {
  courseId: CourseId
  courseTitle: string
  stepId: string
  lesson: { moduleId: ModuleId; lessonId: string; number: string; title: string } | null
  position: number | null
  stepVersion: number
  presentationRevision: number
  isCurrentVersion: boolean
  blocks: ContentBlock[]
  completed: boolean
  video: null
  next: NextTarget
}

export type StepView = StepMaterialView &
  (
    | { kind: 'text'; studied: StudiedView | null; exercise: null }
    | { kind: 'exercise'; studied: null; exercise: FixtureExerciseView }
  )

export type NativeStepView =
  | Exclude<StepView, { kind: 'exercise' }>
  | (StepMaterialView & {
      kind: 'exercise'
      studied: null
      exercise: ExerciseView
    })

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

export interface StudiedResult {
  studied: StudiedView
  lesson: LessonView
  metrics: CourseMetrics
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
    'dsh-learn/step-version-outdated': {
      stepId: string
      requestedVersion: number
      currentVersion: number
    }
    'dsh-learn/wrong-step-kind': { stepId: string; kind: StepKind }
    'dsh-learn/draft-conflict': { current: NativeDraftView }
    'dsh-learn/action-not-allowed': { reason: 'already-checking'; activeSubmissionId: string }
    'dsh-learn/write-failed': { reason: 'disk-full' | 'backend-error' }
  }
}
