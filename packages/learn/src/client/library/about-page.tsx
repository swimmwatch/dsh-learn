import { Button } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { CourseListPage } from 'dsh-learn/types'
import type { Ref } from 'react'

import type { Translate } from '../host-types.ts'
import { AboutSummary } from './about-content.tsx'
import { CourseIcon } from './course-items.tsx'

const aboutStyles = {
  header: { marginBlock: '24px', lineHeight: 1.6 },
  titleRow: { display: 'flex', alignItems: 'start', gap: 12 },
  title: { margin: 0, minInlineSize: 0, fontSize: 24, lineHeight: 1.3, fontWeight: 600 },
} as const

interface AboutPageProps {
  item: CourseListPage['items'][number]
  t: Translate
  back: Ref<HTMLButtonElement>
  onBack: () => void
}

/**
 * @param props - List metadata, translation and the copy's return control.
 * @param props.item - Known data for the selected course.
 * @param props.t - Library translator.
 * @param props.back - Focus target in the copy that opened About.
 * @param props.onBack - Return to the library without starting a new read.
 * @returns The course page with the details available from the library.
 */
export function AboutPage({ item, t, back, onBack }: AboutPageProps) {
  return (
    <section aria-label={t('libraryAbout')} style={{ overflowWrap: 'anywhere' }}>
      <Button ref={back} type="button" variant="ghost" onClick={onBack}>
        {t('libraryAboutBack')}
      </Button>
      <header style={aboutStyles.header}>
        <div style={aboutStyles.titleRow}>
          <CourseIcon icon={item.icon} />
          <h2 style={aboutStyles.title}>{item.title}</h2>
        </div>
        {item.shortDescription !== null && <p>{item.shortDescription}</p>}
      </header>
      <AboutSummary item={item} t={t} />
    </section>
  )
}
