import {
  Button,
  IconWarningOutlineMedium,
  StateDot,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { ModuleView, ProgramView } from 'dsh-learn/types'
import { type ReactNode, useId, useState } from 'react'

import { RECORD_READ_REASON } from '../../shared/course-read-errors.ts'
import type { Translate } from '../host-types.ts'
import { courseDiagnosticInstruction } from '../library/index.ts'
import type { ProgramRoute } from './index.ts'
import { programStyles } from './program-style.ts'

interface Props {
  t: Translate
  route: ProgramRoute
  bookIcon: ReactNode
  loading: ReactNode
  material?: ReactNode
  onReturn: () => void
  onLesson: (
    moduleId: string,
    lessonId: string,
    onDiagnostic: (canFocus: () => boolean) => void,
  ) => void
  onRetry: () => void
}

type ProgramReadFailure = Exclude<Props['route']['result'], { kind: 'ready' | 'loading' }>
const programErrors: Record<ProgramReadFailure['kind'], { heading: string; detail?: string }> = {
  retryable: { heading: 'programLoadFailed', detail: 'programLoadFailedHint' },
  unreadable: { heading: 'programUnreadable', detail: 'programUnreadableHint' },
  missing: { heading: 'programCourseMissing' },
  deleting: { heading: 'programCourseDeleting' },
  failed: { heading: 'programLoadFailed', detail: 'programLoadFailedHint' },
}
const unreadableHints = {
  [RECORD_READ_REASON.damaged]: 'programDamagedHint',
  [RECORD_READ_REASON.newer]: 'programNewerHint',
}

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Direct named error-to-copy mapping and retry button; no retry or error conversion here.
function ProgramFailure({
  t,
  failure,
  pending,
  retained,
  onRetry,
}: Pick<Props, 't' | 'onRetry'> & {
  failure: ProgramReadFailure
  pending: boolean
  retained: boolean
}) {
  const { heading, detail } = programErrors[failure.kind]
  const hint =
    failure.kind === 'unreadable' && failure.reason !== null
      ? unreadableHints[failure.reason]
      : detail
  return (
    <div className="dsh-learn-program-failure">
      <div role="alert">
        <h3>
          {retained ? (
            <StateDot state="error" />
          ) : (
            <IconWarningOutlineMedium size={20} className="dsh-learn-program-error-mark" />
          )}
          {t(heading)}
        </h3>
        {retained && <p>{t('programRefreshHint')}</p>}
        {hint && (!retained || failure.kind === 'unreadable') && <p>{t(hint)}</p>}
      </div>
      {failure.kind === 'retryable' && (
        <Button type="button" variant="outline" disabled={pending} onClick={onRetry}>
          {t('libraryRetry')}
        </Button>
      )}
    </div>
  )
}

type DiagnosticChoice = {
  lessonId: string
  focus: (notice: HTMLParagraphElement | null) => void
}

/**
 * One button covers the whole lesson row, so its name includes all visible text in reading order.
 * @param props - Lesson projection and the existing selection intent.
 * @param props.t - Formats the step and point figures.
 * @param props.lesson - The prepared lesson shown in this row.
 * @param props.onClick - Selects this lesson by its stable address.
 * @returns The labelled lesson action and its figures.
 */
function ProgramLesson({
  t,
  lesson,
  onClick,
}: Pick<Props, 't'> & { lesson: ModuleView['lessons'][number]; onClick: () => void }) {
  const label = useId()
  const metrics = `${label}-metrics`
  return (
    <Button
      type="button"
      className="dsh-learn-program-lesson"
      aria-labelledby={`${label} ${metrics}`}
      data-dsh-learn-return-row={lesson.lessonId}
      onClick={onClick}
    >
      <span className="dsh-learn-program-lesson-label" id={label}>
        <span className="dsh-learn-program-number">{lesson.number}</span>{' '}
        <span>{lesson.title}</span>
      </span>{' '}
      <span className="dsh-learn-program-metrics" id={metrics}>
        {t('programLessonMetrics')
          .replace('{done}', String(lesson.completedSteps))
          .replace('{total}', String(lesson.totalSteps))
          .replace('{score}', String(lesson.score))
          .replace('{max}', String(lesson.maxPoints))}
      </span>
    </Button>
  )
}

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Renders supplied lesson rows and attaches the supplied diagnostic to its addressed lesson.
function ProgramModule({
  module,
  t,
  onLesson,
  diagnostic,
  hasPreparedModules,
}: Pick<Props, 't'> & {
  module: ModuleView
  onLesson: (moduleId: string, lessonId: string) => void
  diagnostic: (DiagnosticChoice & { message: string }) | undefined
  hasPreparedModules: boolean
}) {
  return (
    <li className="dsh-learn-program-module">
      <div className="dsh-learn-program-row">
        <h3>
          {module.number}. {module.title}
        </h3>
        <div className="dsh-learn-program-metrics">
          {t('programModuleMetrics')
            .replace('{weight}', String(module.weightPercent))
            .replace('{max}', String(module.maxPoints))}
          {module.readiness === 'not-prepared' && <p>{t('programUnprepared')}</p>}
        </div>
        {module.readiness === 'not-prepared' && hasPreparedModules && (
          <p className="dsh-learn-program-preparation-hint">{t('programPreparationHint')}</p>
        )}
      </div>
      {module.readiness === 'prepared' && (
        <ol role="list" className="dsh-learn-program-lessons">
          {module.lessons.map((lesson) => (
            <li key={lesson.lessonId}>
              <ProgramLesson
                t={t}
                lesson={lesson}
                onClick={() => {
                  onLesson(module.moduleId, lesson.lessonId)
                }}
              />
              {diagnostic?.lessonId === lesson.lessonId && (
                <p className="dsh-learn-program-note" tabIndex={-1} ref={diagnostic.focus}>
                  {diagnostic.message}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </li>
  )
}

/**
 * A course with no prepared modules can still have planned rows. Keep those rows visible and
 * show a diagnostic refusal beside only the lesson the learner tried to open.
 * @param props - The accepted program and the window's lesson selection intent.
 * @param props.t - Supplies preparation guidance and the diagnostic instruction.
 * @param props.program - Course plan with preparation state and current diagnostic requirement.
 * @param props.onLesson - Ask the window to check the target and report a diagnostic refusal.
 * @returns The program's module list with guidance at the applicable scope.
 */
function ProgramModules({
  t,
  program,
  onLesson,
}: Pick<Props, 't' | 'onLesson'> & { program: ProgramView }) {
  const [diagnosticChoice, setDiagnosticChoice] = useState<DiagnosticChoice>()
  const { awaitingDiagnostic, modules, title } = program
  const hasPreparedModules = modules.some((module) => module.readiness === 'prepared')
  const diagnostic =
    awaitingDiagnostic && diagnosticChoice
      ? { ...diagnosticChoice, message: courseDiagnosticInstruction(t, title) }
      : undefined
  function chooseLesson(moduleId: string, lessonId: string) {
    onLesson(moduleId, lessonId, (canFocus) => {
      setDiagnosticChoice({
        lessonId,
        focus: (notice) => {
          if (notice && canFocus()) notice.focus({ preventScroll: true })
        },
      })
    })
  }
  return (
    <>
      {!hasPreparedModules && (
        <div className="dsh-learn-program-empty">
          <h3>{t('programEmpty')}</h3>
          <p className="dsh-learn-program-metrics">{t('programPreparationHint')}</p>
        </div>
      )}
      {modules.length > 0 && (
        <ol role="list" className="dsh-learn-program-modules">
          {modules.map((module) => (
            <ProgramModule
              key={module.moduleId}
              module={module}
              t={t}
              onLesson={chooseLesson}
              diagnostic={diagnostic}
              hasPreparedModules={hasPreparedModules}
            />
          ))}
        </ol>
      )}
    </>
  )
}

/**
 * @param props - The selected course and the window's navigation intents.
 * @param props.t - Translate the program labels.
 * @param props.route - The selected course, read result and optional lesson target.
 * @param props.bookIcon - The decorative book icon shown beside the course summary.
 * @param props.loading - Loading presentation, supplied by only one visible copy.
 * @param props.material - Addressed material region when neither read confirmed a lesson frame.
 * @param props.onReturn - Return to My Learning.
 * @param props.onLesson - Select a lesson by module and lesson ID.
 * @param props.onRetry - Retry a transient program read failure.
 * @returns The course program in the mounted Learn tab.
 */
export function ProgramPage({
  t,
  route,
  bookIcon,
  loading,
  material,
  onReturn,
  onLesson,
  onRetry,
}: Props) {
  const { course, result, pending, refreshFailure } = route
  const ready = result.kind === 'ready'
  const failure = ready ? refreshFailure : result
  const { title, metrics } = result.kind === 'ready' ? result.program : course
  const metricsText = metrics
    ? t('programSummary')
        .replace('{progress}', String(metrics.progressPercent))
        .replace('{score}', String(metrics.score))
        .replace('{max}', String(metrics.maxScore))
    : null
  const canShowFailure = ready || !pending
  function renderFailure() {
    if (!canShowFailure || !failure || failure.kind === 'loading') return null
    return (
      <ProgramFailure
        t={t}
        failure={failure}
        pending={pending}
        retained={ready}
        onRetry={onRetry}
      />
    )
  }
  return (
    <div className="dsh-learn-program">
      <style>{programStyles}</style>
      <header className="dsh-learn-program-summary">
        <Button
          type="button"
          className="dsh-learn-program-back"
          onClick={onReturn}
          icon={
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M13 8H3m0 0 4 4M3 8l4-4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          }
        >
          {t('libraryMyLearning')}
        </Button>
        <div className="dsh-learn-program-book">{bookIcon}</div>
        <p className="dsh-learn-program-course-title">{title}</p>
        <p hidden={metricsText === null} className="dsh-learn-program-metrics">
          {metricsText}
        </p>
      </header>
      <div className="dsh-learn-program-rail-tone" aria-hidden="true" />
      <div className="dsh-learn-program-main">
        <h2 tabIndex={-1}>{t('programTitle')}</h2>
        <div
          className="dsh-learn-program-structure"
          data-unsettled={result.kind !== 'ready' || undefined}
        >
          {material ?? (
            <>
              <div className="dsh-learn-program-placeholder">{loading}</div>
              {result.kind === 'ready' && (
                <ProgramModules t={t} program={result.program} onLesson={onLesson} />
              )}
              {renderFailure()}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
