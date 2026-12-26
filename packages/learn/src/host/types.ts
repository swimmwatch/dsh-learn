export type CourseId = string
export type ModuleId = string

export type LibrarySection = 'in-progress' | 'completed'

export interface ListCoursesRequest {
  section?: LibrarySection
  hasActivity?: boolean
  search?: string
  sort?: 'library' | '-lastActivityAt'
  offset?: number
  limit?: number
}

interface CourseListItem {
  courseId: CourseId
  title: string
  shortDescription: string | null
  icon: {
    fileId: string
    url: string
    fileName: string
    mediaType: string
    byteSize: number
    downloadable: boolean
  } | null
  section: LibrarySection
  metrics: {
    score: number
    maxScore: number
    preparedMaxScore: number
    passThreshold: number
    progressPercent: number
    passed: boolean
    thresholdReachable: boolean
  }
  counts: {
    modules: number
    preparedModules: number
    preparedLessons: number
    preparedSteps: number
  }
  canContinue: boolean
  awaitingDiagnostic: boolean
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
  | 'finding'
  | 'answer-page'

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    'dsh-learn/invalid-input': { issues: ValidationIssue[] }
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
    'dsh-learn/storage-unavailable': { reason: 'route-missing' | 'not-open' | 'read-failed' }
    'dsh-learn/write-failed': { reason: 'disk-full' | 'backend-error' }
  }
}
