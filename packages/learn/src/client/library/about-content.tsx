import { Tag } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { CourseView } from 'dsh-learn/types'

import type { Translate } from '../host-types.ts'
import { SafeMarkdown } from '../reading/index.ts'
import {
  aboutCountMessages,
  aboutDescriptionSections,
  aboutTopicCaptions,
} from './about-content-copy.ts'

type KnownSummary = Pick<CourseView, 'counts' | 'metrics'>
export type CourseSummary = (KnownSummary & { description?: never }) | CourseView

const summaryStyles = {
  panel: { background: 'var(--dsw-alias-bg-layer-1)', padding: 16, fontSize: 16, lineHeight: 1.6 },
  heading: { margin: '0 0 16px', fontSize: 18, fontWeight: 600 },
  prepared: { marginBlock: '16px', color: 'var(--dsw-alias-label-secondary)', fontSize: 14 },
  threshold: { margin: 0 },
  facts: { marginBlockStart: 12 },
} as const

const detailStyles = {
  panel: { minInlineSize: 0, fontSize: 16, lineHeight: 1.6 },
  section: { marginBlockStart: 24 },
  heading: { margin: '0 0 16px', fontSize: 20, fontWeight: 600 },
  topics: { margin: 0, paddingInlineStart: 17 },
  topic: { marginBlockEnd: 12 },
  muted: { color: 'var(--dsw-alias-label-secondary)' },
} as const

function AboutResult({ metrics, t }: { metrics: CourseView['metrics']; t: Translate }) {
  const { passed, thresholdReachable, preparedMaxScore, passThreshold } = metrics
  if (passed) return <Tag tone="success">{t('libraryCoursePassed')}</Tag>
  if (thresholdReachable) return <div>{t('libraryCourseBelowThreshold')}</div>
  return (
    <div>
      {t('libraryAboutUnreachable')
        .replace('{prepared}', String(preparedMaxScore))
        .replace('{threshold}', String(passThreshold))}
    </div>
  )
}

function AboutDiagnostic({ title, t }: { title: string; t: Translate }) {
  return (
    <div style={summaryStyles.facts}>
      <Tag tone="warning">{t('libraryCourseDiagnosticWait')}</Tag>
      <p style={summaryStyles.threshold}>
        {t('libraryCourseDiagnosticInstruction').replace('{title}', () => title)}
      </p>
    </div>
  )
}

function AboutDetails({ item, t }: { item: CourseView; t: Translate }) {
  const { description } = item
  const labels = {
    code: { copyLabel: t('libraryAboutCopyCode'), copiedLabel: t('libraryAboutCopiedCode') },
    footnotes: t('libraryAboutFootnotes'),
  }
  return (
    <div data-dsh-learn-about-details="" style={detailStyles.panel}>
      {description === null ? (
        <p style={detailStyles.section}>{t('libraryAboutNoDescription')}</p>
      ) : (
        aboutDescriptionSections.map(([field, heading]) => {
          const text = description[field]
          if (!text.trim()) return null
          return (
            <section key={field} style={detailStyles.section}>
              <h3 style={detailStyles.heading}>{t(heading)}</h3>
              <SafeMarkdown text={text} labels={labels} />
            </section>
          )
        })
      )}
      <section style={detailStyles.section}>
        <h3 style={detailStyles.heading}>{t('libraryAboutTopics')}</h3>
        <ol style={detailStyles.topics}>
          {item.topics.map(({ moduleId, title, caption }) => (
            <li key={moduleId} style={detailStyles.topic}>
              {title}
              {caption !== 'none' && (
                <span style={detailStyles.muted}> — {t(aboutTopicCaptions[caption])}</span>
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

/**
 * @param props - Available course facts and localization.
 * @param props.item - A confirmed course or only the facts available from its library row.
 * @param props.t - Library translator.
 * @returns One summary, followed by course content only after a confirmed read.
 */
export function AboutSummary({ item, t }: { item: CourseSummary; t: Translate }) {
  const { modules, preparedModules, preparedLessons, preparedSteps } = item.counts
  const { passThreshold, maxScore, score, progressPercent } = item.metrics
  const confirmed = item.description === undefined ? undefined : item
  const plurals = new Intl.PluralRules(t('libraryAboutLocale'))
  const formatCount = (fact: keyof typeof aboutCountMessages, value: number) => {
    const category = plurals.select(value)
    const form = category === 'one' || category === 'few' ? category : 'other'
    const message = aboutCountMessages[fact][form]
    return t(message).replace('{count}', String(value))
  }
  return (
    <>
      <div data-dsh-learn-about-summary="" style={summaryStyles.panel}>
        <h3 style={summaryStyles.heading}>{t('libraryAboutIncludes')}</h3>
        <div>{formatCount('modules', modules)}</div>
        <div>{formatCount('preparedLessons', preparedLessons)}</div>
        <div>{formatCount('preparedSteps', preparedSteps)}</div>
        <p style={summaryStyles.prepared}>
          {t('libraryAboutPrepared')
            .replace('{prepared}', String(preparedModules))
            .replace('{total}', String(modules))}
        </p>
        <p style={summaryStyles.threshold}>
          {t('libraryAboutThreshold')
            .replace('{threshold}', String(passThreshold))
            .replace('{maximum}', String(maxScore))}
        </p>
        <div style={summaryStyles.facts}>
          <div>
            {t('libraryCoursePoints')
              .replace('{score}', String(score))
              .replace('{maximum}', String(maxScore))}
          </div>
          <AboutResult metrics={item.metrics} t={t} />
          <div>{t('libraryCourseMaterials').replace('{progress}', String(progressPercent))}</div>
        </div>
        {confirmed?.awaitingDiagnostic && <AboutDiagnostic title={confirmed.title} t={t} />}
      </div>
      {confirmed && <AboutDetails item={confirmed} t={t} />}
    </>
  )
}
