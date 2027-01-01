import {
  Button,
  IconChevronLeftOutlineMedium,
  IconWarningOutlineMedium,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { Ref } from 'react'

import type { CourseHeader, Translate } from '../host-types.ts'
import { AboutDetails, AboutSummary, type CourseSummary } from './about-content.tsx'
import { aboutStyles } from './about-styles.ts'
import { CourseIcon } from './course-items.tsx'
import { ReadSkeleton } from './read-skeleton.tsx'
import type { AboutError } from './window.ts'

interface AboutPageProps {
  header: CourseHeader
  summary: CourseSummary | null
  waiting?: boolean
  showLoading?: boolean
  retrying?: boolean
  error?: AboutError | null
  t: Translate
  back: Ref<HTMLButtonElement>
  onBack: () => void
  onRetry?: () => void
  onProgram?: (() => void) | undefined
  onContinue?: (() => void) | undefined
}

/**
 * Choose guidance from the typed failure, never from Remote error text. During the wait it still
 * sizes the recovery slot but is no longer visible or announced.
 * @param props - Failure and actions relevant to the current course.
 * @param props.error - Typed failure of the course read.
 * @param props.t - About translator.
 * @param props.hasProgram - Whether another way to read the course is available.
 * @param props.concealed - Whether the skeleton has replaced the alert visually.
 * @returns The local About failure alert.
 */
function AboutReadAlert({
  error,
  t,
  hasProgram,
  concealed,
}: {
  error: AboutError
  t: Translate
  hasProgram: boolean
  concealed: boolean
}) {
  const retryable = error === 'retryable'
  const heading =
    retryable || error === 'unavailable' ? 'libraryAboutLoadFailed' : 'libraryAboutUnavailable'
  return (
    <div
      className="dsh-learn-about-alert"
      role={concealed ? undefined : 'alert'}
      aria-hidden={concealed}
    >
      <h3>
        <IconWarningOutlineMedium size={16} aria-hidden="true" /> {t(heading)}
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
  )
}

/**
 * Replace the alert with the pending message, but keep the retry control and its focus.
 * @param props - Deferred read presentation and exact-course retry intent.
 * @param props.error - Failure of the current selection, if one has settled.
 * @param props.waiting - The reserved region now presents waiting instead of failure.
 * @param props.showLoading - This copy owns the visual wait.
 * @param props.t - About translator.
 * @param props.onProgram - Available program navigation, if provided.
 * @param props.retrying - Keep the recovery control unavailable during its read.
 * @param props.onRetry - Retry only the selected course.
 * @returns The contents of the reserved description-read region.
 */
function AboutDescriptionRead({
  error,
  waiting,
  showLoading,
  t,
  onProgram,
  retrying = false,
  onRetry,
}: Pick<
  AboutPageProps,
  'error' | 'waiting' | 'showLoading' | 't' | 'onProgram' | 'retrying' | 'onRetry'
>) {
  const canRetry = error === 'retryable'
  const alert = waiting && !canRetry ? null : error
  return (
    <div className="dsh-learn-about-read">
      {(alert || showLoading) && (
        <div className="dsh-learn-about-read-slot">
          {alert && (
            <AboutReadAlert
              error={alert}
              t={t}
              hasProgram={onProgram !== undefined}
              concealed={waiting === true}
            />
          )}
          {showLoading && (
            <div className={canRetry ? 'dsh-learn-about-retry-wait' : undefined}>
              <ReadSkeleton message={t('libraryAboutLoading')} shape="about" />
            </div>
          )}
        </div>
      )}
      {canRetry && (
        <Button
          className="dsh-learn-about-outline"
          type="button"
          variant="outline"
          aria-disabled={retrying}
          onClick={onRetry}
        >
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
 * @param props.waiting - The unknown description has waited past the shared delay.
 * @param props.showLoading - Whether this copy owns that waiting indicator.
 * @param props.retrying - Whether a read is already in flight.
 * @param props.error - Typed failure of the current read, if any.
 * @param props.t - Library translator.
 * @param props.back - Focus target in the copy that opened About.
 * @param props.onBack - Return to the library without starting a new read.
 * @param props.onRetry - Retry only the selected course.
 * @param props.onProgram - Open the selected course's program when available.
 * @param props.onContinue - Open the eligible course's confirmed target.
 * @returns The course page with its available header and summary.
 */
export function AboutPage({
  header,
  summary,
  t,
  back,
  onBack,
  onProgram,
  onContinue,
  ...read
}: AboutPageProps) {
  const confirmed = summary?.description === undefined ? null : summary
  return (
    <section className="dsh-learn-about" aria-label={t('libraryAbout')}>
      <style>{aboutStyles}</style>
      <div className="dsh-learn-about-rail">
        {/* The course heading in the reading column already names the course for assistive tech. */}
        <div className="dsh-learn-about-identity" aria-hidden="true">
          <CourseIcon icon={header.icon} />
          <span>{header.title}</span>
        </div>
        <Button
          className="dsh-learn-about-back"
          ref={back}
          type="button"
          variant="ghost"
          onClick={onBack}
          icon={
            <>
              <IconChevronLeftOutlineMedium
                className="dsh-learn-about-back-chevron"
                aria-hidden="true"
              />
              <svg
                className="dsh-learn-about-back-arrow"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M13 8H3m0 0 4 4M3 8l4-4"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </>
          }
        >
          {t('libraryAboutBack')}
        </Button>
      </div>
      <header className="dsh-learn-about-header">
        <h2>{header.title}</h2>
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
      <div className="dsh-learn-about-rail-tone" aria-hidden="true" />
      <div className="dsh-learn-about-summary-slot">
        {summary && (
          <AboutSummary item={summary} t={t} onProgram={onProgram} onContinue={onContinue} />
        )}
      </div>
      <div className="dsh-learn-about-body">
        {confirmed && <AboutDetails item={confirmed} t={t} onProgram={onProgram} />}
        <AboutDescriptionRead {...read} t={t} onProgram={onProgram} />
      </div>
    </section>
  )
}
