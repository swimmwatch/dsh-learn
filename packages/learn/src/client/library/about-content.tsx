import { Button, Tag } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { CourseView } from 'dsh-learn/types'
import { useId } from 'react'

import type { Translate } from '../host-types.ts'
import { SafeMarkdown } from '../reading/index.ts'
import {
  aboutCountMessages,
  aboutDescriptionSections,
  aboutTopicCaptions,
} from './about-content-copy.ts'
import { courseDiagnosticInstruction } from './course-items-copy.ts'

type KnownSummary = Pick<CourseView, 'counts' | 'metrics' | 'canContinue'>
export type CourseSummary = (KnownSummary & { description?: never }) | CourseView

const summaryStyles = {
  heading: { margin: '0 0 16px', fontSize: 18, fontWeight: 600 },
  prepared: { marginBlock: '16px', color: 'var(--dsw-alias-label-secondary)', fontSize: 14 },
  threshold: { margin: 0 },
  facts: { marginBlockStart: 12 },
} as const

type ProgramAction = { t: Translate; onProgram?: (() => void) | undefined }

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
      <p style={summaryStyles.threshold}>{courseDiagnosticInstruction(t, title)}</p>
    </div>
  )
}

/**
 * @param props - Confirmed prose, topics and available program action.
 * @param props.item - The addressed confirmed course.
 * @param props.t - About translator.
 * @param props.onProgram - Open the course program if available.
 * @returns The description and all topics from the current plan.
 */
export function AboutDetails({ item, t, onProgram }: { item: CourseView } & ProgramAction) {
  const { description } = item
  const labels = {
    code: { copyLabel: t('libraryAboutCopyCode'), copiedLabel: t('libraryAboutCopiedCode') },
    footnotes: t('libraryAboutFootnotes'),
  }
  return (
    <div data-dsh-learn-about-details="">
      {description === null ? (
        <p>{t('libraryAboutNoDescription')}</p>
      ) : (
        aboutDescriptionSections.map(([field, heading]) => {
          const text = description[field]
          if (!text.trim()) return null
          return (
            <section key={field}>
              <h3>{t(heading)}</h3>
              <SafeMarkdown text={text} labels={labels} />
            </section>
          )
        })
      )}
      <section>
        <h3>{t('libraryAboutTopics')}</h3>
        <ol>
          {item.topics.map(({ moduleId, title, readiness, caption }) => (
            <li
              key={moduleId}
              className={readiness === 'prepared' ? undefined : 'dsh-learn-about-unprepared'}
            >
              {title}
              {caption !== 'none' && ` — ${t(aboutTopicCaptions[caption])}`}
            </li>
          ))}
        </ol>
        {onProgram && (
          <Button
            className="dsh-learn-about-outline dsh-learn-about-detailed"
            type="button"
            variant="outline"
            onClick={onProgram}
          >
            {t('libraryAboutDetailedProgram')}
          </Button>
        )}
      </section>
    </div>
  )
}

/**
 * @param props - Available facts from the confirmed course or its library row, and program action.
 * @param props.item - The summary facts available for this course.
 * @param props.t - About translator.
 * @param props.onProgram - Open the course program if available.
 * @param props.onContinue - Open the eligible course's confirmed target.
 * @returns The course summary without inventing detail from a library row.
 */
export function AboutSummary({
  item,
  t,
  onProgram,
  onContinue,
}: { item: CourseSummary; onContinue?: (() => void) | undefined } & ProgramAction) {
  const headingId = useId()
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
    <section data-dsh-learn-about-summary="" aria-labelledby={headingId}>
      <h3 id={headingId} style={summaryStyles.heading}>
        {t('libraryAboutIncludes')}
      </h3>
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
      {item.canContinue && onContinue && (
        <Button
          className="dsh-learn-about-summary-action"
          type="button"
          variant="primary"
          onClick={onContinue}
        >
          {t('libraryContinue')}
        </Button>
      )}
      {onProgram && (
        <Button
          className="dsh-learn-about-outline dsh-learn-about-summary-action"
          type="button"
          variant="outline"
          onClick={onProgram}
        >
          {t('libraryAboutCourseContent')}
        </Button>
      )}
    </section>
  )
}
