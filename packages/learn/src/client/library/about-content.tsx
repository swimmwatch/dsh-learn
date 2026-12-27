import type { CourseListPage } from 'dsh-learn/types'

import type { Translate } from '../host-types.ts'

type Item = CourseListPage['items'][number]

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
  const count = (noun: 'Modules' | 'Lessons' | 'Steps', number: number) => {
    const category = plurals.select(number)
    const suffix = category === 'one' ? 'One' : category === 'few' ? 'Few' : 'Other'
    return t(`libraryAbout${noun}${suffix}`).replace('{count}', String(number))
  }
  return (
    <div style={{ background: 'var(--dsw-alias-bg-layer-1)', padding: 16, lineHeight: 1.6 }}>
      <h3 style={{ margin: '0 0 16px', fontSize: 18 }}>{t('libraryAboutIncludes')}</h3>
      <div>{count('Modules', modules)}</div>
      <div>{count('Lessons', preparedLessons)}</div>
      <div>{count('Steps', preparedSteps)}</div>
      <p style={{ color: 'var(--dsw-alias-label-secondary)', fontSize: 14 }}>
        {t('libraryAboutPrepared')
          .replace('{prepared}', String(preparedModules))
          .replace('{total}', String(modules))}
      </p>
      <p style={{ marginBlockEnd: 0 }}>
        {t('libraryAboutThreshold')
          .replace('{threshold}', String(passThreshold))
          .replace('{maximum}', String(maxScore))}
      </p>
    </div>
  )
}
