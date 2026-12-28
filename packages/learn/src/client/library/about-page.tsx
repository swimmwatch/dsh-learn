import { Button, StateDot } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { Ref } from 'react'

import type { CourseHeader, Translate } from '../host-types.ts'
import { AboutDetails, AboutSummary, type CourseSummary } from './about-content.tsx'
import { aboutStyles } from './about-styles.ts'
import { CourseIcon } from './course-items.tsx'
import { LibrarySkeleton } from './list-state.tsx'
import type { AboutError } from './window.ts'

interface AboutPageProps {
  header: CourseHeader
  summary: CourseSummary | null
  showLoading?: boolean
  retrying?: boolean
  error?: AboutError | null
  t: Translate
  back: Ref<HTMLButtonElement>
  onBack: () => void
  onRetry?: () => void
  onProgram?: (() => void) | undefined
}

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Projects typed failure copy and the supplied retry action; the caller owns the read.
function AboutReadError({
  error,
  t,
  onRetry,
  retrying,
  hasProgram,
}: {
  error: AboutError | null | undefined
  t: Translate
  onRetry: (() => void) | undefined
  retrying: boolean
  hasProgram: boolean
}) {
  if (!error || !onRetry) return null
  const retryable = error === 'retryable'
  const heading =
    retryable || error === 'unavailable' ? 'libraryAboutLoadFailed' : 'libraryAboutUnavailable'
  return (
    <div className="dsh-learn-about-error">
      <div role="alert">
        <h3>
          <StateDot state="error" /> {t(heading)}
        </h3>
        {retryable && (
          <p>
            {t('libraryAboutLoadFailedDetail')}
            {hasProgram && ` ${t('libraryAboutProgramHint')}`}
          </p>
        )}
        {error === 'record-damaged' && <p>{t('libraryAboutDamaged')}</p>}
        {error === 'record-newer' && <p>{t('libraryAboutNewer')}</p>}
      </div>
      {retryable && (
        <Button type="button" variant="outline" aria-disabled={retrying} onClick={onRetry}>
          {t('libraryAboutRetry')}
        </Button>
      )}
    </div>
  )
}

/**
 * @param props - Available course metadata, translation and the copy's return control.
 * @param props.header - Known or confirmed header for the selected course.
 * @param props.summary - Confirmed counts and metrics or real list facts when available.
 * @param props.showLoading - Whether this copy owns the initial loading indicator.
 * @param props.retrying - Whether a read is already in flight.
 * @param props.error - Typed failure of the current read, if any.
 * @param props.t - Library translator.
 * @param props.back - Focus target in the copy that opened About.
 * @param props.onBack - Return to the library without starting a new read.
 * @param props.onRetry - Retry only the selected course.
 * @param props.onProgram - Open the selected course's program when available.
 * @returns The course page with its available header and summary.
 */
export function AboutPage({
  header,
  summary,
  showLoading,
  retrying = false,
  error,
  t,
  back,
  onBack,
  onRetry,
  onProgram,
}: AboutPageProps) {
  const confirmed = summary?.description === undefined ? null : summary
  return (
    <section className="dsh-learn-about" aria-label={t('libraryAbout')}>
      <style>{aboutStyles}</style>
      <Button
        className="dsh-learn-about-back"
        ref={back}
        type="button"
        variant="ghost"
        onClick={onBack}
      >
        {t('libraryAboutBack')}
      </Button>
      <header className="dsh-learn-about-header">
        <div className="dsh-learn-about-title">
          <CourseIcon icon={header.icon} />
          <h2>{header.title}</h2>
        </div>
        {header.shortDescription !== null && <p>{header.shortDescription}</p>}
      </header>
      {/* Content navigates out of this page, not to another local tabpanel. */}
      <nav className="dsh-learn-about-nav" aria-label={t('libraryAbout')}>
        <span aria-current="page">{t('libraryAboutDescription')}</span>
        {onProgram && (
          <Button type="button" variant="ghost" onClick={onProgram}>
            {t('libraryAboutContent')}
          </Button>
        )}
      </nav>
      {summary && <AboutSummary item={summary} t={t} onProgram={onProgram} />}
      <div className="dsh-learn-about-body">
        {showLoading && <LibrarySkeleton message={t('libraryAboutLoading')} />}
        <AboutReadError
          error={error}
          t={t}
          onRetry={onRetry}
          retrying={retrying}
          hasProgram={onProgram !== undefined}
        />
        {confirmed && <AboutDetails item={confirmed} t={t} onProgram={onProgram} />}
      </div>
    </section>
  )
}
