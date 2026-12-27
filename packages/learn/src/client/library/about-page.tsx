import { Button } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { Ref } from 'react'

import type { CourseHeader, Translate } from '../host-types.ts'
import { AboutSummary } from './about-content.tsx'
import { CourseIcon } from './course-items.tsx'

const aboutStyles = {
  header: { marginBlock: '24px', lineHeight: 1.6 },
  titleRow: { display: 'flex', alignItems: 'start', gap: 12 },
  title: { margin: 0, minInlineSize: 0, fontSize: 24, lineHeight: 1.3, fontWeight: 600 },
} as const

interface AboutPageProps {
  header: CourseHeader
  summary: Parameters<typeof AboutSummary>[0]['item'] | null
  t: Translate
  back: Ref<HTMLButtonElement>
  onBack: () => void
}

/**
 * @param props - Available course metadata, translation and the copy's return control.
 * @param props.header - Known or confirmed header for the selected course.
 * @param props.summary - Confirmed counts and metrics or real list facts when available.
 * @param props.t - Library translator.
 * @param props.back - Focus target in the copy that opened About.
 * @param props.onBack - Return to the library without starting a new read.
 * @returns The course page with its available header and summary.
 */
export function AboutPage({ header, summary, t, back, onBack }: AboutPageProps) {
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
      {summary && <AboutSummary item={summary} t={t} />}
    </section>
  )
}
