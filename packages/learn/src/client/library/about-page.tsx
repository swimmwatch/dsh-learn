import { Button, StateDot } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { Ref } from 'react'

import type { CourseHeader, Translate } from '../host-types.ts'
import { AboutSummary, type CourseSummary } from './about-content.tsx'
import { CourseIcon } from './course-items.tsx'
import { listStateStyles as styles } from './list-state-styles.ts'
import type { LibraryWindow } from './window.ts'

type AboutError = NonNullable<ReturnType<LibraryWindow['getSnapshot']>['aboutError']>

const aboutStyles = {
  header: { marginBlock: '24px', lineHeight: 1.6 },
  titleRow: { display: 'flex', alignItems: 'start', gap: 12 },
  title: { margin: 0, minInlineSize: 0, fontSize: 24, lineHeight: 1.3, fontWeight: 600 },
  description: {
    display: 'block',
    background: 'var(--dsw-alias-bg-layer-1)',
    padding: '12px 16px',
    borderRadius: 12,
    marginBlockEnd: 24,
    textAlign: 'center',
    fontSize: 14,
  },
} as const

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
}

function AboutSkeleton({ t }: { t: Translate }) {
  return (
    <div role="status">
      <p style={styles.detail}>{t('libraryAboutLoading')}</p>
      <div aria-hidden="true" style={styles.skeleton}>
        {[1, 2, 3].map((row) => (
          <div key={row} style={styles.skeletonRow}>
            {['100%', '84%', '60%'].map((inlineSize) => (
              <span key={inlineSize} style={{ ...styles.skeletonBar, inlineSize }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function AboutReadError({
  error,
  t,
  onRetry,
  retrying,
}: {
  error: AboutError
  t: Translate
  onRetry: () => void
  retrying: boolean
}) {
  const retryable = error === 'retryable'
  return (
    <div style={{ ...styles.stack, marginBlock: 24 }}>
      <div role="alert" style={styles.stack}>
        <h3 style={styles.heading}>
          <StateDot state="error" />{' '}
          {t(retryable ? 'libraryAboutLoadFailed' : 'libraryAboutUnavailable')}
        </h3>
        {retryable && <p style={styles.paragraph}>{t('libraryAboutLoadFailedDetail')}</p>}
        {error === 'record-damaged' && <p style={styles.paragraph}>{t('libraryAboutDamaged')}</p>}
        {error === 'record-newer' && <p style={styles.paragraph}>{t('libraryAboutNewer')}</p>}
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
}: AboutPageProps) {
  const errorArea = error && onRetry && (
    <AboutReadError error={error} t={t} onRetry={onRetry} retrying={retrying} />
  )
  // A refresh warning belongs above the retained content, not beneath a long description.
  const confirmed = summary !== null && 'description' in summary
  return (
    <section aria-label={t('libraryAbout')} style={{ overflowWrap: 'anywhere' }}>
      <Button ref={back} type="button" variant="ghost" onClick={onBack}>
        {t('libraryAboutBack')}
      </Button>
      <header style={aboutStyles.header}>
        <div style={aboutStyles.titleRow}>
          <CourseIcon icon={header.icon} />
          <h2 style={aboutStyles.title}>{header.title}</h2>
        </div>
        {header.shortDescription !== null && <p>{header.shortDescription}</p>}
      </header>
      <span aria-current="page" style={aboutStyles.description}>
        {t('libraryAboutDescription')}
      </span>
      {showLoading && <AboutSkeleton t={t} />}
      {confirmed && errorArea}
      {summary && <AboutSummary item={summary} t={t} />}
      {!confirmed && errorArea}
    </section>
  )
}
