import type { MaterialGapView, MaterialSourceInput } from '../../types.ts'

type ExtractedGap = Readonly<Omit<MaterialGapView, 'ref' | 'decision'>>

const COURSE_GAPS: readonly ExtractedGap[] = [
  {
    locator: {
      kind: 'unknown',
      label: 'Уроки курса, которые не добавлены отдельно',
      start: null,
      end: null,
    },
    reason: 'no-access',
    remedy: 'Добавьте нужные уроки отдельно ссылками, файлами или текстом.',
  },
  {
    locator: {
      kind: 'unknown',
      label: 'Проверки заданий исходного курса',
      start: null,
      end: null,
    },
    reason: 'source-checks-missing',
    remedy: null,
  },
]

/**
 * Account for the parts that no single page or file can stand in for.
 * @param kind The declared source kind, independent of its detected format.
 * @param gaps The completed format reader's gaps, including failures.
 * @returns The original gaps with two additional omissions for an original course only.
 */
export function appendOriginalCourseGaps(
  kind: MaterialSourceInput['kind'],
  gaps: readonly ExtractedGap[],
): readonly ExtractedGap[] {
  return kind === 'source-course' ? [...gaps, ...COURSE_GAPS] : gaps
}
