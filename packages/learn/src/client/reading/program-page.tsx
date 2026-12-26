import { Button, StateDot } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { ModuleView } from 'dsh-learn/types'
import type { ReactNode } from 'react'

import type { Translate } from '../host-types.ts'
import type { ProgramRoute } from './index.ts'
import { programStyles } from './program-style.ts'

interface Props {
  t: Translate
  route: ProgramRoute
  bookIcon: ReactNode
  showLoading: boolean
  onReturn: () => void
  onLesson: (moduleId: string, lessonId: string) => void
  onRetry: () => void
}

type ProgramFailureKind = Exclude<Props['route']['result']['kind'], 'ready' | 'loading'>
const programErrors: Record<ProgramFailureKind, { heading: string; detail?: string }> = {
  retryable: { heading: 'programLoadFailed', detail: 'programLoadFailedHint' },
  unreadable: { heading: 'programUnreadable', detail: 'programUnreadableHint' },
  missing: { heading: 'programCourseMissing' },
  deleting: { heading: 'programCourseDeleting' },
  failed: { heading: 'programLoadFailed', detail: 'programLoadFailedHint' },
}

function ProgramFailure({
  t,
  kind,
  onRetry,
}: Pick<Props, 't' | 'onRetry'> & { kind: ProgramFailureKind }) {
  const { heading, detail } = programErrors[kind]
  return (
    <div className="dsh-learn-program-failure">
      <div role="alert">
        <h3>
          <StateDot state="error" /> {t(heading)}
        </h3>
        {detail && <p>{t(detail)}</p>}
      </div>
      {kind === 'retryable' && (
        <Button type="button" variant="outline" onClick={onRetry}>
          {t('libraryRetry')}
        </Button>
      )}
    </div>
  )
}

function ProgramModule({
  module,
  t,
  onLesson,
}: Pick<Props, 't' | 'onLesson'> & { module: ModuleView }) {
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
      </div>
      {module.readiness === 'prepared' && (
        <ol role="list" className="dsh-learn-program-lessons">
          {module.lessons.map((lesson) => (
            <li className="dsh-learn-program-row" key={lesson.lessonId}>
              <Button
                type="button"
                className="dsh-learn-program-lesson"
                onClick={() => {
                  onLesson(module.moduleId, lesson.lessonId)
                }}
              >
                <span className="dsh-learn-program-number">{lesson.number}</span>
                <span>{lesson.title}</span>
              </Button>
              <p className="dsh-learn-program-metrics">
                {t('programLessonMetrics')
                  .replace('{done}', String(lesson.completedSteps))
                  .replace('{total}', String(lesson.totalSteps))
                  .replace('{score}', String(lesson.score))
                  .replace('{max}', String(lesson.maxPoints))}
              </p>
            </li>
          ))}
        </ol>
      )}
    </li>
  )
}

function Loading({ message }: { message: string }) {
  return (
    <div role="status" className="dsh-learn-program-loading">
      {message}
      <div aria-hidden="true">
        {[1, 2, 3].map((row) => (
          <div key={row}>
            <span />
            <span />
            <span />
          </div>
        ))}
      </div>
    </div>
  )
}

function ProgramModules({
  t,
  modules,
  onLesson,
}: Pick<Props, 't' | 'onLesson'> & { modules: ModuleView[] }) {
  return (
    <>
      {!modules.some((module) => module.readiness === 'prepared') && (
        <div className="dsh-learn-program-empty">
          <h3>{t('programEmpty')}</h3>
          <p className="dsh-learn-program-metrics">{t('programEmptyHint')}</p>
        </div>
      )}
      {modules.length > 0 && (
        <ol role="list" className="dsh-learn-program-modules">
          {modules.map((module) => (
            <ProgramModule key={module.moduleId} module={module} t={t} onLesson={onLesson} />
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
 * @param props.showLoading - Whether this copy owns the loading indicator.
 * @param props.onReturn - Return to My Learning.
 * @param props.onLesson - Select a lesson by module and lesson ID.
 * @param props.onRetry - Retry a transient program read failure.
 * @returns The course program in the mounted Learn tab.
 */
export function ProgramPage({
  t,
  route,
  bookIcon,
  showLoading,
  onReturn,
  onLesson,
  onRetry,
}: Props) {
  const { course, result, target, explainDiagnostic } = route
  const { title, metrics } = result.kind === 'ready' ? result.program : course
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
        <p className="dsh-learn-program-metrics">
          {t('programSummary')
            .replace('{progress}', String(metrics.progressPercent))
            .replace('{score}', String(metrics.score))
            .replace('{max}', String(metrics.maxScore))}
        </p>
      </header>
      <div className="dsh-learn-program-main">
        <h2 tabIndex={-1}>{target ? target.lesson.title : t('programTitle')}</h2>
        {result.kind === 'loading' && showLoading && <Loading message={t('programLoading')} />}
        {explainDiagnostic && (
          <p className="dsh-learn-program-note" role="status">
            {t('libraryCourseDiagnosticInstruction').replace('{title}', () => title)}
          </p>
        )}
        {!target && result.kind === 'ready' && (
          <ProgramModules t={t} modules={result.program.modules} onLesson={onLesson} />
        )}
        {result.kind !== 'ready' && result.kind !== 'loading' && (
          <ProgramFailure t={t} kind={result.kind} onRetry={onRetry} />
        )}
      </div>
    </div>
  )
}
