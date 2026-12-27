import type { CourseListPage } from 'dsh-learn/types'

import type { Translate } from '../host-types.ts'
import { aboutCountMessages } from './about-content-copy.ts'

type Item = CourseListPage['items'][number]

const summaryStyles = {
  panel: { background: 'var(--dsw-alias-bg-layer-1)', padding: 16, fontSize: 16, lineHeight: 1.6 },
  heading: { margin: '0 0 16px', fontSize: 18, fontWeight: 600 },
  prepared: { marginBlock: '16px', color: 'var(--dsw-alias-label-secondary)', fontSize: 14 },
  threshold: { margin: 0 },
} as const

/**
 * @param props - List facts and localization for the summary.
 * @param props.item - Authoritative counts and threshold already read by the library.
 * @param props.t - Library translator.
 * @returns The known course summary without a locally derived result.
 */
export function AboutSummary({
  item,
  t,
}: {
  item: Pick<Item, 'counts' | 'metrics'>
  t: Translate
}) {
  const { modules, preparedModules, preparedLessons, preparedSteps } = item.counts
  const { passThreshold, maxScore } = item.metrics
  const plurals = new Intl.PluralRules(t('libraryAboutLocale'))
  const formatCount = (fact: keyof typeof aboutCountMessages, value: number) => {
    const category = plurals.select(value)
    const form = category === 'one' || category === 'few' ? category : 'other'
    const message = aboutCountMessages[fact][form]
    return t(message).replace('{count}', String(value))
  }
  return (
    <div style={summaryStyles.panel}>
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
    </div>
  )
}
